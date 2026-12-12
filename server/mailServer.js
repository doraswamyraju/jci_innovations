/**
 * Node Backend Microservice for JCI Tirupati Innovations
 * Serves SMTP Invites (/api/send-invite) AND Persistent Shared Storage
 * (/api/site-settings, /api/members, /api/member-types, /api/connects)
 * backed cleanly on VPS disk at server/data/store.json.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const PORT = Number(process.env.MAIL_SERVER_PORT || 4050);
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_FROM =
  process.env.SMTP_FROM ||
  `"JCI Tirupati Innovations" <${SMTP_USER || 'connect@jcitirupatiinnovations.org'}>`;

const DEFAULT_STORE = {
  siteSettings: null,
  users: null,
  deletedUserKeys: [],
  memberTypes: null,
  connectFeed: []
};

function readStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { ...DEFAULT_STORE };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw || '{}');
    return {
      ...DEFAULT_STORE,
      ...parsed,
      deletedUserKeys: Array.isArray(parsed.deletedUserKeys) ? parsed.deletedUserKeys : [],
      connectFeed: Array.isArray(parsed.connectFeed) ? parsed.connectFeed : []
    };
  } catch (err) {
    console.error('Store read error:', err);
    return { ...DEFAULT_STORE };
  }
}

function writeStore(nextStore) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(nextStore, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
  return nextStore;
}

function readJsonBody(req, maxBytes = 15 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text || '{}'));
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];

  // Health Check
  if (req.method === 'GET' && reqPath === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'jci-innovations-api' });
  }

  // Site Settings (Payment QR, Fee, UPI ID, B2B Mode)
  if (req.method === 'GET' && reqPath === '/api/site-settings') {
    const store = readStore();
    return sendJson(res, 200, { ok: true, siteSettings: store.siteSettings });
  }

  if (req.method === 'POST' && reqPath === '/api/site-settings') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const currentSettings = store.siteSettings || {};
      const nextSettings = {
        ...currentSettings,
        ...payload,
        membershipPaymentQR: {
          ...(currentSettings.membershipPaymentQR || {}),
          ...(payload.membershipPaymentQR || {})
        },
        updatedAt: new Date().toISOString()
      };
      writeStore({ ...store, siteSettings: nextSettings });
      return sendJson(res, 200, { ok: true, siteSettings: nextSettings });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Chapter Members & Pending Onboarding Roster
  if (req.method === 'GET' && reqPath === '/api/members') {
    const store = readStore();
    return sendJson(res, 200, {
      ok: true,
      users: store.users,
      deletedUserKeys: store.deletedUserKeys || []
    });
  }

  if (req.method === 'POST' && reqPath === '/api/members') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = payload.action || 'replace';

      if (action === 'upsert' && payload.member) {
        const incoming = payload.member;
        const emailLower = incoming.email?.trim().toLowerCase();
        const existingList = Array.isArray(store.users) ? store.users : [];
        const idx = existingList.findIndex(
          (u) => u.id === incoming.id || (emailLower && u.email?.toLowerCase() === emailLower)
        );
        const nextUsers =
          idx >= 0
            ? existingList.map((u, i) => (i === idx ? { ...u, ...incoming } : u))
            : [incoming, ...existingList];

        const nextDeleted = (store.deletedUserKeys || []).filter(
          (k) =>
            String(k).toLowerCase() !== String(incoming.id).toLowerCase() &&
            (!emailLower || String(k).toLowerCase() !== emailLower)
        );

        writeStore({ ...store, users: nextUsers, deletedUserKeys: nextDeleted });
        return sendJson(res, 200, { ok: true, users: nextUsers, deletedUserKeys: nextDeleted });
      }

      if (action === 'delete') {
        const targetId = payload.userId;
        const existingList = Array.isArray(store.users) ? store.users : [];
        const targetUser = existingList.find((u) => u.id === targetId);
        const nextUsers = existingList.filter((u) => u.id !== targetId);
        const delSet = new Set((store.deletedUserKeys || []).map((k) => String(k).toLowerCase()));
        if (targetId) delSet.add(String(targetId).toLowerCase());
        if (targetUser?.email) delSet.add(String(targetUser.email).trim().toLowerCase());
        if (Array.isArray(payload.deletedKeys)) {
          payload.deletedKeys.forEach((k) => delSet.add(String(k).toLowerCase()));
        }
        const nextDeleted = Array.from(delSet);
        writeStore({ ...store, users: nextUsers, deletedUserKeys: nextDeleted });
        return sendJson(res, 200, { ok: true, users: nextUsers, deletedUserKeys: nextDeleted });
      }

      // Default: replace full list + deleted keys
      const nextUsers = Array.isArray(payload.users) ? payload.users : store.users;
      const nextDeleted = Array.isArray(payload.deletedUserKeys)
        ? payload.deletedUserKeys
        : store.deletedUserKeys || [];
      writeStore({ ...store, users: nextUsers, deletedUserKeys: nextDeleted });
      return sendJson(res, 200, { ok: true, users: nextUsers, deletedUserKeys: nextDeleted });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Super Admin Configurable Member Types & Portfolios
  if (req.method === 'GET' && reqPath === '/api/member-types') {
    const store = readStore();
    return sendJson(res, 200, { ok: true, memberTypes: store.memberTypes });
  }

  if (req.method === 'POST' && reqPath === '/api/member-types') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const nextTypes = Array.isArray(payload.memberTypes) ? payload.memberTypes : store.memberTypes;
      writeStore({ ...store, memberTypes: nextTypes });
      return sendJson(res, 200, { ok: true, memberTypes: nextTypes });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Real Connects Feed
  if (req.method === 'GET' && reqPath === '/api/connects') {
    const store = readStore();
    return sendJson(res, 200, { ok: true, connectFeed: store.connectFeed || [] });
  }

  if (req.method === 'POST' && reqPath === '/api/connects') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const nextFeed = Array.isArray(payload.connectFeed)
        ? payload.connectFeed
        : payload.connect
        ? [payload.connect, ...(store.connectFeed || [])]
        : store.connectFeed || [];
      writeStore({ ...store, connectFeed: nextFeed });
      return sendJson(res, 200, { ok: true, connectFeed: nextFeed });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Existing SMTP Email Invite Endpoint
  if (req.method === 'POST' && reqPath === '/api/send-invite') {
    try {
      const payload = await readJsonBody(req, 1024 * 1024);
      if (!payload.toEmail || !payload.setupUrl) {
        return sendJson(res, 400, { error: 'toEmail and setupUrl are required' });
      }
      if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
        return sendJson(res, 503, { error: 'SMTP environment variables not configured on server' });
      }
      await sendViaNodemailer(payload);
      return sendJson(res, 200, { ok: true, message: `Email sent to ${payload.toEmail}` });
    } catch (err) {
      console.error('Mail send error:', err);
      return sendJson(res, 500, { error: err.message || 'Failed to send email' });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`JCI Innovations API & Mail Service listening on port ${PORT}`);
});
