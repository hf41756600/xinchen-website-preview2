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
