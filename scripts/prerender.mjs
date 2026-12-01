#!/usr/bin/env node
/**
 * Build-time SSG prerenderer for GitHub Pages (https://hs.geri.io/):
 * 1. Prerenders all semantic HTML routes with unique <title>, <meta>, canonical,
 *    Open Graph, Twitter Card, and Schema.org JSON-LD
 *    (Organization + WebSite + ImageObject + MedicalCondition + Gene + MedicalWebPage + BreadcrumbList + FAQPage).
 * 2. Generates dist/sitemap.xml (with image metadata), dist/robots.txt, dist/llms.txt, and branded dist/404.html.
 * 3. Emits content-hashed dist/sw.js precaching HTML routes & app assets (excluding non-page social/crawl files).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const rootDir = path.resolve(import.meta.dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrEntryPath = path.join(rootDir, 'dist-ssr', 'entry-server.js');

const {
  renderRoute,
  SEO_ROUTES,
  PUBMED_REFERENCES,
  SITE_ORIGIN,
  SITE_PUBLISHED,
  SITE_LAST_UPDATED,
} = await import(pathToFileURL(ssrEntryPath).href);

const templatePath = path.join(distDir, 'index.html');
const template = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildJsonLd(route) {
  const canonicalUrl = `${SITE_ORIGIN}${route.path}`;
  const ogImageUrl = `${SITE_ORIGIN}/og-image.png`;
  const citations = PUBMED_REFERENCES.map((r) => ({
    '@type': 'ScholarlyArticle',
    name: r.journal,
    author: { '@type': 'Person', name: r.citation },
    identifier: `PMID:${r.pmid}`,
    url: r.url,
    sameAs: r.url,
  }));

  const graph = [
    {
      '@type': 'Organization',
      '@id': `${SITE_ORIGIN}/#publisher`,
      name: 'HS Atlas',
      url: `${SITE_ORIGIN}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_ORIGIN}/icons/icon-512.png`,
        width: 512,
        height: 512,
      },
      sameAs: ['https://github.com/danielgeri/hereditary-spherocytosis-website'],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: `${SITE_ORIGIN}/`,
      name: 'HS Atlas — Interactive 3D Red Blood Cell',
      inLanguage: 'en',
      publisher: { '@id': `${SITE_ORIGIN}/#publisher` },
      description:
        'Interactive 3D red blood cell visualization and dual-depth hematology guide to hereditary spherocytosis.',
    },
    {
      '@type': 'ImageObject',
      '@id': `${SITE_ORIGIN}/#primaryimage`,
      url: ogImageUrl,
      contentUrl: ogImageUrl,
      width: 1200,
      height: 630,
      caption: 'Interactive 3D biconcave red blood cell model for hereditary spherocytosis',
    },
    {
      '@type': 'MedicalCondition',
      '@id': `${SITE_ORIGIN}/#condition`,
      name: 'Hereditary Spherocytosis',
      alternateName: ['Minkowski-Chauffard syndrome', 'Congenital spherocytic hemolytic anemia'],
      code: [
        { '@type': 'MedicalCode', codeValue: 'D58.0', codingSystem: 'ICD-10-CM' },
        { '@type': 'MedicalCode', codeValue: 'D013103', codingSystem: 'MeSH' },
        { '@type': 'MedicalCode', codeValue: 'ORPHA:822', codingSystem: 'Orphanet' },
        { '@type': 'MedicalCode', codeValue: '182900', codingSystem: 'OMIM' },
      ],
      epidemiology:
        'Occurs worldwide, most prevalent in northern European ancestry (~1 in 2,000 to 1 in 5,000; ~1% of severely jaundiced neonates).',
      associatedAnatomy: {
        '@type': 'AnatomicalStructure',
        name: 'Erythrocyte (Red Blood Cell) Membrane',
      },
      signOrSymptom: [
        { '@type': 'MedicalSymptom', name: 'Hemolytic anemia' },
        { '@type': 'MedicalSymptom', name: 'Neonatal jaundice (unconjugated hyperbilirubinemia)' },
        { '@type': 'MedicalSymptom', name: 'Splenomegaly (enlarged spleen)' },
        { '@type': 'MedicalSymptom', name: 'Pigment gallstones (cholelithiasis)' },
        { '@type': 'MedicalSymptom', name: 'Elevated MCHC (≥36 g/dL) and spherocytes on blood smear' },
      ],
      possibleTreatment: [
        { '@type': 'MedicalTherapy', name: 'Folic acid supplementation' },
        { '@type': 'MedicalTherapy', name: 'Phototherapy for neonatal hyperbilirubinemia' },
        { '@type': 'MedicalProcedure', name: 'Partial or total splenectomy' },
      ],
      typicalTest: [
        { '@type': 'MedicalTest', name: 'Eosin-5-maleimide (EMA) binding test' },
        { '@type': 'MedicalTest', name: 'Osmotic gradient ektacytometry (OGE)' },
        { '@type': 'MedicalTest', name: 'Complete blood count with MCHC and RDW' },
        { '@type': 'MedicalTest', name: 'Direct antiglobulin test (DAT / Coombs)' },
        { '@type': 'MedicalTest', name: 'Next-generation sequencing (ANK1, SPTB, SLC4A1, SPTA1, EPB42)' },
      ],
    },
  ];

  let mainEntityRef = { '@id': `${SITE_ORIGIN}/#condition` };
  if (route.geneMeta) {
    const geneNodeId = `${canonicalUrl}#gene`;
    graph.push({
      '@type': 'Gene',
      '@id': geneNodeId,
      name: route.geneMeta.symbol,
      alternateName: [route.geneMeta.proteinName, route.geneMeta.subtype],
      identifier: `OMIM:${route.geneMeta.omimId}`,
      sameAs: `https://omim.org/entry/${route.geneMeta.omimId}`,
      description: route.lead.clinical,
    });
    mainEntityRef = { '@id': geneNodeId };
  }

  graph.push({
    '@type': 'MedicalWebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: route.title,
    headline: route.h1,
    description: route.description,
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    publisher: { '@id': `${SITE_ORIGIN}/#publisher` },
    primaryImageOfPage: { '@id': `${SITE_ORIGIN}/#primaryimage` },
    about: { '@id': `${SITE_ORIGIN}/#condition` },
    mainEntity: mainEntityRef,
    specialty: { '@type': 'MedicalSpecialty', name: 'Hematology' },
    datePublished: SITE_PUBLISHED,
    dateModified: SITE_LAST_UPDATED,
    lastReviewed: SITE_LAST_UPDATED,
    inLanguage: 'en',
    audience: [
      { '@type': 'PeopleAudience', audienceType: 'Patients and families' },
      { '@type': 'MedicalAudience', audienceType: 'Clinicians and medical students' },
    ],
    citation: citations,
  });

  // Clean 2-level canonical BreadcrumbList on subpages (avoids #hash fragment items and root-only noise)
  if (route.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'HS Atlas',
          item: `${SITE_ORIGIN}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: route.shortLabel,
          item: canonicalUrl,
        },
      ],
    });
  }

  if (route.faqs && route.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: route.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer.plain,
        },
      })),
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(
    /</g,
    '\\u003c'
  );
}

function buildSeoHead(route) {
  const canonicalUrl = `${SITE_ORIGIN}${route.path}`;
  const ogImage = `${SITE_ORIGIN}/og-image.png`;
  const title = escapeHtml(route.title);
  const desc = escapeHtml(route.description);
  const ogType = route.kind === 'home' ? 'website' : 'article';
  const jsonLd = buildJsonLd(route);

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`,
    `<link rel="canonical" href="${canonicalUrl}" />`,
    `<meta property="og:site_name" content="HS Atlas" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:type" content="${ogType}" />`,
    `<meta property="og:url" content="${canonicalUrl}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:image" content="${ogImage}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Interactive 3D biconcave red blood cell model for hereditary spherocytosis" />`,
  ];

  if (route.kind !== 'home') {
    tags.push(
      `<meta property="article:published_time" content="${SITE_PUBLISHED}" />`,
      `<meta property="article:modified_time" content="${SITE_LAST_UPDATED}" />`,
      `<meta property="article:section" content="${escapeHtml(route.sectionLabel)}" />`
    );
  }

  tags.push(
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${desc}" />`,
    `<meta name="twitter:image" content="${ogImage}" />`,
    `<meta name="twitter:image:alt" content="Interactive 3D biconcave red blood cell model for hereditary spherocytosis" />`,
    `<script type="application/ld+json">${jsonLd}</script>`
  );

  return tags.join('\n    ');
}

// 1. Prerender every SEO route into real static HTML files
for (const route of SEO_ROUTES) {
  const appHtml = renderRoute(route.path);
  const seoHead = buildSeoHead(route);

  let html = template.replace(
    /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/,
    `<!-- SEO_HEAD_START -->\n    ${seoHead}\n    <!-- SEO_HEAD_END -->`
  );
  html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);

  const targetFile =
    route.path === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.path.replace(/^\/|\/$/g, ''), 'index.html');

  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  fs.writeFileSync(targetFile, html, 'utf8');
  console.log(`Prerendered ${route.path} -> ${path.relative(rootDir, targetFile)} (${html.length} bytes)`);
}

// 2. Generate dist/sitemap.xml (with image sitemap extension) and dist/robots.txt
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${SEO_ROUTES.map(
  (r) => `  <url>
    <loc>${SITE_ORIGIN}${r.path}</loc>
    <lastmod>${SITE_LAST_UPDATED}</lastmod>
    <changefreq>${r.path === '/' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${r.path === '/' ? '1.0' : '0.8'}</priority>${
      r.path === '/'
        ? `
    <image:image>
      <image:loc>${SITE_ORIGIN}/og-image.png</image:loc>
      <image:title>Hereditary Spherocytosis Interactive 3D Red Blood Cell Atlas</image:title>
      <image:caption>Interactive 3D biconcave erythrocyte model showing membrane proteins ANK1, SPTB, SLC4A1, SPTA1, and EPB42</image:caption>
    </image:image>`
        : ''
    }
  </url>`
).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

// 3. Generate dist/llms.txt for AI search & citation engines
const llmsTxt = `# HS Atlas — Hereditary Spherocytosis 3D Interactive Atlas

> Evidence-grounded educational 3D red blood cell visualization and dual-depth (Plain Language / Clinical) hematology guide to hereditary spherocytosis (ICD-10 D58.0; OMIM #182900; MeSH D013103; Orphanet ORPHA:822).

Canonical origin: ${SITE_ORIGIN}/
Last updated: ${SITE_LAST_UPDATED}

## Pages & Clinical Guides

${SEO_ROUTES.map((r) => `- [${r.title}](${SITE_ORIGIN}${r.path}): ${r.description}`).join('\n')}

## Primary Peer-Reviewed References

${PUBMED_REFERENCES.map((ref) => `- ${ref.citation} ${ref.journal} (PMID: ${ref.pmid}) — ${ref.url}`).join('\n')}
`;
fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');

// 4. Generate branded GitHub Pages dist/404.html (noindex, follow) to recover mistyped URLs
const notFoundHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Page Not Found — HS Atlas</title>
    <meta name="robots" content="noindex, follow" />
    <meta name="theme-color" content="#F5F0E8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>
      :root { color-scheme: light; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100svh;
        display: grid;
        place-items: center;
        padding: 2rem 1.25rem;
        background: #faf8f4;
        color: #1a1715;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        line-height: 1.6;
      }
      main {
        width: min(680px, 100%);
        background: #ffffff;
        border: 1px solid rgba(26, 23, 21, 0.1);
        border-radius: 16px;
        padding: 2rem;
        box-shadow: 0 8px 30px rgba(34, 22, 20, 0.06);
      }
      .kicker {
        margin: 0 0 0.4rem;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.72rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #912434;
      }
      h1 {
        margin: 0 0 0.65rem;
        font-family: Georgia, 'Times New Roman', serif;
        font-weight: 400;
        font-size: clamp(1.8rem, 4vw, 2.4rem);
        line-height: 1.1;
      }
      p { margin: 0 0 1.25rem; color: #534c46; font-size: 0.95rem; }
      .cta {
        display: inline-block;
        padding: 0.55rem 1.1rem;
        border-radius: 999px;
        background: #912434;
        color: #ffffff;
        text-decoration: none;
        font-size: 0.86rem;
        font-weight: 500;
      }
      .cta:hover { background: #6b1523; }
      h2 {
        margin: 1.75rem 0 0.65rem;
        font-size: 0.78rem;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #766e66;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 0.45rem 1rem;
      }
      li a { color: #1a1715; text-decoration: none; font-size: 0.88rem; }
      li a:hover { color: #912434; text-decoration: underline; }
    </style>
  </head>
  <body>
    <main>
      <p class="kicker">404 · HS Atlas</p>
      <h1>That guide page couldn’t be found</h1>
      <p>The link may have moved or been mistyped. Jump back to the interactive 3D red blood cell atlas or pick a hereditary spherocytosis guide below.</p>
      <a class="cta" href="/">Open 3D Erythrocyte Atlas</a>
      <h2>Available Guides</h2>
      <ul>
        ${SEO_ROUTES.filter((r) => r.path !== '/')
          .map((r) => `<li><a href="${r.path}">${escapeHtml(r.shortLabel)}</a></li>`)
          .join('\n        ')}
      </ul>
    </main>
  </body>
</html>
`;
fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');
console.log(
  `Generated dist/sitemap.xml (${SEO_ROUTES.length} URLs), dist/robots.txt, dist/llms.txt, and dist/404.html`
);

// 5. Emit content-hashed dist/sw.js precaching HTML routes & static app assets
const EXCLUDE_PRECACHE = new Set([
  'CNAME',
  'sw.js',
  'sitemap.xml',
  'robots.txt',
  'llms.txt',
  '404.html',
  'og-image.png',
]);
const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else {
      const rel = path.relative(distDir, full).replace(/\\/g, '/');
      if (EXCLUDE_PRECACHE.has(rel)) continue;
      files.push('/' + rel);
    }
  }
};
walk(distDir);
files.sort();

const hash = crypto.createHash('sha256');
for (const rel of files) {
  hash.update(rel);
  hash.update(fs.readFileSync(path.join(distDir, rel.slice(1))));
}
const version = hash.digest('hex').slice(0, 10);
const routeDirs = SEO_ROUTES.map((r) => r.path);
const precacheSet = Array.from(new Set([...routeDirs, ...files]));

const swSource = `// HS Atlas Service Worker (auto-generated after SSG prerender)
const CACHE_NAME = 'hs-atlas-${version}';
const FONT_CACHE = 'hs-atlas-fonts-v1';
const PRECACHE_URLS = ${JSON.stringify(precacheSet, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== FONT_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Stale-while-revalidate for Google Fonts so typography works offline too
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const network = fetch(req)
            .then((res) => {
              if (res && res.ok) cache.put(req, res.clone());
              return res;
            })
            .catch(() => cached);
          return cached || network;
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigations with per-route offline fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req, { ignoreSearch: true })
            .then((cached) => cached || caches.match('/index.html') || caches.match('/'))
        )
    );
    return;
  }

  // Cache-first for hashed bundles, icons, and manifest
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
`;

fs.writeFileSync(path.join(distDir, 'sw.js'), swSource, 'utf8');
console.log(`Generated dist/sw.js (cache hs-atlas-${version}, ${precacheSet.length} precached URLs)`);
