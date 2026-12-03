import sanitizeHtml from 'sanitize-html';

const ALLOWED_TAGS = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'br', 'hr', 'div', 'span',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'mark',
  'a', 'img', 'figure', 'figcaption',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td'
];

export function sanitizeRichHtml(dirty) {
  if (!dirty) return '';
  return sanitizeHtml(String(dirty), {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding'],
      th: ['colspan', 'rowspan', 'align'],
      td: ['colspan', 'rowspan', 'align'],
      code: ['class'],
      pre: ['class'],
      figure: ['class'],
      div: ['class'],
      span: ['class']
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https']
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const out = { ...attribs };
        if (out.target === '_blank') {
          out.rel = 'noopener noreferrer';
        }
        return { tagName, attribs: out };
      }
    }
  });
}

export function htmlToPlainExcerpt(html, maxLen = 120) {
  if (!html) return '';
  const text = sanitizeHtml(String(html), { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).replace(/\s+\S*$/, '') + '…';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseAndValidateEmails(raw) {
  if (!raw || !String(raw).trim()) return { valid: true, list: [] };
  const list = String(raw)
    .split(/[,，;\s]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const invalid = list.filter(e => !EMAIL_RE.test(e));
  return {
    valid: invalid.length === 0,
    list,
    invalid,
    normalized: list.join(', ')
  };
}

export function isValidEmail(email) {
  return EMAIL_RE.test(String(email || '').trim());
}
