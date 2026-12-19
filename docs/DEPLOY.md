# Deployment guide: Render API + Vercel frontend

The API and static UI are deployed separately. The frontend calls the API origin configured at build time with `VITE_API_URL`; the API only allows browser origins listed in `PAYPAUSE_CORS_ORIGINS`. Never put backend secrets in a `VITE_*` variable.

## 1. Deploy the backend to Render

1. Sign in to Render and open the dashboard.
2. Select **New +** → **Blueprint**.
3. Connect the GitHub repository containing PayPause and select its deployment branch.
4. Confirm Render found the repository-root `render.yaml`, then select **Apply**.
5. Open the created `paypause-api` web service.
6. Open **Environment**. Set `PAYPAUSE_CORS_ORIGINS` to a temporary exact origin such as `https://example.vercel.app`; replace it with the real production Vercel origin in step 10. Do not use `*`.
7. Confirm `PAYPAUSE_RATE_LIMIT` is `60/minute`, then select **Save, rebuild, and deploy**.
8. Wait for the service status to become **Live**. Open **Settings** and copy the service URL, for example `https://paypause-api.onrender.com`.
9. In a browser, open `<Render service URL>/api/health`. Confirm the response contains `status: "ok"` and an `ml_loaded` boolean.

## 2. Deploy the frontend to Vercel

1. Sign in to Vercel and select **Add New** → **Project**.
2. Import the same GitHub repository.
3. Keep the project root at the repository root so Vercel reads `vercel.json`.
4. Confirm the detected framework is **Vite**. The checked-in configuration uses `npm --prefix frontend ci`, `npm --prefix frontend run build`, and `frontend/dist`.
5. Expand **Environment Variables**. Add `VITE_API_URL` with the Render service origin only (for example `https://paypause-api.onrender.com`, without `/api`).
6. Select **Deploy** and wait for the deployment to finish.
7. Open the assigned Vercel production URL and test the Check page using a synthetic sample.

## 3. Restrict CORS to the deployed UI

1. Copy the exact Vercel production origin, including `https://` and excluding any path.
2. Return to Render → `paypause-api` → **Environment**.
3. Set `PAYPAUSE_CORS_ORIGINS` to that exact origin. For more than one explicit origin, use a comma-separated allow-list.
4. Select **Save, rebuild, and deploy** and wait for **Live**.
5. Reload the Vercel page. Confirm `/api/health`, the rule catalogue, and Check analysis work. A different browser origin must not receive an `Access-Control-Allow-Origin` response header.
6. If the Vercel API origin or domain changes, update `PAYPAUSE_CORS_ORIGINS` on Render and redeploy.

## 4. Production checks

- Confirm Render shows a healthy service and `/api/health` returns `status: "ok"` with an `ml_loaded` boolean.
- Confirm the browser can analyze a synthetic sample from the Vercel origin.
- Inspect browser network requests to ensure API calls use the configured HTTPS `VITE_API_URL`.
- Verify that logs contain no pasted message body, and that Render/Vercel analytics, tracing, and log drains do not capture request bodies.
- Review current CORS origin, CSP/security headers, rate limit, and deployment secrets before launch.
- Use `docs/VERIFY_BEFORE_DEPLOY.md` for the official-link and human-review checklist. Do not treat generated metrics as real-world results.

For local Docker deployment, set `VITE_API_URL=http://localhost:8000` and `PAYPAUSE_CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173` in the shell before `docker compose up --build`.
