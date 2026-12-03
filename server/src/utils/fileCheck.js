import path from 'node:path';

export const RESUME_EXTS = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'txt']);
export const ATTACH_EXTS = new Set([
  'pdf', 'doc', 'docx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'txt',
  'zip', 'rar', '7z', 'mp4', 'mov', 'mp3', 'wav'
]);
export const IMAGE_UPLOAD_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

export const MAX_RESUME_BYTES = 10 * 1024 * 1024;  // PRD §3.5 C: single resume ≤ 10MB
export const MAX_TOTAL_BYTES = 20 * 1024 * 1024;   // PRD §3.5 C: resume + attachments ≤ 20MB
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function getExt(filename) {
  const ext = path.extname(String(filename || '')).toLowerCase().replace(/^\./, '');
  return ext;
}

function startsWithBytes(buf, bytes, offset = 0) {
  if (!buf || buf.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i++) {
    if (buf[offset + i] !== bytes[i]) return false;
  }
  return true;
}

function looksLikeExecutableOrScript(buf) {
  if (!buf || buf.length < 2) return false;
  // ELF, PE/MZ, Mach-O, Shebang (#!)
  if (startsWithBytes(buf, [0x7f, 0x45, 0x4c, 0x46])) return true; // ELF
  if (startsWithBytes(buf, [0x4d, 0x5a])) return true;             // MZ/PE (.exe/.dll)
  if (startsWithBytes(buf, [0xcf, 0xfa, 0xed, 0xfe]) || startsWithBytes(buf, [0xfe, 0xed, 0xfa, 0xcf])) return true;
  if (startsWithBytes(buf, [0x23, 0x21])) return true;             // #! script
  const head = buf.subarray(0, Math.min(buf.length, 512)).toString('utf8').toLowerCase();
  if (/<script\b|<html\b|<!doctype\s+html|<\?php\b/.test(head)) return true;
  return false;
}

/**
 * Verifies real magic bytes against the claimed extension (PRD §3.5 C).
 */
export function verifyFileMagic(buf, ext) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) return false;
  if (looksLikeExecutableOrScript(buf)) return false;

  switch (ext) {
    case 'pdf':
      return startsWithBytes(buf, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    case 'png':
      return startsWithBytes(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'jpg':
    case 'jpeg':
      return startsWithBytes(buf, [0xff, 0xd8, 0xff]);
    case 'webp':
      return startsWithBytes(buf, [0x52, 0x49, 0x46, 0x46]) && startsWithBytes(buf, [0x57, 0x45, 0x42, 0x50], 8);
    case 'gif':
      return startsWithBytes(buf, [0x47, 0x49, 0x46, 0x38]); // GIF8
    case 'zip':
    case 'docx':
    case 'pptx':
      return startsWithBytes(buf, [0x50, 0x4b, 0x03, 0x04]) || startsWithBytes(buf, [0x50, 0x4b, 0x05, 0x06]);
    case 'doc':
    case 'ppt':
      return startsWithBytes(buf, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // OLE2 CFBF
    case 'rar':
      return startsWithBytes(buf, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07]);
    case '7z':
      return startsWithBytes(buf, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]);
    case 'mp4':
    case 'mov':
      return startsWithBytes(buf, [0x66, 0x74, 0x79, 0x70], 4) || startsWithBytes(buf, [0x6d, 0x6f, 0x6f, 0x76], 4) || startsWithBytes(buf, [0x77, 0x69, 0x64, 0x65], 4);
    case 'mp3':
      return startsWithBytes(buf, [0x49, 0x44, 0x33]) || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
    case 'wav':
      return startsWithBytes(buf, [0x52, 0x49, 0x46, 0x46]) && startsWithBytes(buf, [0x57, 0x41, 0x56, 0x45], 8);
    case 'txt': {
      // Reject binary NUL bytes in plain text
      const slice = buf.subarray(0, Math.min(buf.length, 4096));
      for (let i = 0; i < slice.length; i++) {
        if (slice[i] === 0x00) return false;
      }
      return true;
    }
    default:
      return false;
  }
}

export function decodeMulterFilename(rawName) {
  // Multer may expose non-ASCII filenames as latin1; decode UTF-8 safely when applicable
  const s = String(rawName || 'file');
  try {
    const converted = Buffer.from(s, 'latin1').toString('utf8');
    if (converted && !converted.includes('\ufffd') && /[\u4e00-\u9fff]/.test(converted)) {
      return converted;
    }
  } catch (_) {}
  return s;
}
