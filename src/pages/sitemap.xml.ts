import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = 'https://opus39tjy-netizen.github.io';

const staticPaths = ['/', '/course/', '/writing/', '/music/', '/about/'];

export const GET: APIRoute = async () => {
  const [courses, writing, music] = await Promise.all([
    getCollection('course', ({ data }) => !data.draft),
    getCollection('writing', ({ data }) => !data.draft),
    getCollection('music', ({ data }) => !data.draft),
  ]);

  const entries = [
    ...courses.map((entry) => ({
      url: `${SITE}/course/${encodeURIComponent(entry.id)}/`,
      lastmod: entry.data.date.toISOString(),
    })),
    ...writing.map((entry) => ({
      url: `${SITE}/writing/${encodeURIComponent(entry.id)}/`,
      lastmod: entry.data.date.toISOString(),
    })),
    ...music.map((entry) => ({
      url: `${SITE}/music/${encodeURIComponent(entry.id)}/`,
      lastmod: entry.data.date.toISOString(),
    })),
  ];

  const urls = [
    ...staticPaths.map((path) => `<url><loc>${SITE}${path}</loc></url>`),
    ...entries.map(
      ({ url, lastmod }) =>
        `<url><loc>${url.replace(/&/g, '&amp;')}</loc><lastmod>${lastmod}</lastmod></url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
