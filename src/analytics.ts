/**
 * Interaction analytics via Google Tag / GA4 (GTM-NTPWRC8Z -> G-63LTY551H2).
 * Automatically no-ops on localhost, when offline, or when blocked by a content blocker.
 * Pageviews across SPA pushState route transitions are tracked automatically by GA4 Enhanced Measurement.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const sentOnce = new Set<string>();

function isLocalhost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

/** Records a custom GA4 interaction event at most once per browser session. */
export function trackEventOnce(path: string, title?: string): void {
  if (sentOnce.has(path)) return;
  sentOnce.add(path);

  if (typeof window === 'undefined' || isLocalhost()) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (typeof window.gtag !== 'function') return;

  try {
    const [category, target] = path.split('/');
    const eventName =
      category === 'gene'
        ? 'inspect_gene'
        : category === 'dive'
          ? 'membrane_dive'
          : category === 'depth'
            ? 'reading_depth_change'
            : category === 'mode'
              ? 'toggle_scene_mode'
              : category === 'pwa'
                ? `pwa_${(target ?? 'event').replace(/[^a-z0-9_]/gi, '_')}`
                : 'atlas_interaction';

    window.gtag('event', eventName, {
      interaction_path: path,
      interaction_label: title ?? path,
      interaction_target: target ?? path,
    });
  } catch {
    // Silent no-op
  }
}
