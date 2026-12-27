# AI Career Copilot

Resume analyzer powered by Google Gemini API (`gemini-3.5-flash-lite`) with client-side PDF upload (`pdf.js`), three selectable AI reviewer personas, and a Vercel serverless proxy (`/api/analyze`) so the API key stays completely hidden from GitHub and browser Inspect/DevTools.

Built by **Mukesh k** · ApnoAI AI/ML Intern · October 2026.

## Project Structure

- `index.html` — Frontend UI (contains **no** API key; calls `/api/analyze`).
- `api/analyze.js` — Vercel serverless function that reads `process.env.GEMINI_API_KEY` on the server and calls Gemini.
- `.gitignore` — Keeps `.env`, `.vercel`, and local files out of GitHub.

## Deploy to GitHub + Vercel

1. Push the contents of this folder (`index.html`, `api/analyze.js`, `.gitignore`, `README.md`) to your GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your repo (**Framework Preset: Other**).
3. Before or after deploying, open **Settings → Environment Variables** in Vercel and add:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** your **fresh** API key from [aistudio.google.com](https://aistudio.google.com)
   - *(Optional)* **Name:** `GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`)
4. **Redeploy** the project in Vercel so the new environment variable takes effect.
5. Open your live Vercel URL and test — your API key will never appear in GitHub, page source, or DevTools Network/Console.

> Note: Opening `index.html` directly via `file://` will not call `/api/analyze` because there is no server running locally. Use your deployed Vercel URL (or `npx vercel dev` locally with a `.env` file).

## AI Usage Note

Built with assistance from an AI coding assistant for UI customization, PDF upload (`pdf.js`), prompt persona switching, and the Vercel serverless API proxy.
