import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import AdminPage from './AdminPage.jsx';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BracketsCurly, CaretDown,
  Code, EnvelopeSimple, Globe, List, PaperPlaneTilt, Stack,
  Newspaper, Sparkle, X,
} from '@phosphor-icons/react';

// In development, keep browser requests same-origin so Vite can proxy around the API's CORS policy.
const API = import.meta.env.DEV ? '/api/v1' : (import.meta.env.VITE_API_BASE_URL || '/api/v1');
const fallbackProjects = [
  { id: 'sample-1', title: 'A practical web application', slug: 'sample-web-application', summary: 'A useful digital product built around a clear, focused user need.', category: 'Web application', cover_image_url: '/assets/terrain-project.jpg', technologies: ['React', 'Node.js', 'API'] },
  { id: 'sample-2', title: 'A focused product tool', slug: 'sample-product-tool', summary: 'A considered interface that brings a complex workflow into focus.', category: 'Product tool', cover_image_url: '/assets/workspace-project.jpg', technologies: ['TypeScript', 'Product design'] },
  { id: 'sample-3', title: 'An experimental experience', slug: 'sample-experience', summary: 'A playful exploration of interaction, motion, and modern web technology.', category: 'Web experience', cover_image_url: '/assets/bridge-project.jpg', technologies: ['Web', 'Interaction'] },
];
const fallbackArticles = [
  { id: 'sample-a', title: 'A practical approach to building for the web', slug: 'practical-approach', excerpt: 'Notes on making useful things with care.', author_name: 'SJX', published_at: '2026-12-01', category: 'Development' },
  { id: 'sample-b', title: 'Thinking about product and development', slug: 'product-and-development', excerpt: 'A few ideas on process, focus, and craft.', author_name: 'SJX', published_at: '2026-11-18', category: 'Process' },
  { id: 'sample-c', title: 'Keeping software useful over time', slug: 'software-over-time', excerpt: 'Small decisions that help a product last.', author_name: 'SJX', published_at: '2026-10-29', category: 'Technology' },
];
const fallbackServices = [
  { id: 's1', title: 'Web development', slug: 'web-development', summary: 'Custom, responsive, accessible builds for the web.', description: 'From first idea to launch, I build thoughtful digital experiences with a strong technical foundation.' },
  { id: 's2', title: 'Product development', slug: 'product-development', summary: 'From an idea to a useful, reliable product.', description: 'Shape a focused product experience, then build and refine it with care.' },
  { id: 's3', title: 'Technical support', slug: 'technical-support', summary: 'Integrations, improvements, and ongoing care.', description: 'Practical technical help for improving an existing product and keeping it moving.' },
];

async function getJson(path, signal) {
  const response = await fetch(`${API}${path}`, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  const result = await response.json();
  return result.data;
}

function useApi(path, fallback) {
  const [state, setState] = useState({ data: fallback, loading: true, live: false, error: '' });
  useEffect(() => {
    const controller = new AbortController();
    getJson(path, controller.signal)
      .then((data) => setState({ data: Array.isArray(data) ? data : data ? [data] : [], loading: false, live: true, error: '' }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.warn(`[portfolio-api] ${path}`, error);
          setState({ data: fallback, loading: false, live: false, error: 'API unavailable' });
        }
      });
    return () => controller.abort();
  }, [path]);
  return state;
}

