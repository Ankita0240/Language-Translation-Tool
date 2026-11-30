
const HISTORY_KEY = "translationHistory";

// ==========================
// Get History
// ==========================

function getHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch (error) {
        return [];
    }
}

// ==========================
// Save History
// ==========================

function saveHistory(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

// ==========================
// Check Failed Translation
// ==========================

function isFailedTranslation(text) {

    if (!text) return true;

    const value = text.trim().toLowerCase();

    const errorMessages = [
        "translation is temporarily unavailable",
        "translation service is temporarily unavailable",
        "please try again",
        "error 500",
        "server error",
        "internal server error",
        "service unavailable",
        "failed to translate"
    ];

    return errorMessages.some(message => value.includes(message));
}

// ==========================
// Add Translation
// ==========================

function addHistory(original, translated, source, target) {

    if (!original || !translated) return;

    // Never save error messages
    if (isFailedTranslation(translated)) return;

    let history = getHistory();

    // Prevent duplicate entries
    const exists = history.some(item =>
        item.original === original &&
        item.translated === translated &&
        item.source === source &&
        item.target === target
    );

    if (exists) return;

    history.unshift({
        original,
        translated,
        source,
        target,
        time: new Date().toLocaleString()
    });

    saveHistory(history);

    loadHistory();
}

// ==========================
// Escape HTML
// ==========================

function escapeHTML(text) {

    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// ==========================
// Load History
// ==========================

function loadHistory() {

    const historyList = document.getElementById("historyList");

    if (!historyList) return;

    const history = getHistory();

    historyList.innerHTML = "";

    if (history.length === 0) {

        historyList.innerHTML =
            `<p class="no-history">No translation history yet.</p>`;

        return;
    }

    history.forEach((item, index) => {

        // Remove any previously stored error entries
        if (isFailedTranslation(item.translated)) return;

        historyList.innerHTML += `

        <div class="history-card">

            <div class="history-top">

                <h3>${escapeHTML(item.source)} ➜ ${escapeHTML(item.target)}</h3>

                <button
                    class="delete-btn"
                    onclick="deleteHistory(${index})">

                    Delete

                </button>

            </div>

            <p class="history-time">
                ${escapeHTML(item.time || "")}
            </p>

            <div class="history-item">

                <strong>Original</strong>

                <p>${escapeHTML(item.original)}</p>

            </div>

            <div class="history-item">

                <strong>Translated</strong>

                <p>${escapeHTML(item.translated)}</p>

            </div>

        </div>

        `;

    });

}

// ==========================
// Delete One History
// ==========================

function deleteHistory(index) {

    let history = getHistory();

    history.splice(index, 1);

    saveHistory(history);

    loadHistory();
}

// ==========================
// Clear History
// ==========================

function clearHistory() {

    if (confirm("Delete all translation history?")) {

        localStorage.removeItem(HISTORY_KEY);

        loadHistory();
    }
}

// ==========================
// Clear Translator
// ==========================

function clearForm() {

    // Clear text
    const textarea = document.querySelector("textarea");

    if (textarea) {
        textarea.value = "";
    }

    // Reset dropdowns
    const sourceSelect = document.querySelector(
        "select[name='source_lang']"
    );

    const targetSelect = document.querySelector(
        "select[name='target_lang']"
    );

    if (sourceSelect) {
        sourceSelect.selectedIndex = 0;
    }

    if (targetSelect) {
        targetSelect.selectedIndex = 0;
    }

    // Hide translated output
    const output = document.querySelector(".output");

    if (output) {
        output.style.display = "none";
    }
}

// ==========================
// Initialize
// ==========================

document.addEventListener("DOMContentLoaded", () => {

    loadHistory();

    const original = document.querySelector(".original-text");

    const translated = document.querySelector(".translated-text");

    if (original && translated) {

        const sourceSelect = document.querySelector(
            "select[name='source_lang']"
        );

        const targetSelect = document.querySelector(
            "select[name='target_lang']"
        );

        const source = sourceSelect
            ? sourceSelect.selectedOptions[0].text
            : "Unknown";

        const target = targetSelect
            ? targetSelect.selectedOptions[0].text
            : "Unknown";

        const originalText = original.innerText.trim();

        const translatedText = translated.innerText.trim();

        // Save only successful translations
        if (!isFailedTranslation(translatedText)) {

            addHistory(
                originalText,
                translatedText,
                source,
                target
            );
        }
    }

});

// ==========================
// Global Functions
// ==========================

window.deleteHistory = deleteHistory;
window.clearHistory = clearHistory;
window.clearForm = clearForm;
