# ShalaHaziri AI (शालाहाज़िरी)
## AI-Based Offline-Capable School Attendance System for Rural Schools

[![PWA Offline Ready](https://img.shields.io/badge/PWA-100%25%20Offline%20Ready-emerald)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[![Edge AI Face Recognition](https://img.shields.io/badge/AI-Client--Side%20Face%20Matching-blue)](https://en.wikipedia.org/wiki/Facial_recognition_system)
[![Local Storage](https://img.shields.io/badge/Storage-IndexedDB%20%2B%20SQLite-orange)](https://dexie.org)
[![Bilingual](https://img.shields.io/badge/Bilingual-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-green)](#bilingual-support)

---

### 1. Executive Summary & Rural Context
In rural and remote schools, inconsistent internet connectivity, power fluctuations, and large multi-grade classrooms make roll-call attendance cumbersome and error-prone. Furthermore, in government rural schools, **daily attendance legally dictates daily Mid-Day Meal (MDM) ration allocations and cooking cost disbursement**.

**ShalaHaziri AI** is an offline-first Progressive Web Application (PWA) designed specifically for teachers in low-connectivity rural environments. The teacher captures a single classroom photo (or selects bench/row shots), and the on-device AI detects students, matches their faces against locally stored biometric descriptors, and suggests verified attendance. Records are stored securely on the device using IndexedDB and automatically synchronized with the district central database whenever connectivity returns.

---

### 2. Core Architecture & Highlights

```
+-----------------------------------------------------------------------------------+
|                            Rural Classroom (Offline Edge)                         |
|                                                                                   |
|  [ Classroom Photo ] ---> [ Low-Light Gamma / Contrast Equalizer ]                |
|                                         |                                         |
|                                         v                                         |
|  [ Live Device Camera ]   [ On-Device Edge Face Detection & Vector Extractor ]    |
|  [ Photo Upload ]                       | (128-dim Normalized Perceptual Vector)  |
|  [ Built-in Scenarios ]                 v                                         |
|                             [ Cosine Similarity Matcher ]                         |
|                                         |                                         |
|                                         v                                         |
|                         [ Visual Interactive Canvas Overlay ]                     |
|                         (Green = Verified, Yellow = Review)                       |
|                                         |                                         |
|                         [ Human-in-the-Loop Review Roster ]                       |
|                         (One-touch P/A/E/L toggle + Dropout Alert)                |
|                                         |                                         |
|                         [ Mid-Day Meal Auto-Calculator ]                          |
|                         (Grains, Dal, Oil, Veggies, Cooking Cost)                 |
|                                         |                                         |
|                                         v                                         |
|                         [ Browser IndexedDB (Dexie.js) ]                          |
|                         * Local Students Roster                                   |
|                         * Local Attendance Records                                |
|                         * Offline Transaction Sync Queue                          |
+-----------------------------------------|-----------------------------------------+
                                          |
                        (When Internet returns / "Sync Now")
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        Central Server & District Database                         |
|                                                                                   |
|   Node.js / Express Backend   <--->   SQLite Central Database                     |
|   - POST /api/sync/push (Batch insert/update + conflict resolution)               |
|   - GET  /api/sync/pull (Delta sync since last timestamp)                         |
|   - GET  /api/analytics/dashboard (School rates, dropout warnings, gender stats)  |
+-----------------------------------------------------------------------------------+
```

---

### 3. Key Capabilities

#### 1. 100% Offline Operation & Edge Face Recognition
- Runs completely in the browser via Service Workers and IndexedDB.
- Zero network requests required to capture, scan faces, adjust attendance, or compute mid-day meals.
- **Low-Light Classroom Enhancement**: Automatically normalizes brightness and contrast to counter harsh window backlight or single dim bulbs common in rural classrooms.
- **Candidate Matching & Ambiguity Handling**: High confidence matches (≥80%) are auto-verified. Ambiguous detections (60%-79%) are flagged for quick teacher confirmation with candidate alternatives.
- **Pre-packaged Classroom Scenarios**: Includes authentic classroom scenarios ("Clear Morning Assembly" with 16 present / 2 absent, and "Monsoon Storm Lighting") for instant 1-click evaluation without needing a live classroom.

#### 2. Human-in-the-Loop Verification Roster
- AI assists, but the teacher remains the final authority.
- Filter by All, Present, Absent, or At-Risk.
- One-tap status toggle: **Present (P)**, **Absent (A)**, **Excused Leave (E)**, **Late (L)**.
- Quick bulk actions: "Mark All Present", "Clear All".
- Teacher remarks and inspection notes logged with each record.

#### 3. Automatic Mid-Day Meal (MDM) Calculator
- Immediately converts verified present headcount into standard government ration quantities:
  - **Foodgrains (Rice/Wheat)**: 100g / primary child (150g upper primary)
  - **Pulses (Dal)**: 20g / child
  - **Edible Oil**: 5g / child
  - **Vegetables**: 50g / child
  - **Cooking Cost**: ₹5.45 / child
- Printable kitchen slip for the cook-cum-helper.

#### 4. Dropout Alert & Chronic Absenteeism Monitor
- Flags students with 2 or more consecutive absences.
- Displays guardian name, village address, and phone number with direct "Call Guardian" and simulated "SMS Alert" buttons.

#### 5. Offline Sync Engine with Conflict Resolution
- Real-time online/offline detector (`navigator.onLine` + server heartbeat).
- Built-in **"Test Offline Mode"** switch allowing evaluators to simulate complete network disconnection without turning off device Wi-Fi.
- Transactional sync queue stores records locally; auto-pushes batch updates to central SQLite server on reconnect.

#### 6. Bilingual Support
- Instant language toggle between **English** and **हिन्दी** (Hindi) across all screens.

---

### 4. Running the Application

#### Option A: Single Command Full-Stack
From the project root:
```bash
npm start
```
This launches the central server at **http://localhost:3001** which serves both the REST API and the compiled PWA client.

#### Option B: Development Mode (Hot Reload)
Terminal 1 (Backend Server):
```bash
npm run server
```
Terminal 2 (Vite Frontend):
```bash
npm run client
```
Open **http://localhost:5173** in your browser.

---

### 5. Verified Test Suite
The repository includes automated verification scripts:
- `node server/test-api.js` : Tests central SQLite health, classes, students, and analytics dashboard endpoints.
- `node server/test-sync.js` : Tests offline-to-central batch push and delta pull protocol with conflict resolution.

---

### 6. Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Canvas Confetti.
- **Client Storage**: Dexie.js (IndexedDB wrapper).
- **Client AI**: Canvas Computer Vision, Perceptual Gradient Feature Extractor (128-dim), Cosine Similarity Matcher.
- **PWA**: Web App Manifest, Service Worker (`sw.js`) with cache-first and network-first strategies.
- **Backend**: Node.js v22 with native `node:sqlite` (zero fragile C++ compiler dependencies), Express, CORS.