export function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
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
  return <><SiteHeader /><Routes>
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
  </Routes><SiteFooter /></>;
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
  const projects = useApi('/projects?page=1&limit=3', fallbackProjects);
  const articles = useApi('/articles?page=1&limit=3', fallbackArticles);
  const services = useApi('/services?page=1&limit=3', fallbackServices);
  const projectList = projects.data.slice(0, 3);
  const articleList = articles.data.slice(0, 3);
  const liveConnected = projects.live && articles.live && services.live;
  const liveHasContent = projects.data.length + articles.data.length + services.data.length > 0;
  const requestsSettled = [projects, articles, services].every((request) => !request.loading);
  const apiMessage = liveConnected
    ? (!liveHasContent ? 'Connected to the live API. Publish projects, articles, and services to fill these sections.' : '')
    : requestsSettled
      ? 'Showing editable sample content because the live API is unavailable.'
      : 'Loading published content from the live API…';
  const featured = projects.loading ? null : projects.data[0];
  return <main>
    <section className="hero">
      <div className="hero-copy" data-reveal><div className="hero-vertical-label">Creative developer</div><Eyebrow>Thoughtful digital craft</Eyebrow><h1>I build digital things that <span className="hero-phrase">move people<span className="hero-dot">.</span></span></h1><p className="hero-lede">I’m Sujith — a creative developer crafting expressive, high-performance web experiences for ambitious brands and creators.</p><div className="hero-actions"><Link className="button button-lime" to="/work">Explore my work <ArrowUpRight size={18} weight="bold" /></Link><Link className="button button-outline" to="/about">A little about me <ArrowRight size={17} weight="bold" /></Link></div><div className="hero-note"><span className="status-pulse" /> Available for thoughtful projects</div></div>
      <div className="hero-visual" data-reveal style={{ '--reveal-delay': '140ms' }}><div className="hero-dark-panel" /><div className="hero-lime-panel" /><article className="hero-project-preview"><div className="preview-browser-bar"><span className="browser-dots"><i /><i /><i /></span><span className="preview-domain">{featured?.slug ? `${featured.slug}.studio` : 'selected-work.studio'}</span><ArrowUpRight size={15} /></div><div className="preview-site-nav"><span>S.</span><span>Work&nbsp;&nbsp;&nbsp; Studio&nbsp;&nbsp;&nbsp; Journal</span><span>Contact</span></div><div className="preview-image"><img src={featured?.cover_image_url || '/assets/terrain-project.jpg'} alt={featured ? featured.title : 'Monochrome architecture opening onto a mountain horizon'} /></div><div className="preview-content"><div><span className="preview-kicker">{featured ? (featured.category || 'Featured project') : 'Portfolio preview'}</span><h2>{featured?.title || 'Your next project, made real.'}</h2><p>{featured?.summary || 'A considered digital experience, shaped around people and built to last.'}</p></div><Link to={featured ? `/work/${featured.slug}` : '/work'} aria-label={featured ? `View ${featured.title}` : 'Explore selected work'}><ArrowUpRight size={18} /></Link></div></article></div>
    </section>
    <div className="wrap api-status-wrap"><Notice message={apiMessage} /></div>
    <section className="section work-section wrap" id="work" data-reveal><div className="section-heading"><div><Eyebrow>Featured projects</Eyebrow><h2>Selected <span className="marker">work.</span></h2></div><p>A few recent builds that show how ideas become useful, maintainable products.</p><ArrowLink to="/work">View all projects</ArrowLink></div>
      <div className="project-grid">{projectList.length ? projectList.map((project, i) => <ProjectCard key={project.id || project.slug} project={project} index={i} />) : <EmptyState title="Projects are on the way" copy="Published projects will appear here." />}</div>
    </section>
    <section className="services-strip wrap" data-reveal><div className="services-intro"><Eyebrow>Services</Eyebrow><h2>How I can <span className="marker">help.</span></h2><p>Development, technical partnership, and creative implementation to bring your ideas to life.</p></div><div className="service-list">{services.data.length ? services.data.slice(0, 3).map((service, i) => <Link className="service-row" to="/services" key={service.id || service.slug}><span className="service-icon">{i === 0 ? <Code size={23} /> : i === 1 ? <Stack size={23} /> : <BracketsCurly size={23} />}</span><span><strong>{service.title}</strong><small>{service.summary}</small></span><ArrowUpRight className="service-arrow" size={19} /></Link>) : <p className="service-empty">No services published yet.</p>}</div></section>
    <section className="journal-preview wrap" data-reveal><div className="journal-title"><Eyebrow>Latest writing</Eyebrow><h2>From the <span className="marker">journal.</span></h2><p>Notes on development, process, and the craft of building for the web.</p><ArrowLink to="/journal">Read all articles</ArrowLink></div><div className="article-list">{articleList.length ? articleList.map((article, i) => <ArticleRow article={article} index={i} key={article.id || article.slug} />) : <EmptyState title="Writing is on the way" copy="Published articles will appear here." />}</div></section>
    <ContactBanner />
  </main>;
}

