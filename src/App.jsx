import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import AdminPage from './AdminPage.jsx';
import { articleSEO, pageSEO, projectSEO, usePageMetadata } from './seo.js';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BracketsCurly, CaretDown,
  Code, EnvelopeSimple, Globe, List, PaperPlaneTilt, Stack, WhatsappLogo,
  Newspaper, Sparkle, X,
} from '@phosphor-icons/react';

// In development, keep browser requests same-origin so Vite can proxy around the API's CORS policy.
const API = import.meta.env.DEV ? '/api/v1' : (import.meta.env.VITE_API_BASE_URL || '/api/v1');
const demoProjects = [
  { id: 'sample-1', title: 'A practical web application', slug: 'sample-web-application', summary: 'A useful digital product built around a clear, focused user need.', category: 'Web application', cover_image_url: '/assets/terrain-project.jpg', technologies: ['React', 'Node.js', 'API'] },
  { id: 'sample-2', title: 'A focused product tool', slug: 'sample-product-tool', summary: 'A considered interface that brings a complex workflow into focus.', category: 'Product tool', cover_image_url: '/assets/workspace-project.jpg', technologies: ['TypeScript', 'Product design'] },
  { id: 'sample-3', title: 'An experimental experience', slug: 'sample-experience', summary: 'A playful exploration of interaction, motion, and modern web technology.', category: 'Web experience', cover_image_url: '/assets/bridge-project.jpg', technologies: ['Web', 'Interaction'] },
];
const demoArticles = [
  { id: 'sample-a', title: 'A practical approach to building for the web', slug: 'practical-approach', excerpt: 'Notes on making useful things with care.', author_name: 'SJX', published_at: '2026-12-01', category: 'Development' },
  { id: 'sample-b', title: 'Thinking about product and development', slug: 'product-and-development', excerpt: 'A few ideas on process, focus, and craft.', author_name: 'SJX', published_at: '2026-11-18', category: 'Process' },
  { id: 'sample-c', title: 'Keeping software useful over time', slug: 'software-over-time', excerpt: 'Small decisions that help a product last.', author_name: 'SJX', published_at: '2026-10-29', category: 'Technology' },
];
const demoServices = [
  { id: 's1', title: 'Web development', slug: 'web-development', summary: 'Custom, responsive, accessible builds for the web.', description: 'From first idea to launch, I build thoughtful digital experiences with a strong technical foundation.' },
  { id: 's2', title: 'Product development', slug: 'product-development', summary: 'From an idea to a useful, reliable product.', description: 'Shape a focused product experience, then build and refine it with care.' },
  { id: 's3', title: 'Technical support', slug: 'technical-support', summary: 'Integrations, improvements, and ongoing care.', description: 'Practical technical help for improving an existing product and keeping it moving.' },
];
const companyOrbitLogos = [
  { name: 'MotoXchange', src: '/assets/company-logos/motoxchange.png' },
  { name: 'RZQuick', src: '/assets/company-logos/rzquick.png' },
  { name: 'Alp-Ts', src: '/assets/company-logos/alpts.png' },
  { name: 'CourseNidhi', src: '/assets/company-logos/coursenidhi.png' },
];
const fallbackProjects = import.meta.env.DEV ? demoProjects : [];
const fallbackArticles = import.meta.env.DEV ? demoArticles : [];
const fallbackServices = import.meta.env.DEV ? demoServices : [];
function resolveArticleImage(value) {
  if (!value || /^https?:\/\//i.test(value) || value.startsWith('data:')) return value;
  const base = API.replace(/\/$/, '');
  return value.startsWith('/api/v1/') ? `${base}${value.slice('/api/v1'.length)}` : value;
}

async function getJson(path, signal) {
  const response = await fetch(`${API}${path}`, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  const result = await response.json();
  return result.data;
}

function useApi(path, fallback) {
  const cached = globalThis.__SJX_PRERENDER_DATA__?.[path];
  const hasCached = cached !== undefined;
  const initial = hasCached ? cached : fallback;
  const [state, setState] = useState({ path, data: Array.isArray(initial) ? initial : initial ? [initial] : [], loading: !hasCached, live: hasCached, error: '' });
  useEffect(() => {
    const controller = new AbortController();
    setState((current) => ({ ...current, path, loading: true, error: '' }));
    getJson(path, controller.signal)
      .then((data) => setState({ path, data: Array.isArray(data) ? data : data ? [data] : [], loading: false, live: true, error: '' }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.warn(`[portfolio-api] ${path}`, error);
          setState((current) => ({ ...current, path, loading: false, live: current.live, error: current.data.length ? '' : 'API unavailable' }));
        }
      });
    return () => controller.abort();
  }, [path]);
  const pathMatches = state.path === path;
  return { ...state, data: pathMatches ? state.data : (Array.isArray(fallback) ? fallback : fallback ? [fallback] : []), loading: !pathMatches || state.loading };
}

export function App() {
  const location = useLocation();
  const lastTrackedPath = useRef(null);
  useEffect(() => {
    const currentPath = location.pathname;
    const previousPath = lastTrackedPath.current;
    lastTrackedPath.current = currentPath;
    if (!previousPath || previousPath === currentPath || currentPath.startsWith('/admin')) return undefined;

    const timer = window.setTimeout(() => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'sjx_virtual_page_view',
        page_path: currentPath,
        page_title: document.title,
        page_location: `${window.location.origin}${currentPath}`,
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (document.documentElement.classList.contains('prerendered')) {
      document.querySelectorAll('[data-reveal]').forEach((item) => item.setAttribute('data-visible', 'true'));
      document.documentElement.classList.remove('prerendered');
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-reveal]').forEach((item) => item.setAttribute('data-visible', 'true'));
      return;
    }
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-visible', 'true');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
    const observe = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches('[data-reveal]')) revealObserver.observe(node);
      node.querySelectorAll?.('[data-reveal]').forEach((item) => revealObserver.observe(item));
    };
    document.querySelectorAll('[data-reveal]').forEach((item) => revealObserver.observe(item));
    const mutations = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(observe)));
    mutations.observe(document.querySelector('#root'), { childList: true, subtree: true });
    return () => { revealObserver.disconnect(); mutations.disconnect(); };
  }, [location.pathname]);
  return <><a className="skip-link" href="#main-content">Skip to content</a><SiteHeader /><div id="main-content" tabIndex="-1"><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/work" element={<ProjectsPage />} />
    <Route path="/work/:slug" element={<ProjectPage />} />
    <Route path="/journal" element={<JournalPage />} />
    <Route path="/journal/:slug" element={<ArticlePage />} />
    <Route path="/services" element={<ServicesPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/admin" element={<AdminPage />} />
    <Route path="*" element={<NotFound />} />
  </Routes></div><SiteFooter /></>;
}

