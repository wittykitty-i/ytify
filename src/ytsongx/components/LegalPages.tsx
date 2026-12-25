import { For, Show } from "solid-js";
import { CATEGORIES, PODCAST_TOPICS, YT_PODCAST_NICHES, type AppView } from "../types";

export type LegalPageKey =
  | "about"
  | "privacy"
  | "terms"
  | "disclaimer"
  | "contact"
  | "sitemap";

interface LegalPagesProps {
  page: LegalPageKey;
  onNavigate: (view: AppView) => void;
}

const CREATOR_NAME = "Kaushik Bangera";
const CREATOR_EMAIL = "Kaushik.bangera@myyahoo.com";
const SITE_URL = "https://ytsongx.vercel.app/";
const EFFECTIVE_DATE = "December 22, 2026";

const PAGE_TABS: Array<{ key: LegalPageKey; label: string }> = [
  { key: "about", label: "About" },
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms & Conditions" },
  { key: "disclaimer", label: "Disclaimer" },
  { key: "contact", label: "Contact" },
  { key: "sitemap", label: "Sitemap" },
];

export default function LegalPages(props: LegalPagesProps) {
  function CreatorCard() {
    return (
      <div class="ytx-doc-card ytx-doc-creator">
        <div class="ytx-doc-creator-meta">
          <span class="ytx-doc-badge">Creator &amp; Official Contact</span>
          <h3>{CREATOR_NAME}</h3>
          <p>
            Questions, feedback, feature suggestions, or rights-holder inquiries?
            Reach out directly via email or visit the official YTSongX web app.
          </p>
        </div>
        <div class="ytx-doc-creator-links">
          <a
            href={`mailto:${CREATOR_EMAIL}`}
            class="ytx-doc-link-pill is-primary"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 7l9 6 9-6" />
            </svg>
            <span>{CREATOR_EMAIL}</span>
          </a>
          <a
            href={SITE_URL}
            target="_blank"
            rel="noreferrer"
            class="ytx-doc-link-pill"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
            </svg>
            <span>ytsongx.vercel.app</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <article class="ytx-doc-wrap">
      {/* Header */}
      <div class="ytx-main-top">
        <div>
          <p class="ytx-eyebrow">YTSongX Documentation · Updated {EFFECTIVE_DATE}</p>
          <h1 class="ytx-heading">
            {PAGE_TABS.find((t) => t.key === props.page)?.label || "About"}
          </h1>
        </div>
        <button
          type="button"
          class="ytx-link-btn"
          onClick={() => props.onNavigate("home")}
        >
          ← Back to Home
        </button>
      </div>

      {/* Sub-navigation pills */}
      <div class="ytx-doc-tabs" role="tablist" aria-label="Documentation pages">
        <For each={PAGE_TABS}>
          {(tab) => (
            <button
              type="button"
              role="tab"
              aria-selected={props.page === tab.key}
              class="ytx-tag-btn"
              classList={{ active: props.page === tab.key }}
              onClick={() => {
                props.onNavigate(tab.key);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              {tab.label}
            </button>
          )}
        </For>
      </div>

      {/* ABOUT PAGE */}
      <Show when={props.page === "about"}>
        <div class="ytx-doc-card">
          <h2>Pure Audio. Every Beat of India.</h2>
          <p>
            YTSongX is a clean, lightweight, audio-first streaming web application
            designed and developed by <strong>{CREATOR_NAME}</strong>. It brings
            together trending Indian music across Hindi, Kannada, Telugu, Tamil,
            Punjabi, and Malayalam alongside curated Indian podcasts and shared
            YouTube / YouTube Music playlists—all in a calm, distraction-free
            interface.
          </p>
        </div>

        <div class="ytx-doc-grid">
          <div class="ytx-doc-card">
            <h3>Audio-Only Experience</h3>
            <p>
              Built for pure listening with instant playback, selectable bitrates
              (48–320 kbps), playback speed controls, queue management, and smooth
              range seeking across desktop and mobile devices.
            </p>
          </div>
          <div class="ytx-doc-card">
            <h3>Indian Music &amp; Podcasts</h3>
            <p>
              Discover curated Indian charts, regional language spotlights, and
              full-length Indian podcasts covering Hindi, Kannada, Telugu, Tamil,
              Finance, Tech, Stories, and Comedy.
            </p>
          </div>
          <div class="ytx-doc-card">
            <h3>Shared Playlist Import</h3>
            <p>
              Paste any Public or Unlisted YouTube or YouTube Music mobile app
              playlist link to load its tracks instantly and save them straight to
              your local library.
            </p>
          </div>
          <div class="ytx-doc-card">
            <h3>Privacy by Design</h3>
            <p>
              No sign-up, no account password, and no tracking cookies. Your
              favorites, playlists, history, and preferences stay exclusively in
              your browser on your own device.
            </p>
          </div>
        </div>

        {CreatorCard()}
      </Show>

      {/* PRIVACY POLICY */}
      <Show when={props.page === "privacy"}>
        <div class="ytx-doc-card">
          <h2>Privacy Policy</h2>
          <p class="ytx-doc-meta">Effective Date: {EFFECTIVE_DATE} · App: YTSongX</p>
          <p>
            Your privacy matters. YTSongX is built on a local-first philosophy so
            you can stream audio without creating accounts or surrendering personal
            data.
          </p>
        </div>

        <div class="ytx-doc-card">
          <h3>1. Information We Do Not Collect</h3>
          <p>
            YTSongX does not require registration or login. We do not collect,
            sell, rent, or monetize names, phone numbers, physical addresses,
            payment details, behavioral profiles, or third-party advertising
            identifiers.
          </p>

          <h3>2. Local Browser Storage</h3>
          <p>
            The following data is saved strictly on your own device using your
            browser&apos;s local storage so your library persists between visits:
          </p>
          <ul class="ytx-doc-list">
            <li>Favorite songs and podcast episodes</li>
            <li>Custom playlists and imported YouTube playlist lists</li>
            <li>Recently played history</li>
            <li>Audio quality, volume, cover style, and delivery preferences</li>
          </ul>
          <p>
            You can clear this data at any time from your browser settings or
            directly inside YTSongX&apos;s History and Playlists views.
          </p>

          <h3>3. Transient Network Requests</h3>
          <p>
            When you search, browse charts, import a playlist, or stream audio,
            your request passes transiently to publicly accessible upstream media
            and podcast directories (such as JioSaavn, YouTube, and Apple Podcasts
            India feeds) solely to fulfill your playback request. Those services
            operate under their own terms and privacy policies.
          </p>

          <h3>4. Cookies &amp; Analytics</h3>
          <p>
            YTSongX does not deploy third-party ad networks or cross-site tracking
            cookies. Essential browser storage and optional Progressive Web App
            caching are used strictly for playback functionality and faster page
            loads.
          </p>

          <h3>5. Children&apos;s Privacy</h3>
          <p>
            Because YTSongX collects no personal account information, we do not
            knowingly gather personal data from children under 13.
          </p>

          <h3>6. Policy Updates</h3>
          <p>
            We may revise this Privacy Policy as features evolve. Any update will
            appear on this page with an updated effective date.
          </p>
        </div>

        {CreatorCard()}
      </Show>

      {/* TERMS & CONDITIONS */}
      <Show when={props.page === "terms"}>
        <div class="ytx-doc-card">
          <h2>Terms &amp; Conditions</h2>
          <p class="ytx-doc-meta">Effective Date: {EFFECTIVE_DATE} · Official Site: {SITE_URL}</p>
          <p>
            By accessing or using YTSongX, you agree to be bound by these Terms
            &amp; Conditions. If you do not agree, please discontinue use of the
            application.
          </p>
        </div>

        <div class="ytx-doc-card">
          <h3>1. Personal, Non-Commercial Use</h3>
          <p>
            YTSongX is provided solely for personal, non-commercial audio
            listening and playlist organization. You may not resell, redistribute,
            or misrepresent this service or any streamed media.
          </p>

          <h3>2. Third-Party Media &amp; Intellectual Property</h3>
          <p>
            All songs, album artwork, podcast episodes, show logos, and metadata
            displayed inside YTSongX remain the sole intellectual property of
            their respective artists, creators, publishers, podcasters, and record
            labels. YTSongX claims no ownership over third-party audio content.
          </p>

          <h3>3. Availability &amp; Service Changes</h3>
          <p>
            Audio streams, chart rankings, playlist imports, and podcast feeds
            rely on publicly accessible upstream providers and may change, buffer,
            or become temporarily unavailable without notice. YTSongX may update,
            modify, or discontinue features at any time.
          </p>

          <h3>4. Acceptable Use</h3>
          <p>
            You agree not to abuse, overload, reverse-engineer, scrape, or attempt
            to disrupt the YTSongX web interface or serverless routes. You are
            responsible for ensuring any playlist links you import are Public or
            Unlisted and comply with applicable laws in your region.
          </p>

          <h3>5. Disclaimer of Warranties &amp; Liability</h3>
          <p>
            YTSongX is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
            without warranties of any kind. To the maximum extent permitted by
            law, {CREATOR_NAME} and YTSongX shall not be liable for any indirect,
            incidental, or consequential damages resulting from your use of the
            service.
          </p>
        </div>

        {CreatorCard()}
      </Show>

      {/* DISCLAIMER */}
      <Show when={props.page === "disclaimer"}>
        <div class="ytx-doc-card">
          <h2>Disclaimer &amp; Notice</h2>
          <p class="ytx-doc-meta">Effective Date: {EFFECTIVE_DATE}</p>
          <p>
            YTSongX is an independent web-based audio player developed by{" "}
            <strong>{CREATOR_NAME}</strong>. It is <strong>not</strong>{" "}
            affiliated with, endorsed by, sponsored by, or officially connected to
            Google, YouTube, YouTube Music, Apple Podcasts, JioSaavn, or any music
            label.
          </p>
        </div>

        <div class="ytx-doc-card">
          <h3>No Hosting or Copyright Claim</h3>
          <p>
            YTSongX does not host, store, upload, rip, sell, or distribute
            copyrighted audio files on its own servers. Playback retrieves public
            streams dynamically from third-party media sources and podcast RSS
            directories at the user&apos;s request.
          </p>

          <h3>Accuracy &amp; External Content</h3>
          <p>
            Track titles, play counts, language labels, album names, and podcast
            descriptions are supplied directly by upstream sources. Any opinions
            expressed in songs or podcast episodes belong solely to their
            respective creators and hosts.
          </p>

          <h3>Rights-Holder &amp; Takedown Requests</h3>
          <p>
            We fully respect copyright and creator rights. If you are a copyright
            owner or authorized representative and have a concern regarding a
            public link or listing surfaced by YTSongX, please contact{" "}
            <strong>{CREATOR_NAME}</strong> directly at{" "}
            <a href={`mailto:${CREATOR_EMAIL}`} class="ytx-doc-inline-link">
              {CREATOR_EMAIL}
            </a>{" "}
            with the relevant details so it can be reviewed promptly.
          </p>
        </div>

        {CreatorCard()}
      </Show>

      {/* CONTACT PAGE */}
      <Show when={props.page === "contact"}>
        <div class="ytx-doc-card">
          <h2>Contact &amp; Official Site</h2>
          <p>
            YTSongX is designed and developed by{" "}
            <strong>{CREATOR_NAME}</strong>. Whether you want to report an audio
            issue, suggest a new Indian language chart or podcast, share feedback,
            or submit a copyright inquiry, you can reach us directly below.
          </p>
        </div>

        <div class="ytx-doc-grid">
          <div class="ytx-doc-card">
            <span class="ytx-doc-badge">Developer</span>
            <h3>{CREATOR_NAME}</h3>
            <p>Creator, Designer &amp; Developer of YTSongX</p>
            <a href={`mailto:${CREATOR_EMAIL}`} class="ytx-doc-link-pill is-primary">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 7l9 6 9-6" />
              </svg>
              <span>{CREATOR_EMAIL}</span>
            </a>
          </div>

          <div class="ytx-doc-card">
            <span class="ytx-doc-badge">Official Web App</span>
            <h3>YTSongX Online</h3>
            <p>
              Pure Audio. Every Beat of India. Streaming Indian Music, Podcasts,
              and shared playlists.
            </p>
            <a
              href={SITE_URL}
              target="_blank"
              rel="noreferrer"
              class="ytx-doc-link-pill"
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
              </svg>
              <span>{SITE_URL}</span>
            </a>
          </div>
        </div>

        <div class="ytx-doc-card">
          <h3>Helpful Details to Include in Your Email</h3>
          <ul class="ytx-doc-list">
            <li>For feedback or feature requests: share what you&apos;d love to see next in YTSongX.</li>
            <li>For playback or bug reports: mention the song/podcast name and your browser or device.</li>
            <li>For rights-holder inquiries: include proof of ownership and the specific track or show title.</li>
          </ul>
          <p>
            Email:{" "}
            <a href={`mailto:${CREATOR_EMAIL}`} class="ytx-doc-inline-link">
              {CREATOR_EMAIL}
            </a>{" "}
            · Official Site:{" "}
            <a
              href={SITE_URL}
              target="_blank"
              rel="noreferrer"
              class="ytx-doc-inline-link"
            >
              {SITE_URL}
            </a>
          </p>
        </div>
      </Show>

      <Show when={props.page === "sitemap"}>
        <div class="ytx-doc-hero">
          <span class="ytx-doc-badge">Index &amp; Navigation</span>
          <h1>YTSongX Sitemap</h1>
          <p class="ytx-doc-lead">
            Complete directory of YTSongX pages, regional Indian music feeds,
            podcast niches, official music channels, and search engine indexing
            files.
          </p>
        </div>

        <div class="ytx-doc-grid">
          <div class="ytx-doc-card">
            <span class="ytx-doc-badge">Main Pages</span>
            <h3>Explore YTSongX</h3>
            <ul class="ytx-doc-list">
              <li>
                <a
                  href="/"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("home");
                  }}
                >
                  Home — Discover Trending &amp; Indian Music
                </a>
              </li>
              <li>
                <a
                  href="/podcasts"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("podcasts");
                  }}
                >
                  Podcasts — YouTube Podcasts &amp; Audio Shows
                </a>
              </li>
              <li>
                <a
                  href="/search"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("search");
                  }}
                >
                  Search — Songs, Artists, Albums &amp; Podcasts
                </a>
              </li>
              <li>
                <a
                  href="/library"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("library");
                  }}
                >
                  Library — Saved Playlists &amp; YT/YTM Import
                </a>
              </li>
              <li>
                <a
                  href="/favorites"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("favorites");
                  }}
                >
                  Favorites — Liked Songs &amp; Episodes
                </a>
              </li>
            </ul>
          </div>

          <div class="ytx-doc-card">
            <span class="ytx-doc-badge">Legal &amp; Info</span>
            <h3>Policies &amp; Support</h3>
            <ul class="ytx-doc-list">
              <li>
                <a
                  href="/about"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("about");
                  }}
                >
                  About YTSongX
                </a>
              </li>
              <li>
                <a
                  href="/privacy"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("privacy");
                  }}
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("terms");
                  }}
                >
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a
                  href="/disclaimer"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("disclaimer");
                  }}
                >
                  Disclaimer
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  class="ytx-doc-inline-link"
                  onClick={(e) => {
                    e.preventDefault();
                    props.onNavigate("contact");
                  }}
                >
                  Contact ({CREATOR_NAME})
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div class="ytx-doc-grid">
          <div class="ytx-doc-card">
            <span class="ytx-doc-badge">Music Feeds</span>
            <h3>Indian Languages &amp; Charts</h3>
            <p>{CATEGORIES.map((c) => c.label).join(" · ")}</p>
          </div>

          <div class="ytx-doc-card">
            <span class="ytx-doc-badge">Podcasts</span>
            <h3>Podcast Categories</h3>
            <p>
              <strong>YouTube Podcasts (16):</strong>{" "}
              {YT_PODCAST_NICHES.map((n) => n.label).join(" · ")}
            </p>
            <p>
              <strong>Audio Shows (9):</strong>{" "}
              {PODCAST_TOPICS.map((t) => t.label).join(" · ")}
            </p>
          </div>
        </div>

        <div class="ytx-doc-card">
          <span class="ytx-doc-badge">Search Engine &amp; Crawler Files</span>
          <h3>XML Sitemaps &amp; Indexing Endpoints</h3>
          <ul class="ytx-doc-list">
            <li>
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" class="ytx-doc-inline-link">
                /sitemap.xml
              </a>{" "}
              — Primary XML sitemap with image metadata
            </li>
            <li>
              <a href="/sitemap-index.xml" target="_blank" rel="noreferrer" class="ytx-doc-inline-link">
                /sitemap-index.xml
              </a>{" "}
              — Sitemap index for Google &amp; Bing Search Console
            </li>
            <li>
              <a href="/robots.txt" target="_blank" rel="noreferrer" class="ytx-doc-inline-link">
                /robots.txt
              </a>{" "}
              — Search crawler rules and sitemap references
            </li>
            <li>
              <a href="/llms.txt" target="_blank" rel="noreferrer" class="ytx-doc-inline-link">
                /llms.txt
              </a>{" "}
              — AI &amp; LLM discovery summary
            </li>
            <li>
              <a href="/opensearch.xml" target="_blank" rel="noreferrer" class="ytx-doc-inline-link">
                /opensearch.xml
              </a>{" "}
              — Browser search engine descriptor
            </li>
            <li>
              <a href="/humans.txt" target="_blank" rel="noreferrer" class="ytx-doc-inline-link">
                /humans.txt
              </a>{" "}
              — Creator &amp; site credits
            </li>
          </ul>
        </div>
      </Show>
    </article>
  );
}
