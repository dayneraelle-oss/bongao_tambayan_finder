# Bongao Tambayan Finder

A community web app for discovering "tambayan" spots around Bongao, Tawi-Tawi:
cafes, carinderias, beaches, viewpoints and more. Owners manage their listing,
menu and photo posts; visitors search, save favorites, leave reviews and report
content; admins approve listings, verify spots and moderate reports.

## Stack

- Backend: Flask 3, Flask-SQLAlchemy, Flask-JWT-Extended, Pillow, PostgreSQL (SQLite also supported)
- Frontend: React 18 + Vite, React Router, Axios, Leaflet (interactive map)
- Served by Flask from `frontend/dist` at `/app`

## Quick start (Windows / PowerShell)

```powershell
# from the project root
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# configure the environment, then edit DATABASE_URL / JWT_SECRET_KEY
Copy-Item .env.example .env

# create the first admin (admins cannot self-register through the UI)
python create_admin.py --email admin@example.com --password "change-me"

# build the SPA, then serve the whole app from Flask
cd ../frontend
npm install
npm run build
cd ../backend
python run_noreload.py
# open http://localhost:5000  (redirects to /app)
```

Optional frontend hot-reload while developing (API is proxied to Flask on
port 5000):

```powershell
# from the project root
cd frontend
npm run dev
# open http://localhost:5173
```

## Configuration

Copy `backend/.env.example` to `backend/.env` (auto-loaded by the app):

- `DATABASE_URL` — PostgreSQL URL (or switch to SQLite if preferred)
- `JWT_SECRET_KEY` – use a long random value in production
- `MAX_UPLOAD_MB` – upload size limit
- `PORT` / `HOST` – dev server binding

Frontend (optional): copy `frontend/.env.example` to `frontend/.env`:

- `VITE_API_BASE_URL` - API base URL (leave empty for same-origin/Vite proxy)

Accounts use email and password and can sign in immediately after registration.
For password reset, configure SMTP and set `PUBLIC_BASE_URL` in the deployed
backend to the public HTTPS frontend URL, including `/app` when Flask serves it.
Leave `ALLOW_DEV_TOKENS=0` in production. After restarting the backend, request
a reset for a test account, check its inbox (and spam folder), open the emailed
link on a second device, and confirm that you can sign in with the new password.
Existing Google-only accounts can use **Forgot password?** to set a password.

## Admin account

Admins cannot self-register via the public UI. Bootstrap the first one with the
CLI (re-running it promotes an existing account or resets the password):

```powershell
# from backend/
python create_admin.py --email admin@example.com --password "change-me"
```

Set `AUTO_APPROVE_BUSINESSES=1` in the backend environment to publish new owner
listings automatically. With the setting off, admins approve them from the admin
dashboard. Changes to the setting apply to new listings only.

## Features

- Auth with JWT and roles (user / owner / admin)
- Spot listings with categories, amenities, price range, photos, opening hours
- Search by keyword, category, barangay, rating, price, amenities, verified-only
- Near-me search using browser geolocation + Haversine distance and radius filter
- **Open now** search filter using the weekly schedule under **Owner → Hours & map** (Bongao local time, including overnight hours). Existing hours notes still display; days without set hours are marked unknown and excluded from the filter.
- Interactive multi-pin Leaflet map with popups and directions links
- Reviews (one per user per spot) with live rating recalculation
- Favorites / bookmarks
- Seller photo posts with likes and comments
- Owner dashboard: listings, map coordinates, amenities, menu, posts
- Admin: stats, approve/verify listings, moderate reviews/posts/comments,
  resolve/dismiss user reports, download SQL backup
- Report/flag any business, review, post or comment

### Owner uploads

Register as a **Business owner**, then log in with your account email and password.
You'll land on the owner dashboard (`/app/owner` when served by Flask):

- **Create spot** — name, category, address, contact, hours, price range, map location, amenities, and a photo of the place.
- **Manage → Add product** — menu item name, price, description, availability, and a food photo.
- **Manage → Post photos of your place or food** — caption + photo, shown in the public feed.

On **Manage**, you can replace or remove the cover photo, edit or remove gallery
photos, and edit or delete your posts. Editing a post keeps its likes and comments.

To add a map pin to a new or existing spot, enter its address and select **Find business address**, or click its exact location on the map. Confirm the pin and save the listing. Once approved, visitors can click the address to open its pin on the public map.

