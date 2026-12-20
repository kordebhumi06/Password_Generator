# SecurePass — Password Generator

A polished password generator built with Python Flask, HTML, CSS and vanilla JavaScript.

## Features
- Adjustable password length (8–64 characters)
- Uppercase, lowercase, numbers and symbols toggles
- Secure password generation using Python's `secrets` module
- Ensures at least one character from every selected character group
- Copy-to-clipboard button
- Simple strength indicator
- Responsive design
- No password history or database storage

## Run locally
1. Install Python 3.10 or newer.
2. Open a terminal in this folder.
3. Install Flask: `pip install -r requirements.txt`
4. Start the server: `python app.py`
5. Visit `http://127.0.0.1:5000`

## Project structure
- `app.py` — Flask backend and secure password generation API
- `templates/index.html` — page structure
- `static/style.css` — styling and responsive layout
- `static/script.js` — slider, API request and copy interaction

## Security notes
The app uses Python's `secrets` module rather than `random` for password generation. It does not store generated passwords. This is an educational portfolio project; use HTTPS and a production WSGI server before public deployment. Disable Flask debug mode in production.
