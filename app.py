
from flask import Flask, render_template, request
from deep_translator import GoogleTranslator
import time

app = Flask(__name__)

# Cache only successful translations
translation_cache = {}

@app.route("/", methods=["GET", "POST"])
def index():

    translated_text = ""
    input_text = ""
    source_lang = "auto"
    target_lang = "hi"

    if request.method == "POST":

        input_text = request.form.get("text", "").strip()
        source_lang = request.form.get("source_lang", "auto")
        target_lang = request.form.get("target_lang", "hi")

        if input_text:

            cache_key = (input_text, source_lang, target_lang)

            # Check successful translations first
            if cache_key in translation_cache:
                translated_text = translation_cache[cache_key]

            else:
                # Retry temporarily failed requests
                for attempt in range(3):
                    try:
                        translated_text = GoogleTranslator(
                            source=source_lang,
                            target=target_lang
                        ).translate(input_text)

                        # Save only valid translations
                        if translated_text:
                            translation_cache[cache_key] = translated_text
                            break

                    except Exception:
                        translated_text = ""

                        # Wait before retrying
                        if attempt < 2:
                            time.sleep(1.5)

                # Show friendly message only if all retries fail
                if not translated_text:
                    translated_text = (
                        "Translation is temporarily unavailable. "
                        "Please try again in a few moments."
                    )

    return render_template(
        "index.html",
        translated_text=translated_text,
        input_text=input_text,
        source_lang=source_lang,
        target_lang=target_lang
    )

if __name__ == "__main__":
    app.run(debug=True)
