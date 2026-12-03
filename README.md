# Expense Tracker

A simple, responsive expense tracker built with plain HTML, CSS and JavaScript. No frameworks, no build step, no server.

## Features

- Add income and expenses with amount, category, date and an optional note
- Balance, income and expense totals for the selected month (or all time)
- Spending breakdown by category
- Filter by month, type, or search text
- Delete a transaction with Undo
- Export the current view as a CSV file
- Data is saved in your browser (`localStorage`) and never leaves your device
- Works on phones and desktops, follows your light or dark system theme

## Project structure

```
website/
├── index.html
├── style.css
├── script.js
└── README.md
```

No image or icon files are needed. The favicon is embedded in `index.html`. The only external resource is the Manrope font from Google Fonts; the page falls back to system fonts if it is unavailable.

## Run locally

Open `index.html` in any modern browser.

## Host on GitHub Pages

1. Create a new repository on GitHub (for example `expense-tracker`).
2. Upload `index.html`, `style.css`, `script.js` and `README.md` to the root of the repository. Use **Add file → Upload files**, then **Commit changes**.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Choose the `main` branch and the `/ (root)` folder, then click **Save**.
6. Wait a minute or two. Your site will be live at `https://<your-username>.github.io/<repository-name>/`.

## Notes

- Transactions are stored per browser and per site address. Clearing site data or using another browser starts fresh. Use **Export CSV** to keep a copy.
- Amounts are shown in Indian rupees (₹). To change the currency, edit the `Intl.NumberFormat` line at the top of `script.js`.
