
from flask import Flask, render_template, request
from deep_translator import GoogleTranslator

app = Flask(__name__)

# Store successful translations temporarily in memory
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

            # Create a unique key for every translation request
            cache_key = (input_text, source_lang, target_lang)

            # Check whether the translation already exists
            if cache_key in translation_cache:

                translated_text = translation_cache[cache_key]

            else:

                try:

                    # Translate the text
                    translated_text = GoogleTranslator(
                        source=source_lang,
                        target=target_lang
                    ).translate(input_text)

                    # Save only successful translations
                    if translated_text:
                        translation_cache[cache_key] = translated_text

                except Exception as e:

                    # Print the actual error in Render logs
                    print("TRANSLATION ERROR:", str(e))

                    translated_text = (
                        "Translation service is temporarily unavailable. "
                        "Please try again in a few minutes."
                    )

    return render_template(
        "index.html",
        translated_text=translated_text,
        input_text=input_text,
        source_lang=source_lang,
        target_lang=target_lang
    )


if __name__ == "__main__":
    app.run(debug=False)