function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return <header className="site-header"><div className="header-inner">
    <Link className="brand" to="/" aria-label="Sujith portfolio home" onClick={close}>Sujith<span>.</span></Link>
    <button className="menu-toggle" type="button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <List size={22} />}</button>
    <nav className={open ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
      <NavLink to="/work" onClick={close}>Work</NavLink><NavLink to="/journal" onClick={close}>Journal</NavLink><NavLink to="/services" onClick={close}>Services</NavLink><NavLink to="/about" onClick={close}>About</NavLink><NavLink to="/contact" onClick={close}>Contact</NavLink>
    </nav>
    <Link className="header-cta" to="/contact" onClick={close}>Let’s talk <ArrowUpRight size={16} weight="bold" /></Link>
  </div></header>;
}

function Eyebrow({ children, line = true }) { return <div className={`eyebrow${line ? ' with-line' : ''}`}><span>{children}</span></div>; }
function ArrowLink({ to, children, light = false }) { return <Link className={`text-link${light ? ' light' : ''}`} to={to}>{children}<ArrowRight size={18} weight="bold" /></Link>; }
function Notice({ message }) { return message ? <div className="api-notice" role="status"><span className="notice-dot" />{message}</div> : null; }

function Home() {
  usePageMetadata(pageSEO.home);
  useEffect(() => {
    const orbit = document.querySelector('.hero-orbit');
    const planets = document.querySelector('.hero-orbit-planets');
    const marks = [...(planets?.querySelectorAll('.hero-orbit-mark') || [])];
    if (!orbit || !planets || !marks.length) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const duration = () => window.matchMedia('(max-width: 700px)').matches ? 48000 : 32000;
    let frame = 0;
    let startTime = null;
    let pausedAt = null;
    let pausedDuration = 0;

    const placeMarks = (time, keepAnimating = true) => {
      // Use the untransformed orbit box, then rotate each position by the
      // same -12deg as the ellipse stroke. This lets each planet change depth.
      const width = planets.clientWidth;
      const height = planets.clientHeight;
      const orbitWidth = orbit.clientWidth;
      const orbitHeight = orbit.clientHeight;
      const offsetX = (width - orbitWidth) / 2;
      const offsetY = (height - orbitHeight) / 2;
      const rx = Math.max(0, orbitWidth / 2 - 0.5);
      const ry = Math.max(0, orbitHeight / 2 - 0.5);
      const tilt = -12 * Math.PI / 180;
      const cosTilt = Math.cos(tilt);
      const sinTilt = Math.sin(tilt);
      const elapsed = reducedMotion.matches ? 0 : ((time - startTime - pausedDuration) % duration()) / duration();
      marks.forEach((mark, index) => {
        const angle = elapsed * Math.PI * 2 + (index * Math.PI * 2) / marks.length;
        const x = rx * Math.cos(angle);
        const y = ry * Math.sin(angle);
        mark.style.left = `${offsetX + orbitWidth / 2 + x * cosTilt - y * sinTilt}px`;
        mark.style.top = `${offsetY + orbitHeight / 2 + x * sinTilt + y * cosTilt}px`;
        mark.style.zIndex = Math.sin(angle) > 0 ? '2' : '0';
      });
      if (keepAnimating && !reducedMotion.matches) frame = window.requestAnimationFrame(placeMarks);
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (!reducedMotion.matches && !pausedAt) {
        frame = window.requestAnimationFrame(placeMarks);
      }
    };
    const onMotionChange = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(placeMarks);
    };
    const onPointerEnter = () => {
      if (pausedAt !== null) return;
      pausedAt = performance.now();
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const onPointerLeave = () => {
      if (pausedAt === null) return;
      pausedDuration += performance.now() - pausedAt;
      pausedAt = null;
      frame = window.requestAnimationFrame(placeMarks);
    };
    const observer = new ResizeObserver(() => placeMarks(performance.now(), false));
    observer.observe(planets);
    observer.observe(orbit);
    planets.addEventListener('pointerenter', onPointerEnter);
    planets.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    reducedMotion.addEventListener?.('change', onMotionChange);
    startTime = performance.now();
    frame = window.requestAnimationFrame(placeMarks);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      planets.removeEventListener('pointerenter', onPointerEnter);
      planets.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotion.removeEventListener?.('change', onMotionChange);
    };
  }, []);
  const projects = useApi('/projects?page=1&limit=3', fallbackProjects);
  const articles = useApi('/articles?page=1&limit=3', fallbackArticles);
  const services = useApi('/services?page=1&limit=3', fallbackServices);
  const [expandedServiceIndex, setExpandedServiceIndex] = useState(0);
  const projectList = projects.data.slice(0, 3);
  const articleList = articles.data.slice(0, 3);
  const liveConnected = projects.live && articles.live && services.live;
  const liveHasContent = projects.data.length + articles.data.length + services.data.length > 0;
  const requestsSettled = [projects, articles, services].every((request) => !request.loading);
  const apiMessage = liveConnected
    ? (!liveHasContent ? 'Connected to the live API. Publish projects, articles, and services to fill these sections.' : '')
    : requestsSettled
      ? (import.meta.env.DEV ? 'Showing editable sample content because the live API is unavailable.' : 'Published content is temporarily unavailable.')
      : 'Loading published content from the live API…';
  const featured = projects.loading ? null : projects.data[0];
  return <main>
    <section className="hero">
      <div className="hero-copy" data-reveal><div className="hero-vertical-label">Flutter &amp; Node.js developer</div><Eyebrow>Mobile products &amp; APIs</Eyebrow><div className="hero-title-orbit"><div className="hero-orbit" aria-hidden="true" /><div className="hero-orbit-planets" role="img" aria-label="Orbiting company emblems: MotoXchange, RZQuick, Alp-Ts, and CourseNidhi">{companyOrbitLogos.map((company) => <span className="hero-orbit-mark" key={company.name}><img src={company.src} alt="" /></span>)}</div><h1>I build digital products that <span className="hero-phrase">move people<span className="hero-dot">.</span></span></h1></div><p className="hero-lede">I’m Sujith — a Flutter and Node.js developer building mobile apps, APIs, and the integrations that bring products together.</p><div className="hero-actions"><Link className="button button-lime" to="/work">Explore my work <ArrowUpRight size={18} weight="bold" /></Link><Link className="button button-outline" to="/about">A little about me <ArrowRight size={17} weight="bold" /></Link></div><div className="hero-note"><span className="status-pulse" /> Available for thoughtful projects</div></div>
      <div className="hero-visual" data-reveal style={{ '--reveal-delay': '140ms' }}><div className="hero-dark-panel" /><div className="hero-lime-panel" /><article className="hero-project-preview"><div className="preview-browser-bar"><span className="browser-dots"><i /><i /><i /></span><span className="preview-domain">{featured?.slug ? `${featured.slug}.studio` : 'selected-work.studio'}</span><ArrowUpRight size={15} /></div><div className="preview-site-nav"><span>S.</span><span>Work&nbsp;&nbsp;&nbsp; Studio&nbsp;&nbsp;&nbsp; Journal</span><span>Contact</span></div><div className="preview-image"><img src={featured?.cover_image_url || '/assets/terrain-project.jpg'} alt={featured ? featured.title : 'Monochrome architecture opening onto a mountain horizon'} /></div><div className="preview-content"><div><span className="preview-kicker">{featured ? (featured.category || 'Featured project') : 'Portfolio preview'}</span><h2>{featured?.title || 'Your next project, made real.'}</h2><p>{featured?.summary || 'A considered digital experience, shaped around people and built to last.'}</p></div><Link to={featured ? `/work/${featured.slug}` : '/work'} aria-label={featured ? `View ${featured.title}` : 'Explore selected work'}><ArrowUpRight size={18} /></Link></div></article></div>
    </section>
    <div className="wrap api-status-wrap"><Notice message={apiMessage} /></div>
    <section className="section work-section wrap" id="work" data-reveal><div className="section-heading"><div><Eyebrow>Featured projects</Eyebrow><h2>Selected <span className="marker">work.</span></h2></div><p>A few recent builds that show how ideas become useful, maintainable products.</p><ArrowLink to="/work">View all projects</ArrowLink></div>
      <div className="project-grid">{projectList.length ? projectList.map((project, i) => <ProjectCard key={project.id || project.slug} project={project} index={i} />) : <EmptyState title="Projects are on the way" copy="Published projects will appear here." />}</div>
    </section>
    <section className="services-strip wrap" data-reveal>
      <div className="services-intro"><Eyebrow>Services</Eyebrow><h2>How I can <span className="marker">help.</span></h2><p>Development, technical partnership, and creative implementation to bring your ideas to life.</p></div>
      <div className="service-list" aria-label="Services">
        {services.data.length ? services.data.slice(0, 3).map((service, i) => {
          const isExpanded = expandedServiceIndex === i;
          const detailId = `home-service-detail-${i}`;
          const serviceIcon = i === 0 ? <Code size={24} weight="regular" /> : i === 1 ? <Stack size={24} weight="regular" /> : <BracketsCurly size={24} weight="regular" />;
          const expandedIcon = i === 1 ? <Stack size={78} weight="light" /> : <BracketsCurly size={78} weight="light" />;
          return <article className={`service-item${isExpanded ? ' is-expanded' : ''}`} key={service.id || service.slug}>
            <span className="service-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <div className="service-item-body">
              <button className="service-row" type="button" aria-expanded={isExpanded} aria-controls={detailId} onClick={() => setExpandedServiceIndex(isExpanded ? null : i)}>
                <span className="service-icon" aria-hidden="true">{serviceIcon}</span>
                <span className="service-row-title">{service.title}</span>
                <CaretDown className={`service-toggle${isExpanded ? ' is-open' : ''}`} size={20} aria-hidden="true" />
              </button>
              {isExpanded && <div className="service-detail-row" id={detailId}>
                <p>{service.summary || service.description}</p>
                <div className="service-detail-visual" aria-hidden="true">
                  {i === 0 ? <img src="/assets/services-browser-illustration.png" alt="" /> : <span>{expandedIcon}</span>}
                </div>
                <Link className="service-detail-cta" to="/services" aria-label={`Explore ${service.title}`}><ArrowUpRight size={21} weight="bold" /></Link>
              </div>}
            </div>
          </article>;
        }) : <p className="service-empty">No services published yet.</p>}
      </div>
    </section>
    <section className="journal-preview wrap" data-reveal><div className="journal-title"><Eyebrow>Latest writing</Eyebrow><h2>From the <span className="marker">journal.</span></h2><p>Notes on development, process, and the craft of building for the web.</p><ArrowLink to="/journal">Read all articles</ArrowLink></div><div className="article-list">{articleList.length ? articleList.map((article, i) => <ArticleRow article={article} index={i} key={article.id || article.slug} />) : <EmptyState title="Writing is on the way" copy="Published articles will appear here." />}</div></section>
    <ContactBanner />
  </main>;
}

