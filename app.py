
from flask import Flask, render_template, request
from deep_translator import GoogleTranslator
from collections import OrderedDict
import time
import threading

app = Flask(__name__)

# ==============================
# CONFIGURATION
# ==============================

MAX_CACHE_SIZE = 500
MIN_REQUEST_INTERVAL = 2  # seconds between requests from same user
RATE_LIMIT_COOLDOWN = 90  # seconds when Google blocks requests
MAX_RETRIES = 2

# ==============================
# CACHE
# ==============================

translation_cache = OrderedDict()

cache_lock = threading.Lock()

# ==============================
# REQUEST PROTECTION
# ==============================

last_request_time = {}

request_lock = threading.Lock()

# Google rate-limit cooldown
google_cooldown_until = 0

cooldown_lock = threading.Lock()


# ==============================
# CACHE FUNCTIONS
# ==============================

def get_cached_translation(cache_key):

    with cache_lock:

        if cache_key in translation_cache:

            translation_cache.move_to_end(cache_key)

            return translation_cache[cache_key]

    return None


def save_cached_translation(cache_key, translated_text):

    with cache_lock:

        translation_cache[cache_key] = translated_text

        translation_cache.move_to_end(cache_key)

        # Remove oldest entries when cache becomes too large
        while len(translation_cache) > MAX_CACHE_SIZE:

            translation_cache.popitem(last=False)


# ==============================
# REQUEST RATE LIMITING
# ==============================

def is_request_too_fast(client_id):

    current_time = time.time()

    with request_lock:

        previous_time = last_request_time.get(client_id, 0)

        if current_time - previous_time < MIN_REQUEST_INTERVAL:

            return True

        last_request_time[client_id] = current_time

        return False


# ==============================
# GOOGLE COOLDOWN
# ==============================

def is_google_in_cooldown():

    with cooldown_lock:

        return time.time() < google_cooldown_until


def activate_google_cooldown():

    global google_cooldown_until

    with cooldown_lock:

        google_cooldown_until = time.time() + RATE_LIMIT_COOLDOWN


# ==============================
# TRANSLATION FUNCTION
# ==============================

def translate_text(text, source_lang, target_lang):

    cache_key = (text, source_lang, target_lang)

    # Check cache first
    cached_result = get_cached_translation(cache_key)

    if cached_result is not None:

        return cached_result, None

    # Stop sending requests if Google recently rate-limited us
    if is_google_in_cooldown():

        return None, (
            "Translation service is temporarily busy. "
            "Please wait a little before trying again."
        )

    # Retry temporary errors
    for attempt in range(MAX_RETRIES + 1):

        try:

            translator = GoogleTranslator(
                source=source_lang,
                target=target_lang
            )

            result = translator.translate(text)

            if result:

                save_cached_translation(cache_key, result)

                return result, None

            return None, "No translation was returned. Please try again."

        except Exception as error:

            error_message = str(error).lower()

            # Detect Google rate limiting
            if (
                "too many requests" in error_message
                or "429" in error_message
                or "rate limit" in error_message
            ):

                activate_google_cooldown()

                return None, (
                    "Google Translate is temporarily limiting requests. "
                    "Please wait approximately 90 seconds before trying again."
                )

            # Retry temporary errors
            if attempt < MAX_RETRIES:

                time.sleep(2 * (attempt + 1))

            else:

                return None, (
                    "Translation failed temporarily. "
                    "Please check your internet connection and try again."
                )

    return None, "Translation could not be completed."


# ==============================
# MAIN ROUTE
# ==============================

@app.route("/", methods=["GET", "POST"])
def index():

    translated_text = ""
    input_text = ""

    source_lang = "auto"
    target_lang = "hi"

    error_message = ""

    if request.method == "POST":

        input_text = request.form.get("text", "").strip()

        source_lang = request.form.get("source_lang", "auto")

        target_lang = request.form.get("target_lang", "hi")

        # Prevent empty requests
        if not input_text:

            error_message = "Please enter text to translate."

        # Prevent extremely large inputs
        elif len(input_text) > 5000:

            error_message = (
                "Text is too long. Please enter fewer than 5000 characters."
            )

        else:

            # Identify user
            client_id = request.remote_addr or "unknown"

            # Check request speed
            if is_request_too_fast(client_id):

                error_message = (
                    "Please wait a few seconds before making another request."
                )

            else:

                translated_text, error_message = translate_text(
                    input_text,
                    source_lang,
                    target_lang
                )

    return render_template(
        "index.html",
        translated_text=translated_text or "",
        input_text=input_text,
        source_lang=source_lang,
        target_lang=target_lang,
        error_message=error_message
    )


# ==============================
# RUN APPLICATION
# ==============================

if __name__ == "__main__":

    app.run(debug=False)
