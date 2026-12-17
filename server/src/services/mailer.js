import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter = null;
const dryRunHistory = [];

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: config.smtp.user
      ? { user: config.smtp.user, pass: config.smtp.pass }
      : undefined,
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 30000
  });
  return transporter;
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

export async function sendCareerApplicationEmail({
  to,
  job,
  candidate,
  resume,
  attachments
}) {
  // PRD §3.5 C exact email subject format:
  // 【官网投递】{职位名称} - {候选人姓名} - {学校}
  const subject = `【官网投递】${job.title} - ${candidate.name} - ${candidate.school}`;
  const fullPhone = `${candidate.dialCode} ${candidate.phone}`;
  const submittedAt = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });

  const textBody = [
    `职位名称：${job.title}${job.job_code ? ` (${job.job_code})` : ''}`,
    `工作地点：${job.city || '杭州市'}`,
    `候选人姓名：${candidate.name}`,
    `手机号：${fullPhone}`,
    `电子邮箱：${candidate.email}`,
    `学校：${candidate.school}`,
    `专业：${candidate.major}`,
    `简历文件：${resume.filename} (${Math.round(resume.buffer.length / 1024)} KB)`,
    attachments.length
      ? `补充附件：${attachments.map(a => `${a.filename} (${Math.round(a.buffer.length / 1024)} KB)`).join('、')}`
      : '补充附件：无',
    `投递时间：${submittedAt}`
  ].join('\n');

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Helvetica Neue',sans-serif;max-width:620px;margin:0 auto;color:#1e293b;line-height:1.7">
      <h2 style="margin:0 0 16px;font-size:18px;color:#0f172a">官网收到新简历投递</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px">
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569;width:120px;border-bottom:1px solid #e2e8f0">申请职位</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0"><strong>${escapeHtml(job.title)}</strong>${job.city ? `（${escapeHtml(job.city)}）` : ''}</td></tr>
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569;border-bottom:1px solid #e2e8f0">姓名</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0">${escapeHtml(candidate.name)}</td></tr>
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569;border-bottom:1px solid #e2e8f0">手机号</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0">${escapeHtml(fullPhone)}</td></tr>
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569;border-bottom:1px solid #e2e8f0">邮箱</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0"><a href="mailto:${escapeHtml(candidate.email)}">${escapeHtml(candidate.email)}</a></td></tr>
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569;border-bottom:1px solid #e2e8f0">学校 / 专业</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0">${escapeHtml(candidate.school)} · ${escapeHtml(candidate.major)}</td></tr>
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569;border-bottom:1px solid #e2e8f0">附件清单</td><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0">${escapeHtml([resume, ...attachments].map(f => f.filename).join('、'))}</td></tr>
        <tr><td style="padding:10px 14px;background:#f8fafc;color:#475569">投递时间</td><td style="padding:10px 14px">${escapeHtml(submittedAt)}</td></tr>
      </table>
      <p style="margin:14px 0 0;font-size:12px;color:#64748b">此邮件由西湖心辰官网自动发送，简历与附件不落盘留存服务器。</p>
    </div>`;

  const mailAttachments = [resume, ...attachments].map(f => ({
    filename: f.filename,
    content: f.buffer
  }));

  if (config.smtp.dryRun) {
    const record = {
      dryRun: true,
      to,
      subject,
      replyTo: candidate.email,
      attachmentNames: mailAttachments.map(a => a.filename),
      totalBytes: mailAttachments.reduce((s, a) => s + a.content.length, 0),
      timestamp: new Date().toISOString()
    };
    dryRunHistory.push(record);
    if (dryRunHistory.length > 50) dryRunHistory.shift();
    console.log('[mailer:dry-run]', JSON.stringify(record));
    return { messageId: `dry-run-${Date.now()}`, dryRun: true };
  }

  if (!config.smtp.host) {
    throw new Error('SMTP_HOST is not configured');
  }

  const info = await getTransporter().sendMail({
    from: config.smtp.from,
    to,
    replyTo: candidate.email,
    subject,
    text: textBody,
    html: htmlBody,
    attachments: mailAttachments
  });
  return { messageId: info.messageId, dryRun: false };
}

export function getDryRunHistory() {
  return dryRunHistory;
}

export async function sendApiVerificationEmail({ to, code }) {
  const subject = `【西湖心辰】API 开放平台登录验证码：${code}`;
  const textBody = `您的西湖心辰 API 开放平台验证码为：${code}，5 分钟内有效，请勿泄露给他人。`;
  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Helvetica Neue',sans-serif;max-width:540px;margin:0 auto;color:#1a1a1a;line-height:1.7">
      <h2 style="margin:0 0 12px;font-size:18px">西湖心辰 API 开放平台</h2>
      <p style="margin:0 0 14px;font-size:14px;color:#474747">您的登录验证码为：</p>
      <div style="display:inline-block;padding:10px 20px;border-radius:10px;background:#f4f7ff;border:1px solid #dbe4ff;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:24px;font-weight:700;letter-spacing:4px;color:#0048ff">${escapeHtml(code)}</div>
      <p style="margin:14px 0 0;font-size:12px;color:#6e6e6e">验证码 5 分钟内有效。如非本人操作，请忽略此邮件。</p>
    </div>`;

  if (config.smtp.dryRun) {
    const record = {
      dryRun: true,
      type: 'api_otp',
      to,
      subject,
      code,
      timestamp: new Date().toISOString()
    };
    dryRunHistory.push(record);
    if (dryRunHistory.length > 50) dryRunHistory.shift();
    console.log('[mailer:dry-run]', JSON.stringify(record));
    return { messageId: `dry-run-otp-${Date.now()}`, dryRun: true };
  }

  if (!config.smtp.host) {
    throw new Error('SMTP_HOST is not configured');
  }

  const info = await getTransporter().sendMail({
    from: config.smtp.from,
    to,
    subject,
    text: textBody,
    html: htmlBody
  });
  return { messageId: info.messageId, dryRun: false };
}

