import os
import sys
import logging

# 確保本檔所在目錄在 import 路徑上 (環境可能啟用 PYTHONSAFEPATH)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, jsonify, render_template, request
from flask_socketio import SocketIO
from dotenv import load_dotenv
from openai import OpenAI

from providers import OpenAITranslator

# Load Env with override
load_dotenv(override=True)
# Load OpenAI API key from environment or .env
API_KEY = os.getenv("OPENAI_API_KEY")
if API_KEY:
    print(f"OpenAI API Key loaded (starts with): {API_KEY[:6]}...")
else:
    print("OpenAI API Key NOT found! (set OPENAI_API_KEY)")

openai_client = OpenAI(api_key=API_KEY) if API_KEY else None
translator = OpenAITranslator(openai_client)

# App Setup
app = Flask(__name__)
app.config['SECRET_KEY'] = 'openai_secret!'
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# OpenAI model can be overridden in .env with OPENAI_MODEL.
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")


@app.route("/")
def index():
    return render_template("index.html", model=OPENAI_MODEL)


@app.route("/api/status")
def status():
    return jsonify({
        "status": "running",
        "service": "OpenAI Flask app",
        "model": OPENAI_MODEL,
        "api_key_loaded": bool(API_KEY),
    })


@app.route("/api/health")
def health():
    return jsonify({"ok": True})


@app.route("/api/translate", methods=["POST"])
def translate():
    payload = request.get_json(silent=True) or {}
    text = str(payload.get("text", "")).strip()
    target_language = str(payload.get("target_language", "繁體中文")).strip()

    if not text:
        return jsonify({"ok": False, "error": "text is required"}), 400
    if not openai_client:
        return jsonify({"ok": False, "error": "OPENAI_API_KEY is not set"}), 500

    try:
        translated_text = translator.translate(
            text=text,
            target_language=target_language,
            model=OPENAI_MODEL,
        )
        return jsonify({"ok": True, "translation": translated_text})
    except Exception as exc:
        logger.exception("Translation request failed")
        return jsonify({
            "ok": False,
            "error": "翻譯服務暫時無法回應，請檢查 Render 的 OPENAI_API_KEY 或稍後再試。",
            "detail": str(exc),
        }), 502


if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "5001"))
    print(f"Running on http://{host}:{port}")
    socketio.run(
        app,
        host=host,
        port=port,
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
        use_reloader=False,
        allow_unsafe_werkzeug=True,
    )
