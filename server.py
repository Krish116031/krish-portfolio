"""Local portfolio CMS. Run with python3 server.py."""
import io
import zipfile
import hashlib
import hmac
import json
import mimetypes
import os
from pathlib import Path
import secrets
import time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from http.cookies import SimpleCookie
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parent
STORAGE = Path(os.environ["CMS_STORAGE_DIR"]).resolve() if os.environ.get("CMS_STORAGE_DIR") else None
DATA = STORAGE / "data" if STORAGE else ROOT / ".cms-data"
UPLOAD = STORAGE / "uploads" if STORAGE else ROOT / "uploads"
DATA.mkdir(parents=True, exist_ok=True)
UPLOAD.mkdir(parents=True, exist_ok=True)
SITE = DATA / "site.json"
AUTH = DATA / "password.json"
SESSIONS = {}
ATTEMPTS = {}
DEFAULTS = json.loads((ROOT / "projects.json").read_text())
if not AUTH.exists():
    salt = secrets.token_hex(16)
    digest = hashlib.scrypt(os.environ.get("ADMIN_PASSWORD", "krish").encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    AUTH.write_text(json.dumps({"salt":salt,"hash":digest}))
    AUTH.chmod(0o600)

def password_ok(password):
    entry = json.loads(AUTH.read_text())
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(entry["salt"]), n=16384, r=8, p=1).hex()
    return hmac.compare_digest(digest, entry["hash"])

def save_json(path, value):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, indent=2, ensure_ascii=False))
    tmp.replace(path)

def safe_url(value):
    if not isinstance(value, str): return False
    if value.startswith(("https://", "http://", "mailto:", "tel:")): return True
    return bool(value) and not value.startswith(("/", "\\")) and ":" not in value and ".." not in value