Images are saved in `backend/uploads/` by default and served at `/uploads/...` (PNG/JPG/WebP/GIF, max 10 MB per image). Set `UPLOAD_DIR` to override the directory without changing public URLs.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/businesses`, `GET /api/businesses/search`
  (supports `lat`, `lng`, `radius_km`, `sort_by=distance`)
- `GET /api/businesses/categories`, `GET /api/businesses/amenities`
- `GET /api/businesses/recommended`, `GET /api/businesses/<id>`
- `GET/POST /api/businesses/<id>/reviews`, `GET/POST` posts & comments
- `POST /api/businesses/<id>/favorite`, `GET /api/favorites`
- `POST /api/reports` `{target_type, target_id, reason}`
- Admin: `/api/admin/stats`, `/businesses`, `/reviews`, `/posts`, `/comments`,
  `/reports`, `/users`, `/backup`

Full list: `GET /api`.

## Tests

Stdlib only, no extra packages:

```powershell
# from backend/
python -W ignore -m unittest discover -s tests -v
```

With backend dependencies installed, run the browser test from `frontend/`:
`npm ci`, `npm run build`, `npx playwright install chromium`, then `npm run test:e2e`.
Build with `VITE_API_BASE_URL` unset/empty so tests use the isolated local Flask server.
GitHub Actions runs the backend tests, frontend build, and browser test on pushes to `main`/`master` and on pull requests.

## Production

```powershell
# from backend/
pip install waitress
python wsgi.py
# or: waitress-serve --call wsgi:app
```

`backend/Procfile` is included for platforms that use it (`web: python wsgi.py`).

### One Render Web Service (React + Flask)

Use these settings in the Render **Web Service** (Native Python):

| Setting | Value |
| --- | --- |
| Root Directory | `bongao_tambayan_finder` |
| Build Command | `pip install -r backend/requirements.txt && npm ci --prefix frontend && npm run build --prefix frontend` |
| Start Command | `gunicorn --chdir backend --bind 0.0.0.0:$PORT --workers 1 wsgi:app` |
| Health Check Path | `/health` |

Set `DATABASE_URL` to your Render PostgreSQL connection URL, `JWT_SECRET_KEY` to a stable random secret, and `PUBLIC_BASE_URL` to `https://YOUR-SERVICE.onrender.com/app`. Leave `VITE_API_BASE_URL` unset for this same-origin deployment. Open your Render URL to reach `/app`.

**Keep photos across deploys:** Attach a Render persistent disk at `/var/data` (requires a paid Web Service instance) and set `UPLOAD_DIR=/var/data/uploads` and `BACKUP_DIR=/var/data/backups`. Before switching a live service, export any existing photos while the old service is still accessible. Copy the contents of the old `backend/uploads/` into `/var/data/uploads/`, keeping the subfolders; no database or URL changes are needed. Upload a test photo, redeploy, then reopen the listing to verify it still loads. Keep an off-service copy of important backups.

### Optional: Vercel frontend and Render backend

- On Render, deploy the Flask backend as a **Web Service**. Set the root directory
  to `bongao_tambayan_finder/backend`, the build command to
  `pip install -r requirements.txt`, the start command to `gunicorn wsgi:app`,
  and the health check path to `/health`.
- On Vercel, set the root directory to `bongao_tambayan_finder/frontend`.
  The `vercel.json` rewrites forward same-origin `/api` and `/uploads` requests
  to `https://bongao-tambayan-finders.onrender.com` before the SPA fallback.
  If `VITE_API_BASE_URL` is set, frontend API calls go directly to that origin;
  use the Render URL without an `/api` suffix. Redeploy after changing this variable.
- To verify the connection, check that the Render `/health` endpoint and the
  Vercel `/api/businesses` endpoint both return `200` with JSON. If Render
  returns `404` for `/health`, confirm the Web Service URL and deployment status
  in the Render dashboard before troubleshooting Vercel.

## Project layout

```
backend/              all Python backend code in one folder
  app/                Flask app factory, blueprint registration, SPA serving
  routes/             HTTP endpoints (JWT + validation)
  controllers/        use-cases and ownership rules
  services/           search, recommendations, uploads, rating math
  models/             SQLAlchemy models
  database/           engine/session + small forward migrations
  utils/              constants, validators, response helpers
  templates/static/   legacy server-rendered pages
  uploads/            uploaded images
  create_admin.py    create or promote an admin account
  backup.py           timestamped SQL dump CLI (SQLite or Postgres)
  tests/              API integration tests
frontend/             React SPA (Vite)
```

## In-app notifications

Open the bell in the header while signed in to see updates such as listing approvals, review activity, and report outcomes. You can mark alerts as read individually or all at once.

## Known limitations

- Weekly schedules support one interval per day; date-specific exceptions such as holidays are not supported yet.
- The report queue supports status filters, decision history, and bulk actions for up to 100 open reports at a time.