function ProjectCard({ project, index = 0 }) {
  const art = project.cover_image_url || `/assets/${['terrain-project.jpg', 'workspace-project.jpg', 'bridge-project.jpg'][index % 3]}`;
  const tech = Array.isArray(project.technologies) ? project.technologies.slice(0, 3) : [];
  return <Link className="project-card" to={`/work/${project.slug}`} data-reveal style={{ '--reveal-delay': `${index * 90}ms` }}><div className={`project-image project-image-${index % 3}`}><img src={art} alt="" loading={index > 0 ? 'lazy' : 'eager'} /><span className="project-index">0{index + 1}</span><span className="project-open"><ArrowUpRight size={22} weight="bold" /></span></div><div className="project-card-copy"><span className="project-category">{project.category || 'Featured project'}</span><h3>{project.title}</h3><p>{project.summary}</p>{tech.length > 0 && <div className="tag-row">{tech.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>}</div></Link>;
}

function ArticleRow({ article, index = 0 }) {
  const date = article.published_at ? new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date(article.published_at)) : 'Journal';
  return <Link className="article-row" to={`/journal/${article.slug}`}><span className={`article-icon article-icon-${index % 3}`}><Newspaper size={27} weight="duotone" /></span><span className="article-meta">{article.category || 'Notes'} <i /> {date}</span><strong>{article.title}</strong><span className="article-arrow"><ArrowUpRight size={20} /></span></Link>;
}

function PageIntro({ label, title, copy, children }) { return <section className="page-intro wrap" data-reveal><Eyebrow>{label}</Eyebrow><h1>{title}</h1>{copy && <p>{copy}</p>}{children}</section>; }
function ProjectsPage() {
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
  if (loading) return <main><Loading /></main>;
  if (!project) return <NotFound />;
  const technologies = project.technologies || [];
  return <main><div className="wrap detail-top"><Link className="back-link" to="/work"><ArrowLeft size={17} /> All projects</Link></div><article className="detail-page wrap" data-reveal><div className="detail-kicker"><Eyebrow>{project.category || 'Project'}</Eyebrow><span>{project.published_at ? new Date(project.published_at).getFullYear() : 'Selected work'}</span></div><h1>{project.title}</h1><p className="detail-lede">{project.summary}</p><img className="detail-cover" src={project.cover_image_url || '/assets/terrain-project.jpg'} alt="" />{technologies.length > 0 && <div className="detail-tags"><strong>Built with</strong>{technologies.map((tech) => <span className="tag" key={tech}>{tech}</span>)}</div>}<div className="case-study"><section><Eyebrow>The challenge</Eyebrow><p>{project.problem_statement || 'The details of this project can be added in the portfolio content manager.'}</p></section><section><Eyebrow>The approach</Eyebrow><p>{project.solution_overview || project.case_study_content || 'A thoughtful approach, shaped around the needs of the project and the people using it.'}</p></section>{project.demo_url && <a className="button button-lime" href={project.demo_url} target="_blank" rel="noreferrer">Visit project <ArrowUpRight size={18} /></a>}</div></article><ContactBanner /></main>;
}

