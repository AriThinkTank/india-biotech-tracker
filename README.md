# India Biotech Tracker

An interactive, multi-chapter website on India's biotechnology sector: Union and state policy, industry and places, a project tracker, regulation, money, and a Pathways Lab for exploring the road to 2047.

## Put the site on GitHub Pages (once)

1. Create a new public repository on GitHub, for example `india-biotech-tracker`.
2. Upload everything in this folder (keep the `assets` and `data` folders and the `.nojekyll` file).
3. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/india-biotech-tracker/`.

The site works straight away using the copy of the data in `/data`.

## Connect the Google Sheet (once)

1. Upload `data/India_Biotech_Tracker_Data.xlsx` to Google Drive.
2. Open it and choose **File → Save as Google Sheets**. Use the new Google Sheet from now on.
3. Click **Share**, set **General access** to **Anyone with the link**, role **Viewer**.
4. Copy the long ID from the sheet's address: `https://docs.google.com/spreadsheets/d/THIS_PART/edit`.
5. In GitHub, open `config.js`, click the pencil icon, paste the ID between the quotes after `sheetId:`, and commit.

From then on, every visitor's browser reads the sheet when the page loads. The pill at the top of the page says "Live data sheet" when it is working. If the sheet cannot be reached, the site falls back to the stored copy, so it never breaks.

## Updating the data

Edit the Google Sheet directly, or, when you receive an updated workbook:

1. Open the Google Sheet and choose **File → Import → Upload**, pick the new `.xlsx`.
2. Choose **Replace spreadsheet** and click **Import data**.

This keeps the same sheet ID, so nothing else needs to change. No code deploy is needed. Optionally, also replace the CSV files in `/data` on GitHub now and then, so the stored fallback copy stays recent.

Each time you update the data, change the date in the `about_data` tab (cell A2) to the date up to which the data have been checked. The site shows it at the top of every page as "Data updated to", and counts project delays up to that date. You can also note who updated it (B2) and what changed (C2).

Rules for the sheet: keep tab names and column headers exactly as they are; write dates as `YYYY-MM-DD` in plain-text cells; write numbers without commas or units; give every row a source link.

## Files

- `index.html` — the page and its text
- `config.js` — the Google Sheet ID
- `assets/style.css` — design
- `assets/app.js` — data loading, tabs and chart helpers
- `assets/views.js` — chapters 1 to 7 and 10
- `assets/lab.js`, `assets/model.js` — the Pathways Lab model and the formula builder
- `data/*.csv` — stored copy of every dataset; `data/india_states.geojson` — state boundaries (from DataMeet, following the official map of India)
