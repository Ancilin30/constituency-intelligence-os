# Constituency Intelligence OS 🏛️ (CIOS)

An advanced, AI-powered citizen feedback and constituency development dashboard for Members of Parliament (MPs) and local ward officers. Built for hackathon demonstrations.

## Core Features
1. **Citizen Portal**:
   - Voice-to-Text translation via Web Speech API.
   - Live photo uploading for evidence.
   - Automated semantic parsing via **Gemini 2.5 Flash** (categorization, sentiment analysis, and severity scoring).
2. **MP Dashboard**:
   - Real-time Firestore sync of incoming reports.
   - **Interactive SVG Ward Map**: Wards 1-5 color-coded dynamically by threat priority (`severity * volume`). Click a ward to filter feed.
   - **AI Semantic Clustering**: Batch prompts Gemini to group duplicate issues and suggest direct mitigation actions.
   - **AI Dispatch Memo Generator**: Automatically generates formal dispatches to municipal departments on official letterheads.
   - **Interactive Status Tracker**: Change cluster statuses in real-time, syncing to the database.
   - **Custom SVG Analytics**: Pure Tailwind SVG charts showing category weight, severity curves, and sentiment donut distributions.
3. **Opportunity Finder**:
   - Compares static demographic census records against active complaint volumes.
   - Finds "silent vulnerability zones" (high-need areas with zero active complaints due to digital isolation).
   - Generates 3 strategic development project suggestions via Gemini.

---

## ⚡ Quick Start (Mock Offline Mode)
This project is equipped with a **Dual-Mode** engine. If no Firebase keys or Gemini keys are provided in the environment variables, the system **automatically falls back to Mock Mode**.
- persistency will use `localStorage`
- AI text-analysis and clustering will use rule-based Mock algorithms.
- **You can run and test the UI immediately with zero configuration!**

```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev
```
- Open `http://localhost:5173` in your browser.
- Select the **MP Dashboard** tab, click **MP Portal Access** (top right) $\rightarrow$ click **Instant Demo Bypass Login** to bypass credentials. (Or log in with Email: `mp@constituency.gov.in` and Password: `admin123`).

---

## 🔧 Full Setup (Live Mode with Firebase & Gemini)

### Step 1: Create a Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Click **Create API Key**.
3. Copy the generated Key.

### Step 2: Set Up Firebase
1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project named `Constituency Intelligence OS`.
3. Enable the following services:
   - **Authentication**: Enable **Anonymous** provider (for citizen uploads) and **Email/Password** provider (for the MP user `mp@constituency.gov.in`).
   - **Firestore Database**: Create a database. Deploy `firestore.rules` or enable read/writes.
   - **Storage**: Create a bucket. Deploy `storage.rules`.
4. Register a Web App in the project settings and copy the `firebaseConfig` credentials object.

### Step 3: Configure Environment Variables
Create a `.env` file in the root of the project (copying from `.env.example`) and fill in your keys:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=AIzaSyA...
VITE_FIREBASE_AUTH_DOMAIN=constituency-os.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=constituency-os
VITE_FIREBASE_STORAGE_BUCKET=constituency-os.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=849204...
VITE_FIREBASE_APP_ID=1:849204...

# Gemini API Key
VITE_GEMINI_API_KEY=AIzaSyB...
```

### Step 4: Add Demo MP Account (Optional)
If utilizing live Email/Password auth for MPs:
1. In Firebase Console $\rightarrow$ Authentication $\rightarrow$ Users.
2. Click **Add User** and create:
   - Email: `mp@constituency.gov.in`
   - Password: `admin123` (or any password).

---

## 📁 File Structure
```text
├── firestore.rules          # Security permissions for Firestore
├── storage.rules            # Security permissions for Storage
├── vite.config.js           # Vite config with Tailwind v4
├── index.html               # Main HTML entry with Google Fonts
├── package.json             # React 19 + Vite 8 dependencies
├── src/
│   ├── firebase.js          # Dual-mode Firebase initializer
│   ├── gemini.js            # Raw fetch AI requests wrapper
│   ├── main.jsx             # React entry point
│   ├── index.css            # Tailwind directives + scrollbars & panels
│   ├── App.jsx              # Tab navigation & top-level state
│   └── components/
│       ├── Navbar.jsx       # Header menu with Auth controls
│       ├── AuthModal.jsx    # Pop-up credential manager
│       ├── CitizenPortal.jsx# Complaint form + Voice transcription
│       ├── MPDashboard.jsx  # Interactive map, clusters & SVG analytics
│       └── OpportunityFinder.jsx # Baseline matrix & silent-zone optimizer
```

---

## 🛠️ Build and Deploy
To compile the production build:
```bash
npm run build
```
This outputs a optimized static build in the `dist/` directory, ready to deploy to Netlify, Vercel, or Firebase Hosting.
