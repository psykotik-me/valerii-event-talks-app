const refreshBtn = document.getElementById("refresh-btn");
const tweetBtn = document.getElementById("tweet-btn");
const spinner = document.getElementById("spinner");
const refreshLabel = document.getElementById("refresh-label");
const notesEl = document.getElementById("notes");
const statusEl = document.getElementById("status");

let selectedEntry = null;

function setLoading(isLoading) {
    if (isLoading) {
        spinner.classList.remove("hidden");
        refreshLabel.textContent = "Refreshing...";
        refreshBtn.disabled = true;
    } else {
        spinner.classList.add("hidden");
        refreshLabel.textContent = "Refresh";
        refreshBtn.disabled = false;
    }
}

function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
}

async function loadNotes() {
    setLoading(true);
    statusEl.textContent = "";
    selectedEntry = null;
    tweetBtn.disabled = true;
    try {
        const res = await fetch("/api/release-notes");
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || "Request failed");
        }
        renderNotes(data.entries);
        statusEl.textContent = data.count + " updates loaded.";
    } catch (err) {
        notesEl.innerHTML = "";
        statusEl.textContent = "Error: " + err.message;
    } finally {
        setLoading(false);
    }
}

function renderNotes(entries) {
    notesEl.innerHTML = "";
    entries.forEach((entry, idx) => {
        const card = document.createElement("article");
        card.className = "card";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "entry";
        radio.id = "entry-" + idx;
        radio.addEventListener("change", () => {
            selectedEntry = entry;
            tweetBtn.disabled = false;
            document.querySelectorAll(".card").forEach((c) => c.classList.remove("selected"));
            card.classList.add("selected");
        });

        const label = document.createElement("label");
        label.htmlFor = "entry-" + idx;
        label.className = "card-title";
        label.textContent = entry.title;

        const top = document.createElement("div");
        top.className = "card-top";
        top.appendChild(radio);
        top.appendChild(label);

        const meta = document.createElement("p");
        meta.className = "meta";
        meta.textContent = entry.updated;

        const summary = document.createElement("p");
        summary.className = "summary";
        summary.textContent = entry.summary;

        const link = document.createElement("a");
        link.href = entry.link;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "Open in docs";

        const tweet = document.createElement("button");
        tweet.className = "tweet-single";
        tweet.textContent = "Tweet this";
        tweet.addEventListener("click", () => tweetEntry(entry));

        const actions = document.createElement("div");
        actions.className = "actions";
        actions.appendChild(link);
        actions.appendChild(tweet);

        card.appendChild(top);
        card.appendChild(meta);
        card.appendChild(summary);
        card.appendChild(actions);

        notesEl.appendChild(card);
    });
}

function tweetEntry(entry) {
    const intent =
        "https://twitter.com/intent/tweet?text=" +
        encodeURIComponent("BigQuery release notes — " + entry.title) +
        "&url=" +
        encodeURIComponent(entry.link);
    window.open(intent, "_blank", "noopener,width=600,height=420");
}

refreshBtn.addEventListener("click", loadNotes);
tweetBtn.addEventListener("click", () => {
    if (selectedEntry) tweetEntry(selectedEntry);
});

// Load once on page open.
loadNotes();