import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export function signAdminToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    config.auth.jwtSecret,
    { expiresIn: config.auth.jwtExpiresIn }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(config.auth.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(config.auth.cookieName, { path: '/' });
}

export function requireAdminAuth(req, res, next) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : '';
  const token = req.cookies?.[config.auth.cookieName] || bearer;

  if (!token) {
    return res.status(401).json({ error: 'UNAUTHORIZED', message: '请先登录管理后台' });
  }
  try {
    const payload = jwt.verify(token, config.auth.jwtSecret);
    req.adminUser = {
      id: payload.sub,
      username: payload.username,
      role: payload.role
    };
    return next();
  } catch (_) {
    return res.status(401).json({ error: 'TOKEN_INVALID', message: '登录状态已过期，请重新登录' });
  }
}
