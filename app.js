"use strict";

const $ = (id) => document.getElementById(id);
const services = {
  general: { name: "General consultation", minutes: 30 },
  checkup: { name: "Preventive check-up", minutes: 60 },
  followup: { name: "Follow-up visit", minutes: 30 },
};
const menu = $("menu"), toggle = $("menu-toggle");
function setMenu(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}
toggle.onclick = () => setMenu(!menu.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("header") || e.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); toggle.focus(); }
});

const configured = window.FERNWELL_BOOKING_URL;
let live = false;
try {
  const url = new URL(configured);
  if (url.protocol === "https:") { $("live-link").href = url.href; live = true; }
} catch { /* An empty URL selects the local demo. */ }
if (live) {
  $("demo-booking").hidden = true;
  $("live-booking").hidden = false;
  document.querySelector(".switcher").hidden = true;
  $("change-help").textContent = "Use the clinic’s booking portal or the management link in your appointment confirmation.";
} else {
  startDemo();
}

function startDemo() {
  const storeKey = "fernwell.appointments.v1";
  const dayMs = 86400000, offset = 5 * 3600000;
  const iso = (date) => date.toISOString().slice(0, 10);
  const today = () => iso(new Date(Date.now() + offset));
  const addDays = (date, count) => iso(new Date(Date.parse(date) + count * dayMs));
  const horizon = () => addDays(today(), 59);
  const fmt = (date, opts) => new Intl.DateTimeFormat("en-GB", { ...opts, timeZone:"UTC" }).format(new Date(date));
  const fullDate = (date) => fmt(date, { weekday:"long", day:"numeric", month:"long" });
  const clock = (mins) => String(Math.floor(mins / 60)).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0");
  const startAt = (date, mins) => Date.parse(date) + mins * 60000 - offset;
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  function button(label, action, cls) {
    const b = make("button", label, cls);
    b.type = "button"; b.onclick = action; return b;
  }
  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(storeKey) || "[]");
      return Array.isArray(raw) ? raw.filter((r) => r && typeof r.id === "string" && Object.hasOwn(services, r.service)
        && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && Number.isFinite(Date.parse(r.date)) && Number.isInteger(r.time)) : [];
    } catch { return []; }
  }
  let saved = read(), service = $("service").value, date = today(), month = date.slice(0,7);
  let time = null, editing = null, managed = false;
  const dialog = $("confirm"), body = $("dialog-body");
  function possible(day, kind = service, skip = editing) {
    const result = [], duration = services[kind].minutes;
    if (day < today() || day > horizon() || new Date(day).getUTCDay() === 0) return result;
    for (let min = 540; min + duration <= 1020; min += 30) {
      if (min < 840 && min + duration > 780) continue;
      if (startAt(day,min) <= Date.now()) continue;
      const conflict = saved.some((r) => r.id !== skip && r.date === day &&
        r.time < min + duration && min < r.time + services[r.service].minutes);
      if (!conflict) result.push(min);
    }
    return result;
  }
  function firstOpen() {
    for (let d = today(); d <= horizon(); d = addDays(d,1)) if (possible(d).length) return d;
    return today();
  }
  date = firstOpen(); month = date.slice(0,7);
  function moveMonth(count) {
    const d = new Date(month + "-01"); d.setUTCMonth(d.getUTCMonth() + count); month = iso(d).slice(0,7); drawCalendar();
  }
  function drawCalendar() {
    const first = month + "-01";
    $("month").textContent = fmt(first,{month:"long",year:"numeric"});
    $("prev-month").disabled = month <= today().slice(0,7);
    $("next-month").disabled = month >= horizon().slice(0,7);
    const items = [];
    const padding = (new Date(first).getUTCDay() + 6) % 7;
    for (let i=0; i<padding; i++) items.push(make("span"));
    for (let d = first; d.startsWith(month); d = addDays(d,1)) {
      const b = button(String(Number(d.slice(-2))), () => {
        date = d; time = null; redraw(); $("days").querySelector('[aria-pressed="true"]')?.focus();
      });
      b.setAttribute("aria-label", fullDate(d)); b.setAttribute("aria-pressed",String(d===date));
      b.disabled = !possible(d).length;
      items.push(b);
    }
    $("days").replaceChildren(...items);
  }
  function drawSlots() {
    const allowed = possible(date);
    if (!allowed.includes(time)) time = null;
    $("chosen-date").textContent = fullDate(date);
    const content = [];
    for (const [name, times] of [["Morning",allowed.filter((m)=>m<720)],["Afternoon",allowed.filter((m)=>m>=720)]]) {
      if (!times.length) continue;
      const section = make("div",undefined,"slot-group"), grid = make("div",undefined,"slot-grid");
      for (const m of times) {
        const b = button(clock(m), () => {
          time = m; drawSlots(); $("slots").querySelector('[aria-pressed="true"]').focus();
        });
        b.setAttribute("aria-pressed",String(time === m)); grid.append(b);
      }
      section.append(make("h4",name),grid); content.push(section);
    }
    $("slots").replaceChildren(...content);
    $("selection").textContent = time === null ? (allowed.length ? "Select a time to continue." : "No times left on this day. Choose another date.") :
      services[service].name + " · " + clock(time) + "–" + clock(time + services[service].minutes);
    $("review").disabled = time === null;
    $("review").textContent = editing ? "Review changes" : "Review appointment";
    $("abandon-edit").hidden = !editing;
  }
  function redraw() { drawCalendar(); drawSlots(); }
  function view(showManaged) {
    managed = showManaged;
    $("demo-booking").hidden = managed; $("managed").hidden = !managed;
    $("manage-view").setAttribute("aria-pressed",String(managed));
    $("book-view").setAttribute("aria-pressed",String(!managed));
    saved = read();
    if (managed) drawSaved(); else redraw();
  }
  function reset() { editing = null; time = null; date = firstOpen(); month = date.slice(0,7); }
  $("prev-month").onclick = () => moveMonth(-1);
  $("next-month").onclick = () => moveMonth(1);
  $("book-view").onclick = () => view(false);
  $("manage-view").onclick = () => { reset(); view(true); };
  $("abandon-edit").onclick = () => { reset(); view(true); };
  $("service").onchange = () => {
    service = $("service").value; time = null;
    if (!possible(date).length) { date = firstOpen(); month = date.slice(0,7); }
    redraw();
  };
  document.querySelectorAll("a[href='#appointments']").forEach((a) => {
    a.addEventListener("click", () => {
      if (a.dataset.service) { service = a.dataset.service; $("service").value = service; }
      reset(); view(false);
    });
  });
  function openDialog(title, children) {
    const heading = make("h2",title); heading.id="dialog-title"; heading.tabIndex=-1;
    body.replaceChildren(make("p","Demo appointment","eyebrow"),heading,...children);
    if (!dialog.open) dialog.showModal();
    heading.focus();
  }
  dialog.querySelector(".dismiss").onclick = () => dialog.close();
  function summary(r) {
    const list = make("dl");
    for (const [label,value] of [["Visit",services[r.service].name],["Date",fmt(r.date,{day:"numeric",month:"long",year:"numeric"})],["Time",clock(r.time)+" PKT"],["Duration",services[r.service].minutes+" minutes"]]) {
      const row = make("div"); row.append(make("dt",label),make("dd",value)); list.append(row);
    }
    return list;
  }
  function failure(message) {
    const p = make("p",message,"feedback"); p.setAttribute("role","alert");
    openDialog("Please try again.",[p,button("Back to scheduler",()=>{dialog.close();view(false);},"underline")]);
  }
  async function mutate(operation) {
    const run = () => {
      saved = read();
      const outcome = operation();
      if (!outcome) return;
      try { localStorage.setItem(storeKey,JSON.stringify(outcome.records)); }
      catch { failure("Browser storage is unavailable. Allow local storage to save changes to demo appointments."); return; }
      saved = outcome.records; outcome.done();
    };
    if (navigator.locks) await navigator.locks.request(storeKey,run); else run();
  }
  function downloadCalendar(r) {
    const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
    const start = startAt(r.date,r.time);
    const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Fernwell//Demo Clinic//EN","BEGIN:VEVENT",
      "UID:"+r.id+"@fernwell.example","DTSTAMP:"+stamp(Date.now()),"DTSTART:"+stamp(start),
      "DTEND:"+stamp(start+services[r.service].minutes*60000),"SUMMARY:Demo - "+services[r.service].name,
      "DESCRIPTION:Browser demo appointment at fictional Fernwell Family Clinic.","END:VEVENT","END:VCALENDAR",""];
    const link = make("a"); link.download="fernwell-demo-"+r.date+".ics";
    link.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}));
    document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function save(r, replacement) {
    return mutate(()=>{
      if (replacement && !saved.some((item)=>item.id===replacement)) { failure("That appointment has already been removed."); reset(); return; }
      if (!possible(r.date,r.service,replacement).includes(r.time)) {
        time=null; failure("This time is no longer available. Choose another time."); return;
      }
      return { records:[...saved.filter((item)=>item.id!==replacement),r], done:()=>{
        reset(); view(true);
        const actions=make("div",undefined,"actions");
        actions.append(button("Add to calendar",()=>downloadCalendar(r),"button"),button("View appointments",()=>{dialog.close();$("manage-view").focus();},"underline"));
        openDialog(replacement?"Appointment updated.":"Demo visit saved.",[summary(r),actions]);
      }};
    });
  }
  $("review").onclick = () => {
    if (time === null) return;
    const replacement = editing;
    const r = {id:editing || (crypto.randomUUID?.() ?? ("visit-"+Date.now())),date,service,time};
    const actions = make("div",undefined,"actions");
    actions.append(button(replacement?"Save changes":"Save demo appointment",()=>save(r,replacement),"button"),button("Back",()=>dialog.close(),"underline"));
    openDialog("Review your visit.",[summary(r),make("p","This practice booking stays on this device. No appointment is sent to a clinic.","zone"),actions]);
  };
  function reschedule(r) {
    editing=r.id; service=r.service; $("service").value=service; date=r.date; time=r.time; month=date.slice(0,7);
    if (!possible(date).length) { date=firstOpen(); month=date.slice(0,7); time=null; }
    view(false); $("service").focus();
  }
  function cancel(r) {
    const actions=make("div",undefined,"actions");
    actions.append(button("Cancel appointment",()=>mutate(()=>({records:saved.filter((item)=>item.id!==r.id),done:()=>{
      dialog.close();reset();view(true);$("manage-view").focus();
    }})),"button"),button("Keep appointment",()=>dialog.close(),"underline"));
    openDialog("Cancel this visit?",[summary(r),actions]);
  }
  function drawSaved() {
    const list=$("saved-list"); list.replaceChildren();
    if (!saved.length) { list.append(make("p","You have no saved appointments.","empty"),button("Choose an appointment",()=>view(false),"button")); return; }
    for (const r of [...saved].sort((a,b)=>startAt(a.date,a.time)-startAt(b.date,b.time))) {
      const row=make("div",undefined,"saved-row"), info=make("div"), actions=make("div",undefined,"actions");
      info.append(make("strong",services[r.service].name),make("p",fullDate(r.date)+" · "+clock(r.time)+" PKT"));
      actions.append(button("Calendar file",()=>downloadCalendar(r),"underline"),button("Reschedule",()=>reschedule(r),"underline"),button("Cancel",()=>cancel(r),"underline"));
      row.append(info,actions);list.append(row);
    }
  }
  window.addEventListener("storage",(e)=>{if(e.key===storeKey||e.key===null)view(managed);});
  redraw();
}
