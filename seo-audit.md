# Portfolio SEO audit

**Reviewed:** 12 December 2026  
**Scope:** Frontend source, API content model, route handling, and available public-site checks. The findings below are a snapshot of the initial review; the fixes listed after the summary have since been applied in the local projects.

## Executive summary

The portfolio has a good visual foundation, readable project URLs, a useful content model, and a page heading on each main route. It is **not yet fully SEO-ready**. The current HTML gives every route the same title and description, while most page content is rendered in the browser after JavaScript loads. I also found no local `robots.txt` or sitemap, and several pieces of public copy still read like placeholders.

The live domain could not be opened with the available browser tools during this review. I could not confirm its deployed HTML, HTTP status codes, crawl directives, live API records, Search Console indexing, or Core Web Vitals. Content findings below are based on the checked-in implementation and project details already supplied in this conversation.

## Fixes applied locally

- Added route-specific titles, descriptions, canonical URLs, Open Graph and Twitter metadata, robots directives, and JSON-LD for the home page, projects, and articles.
- Added production build-time rendering for the public routes and published project/article pages, plus an XML sitemap and `robots.txt`.
- Updated the site worker to serve generated route pages, return an actual 404 for unknown routes, resolve new project/article slugs from the public API, and refresh the sitemap from published API records.
- Removed sample portfolio records from production fallback behavior, replaced the About-page internal note with factual developer information supplied by Sujith, and removed generic project/article case-study filler.
- Added descriptive project-cover alt text and optional SEO title/description fields for project and service records in the backend schema, API, and admin editor.
- Updated homepage copy to identify Flutter and Node.js development.

The local production build completed. Its prerender step could not reach the live API in this environment, so the generated snapshot contains no live CMS records; a normal build with API access will pre-render currently published records. The API-backed worker routes and sitemap also require these worker changes to be deployed. The backend [SEO metadata migration](../../../../../Project/sjx_portifolio_api/database/migrations/003_seo_metadata.sql) has since been applied to the development database and the public API routes were verified locally. Production deployment and database migration remain pending.

Direct live-site checks remain outstanding because the domain was inaccessible from the available browser/network tools. Recheck page source, HTTP 404 behavior, sitemap contents, Search Console status, and Core Web Vitals after deployment.

## What is already working

