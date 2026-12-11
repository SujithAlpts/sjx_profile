# SJX Portfolio UI

A responsive, multipage portfolio frontend built around the SJX Portfolio API.

## Pages

- Home: featured projects, services, and recent writing
- Projects: category filter, project detail pages, technologies, and case study content
- Journal: article list and article detail pages
- Services: service descriptions and calls to action
- About: editable profile story (the current API has no profile endpoint)
- Contact: validated enquiry form posting to `POST /contact-enquiries`

The API provides published projects, articles, and services. The frontend reads from those public endpoints and submits enquiries. If the API is unavailable, it shows clearly labeled sample content so the layout remains previewable.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

The default API path is `/api/v1`. During local development, Vite proxies that path to `https://sjxtec.online` so browser CORS rules do not block requests. On the production portfolio hosted at `https://sjxtec.online`, the same relative path calls the API directly. If the frontend is hosted on another domain, set `VITE_API_BASE_URL` to the full API URL and allow that frontend origin in the backend's `CORS_ORIGIN`.

## Build

```bash
npm run build
```

The build uses the bundled Product Design prototype runtime for local preview and optional Sites hosting.

## Private content manager

The portfolio includes a direct `/admin` route, with no link to it in public navigation. It manages projects, articles, and services. Admin actions are sent through the same-origin `/admin-api` proxy; the API bearer key is only read by the local Vite server or the deployed site worker, never embedded in browser code. Sessions use an HttpOnly, SameSite cookie that expires after eight hours.

For local admin use, create a private `.env.local` from `.env.example` and set:

- `ADMIN_API_ORIGIN=https://sjxtec.online/api/v1` (or your backend API base)
- `ADMIN_LOGIN_PASSWORD` to a private password at least 16 characters long
- `ADMIN_API_KEY` to the backend's `ADMIN_API_KEY` value
- `ADMIN_SESSION_SECRET` to a separate random secret at least 32 characters long

Keep these settings out of source control and do not use the backend bearer key as the login password. For production, configure the same four values as private environment secrets on the host running `worker/index.js`. The backend must also be deployed with the new authenticated list/delete endpoints before production admin operations are available. The normal public portfolio reads do not require these admin secrets.

## Personalization to finish

- Replace the sample project/article copy after publishing your real content through the API.
- Add your bio, social links, and contact email to `src/App.jsx`; the backend does not currently store profile data.
- Update the hero positioning copy to match your preferred role and specialty.