function ProjectCard({ project, index = 0 }) {
  const art = project.cover_image_url || `/assets/${['terrain-project.jpg', 'workspace-project.jpg', 'bridge-project.jpg'][index % 3]}`;
  const tech = Array.isArray(project.technologies) ? project.technologies.slice(0, 3) : [];
  return <Link className="project-card" to={`/work/${project.slug}`} data-reveal style={{ '--reveal-delay': `${index * 90}ms` }}><div className={`project-image project-image-${index % 3}`}><img src={art} alt={project.cover_image_alt || `${project.title} project preview`} loading={index > 0 ? 'lazy' : 'eager'} /><span className="project-index">0{index + 1}</span><span className="project-open"><ArrowUpRight size={22} weight="bold" /></span></div><div className="project-card-copy"><span className="project-category">{project.category || 'Featured project'}</span><h3>{project.title}</h3><p>{project.summary}</p>{tech.length > 0 && <div className="tag-row">{tech.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>}</div></Link>;
}

function ArticleRow({ article, index = 0 }) {
  const date = article.published_at ? new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date(article.published_at)) : 'Journal';
  const thumbnail = resolveArticleImage(article.cover_image_url);
  return <Link className="article-row" to={`/journal/${article.slug}`}>{thumbnail ? <img className="article-thumb" src={thumbnail} alt="" loading="lazy" /> : <span className={`article-icon article-icon-${index % 3}`}><Newspaper size={27} weight="duotone" /></span>}<span className="article-meta">{article.category || 'Notes'} <i /> {date}</span><strong>{article.title}</strong><span className="article-arrow"><ArrowUpRight size={20} /></span></Link>;
}

