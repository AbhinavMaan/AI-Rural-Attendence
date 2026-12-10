# Class Attendance System (Next.js Offline-First PWA)

An offline-capable, AI-assisted classroom attendance Progressive Web App built with **Next.js 15 (App Router)**, **React 18**, **Tailwind CSS**, **Dexie.js (IndexedDB)**, and **Node.js 22 `node:sqlite`**.

## Features
- **Client-Side Face Detection:** Browser-based low-light enhancement, face clustering, and 128-D cosine similarity matching (zero external API cost).
- **Human-in-the-Loop Verification:** Auto-marks Present/Absent for teacher review before saving.
- **Offline-First PWA:** Saves attendance and student enrollments locally in IndexedDB and auto-syncs via `POST /api/sync/push` and `GET /api/sync/pull` when online.
- **Student Roster & Reports:** Mandatory photo enrollment, 7-day attendance trends, chronic absentee alerts, and CSV export.

## Quick Start
Requires **Node.js v22+**.

```bash
npm install
npm run build
npm start
```
Or run in development mode on `http://localhost:3001`:
```bash
npm run dev
```
