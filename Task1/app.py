from flask import Flask, request, jsonify, redirect, render_template, url_for
from flask_sqlalchemy import SQLAlchemy
import string
import secrets
import urllib.parse
import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(BASE_DIR, 'shortener.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)


class ShortURL(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    original_url = db.Column(db.Text, nullable=False)
    short_code = db.Column(db.String(32), unique=True, nullable=False)

    def __repr__(self):
        return f"<ShortURL {self.short_code} -> {self.original_url}>"


def generate_code(length=6):
    alphabet = string.ascii_letters + string.digits
    while True:
        code = ''.join(secrets.choice(alphabet) for _ in range(length))
        if not ShortURL.query.filter_by(short_code=code).first():
            return code


def is_valid_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(url)
        return parsed.scheme in ('http', 'https') and parsed.netloc != ''
    except Exception:
        return False


# @app.before_first_request
# def create_tables():
#     db.create_all()


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/shorten', methods=['POST'])
def shorten():
    data = request.get_json() or request.form
    original_url = data.get('url')
    if not original_url:
        return jsonify({'error': 'Missing "url" parameter'}), 400

    if not is_valid_url(original_url):
        return jsonify({'error': 'Invalid URL. Include http:// or https://'}), 400

    # Check if URL already exists
    existing = ShortURL.query.filter_by(original_url=original_url).first()
    if existing:
        code = existing.short_code
    else:
        code = generate_code()
        entry = ShortURL(original_url=original_url, short_code=code)
        db.session.add(entry)
        db.session.commit()

    short_url = request.host_url + code
    return jsonify({'short_url': short_url, 'code': code})


@app.route('/<code>')
def redirect_short(code):
    entry = ShortURL.query.filter_by(short_code=code).first()
    if not entry:
        return jsonify({'error': 'Short URL not found'}), 404
    return redirect(entry.original_url)

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=True)
