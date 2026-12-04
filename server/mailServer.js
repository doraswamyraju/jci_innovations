/**
 * Lightweight Node SMTP Mail Microservice for JCI Tirupati Innovations
 * Deploy on VPS (srv875579) alongside Nginx /api/send-invite proxy.
 * Uses existing VPS SMTP credentials configured in .env
 */
import http from 'node:http';

const PORT = Number(process.env.MAIL_SERVER_PORT || 4050);
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM = process.env.SMTP_FROM || `"JCI Tirupati Innovations" <${SMTP_USER || 'connect@jcitirupatiinnovations.org'}>`;

function buildHtmlEmail({ fullName, designation, membershipId, setupUrl, type }) {
  const isApproval = type === 'APPROVED';
  const heading = isApproval
    ? 'Your JCI Tirupati Innovations Profile is Now Live!'
    : 'Complete Your JCI Tirupati Innovations Account Setup';
  const intro = isApproval
    ? `Congratulations ${fullName}! Your chapter membership profile has been verified and approved by the Chapter Administration. You are now visible in Our Members & Digital Business Network.`
    : `Welcome ${fullName}! The JCI Tirupati Innovations Chapter Administration has created your member record (${designation || 'Active Member'} • ID: ${membershipId || 'JCI-TI'}). Click below to set your password and publish your Digital Card & Business profile.`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: linear-gradient(135deg, #0b1f44 0%, #005696 100%); color: #ffffff; padding: 24px; border-radius: 16px 16px 0 0;">
        <div style="font-size: 12px; font-weight: bold; color: #fbbf24; letter-spacing: 1px;">JCI INDIA • ZONE XXVI (26)</div>
        <h2 style="margin: 8px 0 0 0; font-size: 20px;">${heading}</h2>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
        <p style="color: #334155; font-size: 15px; line-height: 1.6;">${intro}</p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${setupUrl}" style="display: inline-block; background: #f59e0b; color: #1a0e00; font-weight: bold; text-decoration: none; padding: 14px 28px; border-radius: 999px; font-size: 15px;">
            ${isApproval ? 'View My Live Portal & Digital Card →' : 'Setup My Account & Password →'}
          </a>
        </div>
        <p style="color: #64748b; font-size: 12px;">Direct link: <a href="${setupUrl}">${setupUrl}</a></p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">JCI Tirupati Innovations • 4th LO • Zone XXVI (26)</p>
      </div>
    </div>
  `;
}

async function sendViaNodemailer(payload) {
  const nodemailer = await import('nodemailer');
  const transporter = nodemailer.default.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });

  const subject =
    payload.type === 'APPROVED'
      ? 'Approved: Your JCI Tirupati Innovations Profile is Live!'
      : 'Action Required: Setup Your JCI Tirupati Innovations Account';

  await transporter.sendMail({
    from: SMTP_FROM,
    to: payload.toEmail,
    subject,
    html: buildHtmlEmail(payload)
  });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/send-invite') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        if (!payload.toEmail || !payload.setupUrl) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'toEmail and setupUrl are required' }));
          return;
        }
        if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'SMTP environment variables not configured on server' }));
          return;
        }

        await sendViaNodemailer(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, message: `Email sent to ${payload.toEmail}` }));
      } catch (err) {
        console.error('Mail send error:', err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message || 'Failed to send email' }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`JCI Innovations Mail API listening on port ${PORT}`);
});
