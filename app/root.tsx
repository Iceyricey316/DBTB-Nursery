import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import '@fontsource-variable/lora/index.css';
import '@fontsource-variable/raleway/index.css';

import { SiteShell } from './components/SiteShell';
import { SiteStatusProvider } from './components/SiteStatus';
import { Container } from './components/ui';
import { fetchSiteStatus } from './lib/site';
import type { Route } from './+types/root';
import './app.css';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

// Runs at build time only: the announcement banner and closures are built into
// every page, then refreshed in the browser by SiteStatusProvider. A failure
// here fails the build rather than shipping pages that silently miss a closure.
export async function loader() {
  return { siteStatus: await fetchSiteStatus() };
}

export default function App({ loaderData }: Route.ComponentProps) {
  return (
    <SiteStatusProvider initial={loaderData?.siteStatus}>
      <SiteShell>
        <Outlet />
      </SiteShell>
    </SiteStatusProvider>
  );
}

export function HydrateFallback() {
  return (
    <SiteShell>
      <Container className="py-12">
        <p role="status">Loading…</p>
      </Container>
    </SiteShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <SiteShell>
      <meta name="robots" content="noindex" />
      <Container className="py-12">
        <h1 className="font-serif text-3xl font-semibold">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
        <p className="mt-3 max-w-prose">
          {notFound
            ? 'We couldn’t find that page. It may have moved, or the plant may no longer be listed.'
            : 'Please refresh the page. If it keeps happening, call or email us.'}
        </p>
        <p className="mt-6">
          <a href="/plants" className="btn-primary">
            Browse all plants
          </a>
        </p>
      </Container>
    </SiteShell>
  );
}