- The site has separate, readable routes for projects, journal entries, services, about, and contact. Project and article pages use slugs rather than numeric IDs. See [App.jsx](src/App.jsx#L79).
- Main pages use visible headings and descriptive link text. The navigation is labelled for assistive technology.
- The API only returns records with `PUBLISHED` status, so drafts are not intended to become public search results. See the backend [content controller](../../../../../Project/sjx_portifolio_api/src/controllers/content.controller.js#L22).
- Article records already have `seo_title` and `seo_description` fields in the API and admin form. Those fields are not currently applied to the document’s `<head>`. See the backend [content schema](../../../../../Project/sjx_portifolio_api/src/controllers/content-create.controller.js#L22) and [admin form](src/AdminPage.jsx#L17).
- The root HTML has a title, description, viewport, and favicon. These are useful defaults, but they currently apply to every route. See [index.html](index.html#L3).

## Findings by priority

| Priority | Finding | Why it matters |
| --- | --- | --- |
| **P1** | **Every page shares one title and description.** `index.html` defines “Sujith — Creative Developer” and a general description. There is no route-specific metadata update in the app. | Search results for `/work/...`, `/journal/...`, `/services`, and `/about` cannot receive distinct titles and descriptions; social previews also lack page-specific content. |
| **P1** | **Most page content is client-rendered.** The initial HTML contains an empty React root, while content is fetched after the app starts. The worker sends the same `index.html` shell for unknown HTML routes. See [index.html](index.html#L11) and [worker/index.js](worker/index.js#L12). | Search engines that render JavaScript may eventually see the content, but crawlers and social preview bots that read the initial HTML can miss project and article details. The catch-all also risks returning an HTTP 200 shell for a route that becomes a client-side 404. |
| **P1** | **No `robots.txt` or sitemap is present in the frontend source.** | Crawlers have no explicit sitemap of the public routes and published project/article slugs. The live deployment could still add these separately, but that could not be verified. |
| **P1** | **Fallback sample content can appear when the API is unavailable.** Examples include “A practical web application,” `sample-web-application`, and sample journal entries. See [App.jsx](src/App.jsx#L12). | A production outage can show invented content in place of the actual portfolio. This can create thin or misleading URLs if crawlers index the fallback state. Keep sample data local to development, or use a clear empty/error state in production. |
| **P1** | **The About page contains internal placeholder copy.** It says the page is ready for the owner’s story and describes the current API. See [App.jsx](src/App.jsx#L229). | This is not useful to visitors and weakens the page’s credibility and relevance. Replace it with your experience, focus, and the types of products you build. |
| **P2** | **Project and service records have no SEO title/description fields.** Articles have them, but projects and services do not. The project detail view also shows generic challenge/approach text when case-study fields are empty. See the backend [content schema](../../../../../Project/sjx_portifolio_api/src/controllers/content-create.controller.js#L13) and [project page](src/App.jsx#L190). | Search snippets and detail pages need unique, accurate copy. Generic text makes separate projects look repetitive and leaves important search terms out. |
| **P2** | **Project cover images use empty alt text.** The project-card and project-detail images have `alt=""`. See [App.jsx](src/App.jsx#L168) and [App.jsx](src/App.jsx#L197). | The visible project title helps identify each linked card, but meaningful image descriptions would improve accessibility and image search. Store optional image alt text with each project, then use it on the cover. Decorative illustrations can keep empty alt text. |
| **P2** | **No structured data is present.** I found no JSON-LD for the person/site, software projects, or articles. | Structured data can clarify who the site represents and what each public project or article is. It does not guarantee enhanced search results, but it gives crawlers better context. |
| **P2** | **The homepage positioning is broad.** “Creative developer” and “digital experiences” sound polished but do not state your main searchable skills. | Make the first screen say that you build Flutter apps and Node.js APIs, if those are still the services you want to attract. Your project facts already include mobile apps, Play Store/iOS releases, payments, WebSockets, Pusher, and Zoom integrations. |

## Recommended content direction

Use distinct, factual copy for each public page. For the homepage, a more search-specific title could be **“Sujith Alpts | Flutter & Node.js Developer”**. A description could say: **“I build Flutter apps and Node.js APIs for mobile products, integrating payments, real-time messaging, and learning platforms.”** Treat this as a draft and adjust it to match the work you want more of.

For each project page, include the product name, what it does, your role, platforms released, the important integrations, and a concrete outcome. Use the facts you provided for RZQuick, MotoBIZ, MotoInspect, Oyster, CAAMS, Jomon’s Academy, and `instamojo_plus`. Give each project its own summary and case-study text rather than repeating the same template copy.

For journal entries, use one clear topic per article, a specific title, a concise excerpt, descriptive subheadings, and the existing SEO title/description fields. Publish only complete, original articles.

## Recommended implementation order

1. Render or pre-render each public route with its own title, meta description, canonical URL, Open Graph tags, and social card. Use article SEO fields for journal pages and add equivalent fields for projects/services where custom snippets are needed.
2. Generate `sitemap.xml` from the public static routes and currently published project/article/service slugs. Add `robots.txt` that points to it and keeps `/admin` out of search.
3. Stop serving sample portfolio data in production when the API fails. Return an honest empty/error state and avoid generating sample detail URLs.
4. Replace About and case-study placeholders with your own biography and project-specific details. Add descriptive alt text for portfolio covers.
5. Add accurate JSON-LD for your Person and WebSite, then Article and project structured data where the stored fields support it.
6. Once the live site is accessible, verify route status codes, rendered HTML, canonical tags, sitemap/robots responses, and mobile performance. Connect Search Console and inspect indexing reports for the deployed domain.

## Overall verdict

**Needs SEO work before calling it search-ready.** The most important gaps are route-specific metadata, crawlable pre-rendered page content, a sitemap/robots setup, and replacing fallback/placeholder copy. The website’s visual design and route structure are a solid base to build on.
