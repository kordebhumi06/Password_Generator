
from flask import Flask, render_template, request, jsonify
from cryptography.fernet import Fernet
import sqlite3
import secrets
import string
import os

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.path.join(BASE_DIR, "securepass.db")
KEY_FILE = os.path.join(BASE_DIR, "securepass.key")

# Create encryption key if it does not exist
if not os.path.exists(KEY_FILE):
    with open(KEY_FILE, "wb") as key_file:
        key_file.write(Fernet.generate_key())

with open(KEY_FILE, "rb") as key_file:
    cipher = Fernet(key_file.read())


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    connection = get_db()
    connection.execute("""
        CREATE TABLE IF NOT EXISTS passwords (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            website TEXT NOT NULL,
            username TEXT NOT NULL,
            password TEXT NOT NULL
        )
    """)
    connection.commit()
    connection.close()


init_db()


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate_password():
    data = request.get_json()

    length = max(8, min(int(data.get("length", 16)), 64))

    characters = ""

    if data.get("uppercase"):
        characters += string.ascii_uppercase

    if data.get("lowercase"):
        characters += string.ascii_lowercase

    if data.get("numbers"):
        characters += string.digits

    if data.get("symbols"):
        characters += "!@#$%^&*()-_=+"

    if not characters:
        return jsonify({"error": "Select at least one character option."}), 400

    password = ''.join(
        secrets.choice(characters) for _ in range(length)
    )

    return jsonify({"password": password})


@app.route("/save", methods=["POST"])
def save_password():
    data = request.get_json()

    website = data.get("website", "").strip()
    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not website or not username or not password:
        return jsonify({
            "error": "Please fill in all three fields."
        }), 400

    encrypted_password = cipher.encrypt(
        password.encode()
    ).decode()

    connection = get_db()

    connection.execute(
        "INSERT INTO passwords (website, username, password) VALUES (?, ?, ?)",
        (website, username, encrypted_password)
    )

    connection.commit()
    connection.close()

    return jsonify({"message": "Password saved successfully!"})


@app.route("/passwords", methods=["GET"])
def get_passwords():
    connection = get_db()

    records = connection.execute(
        "SELECT id, website, username FROM passwords ORDER BY id DESC"
    ).fetchall()

    connection.close()

    return jsonify([dict(record) for record in records])


@app.route("/reveal/<int:password_id>", methods=["GET"])
def reveal_password(password_id):
    connection = get_db()

    record = connection.execute(
        "SELECT password FROM passwords WHERE id = ?",
        (password_id,)
    ).fetchone()

    connection.close()

    if not record:
        return jsonify({"error": "Password not found."}), 404

    decrypted_password = cipher.decrypt(
        record["password"].encode()
    ).decode()

    return jsonify({"password": decrypted_password})


@app.route("/delete/<int:password_id>", methods=["DELETE"])
def delete_password(password_id):
    connection = get_db()

    connection.execute(
        "DELETE FROM passwords WHERE id = ?",
        (password_id,)
    )

    connection.commit()
    connection.close()

    return jsonify({"message": "Password deleted successfully!"})


if __name__ == "__main__":
    app.run(debug=True)

