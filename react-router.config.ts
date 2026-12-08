import type { Config } from '@react-router/dev/config';
import { loadEnv } from 'vite';

// Static site: every public page is pre-rendered to HTML at build time so
// search engines and link previews see real content. Admin pages and anything
// not pre-rendered are served by the SPA fallback (see vercel.json).
// When plants change, a Supabase trigger calls the Vercel deploy hook and this
// list is rebuilt (supabase/migrations/*_site_rebuild_hook.sql).

async function publishedPlantSlugs(): Promise<string[]> {
  const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'VITE_');
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;

  // Plant pages can't be built without the catalog, so fail loudly rather than
  // ship a site with no plant pages. (`npm run dev` doesn't need this.)
  if (!url || !key) {
    throw new Error('[prerender] Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (see .env.example) to build.');
  }

  const res = await fetch(`${url}/rest/v1/plant_catalog?select=slug&order=slug`, { headers: { apikey: key } });
  if (!res.ok) throw new Error(`[prerender] Could not load plant slugs: ${res.status} ${await res.text()}`);
  const rows: { slug: string }[] = await res.json();
  return rows.map((r) => r.slug);
}

export default {
  ssr: false,
  async prerender({ getStaticPaths }) {
    const slugs = await publishedPlantSlugs();
    return [
      ...getStaticPaths().filter((path) => !path.startsWith('/admin')),
      ...slugs.map((slug) => `/plants/${slug}`),
    ];
  },
} satisfies Config;
