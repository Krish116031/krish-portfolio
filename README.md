# CineTrail Portfolio Studio

## Run locally

Install Python 3.9 or newer. Open a terminal in this folder and run:

    python3 server.py

Open http://127.0.0.1:8000 for the portfolio and http://127.0.0.1:8000/admin for the studio.
The initial password is **krish**. Sign in, edit content, projects or the accent color, then select Publish changes. Upload images or replacement PDF/ZIP files in Page content. Changes persist in .cms-data and uploads.

## Hosting

Run server.py on a Python hosting service with persistent storage and HTTPS. Set HOST=0.0.0.0 and PORT to the hosting port. Set ADMIN_PASSWORD before the first launch to initialize a different password. Set COOKIE_SECURE=1 behind HTTPS. The password is stored as a salted hash in .cms-data/password.json. To change an initialized password, stop the server, remove that password file, set ADMIN_PASSWORD and restart. Back up .cms-data and uploads. Keep the data directory private and use HTTPS for public access. The included default password is weak and should be changed before public deployment.

Static hosting alone cannot save changes or provide the admin login. The website download produces a static snapshot of the current published portfolio. The PDF remains a separate uploaded file and is not regenerated automatically.
