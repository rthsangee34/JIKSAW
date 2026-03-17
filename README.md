# ☁️ Cloudflare Connection Guide

This guide will help you connect your **Jigsaw Pro** game to a Cloudflare Worker backend.

## 1. Create a Cloudflare Worker
1. Go to your [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Navigate to **Workers & Pages** > **Create application** > **Create Worker**.
3. Name it `jigsaw-api`.
4. Click **Deploy**.
5. Click **Edit Code** and paste the contents of `backend/worker.js`.
6. Click **Save and Deploy**.

## 2. Setup KV Storage (Database)
1. In the Worker dashboard, go to **Settings** > **Variables**.
2. Scroll to **KV Namespace Bindings** and click **Add binding**.
3. **Variable name**: `JIGSAW_KV`.
4. **KV namespace**: Create a new one named `JIGSAW_GLOBAL` and select it.
5. Click **Deploy**.

## 3. Connect Frontend
1. Copy the URL of your new Worker (e.g., `https://jigsaw-api.yourname.workers.dev`).
2. Open `jicsaw/game.js`.
3. Locate the variable `BACKEND_URL` (usually at the top of the file).
4. Paste your Worker URL there.

## 4. Enjoy Global Leaderboards!
Your game will now save and fetch scores from the Cloudflare cloud, allowing players worldwide to compete.
