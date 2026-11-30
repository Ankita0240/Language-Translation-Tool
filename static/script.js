
const HISTORY_KEY = "translationHistory";

// ==========================
// Get History
// ==========================

function getHistory() {
    try {
        const history = JSON.parse(localStorage.getItem(HISTORY_KEY));
        return Array.isArray(history) ? history : [];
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

    if (!text || !text.trim()) return true;

    const value = text.trim().toLowerCase();

    const errorMessages = [
        "translation is temporarily unavailable",
        "translation service is temporarily unavailable",
        "please try again",
        "error 500",
        "server error",
        "internal server error",
        "service unavailable",
        "failed to translate",
        "translation failed",
        "too many requests",
        "rate limit",
        "temporarily busy",
        "temporarily limiting requests",
        "check your internet connection",
        "no translation was returned",
        "translation could not be completed",
        "google translate is temporarily limiting"
    ];

    return errorMessages.some(message => value.includes(message));
}

// ==========================
// Add Translation
// ==========================

function addHistory(original, translated, source, target) {

    if (!original || !translated) return;

    // Never save failed translations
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

    return String(text ?? "")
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

    // Remove old failed translations from saved history
    const validHistory = history.filter(item =>
        item &&
        item.original &&
        item.translated &&
        !isFailedTranslation(item.translated)
    );

    // Update storage if invalid entries were removed
    if (validHistory.length !== history.length) {
        saveHistory(validHistory);
    }

    historyList.innerHTML = "";

    if (validHistory.length === 0) {

        historyList.innerHTML =
            `<p class="no-history">No translation history yet.</p>`;

        return;
    }

    validHistory.forEach((item, index) => {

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

    // Remove invalid/error entries before deletion
    history = history.filter(item =>
        item &&
        item.original &&
        item.translated &&
        !isFailedTranslation(item.translated)
    );

    if (index >= 0 && index < history.length) {
        history.splice(index, 1);
    }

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

    const textarea = document.querySelector("textarea");

    if (textarea) {
        textarea.value = "";
    }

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

    const output = document.querySelector(".output");

    if (output) {
        output.style.display = "none";
    }

    const errorMessage = document.querySelector(".error-message");

    if (errorMessage) {
        errorMessage.style.display = "none";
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

        // Save only valid translations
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
