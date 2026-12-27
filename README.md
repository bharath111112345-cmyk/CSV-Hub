# CSV Hub — Complete Full-Stack MVP

A working CSV management web application built with React, Django REST Framework, and SQLite.

## Features
- Create new blank CSV files with a custom filename and column names.
- Upload CSV files (UTF-8 / UTF-8 with BOM).
- Persist CSV data and file metadata in SQLite.
- Browse saved CSV files in a sidebar.
- Open, edit, and save cell values.
- Add and delete rows.
- Add, rename, and delete columns.
- Search across all cell values.
- Sort rows by a column.
- Download the current saved CSV.
- Delete saved CSV documents.
- Responsive interface with sample data on first run.

## Stack
- React 18 + Vite
- Python + Django 5
- Django REST Framework
- SQLite (included; no separate database server needed)

## Requirements
- Python 3.10 or newer
- Node.js 18 or newer
- npm

## Run on Windows (PowerShell)

Open VS Code in the extracted `CSV-Hub-Complete` folder.

### Terminal 1 — backend
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

### Terminal 2 — frontend
```powershell
cd frontend
npm install
npm run dev
```

Open the URL Vite prints, normally `http://localhost:5173`.

## Run on Linux / macOS
### Terminal 1 — backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

### Terminal 2 — frontend
```bash
cd frontend
npm install
npm run dev
```

## How to use
1. Click **New CSV** to create a blank CSV with your chosen columns, or click **Upload CSV** to choose an existing `.csv` file.
2. Select a file from the left sidebar to open it.
3. Click any cell to edit its value.
4. Use **Add row**, **Add column**, or the row/column delete controls.
5. Search or sort the table using the toolbar.
6. Click **Save changes** to persist edits in SQLite.
7. Click **Download** to export the saved CSV.
8. Confirm delete actions and handle column warnings in in-app popup windows; the app does not use browser prompt, alert, or confirm dialogs.
8. Select a file and click the trash icon to delete it.

## API
- `GET /api/health/` — health check
- `GET /api/documents/` — list saved CSV documents
- `POST /api/documents/` — upload a CSV file
- `GET /api/documents/<id>/` — get one document
- `PATCH /api/documents/<id>/` — save edited headers and rows
- `DELETE /api/documents/<id>/` — delete a document
- `GET /api/documents/<id>/download/` — download CSV

## Data and privacy
This is a local-development MVP. Uploaded CSV contents are stored in the local SQLite database as JSON data. The app has no user authentication or multi-user permissions yet, so do not expose it publicly or use it for confidential data. Add authentication, authorization, production settings, backups, and deployment hardening before hosting it for other people.

## Troubleshooting
- **Frontend cannot connect:** ensure Django is running at `http://127.0.0.1:8000`.
- **`npm` is not recognized:** install Node.js LTS and reopen the terminal.
- **Python command not found:** use `py` on Windows or `python3` on Linux/macOS.
- **PowerShell activation blocked:** use the temporary execution-policy command above.
- **Port in use:** run Django with `python manage.py runserver 8001` and update `API_BASE` in `frontend/src/api.js`.

## Project structure
```text
CSV-Hub-Complete/
├── backend/
│   ├── csvhub/              # Django project settings and URLs
│   └── documents/           # CSV document model, API, tests, management command
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── styles.css
│   └── package.json
└── README.md
```


## Deploy the frontend to GitHub Pages

This workflow publishes the React frontend from `frontend/dist` when you push to the `main` branch.

1. Create a GitHub repository named `CSV-Hub-Complete` (or use another name).
2. Push the contents of this project to the repository's `main` branch.
3. In GitHub, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
4. The workflow at `.github/workflows/deploy-pages.yml` will build and publish the frontend. The Pages URL appears in the workflow deployment summary.
5. Before the app can load, save, upload, or delete CSVs for public users, deploy the Django backend separately to a Python-capable host with a persistent database. In the repository, add **Settings → Secrets and variables → Actions → Variables → New repository variable** named `VITE_API_BASE_URL` and set its value to the backend origin (for example, `https://your-backend.example.com`, without `/api`). Configure Django `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` to allow the deployed backend host and your GitHub Pages origin.

**Important:** GitHub Pages is static hosting only. It cannot run Django or preserve the project's SQLite database. Without a separately hosted backend, the website can publish but the CSV Hub data features will not connect. Do not expose Django's development settings or use SQLite on an ephemeral hosting filesystem for production data.
