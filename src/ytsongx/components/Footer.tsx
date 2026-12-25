import type { AppView } from "../types";
import BrandLogo, { BrandWordmark } from "./BrandLogo";

interface FooterProps {
  isPlaying: boolean;
  onNavigate: (view: AppView) => void;
}

const CREATOR_NAME = "Kaushik Bangera";
const CREATOR_EMAIL = "Kaushik.bangera@myyahoo.com";

function formatUpdatedAt(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return iso;
  }
}

export default function Footer(props: FooterProps) {
  const appVersion = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "1.0.0";
  const lastUpdated =
    typeof __APP_UPDATED__ === "string" ? formatUpdatedAt(__APP_UPDATED__) : "";

  function go(view: AppView) {
    props.onNavigate(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div class="ytx-footer-wrap">
      <footer class="ytx-footer-card" aria-label="Footer">
        {/* Tier 1: Brand + Tagline + Highlights */}
        <div class="ytx-ft-top">
          <div class="ytx-ft-brand-col">
            <button
              type="button"
              class="ytx-ft-brand"
              onClick={() => go("home")}
            >
              <BrandLogo isPlaying={props.isPlaying} size={38} />
              <BrandWordmark isPlaying={props.isPlaying} size="lg" withDot />
            </button>
            <p class="ytx-ft-desc">
              Pure Audio. Every Beat of India. Minimal, distraction-free web
              audio streaming across Trending, Hindi, Kannada, Telugu, Tamil,
              Punjabi, Malayalam hits, and Indian Podcasts.
            </p>
          </div>

          <p class="ytx-ft-highlights">
            <span>No account needed</span>
            <span aria-hidden="true">·</span>
            <span>Browser-only storage</span>
            <span aria-hidden="true">·</span>
            <span>Music &amp; Podcasts</span>
          </p>
        </div>

        <div class="ytx-ft-divider" aria-hidden="true" />

        {/* Tier 2: Disclaimer & Privacy Notice Box */}
        <div class="ytx-ft-notice">
          <div class="ytx-ft-notice-head">
            <span class="ytx-ft-notice-title">
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>Disclaimer &amp; Privacy</span>
            </span>
            <button
              type="button"
              class="ytx-ft-notice-link"
              onClick={() => go("disclaimer")}
            >
              Read full notice
            </button>
          </div>
          <p class="ytx-ft-notice-text">
            YTSongX is an independent web-based audio player and is not
            affiliated with or endorsed by Google, YouTube, Apple Podcasts, or
            any streaming platform. We do not host, own, sell, or promote
            copyrighted media&mdash;audio streams are retrieved from publicly
            accessible sources and remain the property of their respective
            creators and platforms. We do not require accounts, sell data, or
            store your library on any server; your playlists, favorites, and
            preferences remain locally inside your browser.
          </p>
        </div>

        {/* Tier 3: App Navigation & Legal Links */}
        <div class="ytx-ft-links-row">
          <nav class="ytx-ft-links" aria-label="Footer navigation">
            <button type="button" class="ytx-ft-link" onClick={() => go("home")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M15.5 8.5L13.5 13.5L8.5 15.5L10.5 10.5Z" />
              </svg>
              <span>Discover</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("podcasts")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="23" />
                <line x1="8" y1="23" x2="16" y2="23" />
              </svg>
              <span>Podcasts</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("search")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" stroke-linecap="round" />
              </svg>
              <span>Search</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("library")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
                <path d="M4 19V5" />
                <path d="M9 19V5" />
                <path d="M14 5l5 14" />
              </svg>
              <span>Library</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("settings")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>Settings</span>
            </button>
          </nav>

          <div class="ytx-ft-links" aria-label="Legal and info">
            <button type="button" class="ytx-ft-link" onClick={() => go("about")}>
              <span>About</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("terms")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6M8 13h8M8 17h5" />
              </svg>
              <span>Terms &amp; Conditions</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("privacy")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span>Privacy Policy</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("disclaimer")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>Disclaimer</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("contact")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
              <span>Contact</span>
            </button>
            <button type="button" class="ytx-ft-link" onClick={() => go("sitemap")}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="4" rx="1" />
                <rect x="3" y="17" width="6" height="4" rx="1" />
                <rect x="15" y="17" width="6" height="4" rx="1" />
                <path d="M12 7v5M6 17v-3a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" />
              </svg>
              <span>Sitemap</span>
            </button>
          </div>
        </div>

        <div class="ytx-ft-divider" aria-hidden="true" />

        {/* Tier 4: Bottom Copyright & Creator Credit Row */}
        <div class="ytx-ft-bottom">
          <div class="ytx-ft-meta">
            <span>&copy; 2026 YTSongX</span>
            <span aria-hidden="true">·</span>
            <span class="ytx-ft-ver" title={`Version ${appVersion}`}>
              v{appVersion}
            </span>
            {lastUpdated && (
              <>
                <span aria-hidden="true">·</span>
                <span class="ytx-ft-updated">
                  Updated {lastUpdated}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>Pure Audio. Every Beat of India.</span>
          </div>

          <div class="ytx-ft-credit">
            <span>Designed and developed by</span>
            <a
              href={`mailto:${CREATOR_EMAIL}`}
              class="ytx-ft-credit-link"
              title={`Email ${CREATOR_EMAIL}`}
            >
              <span>{CREATOR_NAME}</span>
              <svg
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