export async function sendApiApprovalEmail({ to, name, tokenQuota, rpmLimit, consoleUrl }) {
  const quotaStr = Number(tokenQuota || 0).toLocaleString('en-US');
  const subject = '【西湖心辰】您的 API 内测申请已审核通过';
  const textBody = [
    `${name || '开发者'}，您好：`,
    '您的西湖心辰 API 开放平台试用申请已通过审核，免费额度与 API 密钥已自动发放。',
    `免费额度：${quotaStr} Tokens`,
    `速率限制：${rpmLimit} RPM`,
    `控制台地址：${consoleUrl}`
  ].join('\n');
  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Helvetica Neue',sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a;line-height:1.7">
      <h2 style="margin:0 0 12px;font-size:18px">西湖心辰 API 内测已开通</h2>
      <p style="margin:0 0 14px;font-size:14px;color:#474747">${escapeHtml(name || '开发者')}，您好！您的 API 试用申请已审核通过，密钥与免费额度已自动发放到账：</p>
      <div style="padding:14px 16px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;font-size:14px">
        <div><strong>免费额度：</strong>${escapeHtml(quotaStr)} Tokens</div>
        <div><strong>速率限制：</strong>${escapeHtml(String(rpmLimit))} RPM</div>
      </div>
      <p style="margin:16px 0 0;font-size:14px"><a href="${escapeHtml(consoleUrl)}" style="color:#0048ff;font-weight:600">登录 API 控制台查看密钥 →</a></p>
    </div>`;

  if (config.smtp.dryRun) {
    const record = {
      dryRun: true,
      type: 'api_approved',
      to,
      subject,
      tokenQuota,
      rpmLimit,
      timestamp: new Date().toISOString()
    };
    dryRunHistory.push(record);
    if (dryRunHistory.length > 50) dryRunHistory.shift();
    console.log('[mailer:dry-run]', JSON.stringify(record));
    return { messageId: `dry-run-approve-${Date.now()}`, dryRun: true };
  }

  if (!config.smtp.host) {
    return { skipped: true, reason: 'SMTP_HOST_NOT_CONFIGURED' };
  }

  const info = await getTransporter().sendMail({
    from: config.smtp.from,
    to,
    subject,
    text: textBody,
    html: htmlBody
  });
  return { messageId: info.messageId, dryRun: false };
}
