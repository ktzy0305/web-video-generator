# Frame video studio

React + TypeScript + Vite frontend for `service-tiktok-video-generator`. Components use Radix Themes, icons use Lucide, and DM Sans is bundled locally.

## Run locally

Use Node.js 22.12+ (Node 24 is pinned in `.nvmrc`).

Start the FastAPI backend on port 8000, with its OpenRouter key configured. Then:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. Vite proxies `/video-generation` to `http://127.0.0.1:8000`; no CORS configuration is needed for local development. To change the backend target, copy `.env.example` to `.env.local` and set `BACKEND_URL`.

The frontend never needs an OpenRouter API key. Do not put one in a `VITE_*` variable.

## Generation flow

- Prompt, image, audio, image + audio, and video modes use `POST /video-generation/create`.
- Image mode anchors the first frame. Combined image + audio mode sends both as input references.
- Media inputs accept public HTTPS URLs. Local uploads are not supported.
- Every active job is polled every five seconds, including jobs not selected in the preview. Terminal states stop polling.
- Completed jobs are fetched through the result endpoint and played/downloaded through the backend content endpoint. If a provider stream cannot be played directly, the preview loads the complete file into a temporary browser Blob URL, enabling playback and seeking even when the provider ignores byte ranges. This fallback waits for the full download and uses browser memory; object URLs are released when changing outputs or unmounting.
- Absolute backend URLs are converted to same-origin proxy paths, preserving regional origin and output index parameters.
- Failed status requests retry with backoff up to three times. Users can resume status checks without resubmitting a paid job. Submission requests are never automatically retried.
- Up to 20 jobs, prompts, and polling/result links are stored in this browser's local storage. Storage is best-effort. Clearing browser data removes history; it does not cancel an upstream job. Jobs submitted from other browsers are not listed.

The default form settings are portrait 9:16, 5 seconds, 720p, and generated audio, targeting the backend's default Seedance 2.5 model. If you change the backend model, review these UI settings against that model's capabilities. OpenRouter/provider retention limits still apply to downloads.

## Production

```sh
npm run build
```

Serve `dist/` as static files. Configure your web server to forward `/video-generation/*` to FastAPI on the **same origin**, before the SPA fallback. `BACKEND_URL` configures the development proxy only. Example Nginx locations:

```nginx
location /video-generation/ {
    proxy_pass http://127.0.0.1:8000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 120s;
}
location / {
    try_files $uri $uri/ /index.html;
}
```

Place the backend and frontend behind your application's authentication before a public deployment. The backend currently shares one OpenRouter account and has no end-user ownership checks.

## Checks

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Unit tests verify all five request mappings and validation. Browser tests mock the backend and verify submission, regional proxy URLs, completion, history restoration, provider failures, and the mobile layout. No paid generations are run by tests.
