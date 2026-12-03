cat > backend/wsgi.py <<'EOF'
import os
from pathlib import Path

from flask import send_from_directory, jsonify
from backend.app import create_app
from backend.extensions import db

if not os.environ.get("SECRET_KEY") or (
    os.environ.get("SECRET_KEY") == "proofpoint-dev-secret-key"
):
    raise RuntimeError("Set a secure SECRET_KEY before deployment.")

app = create_app()

DIST_DIR = (
    Path(__file__).resolve().parent.parent
    / "frontend"
    / "dist"
)

with app.app_context():
    db.create_all()


@app.route("/")
@app.route("/<path:path>")
def serve_frontend(path=""):
    if path == "api" or path.startswith("api/"):
        return jsonify({"error": "Not found"}), 404

    if path and (DIST_DIR / path).is_file():
        return send_from_directory(DIST_DIR, path)

    return send_from_directory(DIST_DIR, "index.html")
EOF