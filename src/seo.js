import { useEffect } from 'react';

export const SITE_ORIGIN = 'https://portfolio.sjxtec.online';
const person = { '@type': 'Person', name: 'Sujith Alpts', jobTitle: 'Flutter & Node.js Developer', url: SITE_ORIGIN };

export const pageSEO = {
  home: {
    title: 'Sujith Alpts | Flutter & Node.js Developer',
    description: 'I build Flutter apps and Node.js APIs for mobile products, integrating payments, real-time messaging, and learning platforms.',
    path: '/',
    type: 'website',
    structuredData: [
      { '@context': 'https://schema.org', ...person, knowsAbout: ['Flutter', 'Node.js', 'Mobile app development', 'API integration'] },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sujith Alpts', url: SITE_ORIGIN, inLanguage: 'en' },
    ],
  },
  work: { title: 'Projects by Sujith Alpts | Flutter & Node.js Apps', description: 'Selected mobile apps, web products, APIs, and integrations built by Sujith Alpts.', path: '/work', type: 'website' },
  journal: { title: 'Journal | Sujith Alpts — App & API Development', description: 'Notes and practical lessons from building mobile apps, APIs, and digital products.', path: '/journal', type: 'website' },
  services: { title: 'Flutter App & API Development Services | Sujith Alpts', description: 'Flutter mobile apps, Node.js APIs, product integrations, and ongoing technical support.', path: '/services', type: 'website' },
  about: { title: 'About Sujith Alpts | Flutter & Node.js Developer', description: 'Learn about Sujith Alpts, a Flutter and Node.js developer building mobile products and the APIs behind them.', path: '/about', type: 'website' },
  contact: { title: 'Contact Sujith Alpts | Discuss a Mobile App or API', description: 'Get in touch with Sujith Alpts about Flutter apps, Node.js APIs, integrations, and product development.', path: '/contact', type: 'website' },
  admin: { title: 'Private content manager | Sujith Alpts', description: 'Private portfolio content manager.', path: '/admin', noindex: true, type: 'website' },
  notFound: { title: 'Page not found | Sujith Alpts', description: 'The requested portfolio page could not be found.', path: '/404.html', noindex: true, type: 'website' },
};

export function projectSEO(project) {
  const path = `/work/${project.slug}`;
  const description = project.seo_description || project.summary || `Project by Sujith Alpts: ${project.title}.`;
  return {
    title: project.seo_title || `${project.title} | Project by Sujith Alpts`,
    description,
    path,
    type: 'article',
    image: project.cover_image_url,
    structuredData: [{
      '@context': 'https://schema.org', '@type': 'CreativeWork', name: project.title,
      description, url: `${SITE_ORIGIN}${path}`, author: person,
      ...(project.cover_image_url ? { image: absoluteImage(project.cover_image_url) } : {}),
      ...(project.published_at ? { datePublished: project.published_at } : {}),
    }],
  };
}

export function articleSEO(article) {
  const path = `/journal/${article.slug}`;
  const description = article.seo_description || article.excerpt || `Article by ${article.author_name || 'Sujith Alpts'}.`;
  return {
    title: article.seo_title || `${article.title} | Journal by Sujith Alpts`,
    description,
    path,
    type: 'article',
    image: article.cover_image_url,
    structuredData: [{
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: article.title,
      description, url: `${SITE_ORIGIN}${path}`,
      author: { '@type': 'Person', name: article.author_name || 'Sujith Alpts', url: SITE_ORIGIN },
      ...(article.published_at ? { datePublished: article.published_at } : {}),
      ...(article.cover_image_url ? { image: absoluteImage(article.cover_image_url) } : {}),
    }],
  };
}

export function absoluteImage(image) {
  if (!image) return undefined;
  try { return new URL(image, SITE_ORIGIN).href; } catch { return undefined; }
}

export function setPageMetadata(meta) {
  if (typeof document === 'undefined') return;
  const canonical = new URL(meta.path || '/', SITE_ORIGIN).href;
  const title = meta.title || pageSEO.home.title;
  const description = meta.description || pageSEO.home.description;
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:type', meta.type || 'website');
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:site_name', 'Sujith Alpts');
  if (meta.image) setMeta('property', 'og:image', absoluteImage(meta.image));
  setMeta('name', 'twitter:card', meta.image ? 'summary_large_image' : 'summary');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  const link = document.querySelector('link[rel="canonical"]') || document.createElement('link');
  link.rel = 'canonical'; link.href = canonical; document.head.appendChild(link);
  const existing = document.getElementById('portfolio-structured-data');
  if (existing) existing.remove();
  if (meta.structuredData?.length) {
    const script = document.createElement('script');
    script.id = 'portfolio-structured-data'; script.type = 'application/ld+json';
    script.textContent = JSON.stringify(meta.structuredData.length === 1 ? meta.structuredData[0] : meta.structuredData);
    document.head.appendChild(script);
  }
}

export function usePageMetadata(meta) {
  const serialized = JSON.stringify(meta);
  useEffect(() => setPageMetadata(JSON.parse(serialized)), [serialized]);
}

function setMeta(attribute, name, content) {
  let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, name); document.head.appendChild(element); }
  element.content = content;
}