function JournalPage() {
  const { data, live, error } = useApi('/articles?page=1&limit=30', fallbackArticles);
  return <main><PageIntro label="The journal" title={<>Notes on making things for the <span className="marker">web.</span></>} copy="Ideas, lessons, and useful details from the work of building digital products." /><section className="wrap journal-page"><Notice message={!live ? error : ''} /><div className="article-list article-list-page">{data.length ? data.map((article, i) => <ArticleRow article={article} index={i} key={article.id || article.slug} />) : <EmptyState title="No articles published yet" copy="New writing will appear here." />}</div></section></main>;
}

function ArticlePage() {
  const { slug } = useParams();
  const { data, loading } = useApi(`/articles/${slug}`, fallbackArticles.find((item) => item.slug === slug) || null);
  const article = Array.isArray(data) ? data[0] : data;
  if (loading) return <main><Loading /></main>;
  if (!article) return <NotFound />;
  const date = article.published_at ? new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(article.published_at)) : 'Journal';
  return <main><div className="wrap detail-top"><Link className="back-link" to="/journal"><ArrowLeft size={17} /> All writing</Link></div><article className="detail-page article-detail wrap" data-reveal><div className="detail-kicker"><Eyebrow>{article.category || 'Journal'}</Eyebrow><span>{date} · by {article.author_name || 'SJX'}</span></div><h1>{article.title}</h1><p className="detail-lede">{article.excerpt}</p><div className="markdown-copy">{formatMarkdown(article.body || article.excerpt || 'Article content can be added in the portfolio content manager.').map((block, i) => block.type === 'heading' ? <h2 key={i}>{block.text}</h2> : <p key={i}>{block.text}</p>)}</div></article><ContactBanner /></main>;
}

function formatMarkdown(markdown) {
  return markdown.split(/\n\s*\n/).map((raw) => {
    const line = raw.trim();
    if (line.startsWith('### ')) return { type: 'heading', text: line.slice(4) };
    if (line.startsWith('## ')) return { type: 'heading', text: line.slice(3) };
    return { type: 'paragraph', text: line.replace(/^[-*]\s+/gm, '') };
  }).filter((block) => block.text);
}

function ServicesPage() {
  const { data, live, error } = useApi('/services?page=1&limit=30', fallbackServices);
  return <main><PageIntro label="Services" title={<>Good work, built with <span className="marker">care.</span></>} copy="Flexible development support for ideas at every stage, from first sketch to ongoing improvement." /><section className="wrap service-page" data-reveal><Notice message={!live ? error : ''} /><div className="service-catalog">{data.length ? data.map((service, i) => <article className="service-detail" key={service.id || service.slug}><span className="service-number">0{i + 1}</span><div><h2>{service.title}</h2><p>{service.description || service.summary}</p>{service.deliverables && <p className="deliverables">{Array.isArray(service.deliverables) ? service.deliverables.join(' · ') : service.deliverables}</p>}</div><div className="service-action">{service.starting_price_text && <span>{service.starting_price_text}</span>}<Link className="round-link" to="/contact" aria-label={`Discuss ${service.title}`}><ArrowUpRight size={20} /></Link></div></article>) : <EmptyState title="No services published yet" copy="Published service offerings will appear here." />}</div></section><ContactBanner /></main>;
}

function AboutPage() {
  return <main><PageIntro label="A little about me" title={<>Curious by nature. <span className="marker">Developer</span> by craft.</>} copy="An independent developer who enjoys creating useful, well-crafted digital experiences." /><section className="wrap about-layout" data-reveal><div className="about-art"><img src="/assets/bridge-project.jpg" alt="Monochrome modern architecture with a vivid green light path" /></div><div className="about-copy"><Eyebrow>How I work</Eyebrow><h2>Make it thoughtful.<br />Make it useful.</h2><p>I work across the details that make a digital product feel complete — from the first interaction to the underlying systems. My focus is on clean implementation, clear communication, and software that stays useful over time.</p><p>This page is ready for your own story, experience, and links. Your API currently stores projects, articles, services, and enquiries; it does not provide profile details yet.</p><Link className="button button-lime" to="/contact">Start a conversation <ArrowUpRight size={18} /></Link></div></section><ContactBanner /></main>;
}

