# BigQuery Release Notes Viewer

A minimal, high-performance web application to view and filter Google Cloud BigQuery release notes.

## Directory Structure

```text
bigquery-release-notes/
├── index.html     # Main HTML structure
├── styles.css     # Premium, responsive vanilla CSS styling
├── app.js         # Frontend JavaScript application logic
└── README.md      # Project documentation (this file)
```

## Getting Started

To run the application locally, you can serve the files using any simple HTTP server. For example:

### Using Python
```bash
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your browser.

### Using Node.js (npx)
```bash
npx serve .
```
Then navigate to `http://localhost:3000` or the URL provided in the console.

## Features to Implement
- Fetching release notes from Google Cloud RSS Feed or JSON source.
- Searching and filtering by product, category, and date.
- Storing bookmarked/starred release notes locally.
- Light and Dark mode toggles.
