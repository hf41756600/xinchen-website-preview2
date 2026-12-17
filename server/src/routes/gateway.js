import crypto from 'node:crypto';
import express from 'express';
import { config } from '../config.js';
import { authorizeGatewayKey, consumeGatewayUsage } from '../services/apiPlatform.js';

const router = express.Router();

function requireGatewaySecret(req, res, next) {
  const headerSecret = String(req.headers['x-gateway-secret'] || '').trim();
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : '';
  const provided = headerSecret || bearer;
  const expected = config.apiPlatform.gatewayInternalSecret;

  if (!provided || !expected) {
    return res.status(401).json({ error: 'GATEWAY_UNAUTHORIZED', message: 'Missing internal gateway secret' });
  }

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'GATEWAY_UNAUTHORIZED', message: 'Invalid internal gateway secret' });
  }
  return next();
}

router.use(requireGatewaySecret);

/* ============================================================================
   1. Pre-Inference Auth, Fixed Quota & 20 RPM / 60K TPM Check (PRD §3.1 & §3.2)
   ============================================================================ */
router.post('/authorize', async (req, res, next) => {
  try {
    const apiKey = String(req.body?.apiKey || '').trim();
    const estimatedTokens = Number(req.body?.estimatedTokens || 0);
    const result = await authorizeGatewayKey({ apiKey, estimatedTokens });

    if (result.retryAfterSec) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
    }
    res.status(result.status).json(result.body);
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   2. Post-Inference Token Deduction (Idempotent on requestId)
   ============================================================================ */
router.post('/consume', async (req, res, next) => {
  try {
    const result = await consumeGatewayUsage({
      apiKey: req.body?.apiKey,
      requestId: req.body?.requestId,
      model: req.body?.model,
      promptTokens: req.body?.promptTokens,
      completionTokens: req.body?.completionTokens,
      totalTokens: req.body?.totalTokens
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    next(err);
  }
});

export default router;