function ContactPage() {
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(event) {
    event.preventDefault(); setStatus(''); setSending(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    payload.source_page = '/contact';
    try {
      const response = await fetch(`${API}/contact-enquiries`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || 'Your message could not be sent. Please check the form and try again.');
      setStatus('success'); formElement.reset();
    } catch (error) { setStatus(error.message || 'Unable to reach the portfolio API. Please try again later.'); }
    finally { setSending(false); }
  }
  return <main><section className="contact-page wrap"><div className="contact-copy" data-reveal><Eyebrow>Get in touch</Eyebrow><h1>Have a project <span className="marker">in mind?</span></h1><p>Tell me a little about what you’re making, the problem you’re solving, or the kind of help you need.</p><a className="contact-email" href="mailto:hello@example.com"><EnvelopeSimple size={20} /> hello@example.com <ArrowUpRight size={16} /></a><span className="email-note">Update this address with your preferred contact email.</span></div><form className="contact-form" data-reveal style={{ '--reveal-delay': '120ms' }} onSubmit={submit}>
      <label>Your name<input name="name" autoComplete="name" minLength="2" maxLength="120" required placeholder="What should I call you?" /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" maxLength="254" required placeholder="you@example.com" /></label>
      <label>What’s this about?<select name="enquiry_type" defaultValue="FREELANCE_PROJECT"><option value="FREELANCE_PROJECT">A project</option><option value="EMPLOYMENT">Employment</option><option value="COLLABORATION">Collaboration</option><option value="GENERAL">A general question</option><option value="OTHER">Something else</option></select></label>
      <label className="full-field">Your message<textarea name="message" minLength="10" maxLength="5000" required rows="5" placeholder="A few details will help me get back to you." /></label>
      <label className="honeypot" aria-hidden="true">Leave this empty<input name="website" tabIndex="-1" autoComplete="off" /></label>
      {status && <div className={status === 'success' ? 'form-message success' : 'form-message error'} role="status">{status === 'success' ? 'Thanks for reaching out — your message has been sent.' : status}</div>}
      <button className="button button-lime submit-button" disabled={sending}>{sending ? 'Sending…' : 'Send message'} <PaperPlaneTilt size={18} weight="fill" /></button>
    </form></section></main>;
}

function ContactBanner() { return <section className="contact-banner wrap" data-reveal><div><Eyebrow line={false}>Have a project in mind?</Eyebrow><h2>Let’s make something <span>useful.</span></h2></div><div className="banner-aside"><p>Tell me what you’re working on and what kind of support would help.</p><Link className="button button-white" to="/contact">Get in touch <ArrowUpRight size={18} /></Link></div><Sparkle className="banner-star" weight="fill" aria-hidden="true" /></section>; }
function SiteFooter() { return <footer className="site-footer wrap"><Link className="footer-brand" to="/" aria-label="Sujith portfolio home"><span>Sujith<span className="footer-period">.</span></span></Link><span>© {new Date().getFullYear()} Sujith Alpts</span><div className="footer-links"><Link to="/work">Work</Link><Link to="/journal">Journal</Link><Link to="/contact">Contact</Link></div></footer>; }
function EmptyState({ title, copy }) { return <div className="empty-state"><span className="empty-icon"><Globe size={24} /></span><div><strong>{title}</strong><p>{copy}</p></div></div>; }
function Loading() { return <div className="wrap loading-state" role="status">Loading your content…</div>; }
function NotFound() { return <main className="wrap not-found"><Eyebrow>That’s a detour</Eyebrow><h1>Page not <span className="marker">found.</span></h1><p>The page you’re looking for may have moved.</p><Link className="button button-lime" to="/">Back home <ArrowRight size={18} /></Link></main>; }

export default App;
