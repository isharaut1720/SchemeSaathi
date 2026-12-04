import os
from pathlib import Path
from werkzeug.utils import secure_filename
from pypdf import PdfReader
from functools import wraps
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
from database import (
    init_db,
    list_schemes,
    add_scheme,
    update_scheme,
    delete_scheme,
    save_document,
    search_documents,
    list_documents,
    create_admin,
    get_admin_by_username,
    update_admin_password
)
from ai_service import answer_question
from eligibility import check_eligibility

load_dotenv()
BASE_DIR = Path(__file__).resolve().parent
app = Flask(__name__)

IS_PRODUCTION = os.getenv("APP_ENV", "development").lower() == "production"

app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "None" if IS_PRODUCTION else "Lax"
app.config["SESSION_COOKIE_SECURE"] = IS_PRODUCTION

if not app.config["SECRET_KEY"]:
    raise RuntimeError("SECRET_KEY is missing. Add it to backend/.env")

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
        }
    },
    supports_credentials=True
)
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024
init_db()

def admin_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        if "admin_id" not in session:
            return jsonify({"error": "Admin login required."}), 401

        return func(*args, **kwargs)

    return wrapper


@app.post("/api/admin/login")
def admin_login():
    data = request.get_json(silent=True) or {}

    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if not username or not password:
        return jsonify({"error": "Username and password are required."}), 400

    admin = get_admin_by_username(username)

    if not admin or not check_password_hash(admin["password_hash"], password):
        return jsonify({"error": "Invalid username or password."}), 401

    session.clear()
    session["admin_id"] = admin["id"]
    session["admin_username"] = admin["username"]

    return jsonify({
        "message": "Login successful.",
        "username": admin["username"]
    })


@app.get("/api/admin/me")
def admin_me():
    if "admin_id" not in session:
        return jsonify({"logged_in": False}), 401

    return jsonify({
        "logged_in": True,
        "username": session.get("admin_username")
    })


@app.post("/api/admin/logout")
def admin_logout():
    session.clear()

    return jsonify({"message": "Logged out successfully."})

@app.post("/api/admin/change-password")
@admin_required
def change_admin_password():
    data = request.get_json(silent=True) or {}

    current_password = str(data.get("current_password", ""))
    new_password = str(data.get("new_password", ""))
    confirm_password = str(data.get("confirm_password", ""))

    if not current_password or not new_password or not confirm_password:
        return jsonify({
            "error": "All password fields are required."
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "error": "New password must contain at least 8 characters."
        }), 400

    if new_password != confirm_password:
        return jsonify({
            "error": "New password and confirmation do not match."
        }), 400

    username = session.get("admin_username")
    admin = get_admin_by_username(username)

    if not admin or not check_password_hash(
        admin["password_hash"], current_password
    ):
        return jsonify({
            "error": "Current password is incorrect."
        }), 401

    if current_password == new_password:
        return jsonify({
            "error": "New password must be different from the current password."
        }), 400

    new_password_hash = generate_password_hash(new_password)

    updated = update_admin_password(username, new_password_hash)

    if not updated:
        return jsonify({
            "error": "Password update failed."
        }), 500

    return jsonify({
        "message": "Admin password updated successfully."
    }), 200

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "app": "Government Scheme Assistant"})

@app.get("/api/schemes")
def schemes():
    return jsonify(list_schemes(request.args.get("q", "")))

@app.post("/api/eligibility")
def eligibility():
    data = request.get_json(silent=True) or {}

    profile = data.get("profile", {})

    if isinstance(profile, str):
        profile = {"interest": profile}

    if not isinstance(profile, dict):
        return jsonify({
            "error": "Please provide a valid user profile."
        }), 400

    if not any(str(value).strip() for value in profile.values() if value):
        return jsonify({
            "error": "Please provide some information about yourself."
        }), 400

    schemes = list_schemes()

    result = check_eligibility(profile, schemes)

    return jsonify(result)

@app.get("/api/documents")
def documents():
    return jsonify(list_documents())

@app.post("/api/upload")
@admin_required
def upload_pdf():
    if "file" not in request.files:
        return jsonify({"error": "No file selected."}), 400

    file = request.files["file"]

    if not file.filename:
        return jsonify({"error": "Please select a PDF file."}), 400

    filename = secure_filename(file.filename)

    if not filename.lower().endswith(".pdf"):
        return jsonify({"error": "Only PDF files are supported."}), 400

    try:
        reader = PdfReader(file)

        extracted_text = "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        ).strip()

        if not extracted_text:
            return jsonify({
                "error": "No readable text found in this PDF."
            }), 400

        save_document(filename, extracted_text)

        return jsonify({
            "message": "PDF uploaded and processed successfully."
        }), 201

    except Exception as error:
        return jsonify({
            "error": f"PDF processing failed: {str(error)}"
        }), 500

@app.post("/api/schemes")
@admin_required
def create_scheme():
    data = request.get_json(silent=True) or {}
    required = ["name", "category", "description", "source_url"]
    missing = [key for key in required if not str(data.get(key, "")).strip()]
    if missing:
        return jsonify({"error": "Missing fields: " + ", ".join(missing)}), 400
    add_scheme(data)
    return jsonify({"message": "Scheme added successfully"}), 201

@app.put("/api/schemes/<int:scheme_id>")
@admin_required
def edit_scheme(scheme_id):
    data = request.get_json(silent=True) or {}

    required = ["name", "category", "description", "source_url"]
    missing = [
        key for key in required
        if not str(data.get(key, "")).strip()
    ]

    if missing:
        return jsonify({
            "error": "Missing fields: " + ", ".join(missing)
        }), 400

    updated = update_scheme(scheme_id, data)

    if not updated:
        return jsonify({"error": "Scheme not found."}), 404

    return jsonify({"message": "Scheme updated successfully."})

@app.delete("/api/schemes/<int:scheme_id>")
@admin_required
def remove_scheme(scheme_id):
    deleted = delete_scheme(scheme_id)

    if not deleted:
        return jsonify({"error": "Scheme not found."}), 404

    return jsonify({"message": "Scheme deleted successfully."})

@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True) or {}

    question = str(data.get("question", "")).strip()
    language = str(data.get("language", "English")).strip()

    if not question:
        return jsonify({"error": "Please enter a question."}), 400

    # Search uploaded PDF documents
    docs = search_documents(question, limit=5)

    # Search schemes using the complete question
    schemes = list_schemes(question)

    # Also check individual abbreviations in the question
    all_schemes = list_schemes()

    words = {
        word.strip(".,?!()[]{}:;\"'").upper()
        for word in question.split()
    }

    for scheme in all_schemes:
        scheme_name = str(scheme.get("name", "")).upper()

        for word in words:
            if len(word) >= 3 and word in scheme_name:
                if not any(
                    existing.get("name") == scheme.get("name")
                    for existing in schemes
                ):
                    schemes.append(scheme)
                break

    # Prepare knowledge-base context
    context_parts = []

    for item in docs:
        context_parts.append(
            f"Document: {item['filename']}\n{item['content']}"
        )

    for item in schemes[:5]:
        context_parts.append(
            f"Scheme: {item['name']}\n"
            f"Category: {item['category']}\n"
            f"Description: {item['description']}\n"
            f"Eligibility notes: {item['eligibility']}\n"
            f"Benefits: {item['benefits']}\n"
            f"Documents: {item['documents']}\n"
            f"Official source: {item['source_url']}"
        )

    context = "\n\n---\n\n".join(context_parts)

    result = answer_question(question, context, language)

    return jsonify(result)




if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=not IS_PRODUCTION
    )