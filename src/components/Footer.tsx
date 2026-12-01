import React from 'react';
import { Check, Download } from 'lucide-react';
import { SEO_ROUTES } from '../data/seoRoutes';
import { usePwaInstall } from '../pwa';

interface FooterProps {
  onNavigate: (path: string, hash?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { canPromptInstall, isStandalone, isIosSafari, triggerInstall } = usePwaInstall();

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string, hash?: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(path, hash);
  };

  const geneRoutes = SEO_ROUTES.filter((r) => r.kind === 'gene');
  const clinicalRoutes = SEO_ROUTES.filter((r) => r.kind === 'topic' || r.kind === 'care');

  return (
    <footer className="site-footer">
      <div className="container">
        <nav className="footer-guides" aria-label="All HS Atlas guides">
          <div className="footer-guides__group">
            <p className="footer-guides__label">Five HS Genes (3D Protein Models)</p>
            <ul className="footer-guides__list">
              {geneRoutes.map((route) => (
                <li key={route.path}>
                  <a href={route.path} onClick={(e) => handleLink(e, route.path)}>
                    {route.shortLabel}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-guides__group">
            <p className="footer-guides__label">Diagnosis, Treatment &amp; Living With HS</p>
            <ul className="footer-guides__list">
              <li>
                <a href="/" onClick={(e) => handleLink(e, '/')}>
                  3D Atlas Overview
                </a>
              </li>
              {clinicalRoutes.map((route) => (
                <li key={route.path}>
                  <a href={route.path} onClick={(e) => handleLink(e, route.path)}>
                    {route.shortLabel}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="footer-inner">
          <div>
            <p className="footer-brand">Hereditary Spherocytosis — 3D Interactive Atlas</p>
            <p className="footer-note">
              <strong>Educational resource only:</strong> This interactive site is designed to help
              visualize red blood cell biology and summarize published clinical literature
              (hereditary spherocytosis, Minkowski-Chauffard syndrome; ICD-10 D58.0, ORPHA:822). It
              is not medical advice and should not replace guidance from a qualified hematologist or
              pediatrician.
            </p>
            <p className="footer-contact">
              Site feedback &amp; corrections (non-medical):{' '}
              <a href="https://github.com/danielgeri" target="_blank" rel="noopener noreferrer">
                GitHub (@danielgeri)
              </a>
              <span aria-hidden="true"> · </span>
              <a
                href="https://github.com/danielgeri/hereditary-spherocytosis-website/issues"
                target="_blank"
                rel="noopener noreferrer"
              >
                Report an issue
              </a>
            </p>
          </div>

          <div className="footer-meta">
            <p>
              Grounded in Kalfa TA, Means RT Jr, Tirnauer JS. <em>Hereditary spherocytosis.</em>{' '}
              UpToDate Topic 7079 v47.0 (literature review current through Nov 2024).
            </p>
            <div className="footer-pwa">
              {isStandalone ? (
                <span className="pwa-badge">
                  <Check size={13} />
                  <span>Installed App · Offline Ready</span>
                </span>
              ) : canPromptInstall ? (
                <button type="button" className="pwa-install-btn" onClick={triggerInstall}>
                  <Download size={13} />
                  <span>Install App (Offline Ready)</span>
                </button>
              ) : isIosSafari ? (
                <span className="pwa-hint">
                  Install as an app: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
