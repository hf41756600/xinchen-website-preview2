import zlib from 'node:zlib';

const COMPRESSIBLE_RE = /^(?:text\/|application\/(?:json|javascript|ecmascript|xml|rss\+xml|atom\+xml|manifest\+json|ld\+json)|image\/svg\+xml)/i;
const MIN_BYTES = 1024;

function pickEncoding(acceptHeader) {
  const raw = String(acceptHeader || '').toLowerCase();
  if (!raw) return null;
  if (/\bbr\b/.test(raw) && !/\bbr\s*;\s*q\s*=\s*0(?:\.0+)?\b/.test(raw)) return 'br';
  if (/\bgzip\b/.test(raw) && !/\bgzip\s*;\s*q\s*=\s*0(?:\.0+)?\b/.test(raw)) return 'gzip';
  return null;
}

/**
 * Zero-dependency Brotli / Gzip response compression middleware using Node built-in zlib.
 * Automatically compresses HTML, CSS, JS, JSON, XML, Markdown, and SVG responses >= 1KB.
 */
export function compressResponse() {
  return function compressionMiddleware(req, res, next) {
    if (req.method === 'HEAD') return next();
    const encoding = pickEncoding(req.headers['accept-encoding']);
    if (!encoding) return next();

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    const origWriteHead = res.writeHead.bind(res);

    let decided = false;
    let stream = null;
    let buffered = [];
    let bufferedLen = 0;

    function shouldCompress(finalLength) {
      if (res.statusCode === 204 || res.statusCode === 304) return false;
      if (res.getHeader('Content-Encoding')) return false;
      const cacheControl = String(res.getHeader('Cache-Control') || '');
      if (/\bno-transform\b/i.test(cacheControl)) return false;
      const contentType = String(res.getHeader('Content-Type') || '');
      if (!COMPRESSIBLE_RE.test(contentType)) return false;
      const cl = Number(res.getHeader('Content-Length'));
      if (Number.isFinite(cl) && cl > 0 && cl < MIN_BYTES) return false;
      if (finalLength !== null && finalLength < MIN_BYTES) return false;
      return true;
    }

    function appendVary() {
      const prev = String(res.getHeader('Vary') || '');
      if (!/\baccept-encoding\b/i.test(prev)) {
        res.setHeader('Vary', prev ? `${prev}, Accept-Encoding` : 'Accept-Encoding');
      }
    }

    function restoreWriteHead() {
      res.writeHead = origWriteHead;
    }

    function startCompression() {
      restoreWriteHead();
      appendVary();
      res.removeHeader('Content-Length');
      res.setHeader('Content-Encoding', encoding);
      stream = encoding === 'br'
        ? zlib.createBrotliCompress({
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 }
          })
        : zlib.createGzip({ level: zlib.constants.Z_DEFAULT_COMPRESSION });

      let socketPaused = false;
      stream.on('data', chunk => {
        if (!origWrite(chunk)) {
          socketPaused = true;
          stream.pause();
          const onSocketDrain = () => {
            socketPaused = false;
            stream.resume();
          };
          if (res.socket) res.socket.once('drain', onSocketDrain);
          else setImmediate(onSocketDrain);
        }
      });
      stream.on('drain', () => {
        if (!socketPaused) res.emit('drain');
      });
      stream.on('end', () => {
        origEnd();
      });
      stream.on('error', () => {
        if (!res.writableEnded) origEnd();
      });
    }

    function flushPassthrough() {
      restoreWriteHead();
      for (const [c, enc] of buffered) {
        origWrite(c, enc);
      }
      buffered = [];
      bufferedLen = 0;
    }

    res.writeHead = function patchedWriteHead(statusCode, statusMessage, headers) {
      if (typeof statusMessage === 'object' && statusMessage !== null) {
        headers = statusMessage;
        statusMessage = undefined;
      }
      if (headers) {
        for (const [k, v] of Object.entries(headers)) {
          if (v !== undefined) res.setHeader(k, v);
        }
      }
      res.statusCode = statusCode;
      if (statusMessage) res.statusMessage = statusMessage;
      return res;
    };

    res.write = function patchedWrite(chunk, enc, cb) {
      if (typeof enc === 'function') {
        cb = enc;
        enc = undefined;
      }
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc || 'utf8');

      if (!decided) {
        buffered.push([buf, undefined]);
        bufferedLen += buf.length;
        if (bufferedLen >= MIN_BYTES) {
          decided = true;
          let ok = true;
          if (shouldCompress(null)) {
            startCompression();
            for (const [b] of buffered) ok = stream.write(b);
            buffered = [];
            bufferedLen = 0;
          } else {
            flushPassthrough();
          }
          if (cb) cb();
          return ok;
        }
        if (cb) cb();
        return true;
      }

      if (stream) return stream.write(buf, cb);
      return origWrite(buf, cb);
    };

    res.end = function patchedEnd(chunk, enc, cb) {
      if (typeof chunk === 'function') {
        cb = chunk;
        chunk = undefined;
        enc = undefined;
      } else if (typeof enc === 'function') {
        cb = enc;
        enc = undefined;
      }
      const buf = chunk !== undefined && chunk !== null
        ? (Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc || 'utf8'))
        : null;

      if (!decided) {
        if (buf) {
          buffered.push([buf, undefined]);
          bufferedLen += buf.length;
        }
        decided = true;
        if (shouldCompress(bufferedLen)) {
          startCompression();
          for (const [b] of buffered) stream.write(b);
          buffered = [];
          bufferedLen = 0;
          stream.end(cb);
          return res;
        }
        if (COMPRESSIBLE_RE.test(String(res.getHeader('Content-Type') || ''))) {
          appendVary();
        }
        flushPassthrough();
        return origEnd(cb);
      }

      if (stream) {
        if (buf) stream.write(buf);
        stream.end(cb);
        return res;
      }
      return origEnd(buf || undefined, cb);
    };

    next();
  };
}
