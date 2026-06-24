# Simple URL Shortener (Flask)

Quick Flask app that shortens URLs and redirects to the original link. Stores mappings in a local SQLite database.

Setup

1. Create a virtual environment and activate it (Windows PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install dependencies:

```powershell
pip install -r requirements.txt
```

Run

```powershell
python app.py
```

Open http://127.0.0.1:5000 in your browser.

API

- `POST /api/shorten` JSON `{ "url": "https://example.com" }` → `{ "short_url": "http://.../abc123", "code": "abc123" }`
- `GET /<code>` redirects to the original URL.