function PageIntro({ label, title, copy, children }) { return <section className="page-intro wrap" data-reveal><Eyebrow>{label}</Eyebrow><h1>{title}</h1>{copy && <p>{copy}</p>}{children}</section>; }
function ProjectsPage() {
  usePageMetadata(pageSEO.work);
  const [category, setCategory] = useState('');
  const path = `/projects?page=1&limit=30${category ? `&category=${encodeURIComponent(category)}` : ''}`;
  const { data, live, error } = useApi(path, fallbackProjects);
  const categories = [...new Set(data.map((item) => item.category).filter(Boolean))];
  const visibleData = category ? data.filter((project) => (project.category || '').toLowerCase() === category.toLowerCase()) : data;
  const updateCategory = (event) => setCategory(event.currentTarget.value);
  return <main><PageIntro label="Selected work" title={<>Projects that turn ideas into <span className="marker">useful things.</span></>} copy="A selection of practical builds, product experiments, and digital experiences." /><div className="wrap"><Notice message={!live ? error : ''} /><div className="filter-bar"><span>{visibleData.length} {visibleData.length === 1 ? 'project' : 'projects'}</span><label>Filter by category <CaretDown size={15} /><select value={category} onChange={updateCategory} onInput={updateCategory} aria-label="Filter projects by category"><option value="">All projects</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label></div><div className="project-grid project-grid-page">{visibleData.length ? visibleData.map((project, i) => <ProjectCard project={project} index={i} key={project.id || project.slug} />) : <EmptyState title="No projects found" copy="Try another category, or check back soon." />}</div></div><ContactBanner /></main>;
}

