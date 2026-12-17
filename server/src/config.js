import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(__dirname, '..');
export const SITE_ROOT = path.resolve(SERVER_ROOT, '..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const bool = (v, fallback = false) => {
  if (v === undefined || v === null || v === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(v).trim().toLowerCase());
};

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

export const config = {
  nodeEnv,
  isProd,
  port: num(process.env.PORT, 8080),
  host: process.env.HOST || '0.0.0.0',
  trustProxy: num(process.env.TRUST_PROXY, 1),
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),

  db: {
    client: (process.env.DB_CLIENT || 'sqlite3').trim(),
    sqliteFilename: path.resolve(SERVER_ROOT, process.env.SQLITE_FILENAME || './data/xinchen.db'),
    host: process.env.DB_HOST || '127.0.0.1',
    port: num(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'xinchen_website',
    ssl: bool(process.env.DB_SSL, false)
  },

  auth: {
    jwtSecret: process.env.JWT_SECRET || 'dev-only-xinchen-jwt-secret-change-in-production',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    cookieName: 'xc_admin_token',
    initUsername: process.env.ADMIN_INIT_USERNAME || 'admin',
    initPassword: process.env.ADMIN_INIT_PASSWORD || 'ChangeMe123!'
  },

  smtp: {
    dryRun: bool(process.env.SMTP_DRY_RUN, !isProd && !process.env.SMTP_PASS),
    host: process.env.SMTP_HOST || '',
    port: num(process.env.SMTP_PORT, 465),
    secure: bool(process.env.SMTP_SECURE, true),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '西湖心辰招聘 <noreply@xinchenai.com>',
    defaultHrEmail: process.env.DEFAULT_HR_EMAIL || 'hr@xinchenai.com'
  },

  oss: {
    region: process.env.OSS_REGION || 'oss-cn-hangzhou',
    bucket: (process.env.OSS_BUCKET || '').trim(),
    accessKeyId: (process.env.OSS_ACCESS_KEY_ID || '').trim(),
    accessKeySecret: (process.env.OSS_ACCESS_KEY_SECRET || '').trim(),
    publicBaseUrl: (process.env.OSS_PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
    prefix: (process.env.OSS_PREFIX || 'website-uploads/').replace(/^\/+/, '')
  },

  seo: {
    siteOrigin: (process.env.SITE_ORIGIN || 'https://xinchenai.com').replace(/\/+$/, ''),
    indexNowKey: (process.env.INDEXNOW_KEY || '').trim(),
    indexNowDryRun: bool(process.env.INDEXNOW_DRY_RUN, !isProd),
    googleVerification: (process.env.GOOGLE_SITE_VERIFICATION || '').trim(),
    bingVerification: (process.env.BING_SITE_VERIFICATION || '').trim(),
    baiduVerification: (process.env.BAIDU_SITE_VERIFICATION || '').trim(),
    gaMeasurementId: (process.env.GA_MEASUREMENT_ID || '').trim(),
    baiduTongjiId: (process.env.BAIDU_TONGJI_ID || '').trim(),
    umamiWebsiteId: (process.env.UMAMI_WEBSITE_ID || '').trim(),
    umamiScriptUrl: (process.env.UMAMI_SCRIPT_URL || '').trim(),
    extraSameAs: (process.env.ORG_SAME_AS || '')
      .split(',')
      .map(s => s.trim())
      .filter(s => /^https?:\/\//i.test(s))
  },

  apiPlatform: {
    devCookieName: 'xc_dev_token',
    devJwtExpiresIn: process.env.DEV_JWT_EXPIRES_IN || '14d',
    initTokenQuota: num(process.env.API_INIT_TOKEN_QUOTA, 1000000),
    defaultRpmLimit: num(process.env.API_DEFAULT_RPM_LIMIT, 20),
    defaultTpmLimit: num(process.env.API_DEFAULT_TPM_LIMIT, 60000),
    gatewayBaseUrl: (process.env.API_GATEWAY_BASE_URL || 'https://api.xinchenai.com/v1').replace(/\/+$/, ''),
    defaultModel: (process.env.API_DEFAULT_MODEL || 'westlake').trim(),
    gatewayInternalSecret: (process.env.GATEWAY_INTERNAL_SECRET || 'dev-only-gateway-secret-change-in-production').trim(),
    smsDryRun: bool(process.env.SMS_DRY_RUN, !isProd && !process.env.ALIYUN_SMS_ACCESS_KEY_SECRET),
    aliyunSmsAccessKeyId: (process.env.ALIYUN_SMS_ACCESS_KEY_ID || '').trim(),
    aliyunSmsAccessKeySecret: (process.env.ALIYUN_SMS_ACCESS_KEY_SECRET || '').trim(),
    aliyunSmsSignName: (process.env.ALIYUN_SMS_SIGN_NAME || '西湖心辰').trim(),
    aliyunSmsVerifyTemplateCode: (process.env.ALIYUN_SMS_VERIFY_TEMPLATE || 'SMS_225435021').trim(),
    aliyunSmsApproveTemplateCode: (process.env.ALIYUN_SMS_APPROVE_TEMPLATE || '').trim()
  },

  uploadsDir: path.join(SERVER_ROOT, 'uploads')
};

export function isOssEnabled() {
  return Boolean(config.oss.bucket && config.oss.accessKeyId && config.oss.accessKeySecret);
}
