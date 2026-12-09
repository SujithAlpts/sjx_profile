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

## Personalization to finish

- Replace the sample project/article copy after publishing your real content through the API.
- Add your bio, social links, and contact email to `src/App.jsx`; the backend does not currently store profile data.
- Update the hero positioning copy to match your preferred role and specialty.