function ProjectPage() {
  const { slug } = useParams();
  const { data, loading } = useApi(`/projects/${slug}`, fallbackProjects.find((item) => item.slug === slug) || null);
  const project = Array.isArray(data) ? data[0] : data;
  usePageMetadata(project ? projectSEO(project) : loading
    ? { title: 'Project | Sujith Alpts', description: 'A selected project by Sujith Alpts.', path: `/work/${slug}`, type: 'article' }
    : { ...pageSEO.notFound, path: `/work/${slug}`, noindex: true });
  if (loading) return <main><Loading /></main>;
  if (!project) return <NotFound />;
  const technologies = project.technologies || [];
  return <main><div className="wrap detail-top"><Link className="back-link" to="/work"><ArrowLeft size={17} /> All projects</Link></div><article className="detail-page wrap" data-reveal><div className="detail-kicker"><Eyebrow>{project.category || 'Project'}</Eyebrow><span>{project.published_at ? new Date(project.published_at).getFullYear() : 'Selected work'}</span></div><h1>{project.title}</h1><p className="detail-lede">{project.summary}</p><img className="detail-cover" src={project.cover_image_url} alt={project.cover_image_alt || `${project.title} project preview`} />{technologies.length > 0 && <div className="detail-tags"><strong>Built with</strong>{technologies.map((tech) => <span className="tag" key={tech}>{tech}</span>)}</div>}<div className="case-study">{project.problem_statement && <section><Eyebrow>The challenge</Eyebrow><p>{project.problem_statement}</p></section>}{(project.solution_overview || project.case_study_content) && <section><Eyebrow>The approach</Eyebrow><p>{project.solution_overview || project.case_study_content}</p></section>}{project.role_description && <section><Eyebrow>My role</Eyebrow><p>{project.role_description}</p></section>}{project.demo_url && <a className="button button-lime" href={project.demo_url} target="_blank" rel="noreferrer">Visit project <ArrowUpRight size={18} /></a>}</div></article><ContactBanner /></main>;
}

function JournalPage() {
  usePageMetadata(pageSEO.journal);
  const { data, live, error } = useApi('/articles?page=1&limit=30', fallbackArticles);
  return <main><PageIntro label="The journal" title={<>Notes on making things for the <span className="marker">web.</span></>} copy="Ideas, lessons, and useful details from the work of building digital products." /><section className="wrap journal-page"><Notice message={!live ? error : ''} /><div className="article-list article-list-page">{data.length ? data.map((article, i) => <ArticleRow article={article} index={i} key={article.id || article.slug} />) : <EmptyState title="No articles published yet" copy="New writing will appear here." />}</div></section></main>;
}

function ArticlePage() {
  const { slug } = useParams();
  const { data, loading } = useApi(`/articles/${slug}`, fallbackArticles.find((item) => item.slug === slug) || null);
  const article = Array.isArray(data) ? data[0] : data;
  const articleCover = resolveArticleImage(article?.cover_image_url);
  usePageMetadata(article ? articleSEO({ ...article, cover_image_url: articleCover }) : loading
    ? { title: 'Journal | Sujith Alpts', description: 'An article from the journal by Sujith Alpts.', path: `/journal/${slug}`, type: 'article' }
    : { ...pageSEO.notFound, path: `/journal/${slug}`, noindex: true });
  if (loading) return <main><Loading /></main>;
  if (!article) return <NotFound />;
  const date = article.published_at ? new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(article.published_at)) : 'Journal';
  const blocks = formatArticleBody(article);
  const headings = blocks.filter((block) => block.type === 'heading' && block.level <= 2);
  const headingIds = makeHeadingIds(headings);
  const readMinutes = estimateReadMinutes(blocks);
  return <main><div className="wrap detail-top"><Link className="back-link" to="/journal"><ArrowLeft size={17} /> All writing</Link></div><article className="detail-page article-detail wrap" data-reveal><div className="detail-kicker"><Eyebrow>{article.category || 'Journal'}</Eyebrow><span>{date} · by {article.author_name || 'SJX'} · {readMinutes} min read</span></div><h1>{article.title}</h1><p className="detail-lede">{article.excerpt}</p>{articleCover && <img className="article-cover" src={articleCover} alt={article.cover_image_alt || `Illustration for ${article.title}`} />}{headings.length >= 3 && <nav className="article-toc" aria-label="Table of contents"><strong>In this article</strong><ol>{headings.map((heading, index) => <li key={headingIds[index]}><a href={`#${headingIds[index]}`}>{heading.text}</a></li>)}</ol></nav>}<div className="markdown-copy">{renderArticleBlocks(blocks, headingIds)}</div></article><ContactBanner /></main>;
}

function makeHeadingIds(headings) {
  const used = new Map();
  return headings.map(({ text }) => {
    const base = text.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-') || 'section';
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  });
}

