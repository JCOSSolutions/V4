# Survey Analytics — 2026 Customer Satisfaction Dashboard

Real-time analytics dashboard connected directly to your Fillout survey.

---

## Deploy to Vercel (Step-by-Step)

### Step 1 — Upload to GitHub

1. Go to [github.com](https://github.com) and sign up / log in (free)
2. Click the **+** button → **New repository**
3. Name it `survey-analytics` → click **Create repository**
4. On the next screen, click **uploading an existing file**
5. Drag and drop **all the files from this folder** into the upload area
   - Make sure to upload the `src/` folder contents too
6. Click **Commit changes**

### Step 2 — Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign up with your GitHub account
2. Click **Add New Project**
3. Find and select your `survey-analytics` repository → click **Import**
4. Leave all settings as default — Vercel auto-detects Vite
5. Click **Deploy**
6. ✅ Done! Your app is live at `https://survey-analytics-xxxx.vercel.app`

---

## How to Use the App

1. Open your live Vercel URL
2. Go to [build.fillout.com/home/settings/developer](https://build.fillout.com/home/settings/developer)
3. Copy your API key (starts with `sk_prod_`)
4. Paste it into the app and click **Connect & Load Live Data**
5. Your real survey data loads instantly

**The dashboard auto-refreshes every 60 seconds.** Use the ↻ Refresh button for manual updates.

---

## Running Locally (Optional)

```bash
npm install
npm run dev
```

Then open http://localhost:5173

---

## Project Structure

```
survey-analytics/
├── src/
│   ├── App.jsx       ← Main dashboard (all components)
│   └── main.jsx      ← React entry point
├── public/
│   └── favicon.svg
├── index.html
├── package.json
├── vite.config.js
└── vercel.json       ← Routing config for Vercel
```
