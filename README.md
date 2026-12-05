# Fernwell Family Clinic

A single-page static clinic website. Open `index.html` for a local preview. The site includes all assets and works under a GitHub Pages repository path.

## Appointment scheduling

The default demo supports selecting a service, date, and time, saving a visit, downloading a calendar event, rescheduling, and cancelling. It uses Pakistan Standard Time, opens Monday through Saturday from 09:00 to 17:00, and allows a lunch break from 13:00 to 14:00. Demo visits are stored in the visitor’s browser and contain only the service, date, time, and a random ID. Demo availability is local to each browser.

For real appointments, enter the HTTPS booking page supplied by your practice’s existing scheduling provider in `clinic-config.js`. This switches the appointment section to the provider portal. That provider manages shared availability, patient details, and confirmations. Update the clinic name, imagery, hours, service descriptions, and fictional clinic footer in `index.html` for the practice before launch.

## GitHub Pages

1. Extract the ZIP and upload its contents to a GitHub repository. Place `index.html` at the repository root alongside `assets`, both scripts, the stylesheet, and `.nojekyll`.
2. In the repository’s **Settings → Pages**, choose **Deploy from a branch**. Select the branch you uploaded to, usually **main**, then **/(root)**, and save.
3. When deployment finishes, open **Visit site**. No install or build command is required.

[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

The consultation image was generated for this fictional clinic. The Cormorant Garamond italic font is distributed under the [SIL Open Font License](assets/FONT-LICENSE.txt).