class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, typ="application/json", cookie=None):
        if not isinstance(body, bytes): body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", typ)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        if cookie: self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(body)

    def session(self):
        try:
            cookie = SimpleCookie(self.headers.get("Cookie", ""))
            token = cookie["cms_session"].value
            expires = SESSIONS.get(token, 0)
            return token if expires > time.time() else None
        except (KeyError, ValueError): return None

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path == "/downloads/kishore-krish-website.zip":
            config = json.loads(SITE.read_text()) if SITE.exists() else {}
            buffer = io.BytesIO()
            with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
                for name in ("index.html","styles.css","main.js","content.js","favicon.svg"):
                    archive.write(ROOT / name, name)
                archive.writestr("site-config.js", "window.offlineConfig = " + json.dumps(config, ensure_ascii=True) + ";")
                for folder in ("assets", "uploads", "downloads"):
                    base = UPLOAD if folder == "uploads" else ROOT / folder
                    for item in base.rglob("*"):
                        if item.is_file() and item.suffix.lower() != ".zip":
                            archive.write(item, str(Path(folder) / item.relative_to(base)))
            return self.reply(200, buffer.getvalue(), "application/zip")
        if path == "/api/site":
            value = json.loads(SITE.read_text()) if SITE.exists() else {}
            return self.reply(200, value)
        if path == "/api/session": return self.reply(200, {"authenticated":bool(self.session())})
        if path == "/api/defaults":
            if not self.session(): return self.reply(401, {"error":"Sign in required"})
            return self.reply(200, {"projects":DEFAULTS})
        if path == "/": path = "/index.html"
        if path == "/admin/":
            self.send_response(302); self.send_header("Location", "/admin"); self.end_headers(); return
        if path == "/admin": path = "/admin.html"
        if path.startswith("/uploads/"):
            file = (UPLOAD / path[len("/uploads/"):]).resolve()
            if not file.is_relative_to(UPLOAD.resolve()) or not file.is_file() or file.suffix.lower() not in {".jpg",".jpeg",".png",".webp",".gif",".avif",".pdf",".zip"}:
                return self.reply(404, {"error":"Not found"})
            return self.reply(200, file.read_bytes(), mimetypes.guess_type(file.name)[0] or "application/octet-stream")
        file = (ROOT / path.lstrip("/")).resolve()
        allowed = file.is_relative_to(ROOT) and not any(part.startswith(".") for part in file.relative_to(ROOT).parts)
        if not allowed or file.suffix.lower() not in {".html",".css",".js",".svg",".jpg",".jpeg",".png",".webp",".gif",".pdf",".zip",".json",".ico",".avif"} or not file.is_file():
            return self.reply(404, {"error":"Not found"})
        return self.reply(200, file.read_bytes(), mimetypes.guess_type(file.name)[0] or "application/octet-stream")

    def do_POST(self):
        path = urlsplit(self.path).path
        origin = self.headers.get("Origin")
        if origin and urlsplit(origin).netloc != self.headers.get("Host"):
            return self.reply(403, {"error":"Invalid origin"})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length < 0 or length > 25 * 1024 * 1024: return self.reply(413, {"error":"File too large"})
            body = self.rfile.read(length)
            if path == "/api/upload":
                if not self.session(): return self.reply(401, {"error":"Sign in required"})
                ext = self.headers.get("X-File-Extension", "").lower()
                if ext not in {"jpg","jpeg","png","webp","gif","avif","pdf","zip"}: return self.reply(400, {"error":"Unsupported file type"})
                name = secrets.token_hex(16) + "." + ext
                (UPLOAD / name).write_bytes(body)
                return self.reply(200, {"url":"uploads/" + name})
            data = json.loads(body or b"{}")
            if path == "/api/login":
                ip = self.client_address[0]
                recent = [t for t in ATTEMPTS.get(ip, []) if time.time()-t < 60]
                if len(recent) >= 10: return self.reply(429, {"error":"Too many attempts. Try again in a minute."})
                if not password_ok(str(data.get("password",""))[:256]):
                    ATTEMPTS[ip] = recent + [time.time()]
                    return self.reply(401, {"error":"Incorrect password"})
                ATTEMPTS.pop(ip, None)
                token = secrets.token_urlsafe(32)
                SESSIONS[token] = time.time()+8*3600
                secure = "; Secure" if os.environ.get("COOKIE_SECURE") == "1" else ""
                return self.reply(200, {"ok":True}, cookie="cms_session="+token+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800"+secure)
            if not self.session(): return self.reply(401, {"error":"Sign in required"})
            if path == "/api/password":
                if not password_ok(str(data.get("current",""))[:256]):
                    return self.reply(403, {"error":"Current password is incorrect"})
                new = str(data.get("new",""))
                if not 8 <= len(new) <= 256:
                    return self.reply(400, {"error":"Use 8 to 256 characters"})
                salt = secrets.token_hex(16)
                digest = hashlib.scrypt(new.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
                save_json(AUTH, {"salt":salt,"hash":digest})
                AUTH.chmod(0o600)
                token = self.session()
                SESSIONS.clear()
                SESSIONS[token] = time.time()+8*3600
                return self.reply(200, {"ok":True})
            if path == "/api/logout":
                SESSIONS.pop(self.session(), None)
                return self.reply(200, {"ok":True}, cookie="cms_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0")
            if path == "/api/site":
                fields = data.get("fields", {})
                projects = data.get("projects", [])
                if not isinstance(fields, dict) or not isinstance(projects, list): raise ValueError()
                if any(not isinstance(k,str) or not isinstance(v,str) for k,v in fields.items()): raise ValueError()
                # URL attributes are checked again in the browser before application.
                for p in projects:
                    if not isinstance(p,dict) or not safe_url(p.get("url","")): raise ValueError()
                    if p.get("platform") not in {"YouTube","Instagram","Photography"}: raise ValueError()
                    if p.get("image") and not safe_url(p["image"]): raise ValueError()
                    if not isinstance(p.get("categories"),list) or not isinstance(p.get("title"),str): raise ValueError()
                accent = data.get("accent", "")
                import re
                if accent and not re.fullmatch(r"#[0-9a-fA-F]{6}", accent): raise ValueError()
                save_json(SITE, {"fields":fields,"projects":projects,"accent":accent})
                return self.reply(200, {"ok":True})
            return self.reply(404, {"error":"Not found"})
        except (ValueError, TypeError, KeyError, OSError):
            return self.reply(400, {"error":"Invalid request or unable to save"})

if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    print(f"Portfolio http://{host}:{port}/  Admin http://{host}:{port}/admin", flush=True)
    ThreadingHTTPServer((host,port), Handler).serve_forever()
