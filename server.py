from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import requests

app = Flask(__name__, static_folder='.', static_url_path='/')
CORS(app)

def generate_reply(user_message):
    url = "http://localhost:11434/api/generate"
    payload = {
    "model": "gemma:7b",
    "prompt": user_message,
    "stream": False
}

    try:
        res = requests.post(url, json=payload)
        data = res.json()
        return data.get("response", "No response from model.")
    except Exception as e:
        return f"Error connecting to AI model: {e}"

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json() or {}
    user_message = data.get("message", "")
    reply = generate_reply(user_message)
    return jsonify({"reply": reply})

@app.route("/", defaults={"path": "index.html"})
@app.route("/<path:path>")
def static_proxy(path):
    return send_from_directory('.', path)

if __name__ == "__main__":
    app.run(port=5000, debug=True)
