import nodemailer from 'nodemailer';
import prisma from '@/lib/db';

async function getSmtpSettings() {
  const settings = await prisma.setting.findMany({
    where: { key: { in: ['smtpHost', 'smtpPort', 'smtpUser', 'smtpPass', 'organizationName', 'emailAlertsEnabled'] } },
  });
  return Object.fromEntries(settings.map(s => [s.key, s.value]));
}

export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const smtp = await getSmtpSettings();

  if (smtp.emailAlertsEnabled !== 'true' || !smtp.smtpUser || !smtp.smtpPass) {
    console.log(`[Email] Skipped (not configured): ${subject} → ${to}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtp.smtpHost || 'smtp.gmail.com',
    port: parseInt(smtp.smtpPort || '587'),
    secure: false,
    auth: { user: smtp.smtpUser, pass: smtp.smtpPass },
  });

  await transporter.sendMail({
    from: `"${smtp.organizationName || 'Zemen Bank EPMO'}" <${smtp.smtpUser}>`,
    to,
    subject,
    html,
  });
}

export function deadlineEmailTemplate(data: {
  userName: string;
  taskTitle: string;
  projectName: string;
  dueDate: string;
  daysLeft: number;
  taskUrl: string;
  orgName?: string;
}) {
  const urgencyColor = data.daysLeft < 0 ? '#dc2626' : data.daysLeft <= 3 ? '#f97316' : '#d02149';
  const urgencyText = data.daysLeft < 0
    ? `OVERDUE by ${Math.abs(data.daysLeft)} day(s)`
    : data.daysLeft === 0
    ? 'DUE TODAY'
    : `Due in ${data.daysLeft} day(s)`;

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f6f7; margin:0; padding: 20px;">
  <div style="max-width: 560px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
    <div style="background: ${urgencyColor}; padding: 24px 32px;">
      <h1 style="color: white; margin: 0; font-size: 20px; font-weight: 700;">${data.orgName || 'Zemen Bank EPMO'}</h1>
      <p style="color: rgba(255,255,255,0.85); margin: 4px 0 0; font-size: 13px;">Task Deadline Alert</p>
    </div>
    <div style="padding: 32px;">
      <p style="margin: 0 0 8px; font-size: 16px; color: #111;">Hello <strong>${data.userName}</strong>,</p>
      <p style="margin: 0 0 24px; color: #555; font-size: 14px; line-height: 1.6;">This is a reminder about an upcoming task deadline.</p>

      <div style="background: #fafafa; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <div style="margin-bottom: 12px;">
          <p style="margin: 0; font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.05em;">Task</p>
          <p style="margin: 4px 0 0; font-size: 16px; font-weight: 600; color: #111;">${data.taskTitle}</p>
        </div>
        <div style="margin-bottom: 12px;">
          <p style="margin: 0; font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.05em;">Project</p>
          <p style="margin: 4px 0 0; font-size: 14px; color: #333;">${data.projectName}</p>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="background: ${urgencyColor}12; color: ${urgencyColor}; border: 1px solid ${urgencyColor}30; border-radius: 6px; padding: 4px 10px; font-size: 12px; font-weight: 600;">
            ⚠ ${urgencyText}
          </span>
          <span style="color: #555; font-size: 14px;">${data.dueDate}</span>
        </div>
      </div>

      <a href="${data.taskUrl}" style="display: inline-block; background: ${urgencyColor}; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px;">
        View Task →
      </a>
    </div>
    <div style="padding: 16px 32px; border-top: 1px solid #e5e7eb; background: #fafafa;">
      <p style="margin: 0; font-size: 12px; color: #888;">Sent by ${data.orgName || 'Zemen Bank EPMO'} · <a href="#" style="color: #888;">Manage notifications</a></p>
    </div>
  </div>
</body>
</html>`;
}
