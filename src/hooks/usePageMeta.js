import { useEffect } from 'react';

// SEO por página sin dependencias (tarea 31): mientras la página está montada cambia <title>, la meta description,
// og:title/og:description/og:url y el canonical; al desmontarse restaura los valores anteriores (los de la home,
// que vienen de index.html).
const SELECTORS = {
  description: ['meta[name="description"]', 'content'],
  ogTitle: ['meta[property="og:title"]', 'content'],
  ogDescription: ['meta[property="og:description"]', 'content'],
  ogUrl: ['meta[property="og:url"]', 'content'],
  twitterTitle: ['meta[name="twitter:title"]', 'content'],
  twitterDescription: ['meta[name="twitter:description"]', 'content'],
  canonical: ['link[rel="canonical"]', 'href'],
};

export default function usePageMeta({ title, description, url }) {
  useEffect(() => {
    const values = {
      description,
      ogTitle: title,
      ogDescription: description,
      ogUrl: url,
      twitterTitle: title,
      twitterDescription: description,
      canonical: url,
    };
    const prevTitle = document.title;
    const prev = {};
    Object.entries(SELECTORS).forEach(([key, [sel, attr]]) => {
      const el = document.head.querySelector(sel);
      if (!el || values[key] == null) return;
      prev[key] = el.getAttribute(attr);
      el.setAttribute(attr, values[key]);
    });
    document.title = title;
    return () => {
      document.title = prevTitle;
      Object.entries(prev).forEach(([key, value]) => {
        const [sel, attr] = SELECTORS[key];
        document.head.querySelector(sel)?.setAttribute(attr, value);
      });
    };
  }, [title, description, url]);
}
