from flask import Flask, jsonify, render_template
import re
import feedparser
import requests
from bs4 import BeautifulSoup

app = Flask(__name__)

# IMPORTANT: Google does NOT publish a per-product "bigquery-release-notes.xml"
# feed. It publishes ONE unified Google Cloud release notes feed. Each dated
# entry covers many products, with the notes grouped under per-product headings
# (e.g. an <h2>BigQuery</h2> section). We fetch that feed and extract only the
# BigQuery sections from each entry.
FEED_URL = "https://docs.cloud.google.com/feeds/gcp-release-notes.xml"
PRODUCT = "BigQuery"

# Block-level tags whose text we collect inside a product section.
TEXT_TAGS = {"p", "li", "h3", "h4", "h5", "h6", "pre", "blockquote"}
HEADING_RE = re.compile(r"^h[1-6]$")


def extract_product_section(html, product):
    """Return only the text under the BigQuery heading(s) of one entry.

    Returns None if the entry has no BigQuery section, so the caller can
    skip entries that don't actually mention BigQuery.
    """
    soup = BeautifulSoup(html or "", "html.parser")

    target = None
    target_level = None
    for heading in soup.find_all(HEADING_RE):
        if heading.get_text(strip=True).lower().startswith(product.lower()):
            target = heading
            target_level = int(heading.name[1])
            break

    if target is None:
        return None

    parts = []
    for el in [target] + target.find_all_next():
        name = getattr(el, "name", None)
        is_heading = bool(name and HEADING_RE.match(name))

        if el is not target and is_heading and int(name[1]) <= target_level:
            # A same/higher-level heading ends the section, UNLESS it's another
            # BigQuery* sub-section (e.g. "BigQuery ML"), which we keep.
            text = el.get_text(strip=True)
            if not text.lower().startswith(product.lower()):
                break
            parts.append(text)
            continue

        if name in TEXT_TAGS:
            chunk = el.get_text(" ", strip=True)
            if chunk:
                parts.append(chunk)

    return "\n".join(parts).strip() or None


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/release-notes")
def release_notes():
    """Fetch the unified GCP feed and return only BigQuery notes as JSON.

    We proxy the feed through the backend so the browser never hits
    Google directly (avoids CORS issues).
    """
    try:
        resp = requests.get(
            FEED_URL,
            timeout=15,
            headers={"User-Agent": "BigQueryReleaseNotesApp/1.0"},
        )
        resp.raise_for_status()
    except requests.RequestException as exc:
        return jsonify({"error": f"Failed to fetch feed: {exc}"}), 502

    feed = feedparser.parse(resp.content)

    entries = []
    for entry in feed.entries:
        raw_html = ""
        if entry.get("content"):
            raw_html = entry.content[0].get("value", "")
        if not raw_html:
            raw_html = entry.get("summary", "")

        section = extract_product_section(raw_html, PRODUCT)
        if not section:
            continue

        entries.append(
            {
                "id": entry.get("id", entry.get("link", "")),
                "title": entry.get("title", "Untitled update"),
                "link": entry.get(
                    "link",
                    "https://cloud.google.com/bigquery/docs/release-notes",
                ),
                "updated": entry.get("updated", entry.get("published", "")),
                "summary": section,
            }
        )

    return jsonify(
        {
            "feed_title": "BigQuery Release Notes",
            "count": len(entries),
            "entries": entries,
        }
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)