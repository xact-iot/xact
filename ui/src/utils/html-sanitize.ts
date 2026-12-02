import DOMPurify from 'dompurify';

export interface SanitizeHtmlOptions {
  allowedTags?: Set<string>;
  forbiddenTags?: Set<string>;
  /** Keep iframes whose src is a recognised video-player embed (YouTube, Vimeo). */
  allowVideoEmbeds?: boolean;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]!));
}

export function escapeSelector(value: string): string {
  // Hex escapes work for both identifiers and quoted attribute selectors.
  return Array.from(value, char => `\\${char.codePointAt(0)!.toString(16)} `).join('');
}

// Rich content is presentation only. Custom elements must never be upgraded
// with attacker-supplied config after sanitization.
const forbiddenTags = [
  'style', 'script', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form',
  'input', 'button', 'select', 'textarea', 'option', 'svg', 'math', 'template',
];

const IFRAME_ATTRS = ['allow', 'allowfullscreen', 'loading', 'referrerpolicy', 'title', 'width', 'height'];
const EMBED_FEATURES = new Set([
  'accelerometer', 'autoplay', 'clipboard-write', 'encrypted-media', 'fullscreen',
  'gyroscope', 'picture-in-picture', 'web-share',
]);
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/;

/**
 * Returns a canonical player URL for a supported video embed, or null.
 * YouTube watch / youtu.be / shorts links are rewritten to the /embed/ form,
 * because youtube.com refuses to be framed on its normal pages.
 */
export function videoEmbedUrl(raw: string): string | null {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  const query = new URLSearchParams();
  for (const key of ['start', 't', 'autoplay', 'mute', 'loop', 'playlist', 'controls', 'rel', 'list']) {
    const value = url.searchParams.get(key);
    if (value !== null && /^[A-Za-z0-9_,-]{0,64}$/.test(value)) query.set(key === 't' ? 'start' : key, value.replace(/s$/, ''));
  }
  const qs = query.toString() ? `?${query}` : '';
  let id: string | null = null;
  let nocookie = false;
  if (YOUTUBE_HOSTS.has(host)) {
    nocookie = host.includes('nocookie');
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch') id = url.searchParams.get('v');
    else if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts.length === 2) id = parts[1];
  } else if (host === 'youtu.be') {
    id = url.pathname.slice(1);
  } else if (host === 'player.vimeo.com') {
    const match = /^\/video\/(\d{1,15})\/?$/.exec(url.pathname);
    return match ? `https://player.vimeo.com/video/${match[1]}${qs}` : null;
  }
  if (!id || !YOUTUBE_ID.test(id)) return null;
  return `https://www.${nocookie ? 'youtube-nocookie' : 'youtube'}.com/embed/${id}${qs}`;
}

function restrictIframes(root: DocumentFragment): void {
  for (const frame of Array.from(root.querySelectorAll('iframe'))) {
    const src = videoEmbedUrl(frame.getAttribute('src') ?? '');
    if (!src) { frame.remove(); continue; }
    for (const attr of Array.from(frame.attributes)) {
      if (attr.name !== 'src' && attr.name !== 'style' && attr.name !== 'class' && !IFRAME_ATTRS.includes(attr.name)) {
        frame.removeAttribute(attr.name);
      }
    }
    frame.setAttribute('src', src);
    const features = (frame.getAttribute('allow') ?? '').split(';')
      .map(f => f.trim().toLowerCase())
      .filter(f => EMBED_FEATURES.has(f));
    frame.setAttribute('allow', features.join('; '));
    // The player is cross-origin; same-origin here means the player's own origin.
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  }
}

export function sanitizeHtml(html: string, options: SanitizeHtmlOptions = {}): string {
  const embeds = options.allowVideoEmbeds === true;
  const forbidden = [...forbiddenTags, ...(options.forbiddenTags ?? [])].filter(tag => !(embeds && tag === 'iframe'));
  const fragment = DOMPurify.sanitize(String(html ?? ''), {
    RETURN_DOM_FRAGMENT: true,
    ...(options.allowedTags ? { ALLOWED_TAGS: [...options.allowedTags] } : { USE_PROFILES: { html: true } }),
    ...(embeds ? { ADD_TAGS: ['iframe'], ADD_ATTR: IFRAME_ATTRS } : {}),
    FORBID_TAGS: forbidden,
    FORBID_ATTR: ['srcdoc', 'is', 'config'],
    ALLOW_DATA_ATTR: false,
    SANITIZE_NAMED_PROPS: true,
  });
  if (embeds) restrictIframes(fragment);
  else fragment.querySelectorAll('iframe').forEach(frame => frame.remove());
  for (const el of fragment.querySelectorAll<HTMLElement>('[style]')) {
    // CSSOM normalizes escaped function names before checking URL-bearing CSS.
    for (const prop of Array.from(el.style)) {
      if (prop.startsWith('--') || /url\s*\(|expression\s*\(|javascript:|vbscript:/i.test(el.style.getPropertyValue(prop))) {
        el.style.removeProperty(prop);
      }
    }
  }
  const template = document.createElement('template');
  template.content.append(fragment);
  return template.innerHTML;
}
