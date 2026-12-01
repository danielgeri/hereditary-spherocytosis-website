import { renderToString } from 'react-dom/server';
import { App } from './App';
import {
  PUBMED_REFERENCES,
  SEO_ROUTES,
  SITE_LAST_UPDATED,
  SITE_ORIGIN,
  SITE_PUBLISHED,
} from './data/seoRoutes';

export { PUBMED_REFERENCES, SEO_ROUTES, SITE_LAST_UPDATED, SITE_ORIGIN, SITE_PUBLISHED };

export function renderRoute(path: string): string {
  return renderToString(<App initialPath={path} />);
}
