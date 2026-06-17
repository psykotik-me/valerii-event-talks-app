# BigQuery Release Notes Viewer Architecture

This document provides a detailed breakdown of the **BigQuery Release Notes Viewer** project structure, components, and communication flows.

---

## 1. Main Features

- **Live Aggregation:** Fetches and aggregates official Google Cloud Platform release logs in real-time, filtering out updates unrelated to BigQuery.
- **CORS Bypass Proxy:** Performs XML feed fetching on the backend server to circumvent cross-origin resource sharing (CORS) browser restrictions.
- **Section Parsing & Cleaning:** Uses HTML tag traversing to extract only content nested under BigQuery headings from the multi-product GCP feed.
- **Intelligent Caching:** Implements an in-memory cache on the Flask server with a 10-minute expiry time to keep responses fast and prevent rate-limiting or network bottlenecks.
- **Offline/Error Fallback:** Automatically switches to cached static updates if the GCP feed goes offline or returns an error.
- **Interactive Feed UI:** Renders cards with publication dates, formatted descriptions, links to official documentation, and selection states.
- **Social Sharing Integration:** Supports selecting one or multiple updates and composing a pre-formatted Twitter/X share intent.

---

## 2. Server-Side Breakdown (`app.py`)

The backend is built in **Python** using **Flask**. Its primary responsibility is acting as an API proxy and data parser.

```mermaid
graph TD
    A[Flask Server App] --> B[Route /]
    A --> C[Route /api/release-notes]
    C --> D{Is Cache Valid?}
    D -- Yes --> E[Return Cached JSON]
    D -- No --> F[Fetch XML from Google docs.cloud.google.com]
    F --> G[Parse Feed via Feedparser]
    G --> H[Extract BigQuery H2 Sections via BeautifulSoup]
    H --> I[Format list and Update Cache]
    I --> E
```

### Components
- **`app = Flask(__name__)`**: Registers routes and configures static asset hosting.
- **`FEED_URL`**: Target RSS feed (`https://docs.cloud.google.com/feeds/gcp-release-notes.xml`).
- **`extract_product_section()`**: A scraping function that utilizes `BeautifulSoup` to scan through the document's XML tags, locates the header matching `BigQuery` (or sub-elements), and collects all subsequent block-level text tags (e.g. `p`, `li`, `pre`) until it encounters another top-level product header (e.g., `Cloud Storage`).
- **Caching Mechanism**: Stores the parsed results in a dictionary (`feed_cache`) along with a timestamp to control cache invalidation.

---

## 3. Client-Side Breakdown (`static/` & `templates/`)

The client side is a lightweight, responsive Single Page Application (SPA) driven by vanilla HTML, CSS, and JS.

- **[templates/index.html](file:///C:/Users/user/.gemini/agy-cli-projects/bigquery-release-notes/templates/index.html)**:
  - Defines the core layout structure.
  - Declares mounting points (`#notes` container for cards, `#status` for logs, `#refresh-btn` controls).
- **[static/style.css](file:///C:/Users/user/.gemini/agy-cli-projects/bigquery-release-notes/static/style.css)**:
  - Defines typography, colors, layout sizing, and spacing variables.
  - Standardizes the appearance of cards, hover states, checked classes (`.card.selected`), and animations for the loading spinner.
- **[static/script.js](file:///C:/Users/user/.gemini/agy-cli-projects/bigquery-release-notes/static/script.js)**:
  - Orchestrates DOM event listeners, handles browser state (`releaseNotes` array and `selectedNoteIds` Set).
  - Dynamically builds HTML elements and appends them to the DOM.
  - Connects card actions to clipboard/navigation sharing intents.

---

## 4. Request-Response Sequence Flow

Here is how a typical user interaction flows through the application:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as Web Browser
    participant Flask as Flask Server (app.py)
    participant Google as Google Cloud Feed

    User->>Browser: Open http://127.0.0.1:5000/
    Browser->>Flask: GET /
    Flask-->>Browser: index.html (UI structure)
    
    Note over Browser: Browser parses HTML and loads static files
    Browser->>Flask: GET /static/style.css
    Browser->>Flask: GET /static/script.js
    Flask-->>Browser: style.css & script.js
    
    Note over Browser: script.js runs, triggers DOMContentLoaded
    Browser->>Flask: GET /api/release-notes
    
    alt Cache is valid (< 10 mins old)
        Note over Flask: Retrieve data from feed_cache
    else Cache is expired or empty
        Flask->>Google: GET /feeds/gcp-release-notes.xml
        Google-->>Flask: RSS XML Document
        Flask->>Flask: Parse & Filter sections via BeautifulSoup
        Flask->>Flask: Populate feed_cache
    end
    
    Flask-->>Browser: JSON Data (Array of BigQuery entries)
    
    Note over Browser: script.js iterates entries, generates cards
    Browser-->>User: Rendered Release Notes Feed
```

---

## 5. Sample API Response Data

When the browser requests `/api/release-notes`, the Flask backend responds with a JSON payload in this format:

```json
{
  "count": 1,
  "feed_title": "BigQuery Release Notes",
  "entries": [
    {
      "id": "tag:google.com,2026:gcp-release-note-12345",
      "title": "BigQuery Table Clones General Availability",
      "link": "https://cloud.google.com/bigquery/docs/release-notes#June_15_2026",
      "updated": "2026-06-15T00:00:00Z",
      "summary": "BigQuery table clones are now generally available (GA). A table clone is a lightweight, writeable copy of another table..."
    }
  ]
}
```
