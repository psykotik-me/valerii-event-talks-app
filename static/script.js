document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const spinner = document.getElementById('spinner');
    const refreshLabel = document.getElementById('refresh-label');
    const tweetBtn = document.getElementById('tweet-btn');
    const statusText = document.getElementById('status');
    const notesContainer = document.getElementById('notes');

    // App State
    let releaseNotes = [];
    const selectedNoteIds = new Set();

    // ==========================================================================
    // Fetch & Load Release Notes
    // ==========================================================================
    async function loadNotes() {
        showLoading(true);
        statusText.textContent = "Fetching release notes...";
        notesContainer.innerHTML = '';
        selectedNoteIds.clear();
        updateTweetButtonState();

        try {
            const response = await fetch('/api/release-notes');
            if (!response.ok) {
                throw new Error(`Server returned status ${response.status}`);
            }
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }

            releaseNotes = data.entries || [];
            renderNotes(releaseNotes);
            statusText.textContent = `Successfully loaded ${releaseNotes.length} BigQuery updates.`;
        } catch (error) {
            console.error("Error loading release notes:", error);
            statusText.textContent = `Error: ${error.message}. Please try refreshing again.`;
            notesContainer.innerHTML = `
                <div style="padding: 20px; text-align: center; color: #d93025; font-weight: 500;">
                    Failed to load release notes. Server returned an error.
                </div>
            `;
        } finally {
            showLoading(false);
        }
    }

    function showLoading(isLoading) {
        if (isLoading) {
            spinner.classList.remove('hidden');
            refreshBtn.disabled = true;
            refreshLabel.textContent = "Loading...";
        } else {
            spinner.classList.add('hidden');
            refreshBtn.disabled = false;
            refreshLabel.textContent = "Refresh";
        }
    }

    // ==========================================================================
    // Render Cards
    // ==========================================================================
    function renderNotes(notes) {
        if (notes.length === 0) {
            notesContainer.innerHTML = `
                <div style="padding: 40px 20px; text-align: center; color: var(--muted);">
                    No BigQuery release notes found in the recent feed.
                </div>
            `;
            return;
        }

        notes.forEach(note => {
            const card = document.createElement('div');
            card.className = 'card';
            card.setAttribute('data-id', note.id);

            // Format updated date (usually an ISO/feed date string)
            let displayDate = note.updated;
            try {
                const dateObj = new Date(note.updated);
                if (!isNaN(dateObj)) {
                    displayDate = dateObj.toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    });
                }
            } catch (e) {
                console.error("Date format error:", e);
            }

            card.innerHTML = `
                <div class="card-top">
                    <input type="checkbox" class="select-checkbox" id="check-${note.id}" />
                    <div class="card-title">${escapeHtml(note.title)}</div>
                </div>
                <div class="meta">${escapeHtml(displayDate)}</div>
                <div class="summary">${escapeHtml(note.summary)}</div>
                <div class="actions">
                    <a href="${note.link}" target="_blank">View Official Source</a>
                    <button class="tweet-single">Tweet Update</button>
                </div>
            `;

            // Setup card-specific event listeners
            const checkbox = card.querySelector('.select-checkbox');
            const title = card.querySelector('.card-title');
            const tweetSingleBtn = card.querySelector('.tweet-single');

            // Checkbox change handler
            checkbox.addEventListener('change', (e) => {
                toggleSelection(note.id, e.target.checked, card);
            });

            // Title click toggles selection
            title.addEventListener('click', () => {
                checkbox.checked = !checkbox.checked;
                toggleSelection(note.id, checkbox.checked, card);
            });

            // Single tweet handler
            tweetSingleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                tweetSingle(note);
            });

            notesContainer.appendChild(card);
        });
    }

    // ==========================================================================
    // Selection Handling & Tweeting
    // ==========================================================================
    function toggleSelection(id, isSelected, cardElement) {
        if (isSelected) {
            selectedNoteIds.add(id);
            cardElement.classList.add('selected');
        } else {
            selectedNoteIds.delete(id);
            cardElement.classList.remove('selected');
        }
        updateTweetButtonState();
    }

    function updateTweetButtonState() {
        if (selectedNoteIds.size > 0) {
            tweetBtn.disabled = false;
            tweetBtn.textContent = `Tweet selected (${selectedNoteIds.size})`;
        } else {
            tweetBtn.disabled = true;
            tweetBtn.textContent = 'Tweet selected';
        }
    }

    function tweetSingle(note) {
        const text = `BigQuery Update: ${note.title}`;
        const url = note.link;
        openTwitterIntent(text, url);
    }

    function tweetSelected() {
        if (selectedNoteIds.size === 0) return;

        // Gather titles of selected notes
        const selectedNotes = releaseNotes.filter(note => selectedNoteIds.has(note.id));
        const titlesText = selectedNotes.map(n => `• ${n.title}`).join('\n');
        
        const text = `Latest BigQuery Updates:\n${titlesText}`;
        const url = "https://cloud.google.com/bigquery/docs/release-notes";
        
        openTwitterIntent(text, url);
    }

    function openTwitterIntent(text, url) {
        // Limit text size to fit within limits (around 280 chars)
        let tweetText = text;
        const maxTextLen = 280 - url.length - 5; // offset for space/formatting
        if (tweetText.length > maxTextLen) {
            tweetText = tweetText.substring(0, maxTextLen - 3) + "...";
        }

        const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(url)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }

    // Helper to escape HTML tags
    function escapeHtml(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // ==========================================================================
    // Event Listeners
    // ==========================================================================
    refreshBtn.addEventListener('click', loadNotes);
    tweetBtn.addEventListener('click', tweetSelected);

    // Initial Load
    loadNotes();
});
