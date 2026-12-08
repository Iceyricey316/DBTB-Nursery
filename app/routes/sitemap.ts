import { business } from '~/config/business';
import { fetchCatalog } from '~/lib/plants';

// Pre-rendered to /sitemap.xml at build time; rebuilt whenever plants change.
const PAGES = ['/', '/plants', '/visit', '/about', '/contact'];

export async function loader() {
  const plants = await fetchCatalog();
  const urls = [
    ...PAGES.map((path) => ({ loc: `${business.url}${path === '/' ? '' : path}`, lastmod: null as string | null })),
    ...plants.map((p) => ({ loc: `${business.url}/plants/${p.slug}`, lastmod: p.updated_at.slice(0, 10) })),
  ];
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((u) => `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
      .join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
}