function estimateReadMinutes(blocks) {
  const words = blocks.filter((block) => block.type !== 'code' && block.type !== 'image' && block.type !== 'rule')
    .map((block) => block.items ? block.items.join(' ') : block.text || '')
    .join(' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function renderArticleBlocks(blocks, headingIds) {
  let headingIndex = 0;
  return blocks.map((block, index) => {
    if (block.type !== 'heading' || block.level > 2) return renderArticleBlock(block, index);
    const id = headingIds[headingIndex++];
    const HeadingTag = block.level <= 2 ? 'h2' : 'h3';
    return <HeadingTag id={id} key={index}>{renderInlineMarkdown(block.text, index)}</HeadingTag>;
  });
}

function formatArticleBody(article) {
  return formatMarkdown(article.body || article.excerpt || '');
}

function formatMarkdown(markdown) {
  const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  const fence = (line) => /^\s*(```+|~~~+)\s*([\w.+-]*)\s*$/.exec(line);
  const startsBlock = (line) => /^(#{1,6}\s|>\s?|[-*+]\s+|\d+[.)]\s+|[-*_]{3,}\s*$|!\[[^\]]*\]\([^)]+\)$)/.test(line) || Boolean(fence(line));
  let index = 0;
  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) { index += 1; continue; }
    const openingFence = fence(lines[index]);
    if (openingFence) {
      const code = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith(openingFence[1])) code.push(lines[index++]);
      if (index < lines.length) index += 1;
      blocks.push({ type: 'code', language: openingFence[2], text: code.join('\n') });
      continue;
    }
    if (/^\s*(?:\{|\[)\s*$/.test(lines[index])) {
      const first = lines[index].trim()[0];
      const closing = first === '{' ? '}' : ']';
      const candidate = [];
      let cursor = index;
      while (cursor < lines.length) {
        candidate.push(lines[cursor]);
        if (lines[cursor].trim() === closing) break;
        cursor += 1;
      }
      if (cursor < lines.length && candidate.some((item) => /^\s*["'][\w-]+["']\s*:/.test(item))) {
        blocks.push({ type: 'code', language: 'JSON', text: candidate.join('\n').trim() });
        index = cursor + 1;
        continue;
      }
    }
    const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line);
    if (image) { blocks.push({ type: 'image', alt: image[1], src: image[2] }); index += 1; continue; }
    const nextContent = lines.slice(index + 1).find((item) => item.trim());
    const simpleDiagramLabel = /^[A-Za-z][A-Za-z0-9 /&-]{0,50}$/;
    const diagramGlyph = /^\s*(?:\||v|\+[-+|]+.*)$/;
    if (simpleDiagramLabel.test(line) && nextContent && diagramGlyph.test(nextContent)) {
      const candidate = [];
      let cursor = index;
      while (cursor < lines.length && (simpleDiagramLabel.test(lines[cursor].trim()) || diagramGlyph.test(lines[cursor]) || !lines[cursor].trim())) {
        candidate.push(lines[cursor]);
        cursor += 1;
      }
      const content = candidate.filter((item) => item.trim());
      if (content.length >= 5 && content.filter((item) => diagramGlyph.test(item)).length >= 2) {
        blocks.push({ type: 'code', language: 'Diagram', text: candidate.join('\n').trim() });
        index = cursor;
        continue;
      }
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) { blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] }); index += 1; continue; }
    const plainHeading = /^(Introduction|What Is MCP\?|MCP Architecture|Core MCP Concepts|Tools|Resources|Prompts|Building an MCP Integration|MCP in Enterprise Applications|Security Considerations|Benefits of MCP|Conclusion)$/.exec(line);
    if (plainHeading) { blocks.push({ type: 'heading', level: 2, text: plainHeading[1] }); index += 1; continue; }
    if (/^([-*_])\1\1+\s*$/.test(line)) { blocks.push({ type: 'rule' }); index += 1; continue; }
    if (line.startsWith('>')) {
      const quote = [];
      while (index < lines.length && lines[index].trim().startsWith('>')) quote.push(lines[index++].trim().replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }
    const isOrdered = /^\d+[.)]\s+/.test(line);
    const isUnordered = /^[-*+]\s+/.test(line);
    if (isOrdered || isUnordered) {
      const items = [];
      const pattern = isOrdered ? /^\d+[.)]\s+/ : /^[-*+]\s+/;
      while (index < lines.length && pattern.test(lines[index].trim())) items.push(lines[index++].trim().replace(pattern, ''));
      blocks.push({ type: isOrdered ? 'ordered-list' : 'unordered-list', items });
      continue;
    }
    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !startsBlock(lines[index].trim())) paragraph.push(lines[index++].trim());
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
  }
  return blocks;
}

function renderArticleBlock(block, index) {
  if (block.type === 'code') return <section className="article-code-block" key={index} aria-label={`${block.language || 'Code'} code example`}><div className="article-code-label">{block.language || 'Code'}</div><pre><code>{block.text}</code></pre></section>;
  if (block.type === 'image') return <figure className="article-inline-figure" key={index}><img src={resolveArticleImage(block.src)} alt={block.alt} loading="lazy" />{block.alt && <figcaption>{block.alt}</figcaption>}</figure>;
  if (block.type === 'rule') return <hr className="article-rule" key={index} />;
  if (block.type === 'quote') return <blockquote key={index}><p>{renderInlineMarkdown(block.text, index)}</p></blockquote>;
  if (block.type === 'unordered-list' || block.type === 'ordered-list') {
    const ListTag = block.type === 'ordered-list' ? 'ol' : 'ul';
    return <ListTag key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInlineMarkdown(item, `${index}-${itemIndex}`)}</li>)}</ListTag>;
  }
  if (block.type === 'heading') {
    const HeadingTag = block.level <= 2 ? 'h2' : 'h3';
    return <HeadingTag key={index}>{renderInlineMarkdown(block.text, index)}</HeadingTag>;
  }
  return <p key={index}>{renderInlineMarkdown(block.text, index)}</p>;
}

function renderInlineMarkdown(text, keyPrefix) {
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\((?:https?:\/\/|mailto:)[^)]+\))/g;
  const nodes = [];
  let cursor = 0;
  let match;
  let part = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${part++}`;
    if (token.startsWith('`')) nodes.push(<code className="article-inline-code" key={key}>{token.slice(1, -1)}</code>);
    else if (token.startsWith('**') || token.startsWith('__')) nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith('*') || token.startsWith('_')) nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    else {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      nodes.push(<a href={link[2]} key={key} target={link[2].startsWith('http') ? '_blank' : undefined} rel={link[2].startsWith('http') ? 'noreferrer' : undefined}>{link[1]}</a>);
    }
    cursor = pattern.lastIndex;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function ServicesPage() {
  usePageMetadata(pageSEO.services);
  const { data, live, error } = useApi('/services?page=1&limit=30', fallbackServices);
  return <main><PageIntro label="Services" title={<>Good work, built with <span className="marker">care.</span></>} copy="Flexible development support for ideas at every stage, from first sketch to ongoing improvement." /><section className="wrap service-page" data-reveal><Notice message={!live ? error : ''} /><div className="service-catalog">{data.length ? data.map((service, i) => <article className="service-detail" key={service.id || service.slug}><span className="service-number">0{i + 1}</span><div><h2>{service.title}</h2><p>{service.description || service.summary}</p>{service.deliverables && <p className="deliverables">{Array.isArray(service.deliverables) ? service.deliverables.join(' · ') : service.deliverables}</p>}</div><div className="service-action">{service.starting_price_text && <span>{service.starting_price_text}</span>}<Link className="round-link" to="/contact" aria-label={`Discuss ${service.title}`}><ArrowUpRight size={20} /></Link></div></article>) : <EmptyState title="No services published yet" copy="Published service offerings will appear here." />}</div></section><ContactBanner /></main>;
}

function AboutPage() {
  usePageMetadata(pageSEO.about);
  return <main className="about-page"><PageIntro label="About Sujith" title={<>Thoughtful products.<br /><span className="marker">Careful engineering.</span></>} copy="I’m a Flutter and Node.js developer with 3 years of experience building mobile products, APIs, and integrations." /><section className="wrap about-overview" data-reveal><div className="about-overview-copy"><Eyebrow>Based in Kerala, India</Eyebrow><h2>From idea to<br />something useful.</h2><p>I work across the product—from mobile interfaces and backend APIs to integrations that bring systems together. My focus is on reliable implementation, clear communication, and software that is ready for real people to use.</p><p>My experience spans automotive platforms, learning products, creative services, and payment tooling. I’ve shipped apps for Android and iOS, built Node.js services, and worked with real-time messaging, payments, Zoom, and MCP integrations. I also created and maintain the Instamojo Plus Flutter package.</p><div className="about-facts"><div><strong>3 years</strong><span>professional experience</span></div><div><strong>Mulloor, Vizhinjam</strong><span>Near Vizhinjam International Sea Port · Thiruvananthapuram, Kerala · IST (UTC+5:30)</span></div></div></div><div className="about-art"><img src="/assets/about-developer-workspace.jpg" alt="A mobile developer workspace with a laptop, phone, and neon green light" /></div></section><section className="wrap experience-section" data-reveal><div className="experience-heading"><Eyebrow>Experience</Eyebrow><h2>Where I’ve<br />made an impact.</h2></div><div className="experience-list"><article className="experience-item"><div className="experience-date">Jan 1, 2026 — Present</div><div><h3>Senior Software Engineer</h3><p className="experience-company">Motoxchange Solutions Pvt Ltd</p><p>Lead Flutter development for Android and iOS while contributing to Node.js backend services and MCP integrations.</p></div><span className="experience-type">Full time</span></article><article className="experience-item"><div className="experience-date">Oct 2025 — Mar 2026</div><div><h3>Mobile App Developer</h3><p className="experience-company">RZ Quick Pvt Ltd</p><p>Freelance mobile development engagement alongside my full-time roles.</p></div><span className="experience-type">Freelance · concurrent</span></article><article className="experience-item"><div className="experience-date">Dec 6, 2023 — Dec 31, 2025</div><div><h3>Flutter Developer</h3><p className="experience-company">Alpturnkey Solutions Private Ltd</p><p>Developed Flutter mobile applications and contributed to their release and ongoing product delivery.</p></div><span className="experience-type">Full time</span></article></div></section><ContactBanner /></main>;
}

function ContactPage() {
  usePageMetadata(pageSEO.contact);
  const contactRequest = useApi('/contact-details', null);
  const contactDetails = contactRequest.data?.[0];
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(event) {
    event.preventDefault(); setStatus('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    payload.name = String(payload.name || '').trim();
    payload.email = String(payload.email || '').trim();
    payload.message = String(payload.message || '').trim();
    if (payload.name.length < 2) { setStatus('Please enter your name (at least 2 characters).'); return; }
    if (payload.message.length < 10) { setStatus('Please add a message with at least 10 characters.'); return; }
    payload.source_page = '/contact';
    setSending(true);
    try {
      const response = await fetch(`${API}/contact-enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) {
        const details = result?.error?.details?.map((item) => `${item.field}: ${item.message}`).join(' ');
        throw new Error([result?.error?.message, details].filter(Boolean).join(' ')
          || (response.status === 429 ? 'Too many attempts. Please wait before sending another message.' : 'Your message could not be sent. Please check the form and try again.'));
      }
      setStatus('success'); formElement.reset();
    } catch (error) { setStatus(error.message || 'Unable to reach the portfolio API. Please try again later.'); }
    finally { setSending(false); }
  }
  const whatsappDigits = contactDetails?.phone_number?.replace(/\D/g, '');
  return <main><section className="contact-page wrap"><div className="contact-copy" data-reveal><Eyebrow>Get in touch</Eyebrow><h1>Have a project <span className="marker">in mind?</span></h1><p>Tell me a little about what you’re making, the problem you’re solving, or the kind of help you need.</p><div className="contact-channels">
      {contactRequest.loading && <span className="contact-channel-status" role="status">Loading contact details…</span>}
      {!contactRequest.loading && !contactDetails && <span className="contact-channel-status" role="status">Contact details are temporarily unavailable.</span>}
      {contactDetails?.email_address && <a className="contact-email" href={`mailto:${contactDetails.email_address}`}><EnvelopeSimple size={20} /> {contactDetails.email_address} <ArrowUpRight size={16} /></a>}
      {whatsappDigits && <a className="contact-whatsapp" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer"><WhatsappLogo size={20} weight="fill" /> Chat on WhatsApp <ArrowUpRight size={16} /></a>}
    </div></div><form className="contact-form" data-reveal style={{ '--reveal-delay': '120ms' }} onSubmit={submit}>
      <label>Your name<input name="name" autoComplete="name" minLength="2" maxLength="120" required placeholder="What should I call you?" /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" maxLength="254" required placeholder="you@example.com" /></label>
      <label>What’s this about?<select name="enquiry_type" defaultValue="FREELANCE_PROJECT"><option value="FREELANCE_PROJECT">A project</option><option value="EMPLOYMENT">Employment</option><option value="COLLABORATION">Collaboration</option><option value="GENERAL">A general question</option><option value="OTHER">Something else</option></select></label>
      <label className="full-field">Your message<textarea name="message" minLength="10" maxLength="5000" required rows="5" placeholder="A few details will help me get back to you." /><small className="form-hint">Please enter at least 10 characters.</small></label>
      <label className="honeypot" aria-hidden="true">Leave this empty<input name="website" tabIndex="-1" autoComplete="off" /></label>
      {status && <div className={status === 'success' ? 'form-message success' : 'form-message error'} role="status">{status === 'success' ? 'Thanks for reaching out — your message has been sent.' : status}</div>}
      <button className="button button-lime submit-button" disabled={sending}>{sending ? 'Sending…' : 'Send message'} <PaperPlaneTilt size={18} weight="fill" /></button>
    </form></section></main>;
}

function ContactBanner() { return <section className="contact-banner wrap" data-reveal><div><Eyebrow line={false}>Have a project in mind?</Eyebrow><h2>Let’s make something <span>useful.</span></h2></div><div className="banner-aside"><p>Tell me what you’re working on and what kind of support would help.</p><Link className="button button-white" to="/contact">Get in touch <ArrowUpRight size={18} /></Link></div><Sparkle className="banner-star" weight="fill" aria-hidden="true" /></section>; }
function SiteFooter() { return <footer className="site-footer wrap"><Link className="footer-brand" to="/" aria-label="Sujith portfolio home"><span>Sujith<span className="footer-period">.</span></span></Link><span>© {new Date().getFullYear()} Sujith Alpts</span><div className="footer-links"><Link to="/work">Work</Link><Link to="/journal">Journal</Link><Link to="/contact">Contact</Link></div></footer>; }
function EmptyState({ title, copy }) { return <div className="empty-state"><span className="empty-icon"><Globe size={24} /></span><div><strong>{title}</strong><p>{copy}</p></div></div>; }
function Loading() { return <div className="wrap loading-state" role="status">Loading your content…</div>; }
function NotFound() { usePageMetadata(pageSEO.notFound); return <main className="wrap not-found"><Eyebrow>That’s a detour</Eyebrow><h1>Page not <span className="marker">found.</span></h1><p>The page you’re looking for may have moved.</p><Link className="button button-lime" to="/">Back home <ArrowRight size={18} /></Link></main>; }

export default App;
