# Community Saarthi 🤝
### AI-Powered Citizen Issue Reporting & Resolution Platform

**Community Saarthi** is a premium, hackathon-ready civic platform that empowers citizens to report, verify, and track public utility and infrastructure issues (such as potholes, broken streetlights, water leakages, garbage dumps, etc.) while providing municipal departments with AI-assisted categorization, prioritization, and resolution tracking.

---

## 🌟 Key Features

1. **AI-Powered Issue Logging (Google Gemini Vision 1.5 Flash)**
   - Citizens can upload an image of a civic issue.
   - The platform securely sends the image via serverless backend routes to Gemini Vision.
   - Gemini automatically analyzes the image, extracts the **Issue Type**, **Severity**, **Target Department**, and generates an **Actionable Recommendation**.
   - No manual typing of metadata is required; the form is pre-filled dynamically.

2. **Secure AI Architecture (No Exposed Keys)**
   - Built to run securely in production on Vercel using serverless functions at `/api/analyze` and `/api/insights`.
   - Local development is seamlessly supported via Vite middleware that securely proxies these API calls locally using your `.env` configuration, keeping the `GEMINI_API_KEY` safe from client-side exposure.

3. **Leaflet Interactive Map**
   - Direct visualization of all reported community issues on an interactive map.
   - High-impact and high-priority zones are clearly highlighted.

4. **Community Verification System**
   - Citizen-driven crowd-sourcing where neighbors can "verify" reported issues.
   - Once an issue receives 3 verifications, it is auto-promoted to `verified` status, validating the report before public funds or workers are dispatched.

5. **Municipal Resolution Workflow (With Proof of Resolution)**
   - Municipal workers can transition issues from `reported` ➔ `verified` ➔ `in_progress` ➔ `resolved`.
   - When an issue is `resolved`, the system displays a **Before / After Proof card**, showcasing the real-life transformation (e.g. broken streetlight repaired).

6. **Gemini-Generated Community Insights**
   - A live "AI Insights" panel runs batch analysis over active issues to generate predictive trends (e.g., forecasting drainage bottlenecks near specific corridors after rainfall, or calling out concentrations of waste management reports).

7. **Rich Live Analytics & History**
   - KPI metrics, department performance logs, and status breakdowns update in real-time.

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: React (TypeScript), Vite, TailwindCSS (Vanilla custom utilities).
- **Backend / APIs**: Vercel Serverless Functions (`/api/analyze`, `/api/insights`), Vite dev middleware.
- **AI Engine**: Google Gemini 1.5 Flash API (Vision & Structured JSON Mode).
- **Map Integration**: Leaflet.js (via React Leaflet).

---

## 🚀 Setup & Installation

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- A Google AI Studio API Key (Get one from [Google AI Studio](https://aistudio.google.com/))

### 2. Clone and Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` in the root directory:
```bash
cp .env.example .env
```
Open `.env` and fill in your Gemini API key:
```env
GEMINI_API_KEY=AIzaSy...your_gemini_api_key...
```

*Note: For database features, you can also fill in the Supabase keys, but the platform falls back gracefully to a robust in-memory mock store populated with 22 high-quality seeded issues if Supabase keys are not present.*

### 4. Run the Platform locally
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

---

## 🔑 Demo Access Credentials
Use the following credentials to access the administrative dashboard features:
- **Username**: `user1`
- **Password**: `traffic123`

---

## 📸 Demo Walkthrough Flow

1. **Log in**: Use `user1` / `traffic123` to enter the system.
2. **Explore the Map**: View the 22 pre-seeded, high-quality community issues spread across the map.
3. **Inspect the Featured Streetlight Issue (CSID00001)**:
   - Click on the issue ID `CSID00001` in the history or on the map.
   - Note the **Before / After** tab showcasing the resolved state with proof images.
   - View the **Gemini AI Diagnosis card** showing the AI recommendation and severity.
4. **Report a New Issue**:
   - Go to **Report Issue** (Log Incident).
   - Upload any image of a pothole or garbage dump.
   - Watch Gemini analyze the image, classify it, select the department, and pre-fill the submission form.
   - Click **Log Issue** to post it to the dashboard.
5. **Verify/Progress Status**:
   - Upvote/verify issues to watch the verification counter increment.
   - As an admin, progress issues through the timeline (Reported ➔ Verified ➔ In Progress ➔ Resolved).
