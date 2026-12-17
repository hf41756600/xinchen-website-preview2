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
    if (payload.purpose === 'dev') {
      return res.status(403).json({ error: 'FORBIDDEN', message: '无管理后台访问权限' });
    }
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

export function signDevToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      purpose: 'dev',
      phone: user.phone || '',
      email: user.email || ''
    },
    config.auth.jwtSecret,
    { expiresIn: config.apiPlatform.devJwtExpiresIn }
  );
}

export function setDevAuthCookie(res, token) {
  res.cookie(config.apiPlatform.devCookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

export function clearDevAuthCookie(res) {
  res.clearCookie(config.apiPlatform.devCookieName, { path: '/' });
}

export function requireDevAuth(req, res, next) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : '';
  const token = req.cookies?.[config.apiPlatform.devCookieName] || bearer;

  if (!token) {
    return res.status(401).json({ error: 'DEV_UNAUTHORIZED', message: '请先登录开发者账号' });
  }
  try {
    const payload = jwt.verify(token, config.auth.jwtSecret);
    if (payload.purpose !== 'dev') {
      return res.status(401).json({ error: 'DEV_TOKEN_INVALID', message: '无效的开发者登录凭证' });
    }
    req.devUser = {
      id: Number(payload.sub),
      phone: payload.phone || '',
      email: payload.email || ''
    };
    return next();
  } catch (_) {
    return res.status(401).json({ error: 'DEV_TOKEN_EXPIRED', message: '登录已过期，请重新获取验证码登录' });
  }
}
