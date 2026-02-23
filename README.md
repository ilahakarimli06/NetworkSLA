# NetworkSlA – Network Slice & SLA Platform

> **Kısa Özet (TR)**: Bu monorepo, 5G ağ dilimlerini (network slices) ve bunlara ait SLA profillerini uçtan uca yönetmek için .NET tabanlı bir backend (`SlicingApi`) ve modern bir React/Vite frontend (`slice-control-panel`) içerir.

> **Short Summary (EN)**: This monorepo contains a .NET backend (`SlicingApi`) and a modern React/Vite frontend (`slice-control-panel`) for end‑to‑end management of 5G network slices and their SLA profiles.

---

## 1. Project Structure

```text
NetworkSlA/
├─ README.md                     # This file – repo-level overview
├─ PROFILE_MATCHING_README.md    # Detailed docs for SLA profile matching module
├─ SlicingApi/                   # ASP.NET Core 9 Web API (backend)
├─ SlicingApi.Tests/             # Backend test project
└─ slice-control-panel/          # React + Vite frontend (control panel UI)
```

- **Backend**: `SlicingApi`
  - Network slice CRUD
  - SLA profile management
  - Automatic requirements generation & profile matching
  - Optional Python/LLM helpers under `SlicingApi/llm`
- **Frontend**: `slice-control-panel`
  - Modern UI for creating, inspecting and managing slices/SLA profiles
  - Talks to backend via `/api` endpoints (proxied by Vite dev server)

---

## 2. Requirements

To work with the full stack you will typically need:

- **.NET SDK**: **9.0** or later
- **Node.js**: **18+** (LTS recommended)
- **npm**: 9+ (ships with Node LTS)
- **Database**: PostgreSQL instance (local or remote)

---

## 3. Quick Start (Full Stack)

### 3.1. Backend – `SlicingApi`

1. Open a terminal in the repo root:

   ```bash
   cd SlicingApi
   ```

2. Restore dependencies:

   ```bash
   dotnet restore
   ```

3. Configure your PostgreSQL connection string in `appsettings.Development.json` or via environment variables (see `SlicingApi/README.md` for details).

4. Run the API:

   ```bash
   dotnet run
   ```

   By default the frontend dev server expects the API at:

   - `http://localhost:5271` → proxied from the Vite dev server via `/api`.

### 3.2. Frontend – `slice-control-panel`

1. In a **separate** terminal, from the repo root:

   ```bash
   cd slice-control-panel
   npm install
   ```

2. Start the dev server:

   ```bash
   npm run dev
   ```

3. Open the app in your browser (default Vite port):

   - `http://localhost:5173`

All calls to paths starting with `/api` will be proxied to the backend (`http://localhost:5271`) according to `vite.config.js`.

---

## 4. Documentation Map

- **Repo overview (you are here)**  
  - `README.md`

- **Profile Matching module (TR/EN, algorithm details, API contracts)**  
  - `PROFILE_MATCHING_README.md`

- **Frontend app – Slice Control Panel**  
  - `slice-control-panel/README.md`

- **Backend API – SlicingApi**  
  - `SlicingApi/README.md`

---

## 5. Development Workflow

1. Make backend changes under `SlicingApi/` and run API locally.
2. Work on UI flows in `slice-control-panel/` using `npm run dev`.
3. Use `PROFILE_MATCHING_README.md` as reference when working on profile matching behavior or integrating related UI.
4. Run tests where relevant (see `SlicingApi/README.md` for backend test commands).

This structure keeps **SLA logic**, **API contracts**, and **UI behavior** clearly separated but easy to navigate.

