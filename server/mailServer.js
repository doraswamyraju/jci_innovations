/**
 * Node Backend Microservice for JCI Tirupati Innovations
 * Serves SMTP Invites (/api/send-invite) AND Persistent Shared Storage
 * (/api/site-settings, /api/members, /api/member-types, /api/connects)
 * backed cleanly on VPS disk at server/data/store.json.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// Load .env files automatically (PM2 / node does not load .env by default)
function loadEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const cleaned = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
      const eqIdx = cleaned.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = cleaned.slice(0, eqIdx).trim();
      let val = cleaned.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && (process.env[key] === undefined || process.env[key] === '')) {
        process.env[key] = val;
      }
    }
  } catch (err) {
    console.warn(`Could not read env file ${filePath}:`, err.message);
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));
loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.MAIL_SERVER_PORT || 4050);

function normalizeSmtpPass(host, rawPass, user = '') {
  const trimmed = String(rawPass || '').trim();
  // Google displays 16-char App Passwords with spaces ("abcd efgh ijkl mnop")
  if (/gmail\.com|googlemail\.com/i.test(`${host || ''} ${user || ''}`)) {
    return trimmed.replace(/\s+/g, '');
  }
  return trimmed;
}

function normalizeFromHeader(rawFrom, user) {
  const f = String(rawFrom || '').trim();
  const u = String(user || '').trim();
  if (!f) return u ? `"JCI Tirupati Innovations" <${u}>` : '';
  if (f.includes('@')) return f;
  return u ? `"${f.replace(/"/g, '')}" <${u}>` : f;
}

function getSmtpConfig(store = null) {
  const saved = store && store.smtpConfig && typeof store.smtpConfig === 'object' ? store.smtpConfig : null;
  const host = String(saved?.host || process.env.SMTP_HOST || '').trim();
  const port = Number(saved?.port || process.env.SMTP_PORT || 465);
  const user = String(saved?.user || process.env.SMTP_USER || '').trim();
  const pass = String(saved?.pass || process.env.SMTP_PASS || '').trim();
  const from = normalizeFromHeader(saved?.from || process.env.SMTP_FROM || '', user);
  const source = saved?.host || saved?.user ? 'admin_settings' : process.env.SMTP_HOST || process.env.SMTP_USER ? 'env' : 'unconfigured';
  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 465,
    secure: port === 465,
    user,
    pass,
    from,
    source,
    configured: Boolean(host && user && pass)
  };
}

function diagnoseSmtpError(err, cfg) {
  const msg = String(err?.message || err || 'SMTP test failed');
  const code = err?.responseCode || err?.code || '';
  const isGmailUser = /@(gmail|googlemail)\.com$/i.test(String(cfg?.user || ''));
  const isHostingerHost = /hostinger/i.test(String(cfg?.host || ''));
  const isGmailHost = /gmail\.com|googlemail\.com/i.test(String(cfg?.host || ''));

  if (isGmailUser && isHostingerHost) {
    return `Host/Email mismatch: you are trying to authenticate Gmail address "${cfg.user}" against Hostinger server "${cfg.host}:${cfg.port}". Click the "Gmail (App Password)" preset (smtp.gmail.com), re-enter your 16-char Google App Password, click Save SMTP, then test again.`;
  }
  if (!isGmailUser && isGmailHost) {
    return `Host/Email mismatch: "${cfg.user}" is not a Gmail address, so "${cfg.host}" rejected it. Click the "Hostinger SMTP" preset (smtp.hostinger.com), enter the mailbox password, and save.`;
  }
  if (code === 535 || /535|Invalid login|Authentication failed/i.test(msg)) {
    if (isGmailHost || isGmailUser) {
      return `Gmail rejected login for "${cfg.user}" on ${cfg.host}:${cfg.port} (535). Make sure 2-Step Verification is ON and paste a fresh 16-character Google App Password (NOT your regular Gmail password) in Admin SMTP Settings, then click Save SMTP.`;
    }
    return `Mail server rejected login for "${cfg.user}" on ${cfg.host}:${cfg.port} (535 Authentication failed). Double-check the exact mailbox email and password in your Hostinger hPanel → Emails, re-enter it in Admin SMTP Settings, click Save SMTP, then test again.`;
  }
  return `${msg} (tried ${cfg?.user || '?'} @ ${cfg?.host || '?'}:${cfg?.port || '?'})`;
}

async function createSmtpTransporter(store = null) {
  const cfg = getSmtpConfig(store);
  if (!cfg.configured) {
    throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env or configure SMTP in Admin Portal.');
  }
  const nodemailer = await import('nodemailer');
  const transporter = nodemailer.default.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    requireTLS: cfg.port === 587,
    auth: {
      user: cfg.user,
      pass: normalizeSmtpPass(cfg.host, cfg.pass, cfg.user)
    },
    tls: {
      minVersion: 'TLSv1.2'
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000
  });
  return { transporter, cfg };
}

const sseClients = new Set();

function broadcastLeadEvent(eventType, payload) {
  const frame = `event: ${eventType}\ndata: ${JSON.stringify(payload || {})}\n\n`;
  for (const clientRes of sseClients) {
    try {
      clientRes.write(frame);
    } catch {
      sseClients.delete(clientRes);
    }
  }
}

function getAdminRecipients(usersList = [], excludeUserId = '') {
  return (Array.isArray(usersList) ? usersList : []).filter(
    (u) =>
      u &&
      u.id &&
      u.id !== excludeUserId &&
      ['president', 'super_admin', 'admin'].includes(u.role) &&
      String(u.status || '').trim().toLowerCase() !== 'suspended' &&
      String(u.accountStatus || '').trim().toUpperCase() !== 'SUSPENDED'
  );
}

const SINGLE_SUPER_ADMIN_EMAIL = String(process.env.SUPER_ADMIN_EMAIL || 'rajugariventures@gmail.com')
  .trim()
  .toLowerCase();

function enforceSingleSuperAdminInUsers(rawUsers) {
  if (!Array.isArray(rawUsers)) return rawUsers;
  const envPass = String(process.env.SUPER_ADMIN_PASSWORD || '').trim();
  let foundTarget = false;
  const next = rawUsers.map((u) => {
    if (!u || typeof u !== 'object') return u;
    const emailLower = String(u.email || '').trim().toLowerCase();
    if (emailLower === SINGLE_SUPER_ADMIN_EMAIL) {
      foundTarget = true;
      return {
        ...u,
        role: 'super_admin',
        roleTitle: 'Super Admin — Platform Controller',
        designation: u.designation && /super admin/i.test(u.designation)
          ? u.designation
          : 'Platform Super Admin (All LOs)',
        status: 'Active',
        approvalStatus: 'APPROVED',
        accountStatus: 'ACTIVE',
        ...(envPass ? { password: envPass } : {})
      };
    }
    if (u.role === 'super_admin') {
      return {
        ...u,
        role: 'member',
        roleTitle: 'Member - Entrepreneur'
      };
    }
    return u;
  });

  if (!foundTarget) {
    next.unshift({
      id: 'user-superadmin-primary',
      role: 'super_admin',
      roleTitle: 'Super Admin — Platform Controller',
      fullName: 'Jc. Doraswamy Raju Meesala',
      membershipId: 'JCI-SA-001',
      designation: 'Platform Super Admin (All LOs)',
      chapter: 'JCI Tirupati Innovations',
      chapterId: 'jci-tirupati-innovations',
      email: SINGLE_SUPER_ADMIN_EMAIL,
      password: envPass || '',
      status: 'Active',
      approvalStatus: 'APPROVED',
      accountStatus: 'ACTIVE',
      products: []
    });
  }
  return next;
}

const DEFAULT_CHAPTER_ID = 'jci-tirupati-innovations';
const DEFAULT_CHAPTERS = [
  {
    id: 'jci-tirupati-innovations',
    name: 'JCI Tirupati Innovations',
    shortName: 'Innovations',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: true,
    status: 'APPROVED',
    tagline: 'Flagship Digital Business & Community Chapter',
    contactPhone: '7997991101',
    contactEmail: 'jcitirupatiinnovations@gmail.com',
    logoUrl: '',
    paymentQR: null,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'jci-tirupati',
    name: 'JCI Tirupati',
    shortName: 'Tirupati',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'jci-tirupati-odyssey',
    name: 'JCI Tirupati Odyssey',
    shortName: 'Odyssey',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'jci-tirupati-power',
    name: 'JCI Tirupati Power',
    shortName: 'Power',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];

function slugifyChapterId(name = '') {
  const clean = String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || DEFAULT_CHAPTER_ID;
}

function resolveChapterIdServer(record) {
  if (!record || typeof record !== 'object') return DEFAULT_CHAPTER_ID;
  if (record.chapterId && String(record.chapterId).trim()) {
    return slugifyChapterId(record.chapterId);
  }
  if (record.hostChapterId && String(record.hostChapterId).trim()) {
    return slugifyChapterId(record.hostChapterId);
  }
  const chName = record.homeChapter || record.chapter || '';
  if (chName && String(chName).trim()) {
    return slugifyChapterId(chName);
  }
  return DEFAULT_CHAPTER_ID;
}

function ensureChaptersList(rawChapters) {
  const removedIds = new Set(['jci-tirupati-smart-city']);
  const list = Array.isArray(rawChapters) && rawChapters.length > 0
    ? rawChapters.filter((c) => c && !removedIds.has(c.id))
    : [];
  const existingIds = new Set(list.filter(Boolean).map((c) => c.id));
  for (const def of DEFAULT_CHAPTERS) {
    if (!existingIds.has(def.id)) {
      list.push({ ...def });
    }
  }
  return list;
}

function isItemVisibleToChapterServer(item, viewerChapterId = '', isSuperAdmin = false) {
  if (isSuperAdmin || !viewerChapterId || viewerChapterId === 'ALL') return true;
  if (!item || typeof item !== 'object') return false;
  const scope = String(item.visibilityScope || 'ALL_TIRUPATI_LOS').toUpperCase();
  const hostId = resolveChapterIdServer({ chapterId: item.hostChapterId || item.chapterId, chapter: item.chapter });
  const targetId = slugifyChapterId(viewerChapterId);
  if (hostId === targetId) return true;
  if (scope === 'ALL_TIRUPATI_LOS') return true;
  if (scope === 'SELECTED_LOS') {
    const targets = Array.isArray(item.targetChapterIds) ? item.targetChapterIds.map((x) => slugifyChapterId(x)) : [];
    return targets.includes(targetId);
  }
  return false;
}

function buildChapterStats(chapterId, store) {
  const users = Array.isArray(store.users) ? store.users : [];
  const chapterUsers = users.filter((u) => u && u.role !== 'super_admin' && resolveChapterIdServer(u) === chapterId);
  const assets = Array.isArray(store.assets) ? store.assets : [];
  const events = Array.isArray(store.calendarEvents) ? store.calendarEvents : [];
  const projects = Array.isArray(store.projects) ? store.projects : [];
  const leads = Array.isArray(store.leads) ? store.leads : [];
  return {
    memberCount: chapterUsers.length,
    approvedMembers: chapterUsers.filter((u) => (u.approvalStatus || 'APPROVED') === 'APPROVED').length,
    pendingMembers: chapterUsers.filter((u) => u.approvalStatus === 'PENDING_APPROVAL').length,
    presidentName:
      chapterUsers.find((u) => u.role === 'president')?.fullName || '',
    presidentEmail:
      chapterUsers.find((u) => u.role === 'president')?.email || '',
    assetCount: assets.filter((a) => a && resolveChapterIdServer(a) === chapterId).length,
    eventCount: events.filter((e) => e && resolveChapterIdServer(e) === chapterId).length,
    projectCount: projects.filter((p) => p && resolveChapterIdServer(p) === chapterId).length,
    leadCount: leads.filter((l) => l && resolveChapterIdServer(l) === chapterId).length
  };
}

const DEFAULT_STORE = {
  siteSettings: null,
  users: null,
  deletedUserKeys: [],
  memberTypes: null,
  chapters: DEFAULT_CHAPTERS,
  connectFeed: [],
  leads: [],
  contacts: [],
  assets: [],
  dogFeeders: {
    locations: [],
    donors: [],
    volunteers: [],
    suggestedLocations: [],
    settings: {
      managerIds: [],
      unitCostINR: 1500,
      feedBagCostINR: 800,
      contactPhone: '7997991101'
    }
  },
  calendarEvents: [],
  projects: [],
  dpFrames: [],
  notifications: [],
  deviceTokens: {},
  smtpConfig: null
};

function readStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { ...DEFAULT_STORE };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw || '{}');
    const legacyEvents = Array.isArray(parsed?.siteSettings?.publicEvents) ? parsed.siteSettings.publicEvents : [];
    const storedCalendar = Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [];
    const mergedCalendar = storedCalendar.length > 0 ? storedCalendar : legacyEvents;
    return {
      ...DEFAULT_STORE,
      ...parsed,
      deletedUserKeys: Array.isArray(parsed.deletedUserKeys) ? parsed.deletedUserKeys : [],
      users: Array.isArray(parsed.users) ? enforceSingleSuperAdminInUsers(parsed.users) : parsed.users,
      chapters: ensureChaptersList(parsed.chapters),
      connectFeed: Array.isArray(parsed.connectFeed) ? parsed.connectFeed : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      assets: Array.isArray(parsed.assets) ? parsed.assets : [],
      dogFeeders: parsed.dogFeeders && typeof parsed.dogFeeders === 'object'
        ? {
            locations: Array.isArray(parsed.dogFeeders.locations) ? parsed.dogFeeders.locations : [],
            donors: Array.isArray(parsed.dogFeeders.donors) ? parsed.dogFeeders.donors : [],
            volunteers: Array.isArray(parsed.dogFeeders.volunteers) ? parsed.dogFeeders.volunteers : [],
            suggestedLocations: Array.isArray(parsed.dogFeeders.suggestedLocations) ? parsed.dogFeeders.suggestedLocations : [],
            settings: {
              managerIds: Array.isArray(parsed.dogFeeders.settings?.managerIds) ? parsed.dogFeeders.settings.managerIds : [],
              unitCostINR: Number(parsed.dogFeeders.settings?.unitCostINR) || 1500,
              feedBagCostINR: Number(parsed.dogFeeders.settings?.feedBagCostINR) || 800,
              contactPhone: String(parsed.dogFeeders.settings?.contactPhone || '7997991101')
            }
          }
        : DEFAULT_STORE.dogFeeders,
      calendarEvents: mergedCalendar,
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      dpFrames: Array.isArray(parsed.dpFrames) ? parsed.dpFrames : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      deviceTokens:
        parsed.deviceTokens && typeof parsed.deviceTokens === 'object' ? parsed.deviceTokens : {},
      smtpConfig: parsed.smtpConfig && typeof parsed.smtpConfig === 'object' ? parsed.smtpConfig : null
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

function buildHtmlEmail({ fullName, designation, membershipId, setupUrl, type, toEmail }) {
  const isApproval = type === 'APPROVED';
  const loginUrl = 'https://jcitirupatiinnovations.com/#login';
  const heading = isApproval
    ? 'Your JCI Tirupati Innovations Profile is Now Live!'
    : 'You Are Invited to JCI Tirupati Innovations Portal';
  const intro = isApproval
    ? `Congratulations ${fullName}! Your chapter membership profile has been verified and approved by the Chapter Administration. You are now visible in Our Members & Digital Business Network.`
    : `Welcome ${fullName}! The JCI Tirupati Innovations Chapter Administration has prepared your member account (${designation || 'Active Member'} • ID: ${membershipId || 'JCI-TI'}). You can sign in instantly with Google or set a password below.`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: linear-gradient(135deg, #0b1f44 0%, #005696 100%); color: #ffffff; padding: 24px; border-radius: 16px 16px 0 0;">
        <div style="font-size: 12px; font-weight: bold; color: #fbbf24; letter-spacing: 1px;">JCI INDIA • ZONE XXVI (26)</div>
        <h2 style="margin: 8px 0 0 0; font-size: 20px;">${heading}</h2>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
        <p style="color: #334155; font-size: 15px; line-height: 1.6;">${intro}</p>

        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px; margin: 20px 0; text-align: center;">
          <div style="font-size: 12px; font-weight: bold; color: #0369a1; text-transform: uppercase; margin-bottom: 8px;">Option 1 • Fastest Way (Recommended)</div>
          <a href="${setupUrl || loginUrl}" style="display: inline-block; background: #005696; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 999px; font-size: 14px;">
            Continue with Google (${toEmail || 'your Gmail'}) →
          </a>
          <div style="font-size: 11px; color: #475569; margin-top: 8px;">Select your registered email address on the Google popup to sign in immediately.</div>
        </div>

        <div style="text-align: center; margin: 18px 0;">
          <div style="font-size: 12px; font-weight: bold; color: #64748b; text-transform: uppercase; margin-bottom: 8px;">Option 2 • Email &amp; Password Setup</div>
          <a href="${setupUrl}" style="display: inline-block; background: #f59e0b; color: #1a0e00; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 999px; font-size: 14px;">
            ${isApproval ? 'Open My Live Portal & Digital Card →' : 'Set Password & Activate Account →'}
          </a>
        </div>

        <p style="color: #64748b; font-size: 12px; margin-top: 18px;">Direct link: <a href="${setupUrl}">${setupUrl}</a><br/>Portal login: <a href="${loginUrl}">${loginUrl}</a></p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">JCI Tirupati Innovations • 4th LO • Zone XXVI (26)</p>
      </div>
    </div>
  `;
}

function buildProfileReminderEmailHtml({ fullName, missingFields = [], customNote = '' }) {
  const profileUrl = 'https://jcitirupatiinnovations.com/#portal/profile';
  const itemsHtml = missingFields.length > 0
    ? `<ul style="margin: 10px 0; padding-left: 20px; color: #334155; font-size: 14px; line-height: 1.7;">${missingFields.map((f) => `<li>${f}</li>`).join('')}</ul>`
    : '<p style="color: #334155; font-size: 14px;">Please review and update your personal details, photo, business logo, and offerings.</p>';
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: linear-gradient(135deg, #0b1f44 0%, #0284c7 100%); color: #ffffff; padding: 22px 24px; border-radius: 16px 16px 0 0;">
        <div style="font-size: 11px; font-weight: bold; color: #fbbf24; letter-spacing: 1px;">JCI TIRUPATI INNOVATIONS • PROFILE UPDATE REQUEST</div>
        <h2 style="margin: 8px 0 0 0; font-size: 20px;">Please Complete Your Member Profile</h2>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
        <p style="color: #334155; font-size: 15px; line-height: 1.6; margin-top: 0;">Dear <strong>${fullName || 'Jaycee Member'}</strong>,</p>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">${customNote || 'Kindly take 2 minutes to complete your profile so your dedicated digital website, visiting card, and business listing look great for fellow Jaycees.'}</p>
        ${missingFields.length > 0 ? `<div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 14px 16px; margin: 16px 0;"><div style="font-size: 12px; font-weight: bold; color: #92400e; text-transform: uppercase;">Items Remaining:</div>${itemsHtml}</div>` : itemsHtml}
        <div style="margin: 22px 0; text-align: center;">
          <a href="${profileUrl}" style="display: inline-block; background: #005696; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 999px; font-size: 14px;">
            Complete My Profile Now →
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">JCI Tirupati Innovations • Sign in with Google or your registered email.</p>
      </div>
    </div>
  `;
}

function buildPaymentReminderEmailHtml({ fullName, amount, dueDate, upiId, customNote = '' }) {
  const portalUrl = 'https://jcitirupatiinnovations.com/#portal/profile';
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: linear-gradient(135deg, #7c2d12 0%, #b45309 100%); color: #ffffff; padding: 22px 24px; border-radius: 16px 16px 0 0;">
        <div style="font-size: 11px; font-weight: bold; color: #fde68a; letter-spacing: 1px;">JCI TIRUPATI INNOVATIONS • MEMBERSHIP DUES REMINDER</div>
        <h2 style="margin: 8px 0 0 0; font-size: 20px;">Membership Fee Payment Pending</h2>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
        <p style="color: #334155; font-size: 15px; line-height: 1.6; margin-top: 0;">Dear <strong>${fullName || 'Jaycee Member'}</strong>,</p>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">${customNote || 'This is a friendly reminder to complete your JCI Tirupati Innovations membership fee payment and upload your payment screenshot / UTR inside your dashboard.'}</p>
        <div style="background: #fffbeb; border: 1px solid #fcd34d; border-radius: 12px; padding: 14px 16px; margin: 16px 0; font-size: 14px; color: #78350f; line-height: 1.7;">
          <div><strong>Amount Due:</strong> ${amount || 'As per chapter schedule'}</div>
          ${dueDate ? `<div><strong>Due Date:</strong> ${dueDate}</div>` : ''}
          ${upiId ? `<div><strong>Chapter UPI ID:</strong> ${upiId}</div>` : ''}
        </div>
        <div style="margin: 22px 0; text-align: center;">
          <a href="${portalUrl}" style="display: inline-block; background: #f59e0b; color: #1a0e00; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 999px; font-size: 14px;">
            Open Dashboard, Scan QR &amp; Upload Proof →
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">JCI Tirupati Innovations • Treasury &amp; Secretariat</p>
      </div>
    </div>
  `;
}

async function sendViaNodemailer(payload, store = null) {
  const { transporter, cfg } = await createSmtpTransporter(store);

  const subject =
    payload.type === 'APPROVED'
      ? 'Approved: Your JCI Tirupati Innovations Profile is Live!'
      : 'Action Required: Setup Your JCI Tirupati Innovations Account';

  await transporter.sendMail({
    from: cfg.from,
    to: payload.toEmail,
    subject,
    html: buildHtmlEmail(payload)
  });
}

function buildProgramEmailHtml(item, kind = 'EVENT') {
  const isProject = kind === 'PROJECT';
  const badge = isProject
    ? `${item.chapter || 'JCI TIRUPATI'} • PROJECT & PROMOTION`
    : `${item.chapter || 'JCI TIRUPATI INNOVATIONS'} • OFFICIAL PROGRAM ALERT`;
  const heading = item.title || 'Chapter Program & Activity';
  const portalUrl = isProject
    ? 'https://jcitirupatiinnovations.com/#activities'
    : 'https://jcitirupatiinnovations.com/#portal/calendar';
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
      <div style="background: linear-gradient(135deg, #0b1f44 0%, #005696 100%); color: #ffffff; padding: 24px; border-radius: 16px 16px 0 0;">
        <div style="font-size: 11px; font-weight: bold; color: #fbbf24; letter-spacing: 1px; text-transform: uppercase;">${badge}</div>
        <h2 style="margin: 8px 0 0 0; font-size: 20px;">${heading}</h2>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 18px; font-size: 14px; color: #0f172a; line-height: 1.7;">
          <div><strong>Organizing LO:</strong> ${item.chapter || 'JCI Tirupati Innovations'}</div>
          <div><strong>Category:</strong> ${String(item.category || 'PROGRAM').replace(/_/g, ' ')}</div>
          ${item.date ? `<div><strong>Date:</strong> ${item.date}${item.time ? ` &nbsp;|&nbsp; <strong>Time:</strong> ${item.time}` : ''}</div>` : ''}
          ${item.venue ? `<div><strong>Venue:</strong> ${item.venue}</div>` : ''}
          ${item.dressCode ? `<div><strong>Dress Code:</strong> ${item.dressCode}</div>` : ''}
          ${item.organizerName ? `<div><strong>Coordinator / Host:</strong> ${item.organizerName}${item.contactPhone ? ` (${item.contactPhone})` : ''}</div>` : ''}
          ${item.description ? `<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0;">${item.description}</div>` : ''}
        </div>
        <div style="text-align: center; margin: 22px 0;">
          <a href="${item.registrationUrl || portalUrl}" style="display: inline-block; background: #005696; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 999px; font-size: 14px;">
            ${isProject ? 'View Project & Participate →' : 'Open Chapter Calendar & Details →'}
          </a>
        </div>
        <p style="color: #94a3b8; font-size: 12px; margin: 0;">JCI Tirupati Innovations • Zone XXVI (26) Digital Ecosystem</p>
      </div>
    </div>
  `;
}

function resolveNotificationRecipients(usersList = [], notifyUserIds = []) {
  const activeUsers = (Array.isArray(usersList) ? usersList : []).filter(
    (u) =>
      u &&
      u.id &&
      u.role !== 'super_admin' &&
      String(u.status || '').trim().toLowerCase() !== 'suspended' &&
      String(u.accountStatus || '').trim().toUpperCase() !== 'SUSPENDED'
  );
  if (notifyUserIds === 'ALL') return activeUsers;
  if (!Array.isArray(notifyUserIds) || notifyUserIds.length === 0) return [];
  const idSet = new Set(notifyUserIds.map((id) => String(id)));
  return activeUsers.filter((u) => idSet.has(String(u.id)));
}

async function dispatchProgramNotifications(store, { item, notifyUserIds, sendPush = true, sendEmail = true, kind = 'EVENT' }) {
  let recipients = resolveNotificationRecipients(store.users || [], notifyUserIds);
  // Enforce LO audience scoping so MY_LO / SELECTED_LOS events never spam unrelated chapters
  const scope = String(item?.visibilityScope || 'ALL_TIRUPATI_LOS').toUpperCase();
  const hostId = resolveChapterIdServer({ chapterId: item?.hostChapterId || item?.chapterId, chapter: item?.chapter });
  const targetSet = new Set(
    [hostId, ...(Array.isArray(item?.targetChapterIds) ? item.targetChapterIds.map((x) => slugifyChapterId(x)) : [])]
  );
  if (scope === 'MY_LO') {
    recipients = recipients.filter((u) => resolveChapterIdServer(u) === hostId);
  } else if (scope === 'SELECTED_LOS') {
    recipients = recipients.filter((u) => targetSet.has(resolveChapterIdServer(u)));
  }
  let nextNotifications = Array.isArray(store.notifications) ? store.notifications : [];
  let pushCount = 0;
  const recipientUserIds = [];

  if (sendPush && recipients.length > 0) {
    let notifState = { ...store, notifications: nextNotifications };
    for (const user of recipients) {
      recipientUserIds.push(user.id);
      const resAppend = appendNotification(notifState, {
        userId: user.id,
        eventType: kind === 'PROJECT' ? 'PROJECT_PROMOTION' : 'CALENDAR_EVENT',
        title: `${kind === 'PROJECT' ? 'Project' : 'Program'}: ${item.title}`,
        desc: `${item.date || 'Upcoming'}${item.time ? ` • ${item.time}` : ''}${item.venue ? ` • ${item.venue}` : ''} (${item.chapter || 'JCI Tirupati Innovations'})`,
        targetTab: kind === 'PROJECT' ? 'projects' : 'calendar'
      });
      notifState = { ...notifState, notifications: resAppend.nextNotifications };
      pushCount += 1;
    }
    nextNotifications = notifState.notifications;
  }

  const emailSummary = {
    configured: false,
    attempted: 0,
    sent: 0,
    failed: 0,
    error: ''
  };

  if (sendEmail && recipients.length > 0) {
    const emailRecipients = recipients
      .map((u) => ({ email: String(u.email || '').trim(), name: u.fullName || 'Jaycee Member' }))
      .filter((r) => r.email && r.email.includes('@'));

    emailSummary.attempted = emailRecipients.length;
    const cfg = getSmtpConfig(store);
    emailSummary.configured = cfg.configured;

    if (!cfg.configured) {
      emailSummary.failed = emailRecipients.length;
      emailSummary.error = 'SMTP not configured on VPS (.env or Admin SMTP Settings).';
    } else if (emailRecipients.length > 0) {
      try {
        const { transporter } = await createSmtpTransporter(store);
        const subject =
          kind === 'PROJECT'
            ? `JCI Tirupati Project: ${item.title} (${item.chapter || 'Zone XXVI'})`
            : `Program Alert: ${item.title}${item.date ? ` (${item.date})` : ''}`;
        const html = buildProgramEmailHtml(item, kind);

        const uniqueEmails = Array.from(new Set(emailRecipients.map((r) => r.email.toLowerCase())));
        // Send in small BCC batches (up to 25 per batch) for speed and Hostinger rate-limit safety
        const batchSize = 25;
        for (let i = 0; i < uniqueEmails.length; i += batchSize) {
          const batch = uniqueEmails.slice(i, i + batchSize);
          try {
            await transporter.sendMail({
              from: cfg.from,
              to: batch.length === 1 ? batch[0] : cfg.user,
              bcc: batch.length > 1 ? batch : undefined,
              subject,
              html
            });
            emailSummary.sent += batch.length;
          } catch (batchErr) {
            emailSummary.failed += batch.length;
            emailSummary.error = batchErr.message || 'SMTP batch send failed';
            console.error('Program email batch failed:', batchErr);
          }
        }
      } catch (err) {
        emailSummary.failed = emailRecipients.length;
        emailSummary.error = err.message || 'SMTP transport error';
        console.error('Program email error:', err);
      }
    }
  }

  return {
    nextNotifications,
    pushCount,
    recipientUserIds,
    emailSummary
  };
}

async function sendLeadAlertEmail({ toEmail, recipientName, lead, store = null }) {
  const cfg = getSmtpConfig(store);
  if (!cfg.configured || !toEmail) return;
  try {
    const { transporter } = await createSmtpTransporter(store);
    const portalUrl = 'https://jcitirupatiinnovations.com/#portal/leads';
    const tempBadge = lead.temperature || 'Warm Referral';
    const estVal = Number(lead.estimatedValueINR || 0) > 0
      ? `₹ ${Number(lead.estimatedValueINR).toLocaleString('en-IN')}`
      : 'To be quoted';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8fafc; padding: 24px;">
        <div style="background: linear-gradient(135deg, #0b1f44 0%, #005696 100%); color: #ffffff; padding: 22px 24px; border-radius: 16px 16px 0 0;">
          <div style="font-size: 11px; font-weight: bold; color: #fbbf24; letter-spacing: 1px;">JCI TIRUPATI INNOVATIONS • B2B REFERRAL DESK</div>
          <h2 style="margin: 8px 0 0 0; font-size: 20px;">New Business Lead Received</h2>
        </div>
        <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 0 0 16px 16px;">
          <p style="color: #334155; font-size: 14px; margin-top: 0;">Hello <strong>${recipientName || 'Jaycee Member'}</strong>, you have a new opportunity waiting in your Leads CRM:</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 18px; font-size: 14px; color: #0f172a; line-height: 1.6;">
            <div><strong>Requirement:</strong> ${lead.title}</div>
            <div><strong>Client / Prospect:</strong> ${lead.clientName}</div>
            <div><strong>Phone:</strong> <a href="tel:${lead.clientPhone || ''}" style="color: #005696; font-weight: bold;">${lead.clientPhone || 'Not provided'}</a></div>
            <div><strong>Source / Referrer:</strong> ${lead.referrerName || lead.source || 'Chapter Network'}</div>
            <div><strong>Priority:</strong> ${tempBadge} &nbsp;|&nbsp; <strong>Est. Value:</strong> ${estVal}</div>
            ${lead.notes ? `<div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #e2e8f0;"><strong>Brief:</strong> ${lead.notes}</div>` : ''}
          </div>
          <div style="text-align: center; margin: 20px 0;">
            <a href="${portalUrl}" style="display: inline-block; background: #005696; color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-size: 14px;">
              Open Leads CRM &amp; Update Stage →
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; margin: 0;">Speed-to-lead tip: Responding within 15 minutes converts 3x more referrals.</p>
        </div>
      </div>
    `;
    await transporter.sendMail({
      from: cfg.from,
      to: toEmail,
      subject: `New Lead: ${lead.title} (${lead.clientName})`,
      html
    });
  } catch (err) {
    console.warn('Lead email alert skipped:', err.message);
  }
}

/**
 * Mobile & Web Push Notification dispatch hook.
 * Records unread notifications in store.notifications immediately and exposes
 * registered FCM tokens so Android/iOS native push can be dispatched as soon as
 * FIREBASE_SERVICE_ACCOUNT is enabled.
 */
function appendNotification(store, notification) {
  const entry = {
    id: notification.id || `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: notification.userId || 'ALL',
    eventType: notification.eventType || 'INFO',
    title: notification.title || 'Chapter Alert',
    desc: notification.desc || '',
    targetTab: notification.targetTab || 'leads',
    leadId: notification.leadId || null,
    read: false,
    createdAt: notification.createdAt || new Date().toISOString()
  };
  const nextNotifications = [entry, ...(Array.isArray(store.notifications) ? store.notifications : [])].slice(0, 250);
  const tokens = (store.deviceTokens && entry.userId && store.deviceTokens[entry.userId]) || [];
  if (tokens.length > 0) {
    console.log(`[PushHook] Queued ${entry.eventType} notification for ${entry.userId} (${tokens.length} registered device(s))`);
  }
  return { entry, nextNotifications };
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
    const store = readStore();
    const superUser = (Array.isArray(store.users) ? store.users : []).find(
      (u) => u && String(u.email || '').trim().toLowerCase() === SINGLE_SUPER_ADMIN_EMAIL
    );
    return sendJson(res, 200, {
      ok: true,
      service: 'jci-innovations-api',
      superAdminEmail: SINGLE_SUPER_ADMIN_EMAIL,
      superAdminConfigured: Boolean(process.env.SUPER_ADMIN_PASSWORD || superUser?.password)
    });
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

  // Multi-LO Chapters Registry & LO President Signup / Super Admin Governance (/api/chapters)
  if (req.method === 'GET' && reqPath === '/api/chapters') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const viewerRole = String(urlObj.searchParams.get('viewerRole') || '').toLowerCase();
    const isSuper = viewerRole === 'super_admin';
    const allChapters = ensureChaptersList(store.chapters).map((ch) => ({
      ...ch,
      stats: buildChapterStats(ch.id, store)
    }));
    const visible = isSuper
      ? allChapters
      : allChapters.filter((ch) => ch.status === 'APPROVED');
    return sendJson(res, 200, { ok: true, chapters: visible });
  }

  if (req.method === 'POST' && reqPath === '/api/chapters') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = String(payload.action || '').trim();
      const viewerRole = String(payload.viewerRole || '').toLowerCase();
      const viewerChapterId = slugifyChapterId(payload.viewerChapterId || '');
      const isSuper = viewerRole === 'super_admin';
      const nowIso = new Date().toISOString();
      let nextChapters = ensureChaptersList(store.chapters);
      let nextUsers = Array.isArray(store.users) ? [...store.users] : [];
      let nextNotifications = Array.isArray(store.notifications) ? [...store.notifications] : [];

      const respondChapters = (extra = {}) =>
        sendJson(res, 200, {
          ok: true,
          chapters: nextChapters.map((ch) => ({
            ...ch,
            stats: buildChapterStats(ch.id, { ...store, users: nextUsers, chapters: nextChapters })
          })),
          ...extra
        });

      if (action === 'register_lo') {
        const chapterName = String(payload.chapterName || '').trim();
        const presidentName = String(payload.presidentName || '').trim();
        const presidentEmail = String(payload.presidentEmail || '').trim().toLowerCase();
        const presidentPhone = String(payload.presidentPhone || '').trim();
        const password = String(payload.password || '').trim();
        if (!chapterName || !presidentName || !presidentEmail || !password) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Chapter name, president name, email, and password are required.'
          });
        }

        const existingUser = nextUsers.find((u) => u && String(u.email || '').trim().toLowerCase() === presidentEmail);
        if (existingUser) {
          return sendJson(res, 409, {
            ok: false,
            error: 'An account with this email already exists. Please Sign In or use another email.'
          });
        }

        const chapterId = payload.chapterId && payload.chapterId !== '__custom__'
          ? slugifyChapterId(payload.chapterId)
          : slugifyChapterId(chapterName);

        const existingChIdx = nextChapters.findIndex((c) => c && c.id === chapterId);
        const existingCh = existingChIdx >= 0 ? nextChapters[existingChIdx] : null;
        if (existingCh && existingCh.isHost) {
          return sendJson(res, 400, {
            ok: false,
            error: 'JCI Tirupati Innovations is the host LO. Use normal member signup instead.'
          });
        }

        const chapterRecord = {
          ...(existingCh || {}),
          id: chapterId,
          name: existingCh?.name || chapterName,
          shortName: existingCh?.shortName || chapterName.replace(/^JCI\s+Tirupati\s*/i, '').trim() || chapterName,
          zone: String(payload.zone || existingCh?.zone || 'Zone XXVI (26)').trim(),
          city: String(payload.city || existingCh?.city || 'Tirupati').trim(),
          isHost: false,
          status: existingCh?.status === 'APPROVED' && existingCh?.hasVerifiedPresident ? 'APPROVED' : 'PENDING_APPROVAL',
          tagline: String(payload.tagline || existingCh?.tagline || 'Tirupati Local Organization').trim(),
          contactPhone: presidentPhone || existingCh?.contactPhone || '',
          contactEmail: presidentEmail || existingCh?.contactEmail || '',
          logoUrl: payload.logoUrl || existingCh?.logoUrl || '',
          pendingPresidentEmail: presidentEmail,
          pendingPresidentName: presidentName,
          jciIdProof: payload.jciIdProof || null,
          updatedAt: nowIso,
          createdAt: existingCh?.createdAt || nowIso
        };

        if (existingChIdx >= 0) {
          nextChapters = nextChapters.map((c, i) => (i === existingChIdx ? chapterRecord : c));
        } else {
          nextChapters = [chapterRecord, ...nextChapters];
        }

        const presidentUser = {
          id: `user-pres-${Date.now()}`,
          fullName: presidentName.startsWith('Jc.') ? presidentName : `Jc. ${presidentName}`,
          email: presidentEmail,
          phone: presidentPhone,
          password,
          role: 'president',
          roleTitle: `LO President — ${chapterRecord.name}`,
          designation: 'Chapter President',
          chapter: chapterRecord.name,
          homeChapter: chapterRecord.name,
          chapterId: chapterRecord.id,
          affiliationType: 'PARTNER_LO',
          status: 'Pending',
          approvalStatus: 'PENDING_APPROVAL',
          accountStatus: 'PENDING_APPROVAL',
          jciIdProof: payload.jciIdProof || null,
          businessName: String(payload.businessName || '').trim(),
          businessCategory: String(payload.businessCategory || 'Technology & Software').trim(),
          avatar: payload.avatar || '',
          membershipId: String(payload.membershipId || `JCI-${chapterRecord.shortName.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`),
          products: [],
          createdAt: nowIso,
          source: 'LO President Self-Signup'
        };
        nextUsers = [presidentUser, ...nextUsers];

        // Notify all super_admin accounts
        const superAdmins = nextUsers.filter((u) => u && u.role === 'super_admin');
        let notifState = { ...store, notifications: nextNotifications };
        for (const admin of superAdmins) {
          const r = appendNotification(notifState, {
            userId: admin.id,
            eventType: 'LO_SIGNUP_REQUEST',
            title: `New LO President Signup: ${chapterRecord.name}`,
            desc: `${presidentUser.fullName} (${presidentEmail}) requested LO Admin access. Review & approve in Tirupati LOs.`,
            targetTab: 'chapters'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        }
        nextNotifications = notifState.notifications;

        writeStore({ ...store, chapters: nextChapters, users: nextUsers, notifications: nextNotifications });
        broadcastLeadEvent('chapters_updated', { action: 'register_lo', chapterId: chapterRecord.id });
        broadcastLeadEvent('member_updated', { action: 'upsert', userId: presidentUser.id });
        return sendJson(res, 200, {
          ok: true,
          chapter: chapterRecord,
          message: `Application submitted! Once Super Admin approves ${chapterRecord.name}, you can sign in and manage your LO workspace.`
        });
      }

      if (action === 'create_lo') {
        if (!isSuper) return sendJson(res, 403, { ok: false, error: 'Only Super Admin can create LOs directly.' });
        const name = String(payload.name || '').trim();
        if (!name) return sendJson(res, 400, { ok: false, error: 'LO name is required.' });
        const id = slugifyChapterId(name);
        if (nextChapters.some((c) => c.id === id)) {
          return sendJson(res, 409, { ok: false, error: 'A chapter with this name already exists.' });
        }
        const created = {
          id,
          name,
          shortName: String(payload.shortName || name.replace(/^JCI\s+Tirupati\s*/i, '').trim() || name).trim(),
          zone: String(payload.zone || 'Zone XXVI (26)').trim(),
          city: String(payload.city || 'Tirupati').trim(),
          isHost: false,
          status: 'APPROVED',
          tagline: String(payload.tagline || 'Tirupati Local Organization').trim(),
          contactPhone: String(payload.contactPhone || '').trim(),
          contactEmail: String(payload.contactEmail || '').trim(),
          logoUrl: String(payload.logoUrl || '').trim(),
          paymentQR: null,
          createdAt: nowIso
        };
        nextChapters = [...nextChapters, created];
        writeStore({ ...store, chapters: nextChapters });
        broadcastLeadEvent('chapters_updated', { action: 'create_lo', chapterId: id });
        return respondChapters({ chapter: created });
      }

      if (action === 'approve_lo' && payload.chapterId) {
        if (!isSuper) return sendJson(res, 403, { ok: false, error: 'Only Super Admin can approve LOs.' });
        const cid = slugifyChapterId(payload.chapterId);
        nextChapters = nextChapters.map((c) =>
          c.id === cid ? { ...c, status: 'APPROVED', hasVerifiedPresident: true, approvedAt: nowIso, updatedAt: nowIso } : c
        );
        // Approve pending president account(s) for this LO
        let approvedPresIds = [];
        nextUsers = nextUsers.map((u) => {
          if (u && resolveChapterIdServer(u) === cid && u.role === 'president' && u.approvalStatus === 'PENDING_APPROVAL') {
            approvedPresIds.push(u.id);
            return {
              ...u,
              status: 'Active',
              approvalStatus: 'APPROVED',
              accountStatus: 'ACTIVE',
              approvedAt: nowIso
            };
          }
          return u;
        });
        let notifState = { ...store, notifications: nextNotifications };
        for (const pid of approvedPresIds) {
          const r = appendNotification(notifState, {
            userId: pid,
            eventType: 'LO_APPROVED',
            title: 'Your LO Workspace Is Now Live!',
            desc: 'Super Admin approved your LO President account. You can now manage your members, officers, assets, and programs.',
            targetTab: 'users'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        }
        nextNotifications = notifState.notifications;
        writeStore({ ...store, chapters: nextChapters, users: nextUsers, notifications: nextNotifications });
        broadcastLeadEvent('chapters_updated', { action: 'approve_lo', chapterId: cid });
        broadcastLeadEvent('member_updated', { action: 'bulk_approve', chapterId: cid });
        return respondChapters();
      }

      if (action === 'reject_lo' && payload.chapterId) {
        if (!isSuper) return sendJson(res, 403, { ok: false, error: 'Only Super Admin can reject LOs.' });
        const cid = slugifyChapterId(payload.chapterId);
        const target = nextChapters.find((c) => c.id === cid);
        if (target?.isHost) return sendJson(res, 400, { ok: false, error: 'Host LO cannot be rejected.' });
        nextChapters = nextChapters.map((c) => (c.id === cid ? { ...c, status: 'REJECTED', updatedAt: nowIso } : c));
        nextUsers = nextUsers.map((u) =>
          u && resolveChapterIdServer(u) === cid && u.role === 'president' && u.approvalStatus === 'PENDING_APPROVAL'
            ? { ...u, status: 'Suspended', accountStatus: 'SUSPENDED', approvalStatus: 'REJECTED' }
            : u
        );
        writeStore({ ...store, chapters: nextChapters, users: nextUsers });
        broadcastLeadEvent('chapters_updated', { action: 'reject_lo', chapterId: cid });
        return respondChapters();
      }

      if ((action === 'suspend_lo' || action === 'activate_lo') && payload.chapterId) {
        if (!isSuper) return sendJson(res, 403, { ok: false, error: 'Only Super Admin can suspend/activate LOs.' });
        const cid = slugifyChapterId(payload.chapterId);
        const target = nextChapters.find((c) => c.id === cid);
        if (target?.isHost && action === 'suspend_lo') {
          return sendJson(res, 400, { ok: false, error: 'Host LO cannot be suspended.' });
        }
        const nextStatus = action === 'suspend_lo' ? 'SUSPENDED' : 'APPROVED';
        nextChapters = nextChapters.map((c) => (c.id === cid ? { ...c, status: nextStatus, updatedAt: nowIso } : c));
        writeStore({ ...store, chapters: nextChapters });
        broadcastLeadEvent('chapters_updated', { action, chapterId: cid });
        return respondChapters();
      }

      if (action === 'update_lo' && payload.chapterId) {
        const cid = slugifyChapterId(payload.chapterId);
        const canEdit = isSuper || (viewerRole === 'president' && viewerChapterId === cid);
        if (!canEdit) return sendJson(res, 403, { ok: false, error: 'Not authorized to update this LO.' });
        const patch = payload.patch || {};
        nextChapters = nextChapters.map((c) =>
          c.id === cid
            ? {
                ...c,
                name: patch.name !== undefined ? String(patch.name).trim() || c.name : c.name,
                shortName: patch.shortName !== undefined ? String(patch.shortName).trim() : c.shortName,
                tagline: patch.tagline !== undefined ? String(patch.tagline).trim() : c.tagline,
                city: patch.city !== undefined ? String(patch.city).trim() : c.city,
                zone: patch.zone !== undefined ? String(patch.zone).trim() : c.zone,
                contactPhone: patch.contactPhone !== undefined ? String(patch.contactPhone).trim() : c.contactPhone,
                contactEmail: patch.contactEmail !== undefined ? String(patch.contactEmail).trim() : c.contactEmail,
                logoUrl: patch.logoUrl !== undefined ? patch.logoUrl : c.logoUrl,
                paymentQR: patch.paymentQR !== undefined ? patch.paymentQR : c.paymentQR,
                updatedAt: nowIso
              }
            : c
        );
        writeStore({ ...store, chapters: nextChapters });
        broadcastLeadEvent('chapters_updated', { action: 'update_lo', chapterId: cid });
        return respondChapters();
      }

      return sendJson(res, 400, { ok: false, error: 'Invalid chapter action' });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Server-side login endpoint (verifies Super Admin password via env var without exposing it in /api/members)
  if (req.method === 'POST' && reqPath === '/api/auth/login') {
    try {
      const payload = await readJsonBody(req);
      const emailLower = String(payload.email || '').trim().toLowerCase();
      const pass = String(payload.password || '');
      const store = readStore();
      const users = Array.isArray(store.users) ? store.users : [];
      const isPrimarySuper = emailLower === SINGLE_SUPER_ADMIN_EMAIL;
      let found = users.find((u) => u && String(u.email || '').trim().toLowerCase() === emailLower);

      if (isPrimarySuper) {
        const expectedPass = String(process.env.SUPER_ADMIN_PASSWORD || found?.password || '').trim();
        if (!expectedPass) {
          return sendJson(res, 401, {
            ok: false,
            error: 'Super Admin password is not configured on the VPS yet. Set SUPER_ADMIN_PASSWORD in /var/www/innovations/.env and restart jci-mail.'
          });
        }
        if (pass !== expectedPass) {
          return sendJson(res, 401, { ok: false, error: 'Invalid Super Admin password.' });
        }
        if (!found) {
          found = {
            id: 'user-superadmin-primary',
            role: 'super_admin',
            roleTitle: 'Super Admin — Platform Controller',
            fullName: 'Jc. Doraswamy Raju Meesala',
            membershipId: 'JCI-SA-001',
            designation: 'Platform Super Admin (All LOs)',
            chapter: 'JCI Tirupati Innovations',
            chapterId: 'jci-tirupati-innovations',
            email: SINGLE_SUPER_ADMIN_EMAIL,
            status: 'Active',
            approvalStatus: 'APPROVED',
            accountStatus: 'ACTIVE',
            products: []
          };
        }
        const safeUser = { ...found };
        delete safeUser.password;
        safeUser.role = 'super_admin';
        safeUser.roleTitle = 'Super Admin — Platform Controller';
        safeUser.status = 'Active';
        safeUser.approvalStatus = 'APPROVED';
        safeUser.accountStatus = 'ACTIVE';
        return sendJson(res, 200, { ok: true, user: safeUser });
      }

      if (!found) {
        return sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
      }
      const expectedPass = String(found.password || '');
      if (!expectedPass || pass !== expectedPass) {
        return sendJson(res, 401, { ok: false, error: 'Invalid email or password.' });
      }
      const safeUser = { ...found };
      delete safeUser.password;
      return sendJson(res, 200, { ok: true, user: safeUser });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Chapter Members & Pending Onboarding Roster
  if (req.method === 'GET' && reqPath === '/api/members') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const chapterIdFilter = urlObj.searchParams.get('chapterId') || '';
    const rawUsers = Array.isArray(store.users) ? store.users : store.users;
    const filtered =
      Array.isArray(rawUsers) && chapterIdFilter && chapterIdFilter !== 'ALL'
        ? rawUsers.filter((u) => u && (u.role === 'super_admin' || resolveChapterIdServer(u) === slugifyChapterId(chapterIdFilter)))
        : rawUsers;
    // Never expose the Super Admin password in GET /api/members
    const users = Array.isArray(filtered)
      ? filtered.map((u) => {
          if (u && u.role === 'super_admin') {
            const copy = { ...u };
            delete copy.password;
            return copy;
          }
          return u;
        })
      : filtered;
    return sendJson(res, 200, {
      ok: true,
      users,
      deletedUserKeys: store.deletedUserKeys || []
    });
  }

  if (req.method === 'POST' && reqPath === '/api/members') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = payload.action || 'replace';

      if (action === 'delete' && payload.userId) {
        const target = (Array.isArray(store.users) ? store.users : []).find((u) => u && u.id === payload.userId);
        if (target && String(target.email || '').trim().toLowerCase() === SINGLE_SUPER_ADMIN_EMAIL) {
          return sendJson(res, 403, { ok: false, error: 'The single Super Admin account cannot be deleted.' });
        }
      }

      if (action === 'upsert' && payload.member) {
        const incoming = payload.member;
        const emailLower = incoming.email?.trim().toLowerCase();
        const existingList = Array.isArray(store.users) ? store.users : [];
        const idx = existingList.findIndex(
          (u) => u.id === incoming.id || (emailLower && u.email?.toLowerCase() === emailLower)
        );
        const existingRec = idx >= 0 ? existingList[idx] : null;
        const mergedRecord = existingRec ? { ...existingRec, ...incoming } : { ...incoming };
        // Strictly enforce single Super Admin (only SINGLE_SUPER_ADMIN_EMAIL can hold super_admin)
        const mergedEmailLower = String(mergedRecord.email || '').trim().toLowerCase();
        if (mergedEmailLower === SINGLE_SUPER_ADMIN_EMAIL) {
          mergedRecord.role = 'super_admin';
          mergedRecord.roleTitle = 'Super Admin — Platform Controller';
          mergedRecord.status = 'Active';
          mergedRecord.approvalStatus = 'APPROVED';
          mergedRecord.accountStatus = 'ACTIVE';
          if (process.env.SUPER_ADMIN_PASSWORD && !mergedRecord.password) {
            mergedRecord.password = String(process.env.SUPER_ADMIN_PASSWORD).trim();
          }
        } else if (mergedRecord.role === 'super_admin') {
          mergedRecord.role = existingRec && existingRec.role !== 'super_admin' ? existingRec.role : 'member';
          mergedRecord.roleTitle =
            mergedRecord.role === 'president'
              ? 'Admin - Current Year President'
              : mergedRecord.role === 'officer'
              ? 'Chapter Officer'
              : 'Member - Entrepreneur';
        }
        if (mergedRecord.role !== 'super_admin') {
          mergedRecord.chapterId = resolveChapterIdServer(mergedRecord);
        }
        const hasExplicitStatus = Object.prototype.hasOwnProperty.call(incoming, 'status');
        const hasExplicitAccountStatus = Object.prototype.hasOwnProperty.call(incoming, 'accountStatus');
        if (hasExplicitStatus && !hasExplicitAccountStatus) {
          if (String(incoming.status || '').trim().toLowerCase() === 'suspended') {
            mergedRecord.status = 'Suspended';
            mergedRecord.accountStatus = 'SUSPENDED';
          } else if (String(mergedRecord.accountStatus || '').trim().toUpperCase() === 'SUSPENDED') {
            mergedRecord.accountStatus = 'ACTIVE';
          }
        } else if (hasExplicitAccountStatus && !hasExplicitStatus) {
          if (String(incoming.accountStatus || '').trim().toUpperCase() === 'SUSPENDED') {
            mergedRecord.status = 'Suspended';
            mergedRecord.accountStatus = 'SUSPENDED';
          } else if (String(mergedRecord.status || '').trim().toLowerCase() === 'suspended') {
            mergedRecord.status = 'Active';
          }
        }
        const nextUsers =
          idx >= 0
            ? existingList.map((u, i) => (i === idx ? mergedRecord : u))
            : [mergedRecord, ...existingList];

        const nextDeleted = (store.deletedUserKeys || []).filter(
          (k) =>
            String(k).toLowerCase() !== String(incoming.id).toLowerCase() &&
            (!emailLower || String(k).toLowerCase() !== emailLower)
        );

        let nextNotifications = store.notifications;
        const isNewPendingSignup =
          incoming.approvalStatus === 'PENDING_APPROVAL' &&
          (!existingRec || existingRec.approvalStatus !== 'PENDING_APPROVAL');
        if (isNewPendingSignup) {
          const admins = getAdminRecipients(nextUsers, incoming.id);
          let notifState = { ...store, notifications: nextNotifications };
          admins.forEach((adm) => {
            const resAppend = appendNotification(notifState, {
              userId: adm.id,
              eventType: 'MEMBER_PENDING_APPROVAL',
              title: `New Member Signup: ${incoming.fullName || 'Applicant'}`,
              desc: `${incoming.businessName || incoming.email || 'New applicant'} is awaiting Admin acceptance in Officers & Members.`,
              targetTab: 'users'
            });
            notifState = { ...notifState, notifications: resAppend.nextNotifications };
          });
          nextNotifications = notifState.notifications;
        }

        // Detect newly submitted or edited products/services awaiting Admin approval
        const prevProducts = Array.isArray(existingRec?.products) ? existingRec.products : [];
        const incomingProducts = Array.isArray(incoming.products) ? incoming.products : [];
        const newlyPendingProducts = incomingProducts.filter((prod, pIdx) => {
          if (!prod || String(prod.approvalStatus || '').toUpperCase() !== 'PENDING_APPROVAL') return false;
          const matchPrev = prevProducts.find((old, oIdx) => {
            if (prod.id && old?.id) return prod.id === old.id;
            if (prod.slug && old?.slug) return prod.slug === old.slug;
            return oIdx === pIdx && old?.name === prod.name;
          });
          if (!matchPrev) return true;
          if (String(matchPrev.approvalStatus || '').toUpperCase() !== 'PENDING_APPROVAL') return true;
          return Boolean(prod.submittedAt && prod.submittedAt !== matchPrev.submittedAt);
        });

        if (newlyPendingProducts.length > 0) {
          const admins = getAdminRecipients(nextUsers, incoming.id);
          let notifState = { ...store, notifications: nextNotifications };
          const namesSummary = newlyPendingProducts.map((p) => p.name).filter(Boolean).slice(0, 3).join(', ');
          admins.forEach((adm) => {
            const resAppend = appendNotification(notifState, {
              userId: adm.id,
              eventType: 'PRODUCT_PENDING_APPROVAL',
              title: `${newlyPendingProducts.length} Product/Service Approval Needed`,
              desc: `${incoming.fullName || 'Member'}${incoming.businessName ? ` (${incoming.businessName})` : ''} submitted: ${namesSummary}`,
              targetTab: 'product-approvals'
            });
            notifState = { ...notifState, notifications: resAppend.nextNotifications };
          });
          nextNotifications = notifState.notifications;
        }

        writeStore({ ...store, users: nextUsers, deletedUserKeys: nextDeleted, notifications: nextNotifications });
        broadcastLeadEvent('member_updated', {
          action: 'upsert',
          memberId: mergedRecord.id,
          fullName: mergedRecord.fullName || '',
          approvalStatus: mergedRecord.approvalStatus || 'APPROVED',
          status: mergedRecord.status || 'Active',
          pendingProductsCount: newlyPendingProducts.length,
          pendingProductNames: newlyPendingProducts.map((p) => p.name).filter(Boolean)
        });
        return sendJson(res, 200, { ok: true, users: nextUsers, deletedUserKeys: nextDeleted });
      }

      if (action === 'moderate_product' && payload.memberId) {
        const existingList = Array.isArray(store.users) ? store.users : [];
        const targetIdx = existingList.findIndex((u) => u.id === payload.memberId);
        if (targetIdx < 0) {
          return sendJson(res, 404, { ok: false, error: 'Member not found' });
        }
        const targetMember = existingList[targetIdx];
        const products = Array.isArray(targetMember.products) ? targetMember.products : [];
        const decision = String(payload.decision || '').toUpperCase() === 'REJECT' ? 'REJECTED' : 'APPROVED';
        const reviewedAt = new Date().toISOString();
        const reviewedBy = String(payload.reviewedBy || 'Chapter Admin').trim();
        const rejectionReason = decision === 'REJECTED' ? String(payload.rejectionReason || '').trim() : '';

        let matchedProductName = '';
        let found = false;
        const nextProducts = products.map((prod, idx) => {
          if (found || !prod) return prod;
          const idMatch = payload.productId && prod.id && prod.id === payload.productId;
          const slugMatch = !idMatch && payload.productSlug && prod.slug && prod.slug === payload.productSlug;
          const idxMatch =
            !idMatch &&
            !slugMatch &&
            !payload.productId &&
            typeof payload.productIndex === 'number' &&
            idx === payload.productIndex;
          if (idMatch || slugMatch || idxMatch) {
            found = true;
            matchedProductName = prod.name || 'Offering';
            return {
              ...prod,
              approvalStatus: decision,
              reviewedAt,
              reviewedBy,
              rejectionReason
            };
          }
          return prod;
        });

        if (!found) {
          return sendJson(res, 404, { ok: false, error: 'Product/service not found' });
        }

        const updatedMember = { ...targetMember, products: nextProducts };
        const nextUsers = existingList.map((u, i) => (i === targetIdx ? updatedMember : u));

        let notifState = { ...store, notifications: store.notifications };
        const resAppend = appendNotification(notifState, {
          userId: targetMember.id,
          eventType: decision === 'APPROVED' ? 'PRODUCT_APPROVED' : 'PRODUCT_REJECTED',
          title:
            decision === 'APPROVED'
              ? `Product Approved: ${matchedProductName}`
              : `Changes Requested: ${matchedProductName}`,
          desc:
            decision === 'APPROVED'
              ? `"${matchedProductName}" is now live on your public storefront & catalog.`
              : rejectionReason
              ? `Admin feedback: ${rejectionReason}`
              : `Please review and resubmit "${matchedProductName}" from Products & Services.`,
          targetTab: 'catalog'
        });

        writeStore({
          ...store,
          users: nextUsers,
          notifications: resAppend.nextNotifications
        });
        broadcastLeadEvent('member_updated', {
          action: 'moderate_product',
          memberId: targetMember.id,
          productName: matchedProductName,
          decision
        });
        return sendJson(res, 200, { ok: true, users: nextUsers, member: updatedMember });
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
        broadcastLeadEvent('member_updated', { action: 'delete', memberId: targetId });
        return sendJson(res, 200, { ok: true, users: nextUsers, deletedUserKeys: nextDeleted });
      }

      // Default: replace full list + deleted keys
      const nextUsers = Array.isArray(payload.users) ? payload.users : store.users;
      const nextDeleted = Array.isArray(payload.deletedUserKeys)
        ? payload.deletedUserKeys
        : store.deletedUserKeys || [];
      writeStore({ ...store, users: nextUsers, deletedUserKeys: nextDeleted });
      broadcastLeadEvent('member_updated', { action: 'replace' });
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

  // Real-Time Server-Sent Events Stream for Leads & Admin Live Status
  if (req.method === 'GET' && reqPath === '/api/leads/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write('event: connected\ndata: {"ok":true}\n\n');
    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);
    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
    return;
  }

  // Shared Leads & Referral CRM Pipeline (Web + Android + iOS)
  if (req.method === 'GET' && reqPath === '/api/leads') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const userId = urlObj.searchParams.get('userId');
    const chapterIdFilter = urlObj.searchParams.get('chapterId') || '';
    const allLeads = Array.isArray(store.leads) ? store.leads : [];
    let leads = userId
      ? allLeads.filter((l) => l.assignedToId === userId || l.referredByUserId === userId)
      : allLeads;
    if (chapterIdFilter && chapterIdFilter !== 'ALL') {
      const targetCid = slugifyChapterId(chapterIdFilter);
      leads = leads.filter((l) => resolveChapterIdServer(l) === targetCid);
    }
    return sendJson(res, 200, { ok: true, leads });
  }

  if (req.method === 'POST' && reqPath === '/api/leads') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = payload.action || 'create';
      const existingLeads = Array.isArray(store.leads) ? store.leads : [];
      let nextStore = { ...store };

      if (action === 'create' && payload.lead) {
        const incoming = {
          stage: 'NEW',
          createdAt: new Date().toISOString(),
          ...payload.lead,
          id: payload.lead.id || `lead-${Date.now()}`
        };
        const nextLeads = [incoming, ...existingLeads.filter((l) => l.id !== incoming.id)];
        nextStore.leads = nextLeads;

        if (incoming.assignedToId) {
          const { nextNotifications } = appendNotification(nextStore, {
            userId: incoming.assignedToId,
            eventType: incoming.connectId ? 'NEW_REFERRAL' : 'STOREFRONT_ENQUIRY',
            title: incoming.connectId ? `Referral Received: ${incoming.title}` : `New Enquiry: ${incoming.title}`,
            desc: `Client: ${incoming.clientName}${incoming.referrerName ? ` • From ${incoming.referrerName}` : ''}`,
            targetTab: 'leads',
            leadId: incoming.id
          });
          nextStore.notifications = nextNotifications;
        }

        // Notify Chapter Admins / President in real time for every incoming chapter lead
        const usersList = Array.isArray(store.users) ? store.users : [];
        const admins = getAdminRecipients(usersList, incoming.assignedToId);
        admins.forEach((adm) => {
          const { nextNotifications } = appendNotification(nextStore, {
            userId: adm.id,
            eventType: 'ADMIN_NEW_LEAD',
            title: `Chapter Lead (${incoming.assignedToName || 'Member'}): ${incoming.title}`,
            desc: `Client: ${incoming.clientName}${incoming.clientPhone ? ` (${incoming.clientPhone})` : ''} • Stage: NEW`,
            targetTab: 'leads',
            leadId: incoming.id
          });
          nextStore.notifications = nextNotifications;
        });

        writeStore(nextStore);
        broadcastLeadEvent('lead_created', { lead: incoming });

        // Fire-and-forget Email alerts to assigned member + chapter admins
        const recipient = usersList.find((u) => u.id === incoming.assignedToId);
        const toEmail = payload.recipientEmail || recipient?.email;
        const sentEmails = new Set();
        if (toEmail) {
          sentEmails.add(String(toEmail).trim().toLowerCase());
          sendLeadAlertEmail({
            toEmail,
            recipientName: recipient?.fullName || incoming.assignedToName,
            lead: incoming,
            store: nextStore
          });
        }
        admins.forEach((adm) => {
          const admEmail = String(adm.email || '').trim().toLowerCase();
          if (admEmail && !sentEmails.has(admEmail)) {
            sentEmails.add(admEmail);
            sendLeadAlertEmail({
              toEmail: adm.email,
              recipientName: `${adm.fullName} (Chapter Admin Alert for ${incoming.assignedToName || 'Member'})`,
              lead: incoming,
              store: nextStore
            });
          }
        });

        return sendJson(res, 200, { ok: true, lead: incoming, leads: nextLeads });
      }

      if (action === 'update' && payload.leadId) {
        const patch = payload.patch || {};
        let updatedLead = null;
        const nextLeads = existingLeads.map((l) => {
          if (l.id === payload.leadId) {
            updatedLead = { ...l, ...patch, updatedAt: new Date().toISOString() };
            return updatedLead;
          }
          return l;
        });
        nextStore.leads = nextLeads;

        // Sync linked Connect status & Closed Won ₹ value back to public Connect Tracker
        if (updatedLead && updatedLead.connectId) {
          const isWon = updatedLead.stage === 'CLOSED_WON';
          const closedAmt = Number(updatedLead.actualClosedValueINR || updatedLead.estimatedValueINR || 0);
          nextStore.connectFeed = (Array.isArray(store.connectFeed) ? store.connectFeed : []).map((c) => {
            if (c.id !== updatedLead.connectId) return c;
            if (isWon) {
              return {
                ...c,
                status: 'CLOSED_WON',
                numericValueINR: closedAmt,
                valueINR: closedAmt > 0 ? `₹ ${closedAmt.toLocaleString('en-IN')}` : c.valueINR
              };
            }
            return {
              ...c,
              status: updatedLead.stage === 'CLOSED_LOST' ? 'CLOSED_LOST' : 'IN_PROGRESS'
            };
          });
        }

        // Notify referrer when a referred deal is won
        if (updatedLead && updatedLead.stage === 'CLOSED_WON' && updatedLead.referredByUserId) {
          const wonAmt = Number(updatedLead.actualClosedValueINR || updatedLead.estimatedValueINR || 0);
          const { nextNotifications } = appendNotification(nextStore, {
            userId: updatedLead.referredByUserId,
            eventType: 'DEAL_WON',
            title: `Referral Deal Closed! ${updatedLead.title}`,
            desc: `${updatedLead.assignedToName || 'Member'} closed${wonAmt > 0 ? ` ₹${wonAmt.toLocaleString('en-IN')}` : ''} from your referral.`,
            targetTab: 'leads',
            leadId: updatedLead.id
          });
          nextStore.notifications = nextNotifications;
        }

        // Notify chapter admins on real-time lead stage updates
        if (updatedLead && patch.stage) {
          const usersList = Array.isArray(store.users) ? store.users : [];
          const admins = getAdminRecipients(usersList, updatedLead.assignedToId);
          admins.forEach((adm) => {
            const { nextNotifications } = appendNotification(nextStore, {
              userId: adm.id,
              eventType: 'ADMIN_LEAD_UPDATE',
              title: `Lead Status -> ${String(updatedLead.stage).replace(/_/g, ' ')}`,
              desc: `${updatedLead.title} (${updatedLead.assignedToName || 'Member'}) • Client: ${updatedLead.clientName}`,
              targetTab: 'leads',
              leadId: updatedLead.id
            });
            nextStore.notifications = nextNotifications;
          });
        }

        writeStore(nextStore);
        broadcastLeadEvent('lead_updated', {
          lead: updatedLead,
          connectFeed: nextStore.connectFeed
        });
        return sendJson(res, 200, {
          ok: true,
          lead: updatedLead,
          leads: nextLeads,
          connectFeed: nextStore.connectFeed
        });
      }

      if (action === 'thank_you' && payload.leadId) {
        let updatedLead = null;
        const nextLeads = existingLeads.map((l) => {
          if (l.id === payload.leadId) {
            updatedLead = {
              ...l,
              thankYouSent: true,
              thankYouAt: new Date().toISOString(),
              thankYouNote: payload.message || ''
            };
            return updatedLead;
          }
          return l;
        });
        nextStore.leads = nextLeads;

        if (updatedLead && updatedLead.referredByUserId) {
          const wonAmt = Number(updatedLead.actualClosedValueINR || updatedLead.estimatedValueINR || 0);
          const { nextNotifications } = appendNotification(nextStore, {
            userId: updatedLead.referredByUserId,
            eventType: 'THANK_YOU',
            title: `Thank You from ${payload.senderName || updatedLead.assignedToName}!`,
            desc: `${payload.message || `Closed "${updatedLead.title}"`}${wonAmt > 0 ? ` (₹${wonAmt.toLocaleString('en-IN')})` : ''}`,
            targetTab: 'leads',
            leadId: updatedLead.id
          });
          nextStore.notifications = nextNotifications;
        }

        writeStore(nextStore);
        broadcastLeadEvent('lead_updated', { lead: updatedLead });
        return sendJson(res, 200, { ok: true, lead: updatedLead, leads: nextLeads });
      }

      if (action === 'delete' && payload.leadId) {
        const nextLeads = existingLeads.filter((l) => l.id !== payload.leadId);
        nextStore.leads = nextLeads;
        writeStore(nextStore);
        broadcastLeadEvent('lead_deleted', { leadId: payload.leadId });
        return sendJson(res, 200, { ok: true, leads: nextLeads });
      }

      if (Array.isArray(payload.leads)) {
        nextStore.leads = payload.leads;
        writeStore(nextStore);
        return sendJson(res, 200, { ok: true, leads: nextStore.leads });
      }

      return sendJson(res, 400, { ok: false, error: 'Invalid leads action payload' });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Notifications API (Dashboard Bell + Android/iOS Push Feed)
  if (req.method === 'GET' && reqPath === '/api/notifications') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const userId = urlObj.searchParams.get('userId');
    const all = Array.isArray(store.notifications) ? store.notifications : [];
    const notifications = userId
      ? all.filter((n) => n.userId === userId || n.userId === 'ALL')
      : all;
    return sendJson(res, 200, { ok: true, notifications });
  }

  if (req.method === 'POST' && reqPath === '/api/notifications') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const all = Array.isArray(store.notifications) ? store.notifications : [];
      let nextNotifications = all;

      if (payload.action === 'mark_all_read') {
        nextNotifications = all.map((n) =>
          !payload.userId || n.userId === payload.userId || n.userId === 'ALL'
            ? { ...n, read: true }
            : n
        );
      } else if (payload.action === 'mark_read' && payload.notificationId) {
        nextNotifications = all.map((n) =>
          n.id === payload.notificationId ? { ...n, read: true } : n
        );
      } else if (payload.notification) {
        const resAppend = appendNotification(store, payload.notification);
        nextNotifications = resAppend.nextNotifications;
      }

      writeStore({ ...store, notifications: nextNotifications });
      return sendJson(res, 200, { ok: true, notifications: nextNotifications });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Mobile Push Device Token Registration (FCM / APNs for Android & iOS Apps)
  if (req.method === 'POST' && reqPath === '/api/devices/register') {
    try {
      const payload = await readJsonBody(req);
      if (!payload.userId || !payload.token) {
        return sendJson(res, 400, { ok: false, error: 'userId and token are required' });
      }
      const store = readStore();
      const tokensByUser = { ...(store.deviceTokens || {}) };
      const existing = Array.isArray(tokensByUser[payload.userId]) ? tokensByUser[payload.userId] : [];
      const filtered = existing.filter((d) => d.token !== payload.token);
      tokensByUser[payload.userId] = [
        {
          token: payload.token,
          platform: payload.platform || 'android',
          deviceName: payload.deviceName || 'Mobile Device',
          updatedAt: new Date().toISOString()
        },
        ...filtered
      ].slice(0, 10);
      writeStore({ ...store, deviceTokens: tokensByUser });
      return sendJson(res, 200, { ok: true, registeredDevices: tokensByUser[payload.userId].length });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Chapter Calendar & Program Announcements API (Persistent + Push + Email)
  if (req.method === 'GET' && reqPath === '/api/calendar') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const chapterIdFilter = urlObj.searchParams.get('chapterId') || '';
    const viewerRole = String(urlObj.searchParams.get('viewerRole') || '').toLowerCase();
    const isSuper = viewerRole === 'super_admin';
    const rawEvents = Array.isArray(store.calendarEvents) ? store.calendarEvents : [];
    const events =
      chapterIdFilter && chapterIdFilter !== 'ALL'
        ? rawEvents.filter((e) => isItemVisibleToChapterServer(e, chapterIdFilter, isSuper))
        : rawEvents;
    return sendJson(res, 200, { ok: true, events });
  }

  if (req.method === 'POST' && reqPath === '/api/calendar') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = payload.action || 'create';
      const existingEvents = Array.isArray(store.calendarEvents) ? store.calendarEvents : [];
      let nextEvents = existingEvents;
      let savedEvent = null;

      if ((action === 'create' || action === 'update') && payload.event) {
        const incoming = payload.event;
        const eventId = incoming.id || `cal-${Date.now()}`;
        const existingRec = existingEvents.find((e) => e.id === eventId);
        const resolvedChapterName = incoming.chapter || 'JCI Tirupati Innovations';
        const resolvedHostChapterId = slugifyChapterId(incoming.hostChapterId || incoming.chapterId || resolvedChapterName);
        const resolvedScope = ['MY_LO', 'ALL_TIRUPATI_LOS', 'SELECTED_LOS'].includes(String(incoming.visibilityScope || '').toUpperCase())
          ? String(incoming.visibilityScope).toUpperCase()
          : 'ALL_TIRUPATI_LOS';
        const resolvedTargets = Array.isArray(incoming.targetChapterIds)
          ? incoming.targetChapterIds.map((x) => slugifyChapterId(x)).filter(Boolean)
          : [];
        savedEvent = {
          ...(existingRec || {}),
          ...incoming,
          id: eventId,
          category: incoming.category || incoming.type || 'GBM',
          type: incoming.type || incoming.category || 'GBM',
          chapter: resolvedChapterName,
          chapterId: resolvedHostChapterId,
          hostChapterId: resolvedHostChapterId,
          visibilityScope: resolvedScope,
          targetChapterIds: resolvedTargets,
          rsvpStatus: incoming.rsvpStatus || 'RSVP OPEN',
          publishToPublic: resolvedScope === 'MY_LO' ? false : incoming.publishToPublic !== false,
          updatedAt: new Date().toISOString(),
          createdAt: existingRec?.createdAt || incoming.createdAt || new Date().toISOString()
        };
        nextEvents = existingRec
          ? existingEvents.map((e) => (e.id === eventId ? savedEvent : e))
          : [savedEvent, ...existingEvents];
      } else if (action === 'delete' && payload.eventId) {
        nextEvents = existingEvents.filter((e) => e.id !== payload.eventId);
      } else if (action === 'notify' && payload.eventId) {
        savedEvent = existingEvents.find((e) => e.id === payload.eventId) || payload.event || null;
      } else if (Array.isArray(payload.events)) {
        nextEvents = payload.events;
      }

      const nextSiteSettings = {
        ...(store.siteSettings || {}),
        publicEvents: nextEvents.filter((e) => e && e.publishToPublic !== false)
      };

      let nextNotifications = store.notifications;
      let pushCount = 0;
      let recipientUserIds = [];
      let emailSummary = { configured: getSmtpConfig(store).configured, attempted: 0, sent: 0, failed: 0, error: '' };

      if (savedEvent && (payload.sendPush || payload.sendEmail)) {
        const dispatchRes = await dispatchProgramNotifications(store, {
          item: savedEvent,
          notifyUserIds: payload.notifyUserIds ?? 'ALL',
          sendPush: Boolean(payload.sendPush),
          sendEmail: Boolean(payload.sendEmail),
          kind: 'EVENT'
        });
        nextNotifications = dispatchRes.nextNotifications;
        pushCount = dispatchRes.pushCount;
        recipientUserIds = dispatchRes.recipientUserIds;
        emailSummary = dispatchRes.emailSummary;
        savedEvent = {
          ...savedEvent,
          lastNotifiedAt: new Date().toISOString(),
          lastNotifiedCount: Math.max(pushCount, emailSummary.sent)
        };
        nextEvents = nextEvents.map((e) => (e.id === savedEvent.id ? savedEvent : e));
        nextSiteSettings.publicEvents = nextEvents.filter((e) => e && e.publishToPublic !== false);
      }

      writeStore({
        ...store,
        calendarEvents: nextEvents,
        siteSettings: nextSiteSettings,
        notifications: nextNotifications
      });

      broadcastLeadEvent('calendar_event', {
        action,
        event: savedEvent,
        eventId: savedEvent?.id || payload.eventId || null,
        recipientUserIds,
        sendPush: Boolean(payload.sendPush)
      });

      return sendJson(res, 200, {
        ok: true,
        event: savedEvent,
        events: nextEvents,
        pushCount,
        emailSummary
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Tirupati Chapter Projects & Partner LO Promotions API
  if (req.method === 'GET' && reqPath === '/api/projects') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const chapterIdFilter = urlObj.searchParams.get('chapterId') || '';
    const viewerRole = String(urlObj.searchParams.get('viewerRole') || '').toLowerCase();
    const isSuper = viewerRole === 'super_admin';
    const rawProjects = Array.isArray(store.projects) ? store.projects : [];
    const projects =
      chapterIdFilter && chapterIdFilter !== 'ALL'
        ? rawProjects.filter((p) => isItemVisibleToChapterServer(p, chapterIdFilter, isSuper))
        : rawProjects;
    return sendJson(res, 200, { ok: true, projects });
  }

  if (req.method === 'POST' && reqPath === '/api/projects') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = payload.action || 'create';
      const existingProjects = Array.isArray(store.projects) ? store.projects : [];
      let nextProjects = existingProjects;
      let savedProject = null;
      let nextCalendar = Array.isArray(store.calendarEvents) ? store.calendarEvents : [];
      let nextSiteSettings = { ...(store.siteSettings || {}) };

      if ((action === 'create' || action === 'update') && payload.project) {
        const incoming = payload.project;
        const projectId = incoming.id || `proj-${Date.now()}`;
        const existingRec = existingProjects.find((p) => p.id === projectId);
        const projChapterName = incoming.chapter || 'JCI Tirupati Innovations';
        const projHostId = slugifyChapterId(incoming.hostChapterId || incoming.chapterId || projChapterName);
        const projScope = ['MY_LO', 'ALL_TIRUPATI_LOS', 'SELECTED_LOS'].includes(String(incoming.visibilityScope || '').toUpperCase())
          ? String(incoming.visibilityScope).toUpperCase()
          : 'ALL_TIRUPATI_LOS';
        const projTargets = Array.isArray(incoming.targetChapterIds)
          ? incoming.targetChapterIds.map((x) => slugifyChapterId(x)).filter(Boolean)
          : [];
        savedProject = {
          ...(existingRec || {}),
          ...incoming,
          id: projectId,
          chapter: projChapterName,
          chapterId: projHostId,
          hostChapterId: projHostId,
          visibilityScope: projScope,
          targetChapterIds: projTargets,
          category: incoming.category || 'COMMUNITY',
          status: incoming.status || 'PUBLISHED',
          updatedAt: new Date().toISOString(),
          createdAt: existingRec?.createdAt || incoming.createdAt || new Date().toISOString()
        };
        nextProjects = existingRec
          ? existingProjects.map((p) => (p.id === projectId ? savedProject : p))
          : [savedProject, ...existingProjects];

        // Optionally mirror onto shared Tirupati Calendar when date is provided & requested
        if (savedProject.addToCalendar && savedProject.date) {
          const calId = `cal-proj-${savedProject.id}`;
          const calEntry = {
            id: calId,
            projectId: savedProject.id,
            title: savedProject.title,
            category: savedProject.affiliationType === 'OTHER_LO' ? 'PARTNER_LO' : (savedProject.category || 'PROJECT'),
            type: savedProject.affiliationType === 'OTHER_LO' ? 'PARTNER_LO' : (savedProject.category || 'PROJECT'),
            chapter: savedProject.chapter,
            chapterId: projHostId,
            hostChapterId: projHostId,
            visibilityScope: projScope,
            targetChapterIds: projTargets,
            date: savedProject.date,
            time: savedProject.time || '09:00 AM onwards',
            venue: savedProject.venue || 'Tirupati',
            description: savedProject.description || '',
            image: savedProject.bannerImage || '',
            organizerName: savedProject.createdByName || '',
            contactPhone: savedProject.contactPhone || '',
            registrationUrl: savedProject.registrationUrl || '',
            rsvpStatus: projScope === 'MY_LO' ? 'LO MEMBERS ONLY' : 'OPEN FOR ALL',
            publishToPublic: projScope !== 'MY_LO',
            createdById: savedProject.createdById || ''
          };
          const existsInCal = nextCalendar.some((c) => c.id === calId);
          nextCalendar = existsInCal
            ? nextCalendar.map((c) => (c.id === calId ? { ...c, ...calEntry } : c))
            : [calEntry, ...nextCalendar];
          nextSiteSettings.publicEvents = nextCalendar.filter((e) => e && e.publishToPublic !== false);
        }
      } else if (action === 'delete' && payload.projectId) {
        nextProjects = existingProjects.filter((p) => p.id !== payload.projectId);
        nextCalendar = nextCalendar.filter((c) => c.projectId !== payload.projectId);
        nextSiteSettings.publicEvents = nextCalendar.filter((e) => e && e.publishToPublic !== false);
      }

      let nextNotifications = store.notifications;
      let pushCount = 0;
      let recipientUserIds = [];
      let emailSummary = { configured: getSmtpConfig(store).configured, attempted: 0, sent: 0, failed: 0, error: '' };

      if (savedProject && (payload.sendPush || payload.sendEmail)) {
        const dispatchRes = await dispatchProgramNotifications(store, {
          item: savedProject,
          notifyUserIds: payload.notifyUserIds ?? 'ALL',
          sendPush: Boolean(payload.sendPush),
          sendEmail: Boolean(payload.sendEmail),
          kind: 'PROJECT'
        });
        nextNotifications = dispatchRes.nextNotifications;
        pushCount = dispatchRes.pushCount;
        recipientUserIds = dispatchRes.recipientUserIds;
        emailSummary = dispatchRes.emailSummary;
      }

      writeStore({
        ...store,
        projects: nextProjects,
        calendarEvents: nextCalendar,
        siteSettings: nextSiteSettings,
        notifications: nextNotifications
      });

      broadcastLeadEvent('project_updated', {
        action,
        project: savedProject,
        projectId: savedProject?.id || payload.projectId || null,
        recipientUserIds
      });

      return sendJson(res, 200, {
        ok: true,
        project: savedProject,
        projects: nextProjects,
        events: nextCalendar,
        pushCount,
        emailSummary
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // SMTP Mail Status, Configuration & Live Diagnostic Test Endpoints
  if (req.method === 'GET' && reqPath === '/api/mail/status') {
    const store = readStore();
    const cfg = getSmtpConfig(store);
    return sendJson(res, 200, {
      ok: true,
      configured: cfg.configured,
      source: cfg.source,
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      from: cfg.from,
      hasPassword: Boolean(cfg.pass)
    });
  }

  if (req.method === 'POST' && reqPath === '/api/mail/config') {
    try {
      const payload = await readJsonBody(req, 256 * 1024);
      const store = readStore();
      const prev = store.smtpConfig || {};
      const nextUser = String(payload.user ?? prev.user ?? '').trim();
      let nextHost = String(payload.host ?? prev.host ?? '').trim();
      const rawPass = payload.pass !== undefined && String(payload.pass).trim() !== ''
        ? String(payload.pass).trim()
        : String(prev.pass || process.env.SMTP_PASS || '').trim();
      // Auto-heal accidental Gmail-on-Hostinger mismatch on save
      if (/@(gmail|googlemail)\.com$/i.test(nextUser) && /hostinger/i.test(nextHost)) {
        nextHost = 'smtp.gmail.com';
      }
      const nextSmtp = {
        host: nextHost,
        port: Number(payload.port ?? prev.port ?? 465) || 465,
        user: nextUser,
        pass: normalizeSmtpPass(nextHost, rawPass, nextUser),
        from: normalizeFromHeader(payload.from ?? prev.from ?? '', nextUser),
        updatedAt: new Date().toISOString()
      };
      writeStore({ ...store, smtpConfig: nextSmtp });
      const cfg = getSmtpConfig({ ...store, smtpConfig: nextSmtp });
      return sendJson(res, 200, {
        ok: true,
        configured: cfg.configured,
        source: cfg.source,
        host: cfg.host,
        port: cfg.port,
        user: cfg.user,
        from: cfg.from,
        hasPassword: Boolean(cfg.pass)
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && reqPath === '/api/mail/test') {
    try {
      const payload = await readJsonBody(req, 256 * 1024);
      const toEmail = String(payload.toEmail || '').trim();
      if (!toEmail || !toEmail.includes('@')) {
        return sendJson(res, 400, { ok: false, error: 'Valid recipient email (toEmail) is required.' });
      }
      const store = readStore();
      const { transporter, cfg } = await createSmtpTransporter(store);
      await transporter.verify();
      const info = await transporter.sendMail({
        from: cfg.from,
        to: toEmail,
        subject: 'SMTP Test Successful — JCI Tirupati Innovations Portal',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; background: #f8fafc;">
            <div style="background: #005696; color: #fff; padding: 18px 22px; border-radius: 12px 12px 0 0;">
              <h2 style="margin: 0; font-size: 18px;">SMTP Delivery Verified ✓</h2>
            </div>
            <div style="background: #fff; padding: 20px 22px; border: 1px solid #e2e8f0; border-radius: 0 0 12px 12px; color: #334155; font-size: 14px; line-height: 1.6;">
              <p style="margin-top: 0;">Your JCI Tirupati Innovations mail server is working properly.</p>
              <p><strong>SMTP Host:</strong> ${cfg.host}:${cfg.port}<br/><strong>Sender:</strong> ${cfg.from}</p>
              <p style="margin-bottom: 0; color: #64748b; font-size: 12px;">Sent at ${new Date().toISOString()}</p>
            </div>
          </div>
        `
      });
      return sendJson(res, 200, {
        ok: true,
        message: `Test email sent to ${toEmail} via ${cfg.host}:${cfg.port}`,
        messageId: info.messageId || ''
      });
    } catch (err) {
      const store = readStore();
      const cfg = getSmtpConfig(store);
      console.error('SMTP test error:', err);
      return sendJson(res, 500, { ok: false, error: diagnoseSmtpError(err, cfg) });
    }
  }

  // Shared Business Card Scanner & Reciprocal Exchange Rolodex (/api/contacts & /api/card/*)
  if (req.method === 'GET' && reqPath === '/api/contacts') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const userId = urlObj.searchParams.get('userId') || '';
    const scope = urlObj.searchParams.get('scope') || '';
    const allContacts = Array.isArray(store.contacts) ? store.contacts : [];
    const contacts =
      scope === 'all' || !userId
        ? allContacts
        : allContacts.filter((c) => c && c.userId === userId);
    return sendJson(res, 200, { ok: true, contacts });
  }

  if (req.method === 'POST' && reqPath === '/api/contacts') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = payload.action || 'save';
      const existingContacts = Array.isArray(store.contacts) ? store.contacts : [];

      if (action === 'delete' && payload.contactId) {
        const nextContacts = existingContacts.filter((c) => c && c.id !== payload.contactId);
        writeStore({ ...store, contacts: nextContacts });
        broadcastLeadEvent('contact_updated', { action: 'delete', contactId: payload.contactId });
        return sendJson(res, 200, { ok: true, contacts: nextContacts });
      }

      const incoming = payload.contact || payload;
      if (!incoming || (!incoming.name && !incoming.phone && !incoming.email)) {
        return sendJson(res, 400, { ok: false, error: 'At least Name, Phone, or Email is required.' });
      }

      const contactId = incoming.id || `cnt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const existingIdx = existingContacts.findIndex((c) => c && c.id === contactId);
      const nowIso = new Date().toISOString();
      const record = {
        ...(existingIdx >= 0 ? existingContacts[existingIdx] : {}),
        id: contactId,
        userId: incoming.userId || (existingIdx >= 0 ? existingContacts[existingIdx].userId : ''),
        name: String(incoming.name || 'Contact').trim(),
        company: String(incoming.company || '').trim(),
        designation: String(incoming.designation || '').trim(),
        phone: String(incoming.phone || '').trim(),
        email: String(incoming.email || '').trim(),
        website: String(incoming.website || '').trim(),
        address: String(incoming.address || '').trim(),
        city: String(incoming.city || '').trim(),
        eventTag: String(incoming.eventTag || 'Business Card Scan').trim(),
        locationName: String(incoming.locationName || '').trim(),
        notes: String(incoming.notes || '').trim(),
        followUpDate: String(incoming.followUpDate || '').trim(),
        photoUrl: String(incoming.photoUrl || incoming.photoDataUrl || '').trim(),
        source: String(incoming.source || (existingIdx >= 0 ? existingContacts[existingIdx].source : 'CARD_SCAN')).trim(),
        capturedAt: incoming.capturedAt || (existingIdx >= 0 ? existingContacts[existingIdx].capturedAt : nowIso),
        updatedAt: nowIso
      };

      const nextContacts =
        existingIdx >= 0
          ? existingContacts.map((c, i) => (i === existingIdx ? record : c))
          : [record, ...existingContacts];

      writeStore({ ...store, contacts: nextContacts });
      broadcastLeadEvent('contact_updated', {
        action: existingIdx >= 0 ? 'update' : 'create',
        userId: record.userId,
        contact: record
      });
      return sendJson(res, 200, { ok: true, contact: record, contacts: nextContacts });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (reqPath.startsWith('/api/contacts/')) {
    const contactId = decodeURIComponent(reqPath.slice('/api/contacts/'.length).split('/')[0] || '');
    if (contactId && req.method === 'PUT') {
      try {
        const payload = await readJsonBody(req);
        const store = readStore();
        const existingContacts = Array.isArray(store.contacts) ? store.contacts : [];
        const existingIdx = existingContacts.findIndex((c) => c && c.id === contactId);
        if (existingIdx < 0) {
          return sendJson(res, 404, { ok: false, error: 'Contact not found' });
        }
        const prev = existingContacts[existingIdx];
        const updated = {
          ...prev,
          ...payload,
          id: contactId,
          updatedAt: new Date().toISOString()
        };
        const nextContacts = existingContacts.map((c, i) => (i === existingIdx ? updated : c));
        writeStore({ ...store, contacts: nextContacts });
        broadcastLeadEvent('contact_updated', { action: 'update', userId: updated.userId, contact: updated });
        return sendJson(res, 200, { ok: true, contact: updated, contacts: nextContacts });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
    if (contactId && req.method === 'DELETE') {
      const store = readStore();
      const existingContacts = Array.isArray(store.contacts) ? store.contacts : [];
      const nextContacts = existingContacts.filter((c) => c && c.id !== contactId);
      writeStore({ ...store, contacts: nextContacts });
      broadcastLeadEvent('contact_updated', { action: 'delete', contactId });
      return sendJson(res, 200, { ok: true, contacts: nextContacts });
    }
  }

  if (req.method === 'GET' && reqPath.startsWith('/api/card/profile/')) {
    const memberId = decodeURIComponent(reqPath.slice('/api/card/profile/'.length).split('/')[0] || '');
    const store = readStore();
    const allUsers = Array.isArray(store.users) ? store.users : [];
    const target = allUsers.find(
      (u) =>
        u &&
        u.role !== 'super_admin' &&
        String(u.status || '').toLowerCase() !== 'suspended' &&
        (u.id === memberId || u.membershipId === memberId)
    );
    if (!target) {
      return sendJson(res, 404, { ok: false, error: 'Member profile not found' });
    }
    return sendJson(res, 200, {
      ok: true,
      member: {
        id: target.id,
        fullName: target.fullName || 'Jaycee Member',
        membershipId: target.membershipId || '',
        designation: target.designation || 'Active Member',
        roleTitle: target.roleTitle || 'Verified Jaycee Member',
        chapter: target.homeChapter || target.chapter || 'JCI Tirupati Innovations',
        businessName: target.businessName || '',
        businessCategory: target.businessCategory || '',
        businessTagline: target.businessTagline || '',
        businessAddress: target.businessAddress || '',
        phone: target.phone || '',
        whatsapp: target.whatsapp || '',
        email: target.email || '',
        website: target.website || '',
        avatar: target.avatar || '',
        businessLogo: target.businessLogo || '',
        socialLinks: target.socialLinks || {}
      }
    });
  }

  if (req.method === 'POST' && reqPath === '/api/card/exchange') {
    try {
      const payload = await readJsonBody(req);
      const {
        leaderId,
        name,
        phone,
        email,
        company,
        designation,
        city,
        notes,
        eventTag,
        photoUrl,
        photoDataUrl
      } = payload || {};

      if (!name && !phone && !email) {
        return sendJson(res, 400, { ok: false, error: 'Please provide at least your Name and Phone or Email.' });
      }

      const store = readStore();
      const allUsers = Array.isArray(store.users) ? store.users : [];
      const recipient = allUsers.find(
        (u) => u && (u.id === leaderId || u.membershipId === leaderId)
      );
      if (!recipient) {
        return sendJson(res, 404, { ok: false, error: 'Target member not found.' });
      }

      const cleanEventTag = String(eventTag || '').trim();
      const resolvedEventTag = cleanEventTag || 'QR Reciprocal Exchange';
      const nowIso = new Date().toISOString();

      const newContact = {
        id: `cnt_ex_${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId: recipient.id,
        name: String(name || 'Visitor').trim(),
        company: String(company || '').trim(),
        designation: String(designation || '').trim(),
        phone: String(phone || '').trim(),
        email: String(email || '').trim(),
        website: '',
        address: String(city || '').trim(),
        city: String(city || '').trim(),
        eventTag: resolvedEventTag,
        locationName: cleanEventTag || 'Digital Contact Exchange',
        notes: String(notes || '').trim()
          ? `Exchange note: ${String(notes).trim()}`
          : cleanEventTag
          ? `Exchanged via Event QR at ${cleanEventTag}`
          : 'Connected via QR Reciprocal Contact Exchange',
        followUpDate: '',
        photoUrl: String(photoUrl || photoDataUrl || '').trim(),
        source: 'QR_EXCHANGE',
        capturedAt: nowIso,
        updatedAt: nowIso
      };

      const existingContacts = Array.isArray(store.contacts) ? store.contacts : [];
      const nextContacts = [newContact, ...existingContacts];

      const eventSuffix = cleanEventTag ? ` at ${cleanEventTag}` : '';
      const { nextNotifications } = appendNotification(store, {
        userId: recipient.id,
        eventType: 'CONTACT_EXCHANGED',
        title: `📇 New Contact Exchanged: ${newContact.name}`,
        desc: `${newContact.name}${newContact.company ? ` (${newContact.company})` : ''} scanned your QR${eventSuffix} and shared their contact.`,
        targetTab: 'cards'
      });

      writeStore({ ...store, contacts: nextContacts, notifications: nextNotifications });
      broadcastLeadEvent('contact_updated', {
        action: 'exchange',
        userId: recipient.id,
        contact: newContact,
        eventTag: resolvedEventTag
      });

      const foldVCard = (line) => {
        if (!line || line.length <= 74) return line;
        const parts = [];
        for (let i = 0; i < line.length; i += 74) {
          parts.push(i === 0 ? line.slice(i, i + 74) : ` ${line.slice(i, i + 74)}`);
        }
        return parts.join('\r\n');
      };

      const fullName = String(recipient.fullName || 'Jaycee Member').trim();
      const nameParts = fullName.replace(/^Jc\.\s*/i, '').split(/\s+/).filter(Boolean);
      const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';
      const firstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : fullName;
      const profileUrl = `https://jcitirupatiinnovations.com/#profile/${encodeURIComponent(recipient.id)}`;
      const vcard = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${lastName};${firstName};;;`,
        `FN:${fullName}`,
        recipient.businessName ? `ORG:${recipient.businessName}` : `ORG:${recipient.chapter || 'JCI Tirupati Innovations'}`,
        recipient.designation ? `TITLE:${recipient.designation}` : '',
        recipient.phone ? `TEL;TYPE=CELL,VOICE:${recipient.phone}` : '',
        recipient.email ? `EMAIL;TYPE=PREF,INTERNET:${recipient.email}` : '',
        recipient.website ? `URL:${recipient.website}` : `URL:${profileUrl}`,
        recipient.businessAddress ? `ADR;TYPE=WORK:;;${recipient.businessAddress};;;;` : '',
        foldVCard(`NOTE:${cleanEventTag ? `Met at ${cleanEventTag} • ` : ''}Verified Member • JCI Tirupati Innovations`),
        'END:VCARD'
      ].filter(Boolean).join('\r\n');

      return sendJson(res, 200, {
        ok: true,
        contact: newContact,
        vcard,
        member: {
          id: recipient.id,
          fullName: recipient.fullName,
          businessName: recipient.businessName || '',
          designation: recipient.designation || '',
          phone: recipient.phone || '',
          email: recipient.email || ''
        }
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Bulk / Single Member Invites, Profile Completion Reminders, Payment Reminders & Fee Status Updates
  if (req.method === 'POST' && reqPath === '/api/members/notify-action') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = String(payload.action || '').trim();
      const memberIds = Array.isArray(payload.memberIds) ? payload.memberIds : (payload.memberId ? [payload.memberId] : []);
      const sendEmail = payload.sendEmail !== false;
      const customNote = String(payload.customNote || '').trim();
      const originUrl = String(payload.originUrl || 'https://jcitirupatiinnovations.com').replace(/\/$/, '');
      const existingUsers = Array.isArray(store.users) ? store.users : [];
      const cfg = getSmtpConfig(store);
      const qrCfg = store.siteSettings?.membershipPaymentQR || {};
      const nowIso = new Date().toISOString();

      if (action === 'submit_payment_proof' && payload.memberId) {
        const idx = existingUsers.findIndex((u) => u && u.id === payload.memberId);
        if (idx < 0) return sendJson(res, 404, { ok: false, error: 'Member not found' });
        const target = existingUsers[idx];
        const proof = {
          ...(target.paymentProof || {}),
          ...(payload.paymentProof || {}),
          submittedAt: nowIso
        };
        const updated = {
          ...target,
          paymentProof: proof,
          feePaymentStatus: 'PENDING_VERIFICATION',
          feeReminderActive: false
        };
        const nextUsers = existingUsers.map((u, i) => (i === idx ? updated : u));
        let notifState = { ...store, notifications: store.notifications };
        getAdminRecipients(nextUsers, target.id).forEach((adm) => {
          const r = appendNotification(notifState, {
            userId: adm.id,
            eventType: 'PAYMENT_PROOF_SUBMITTED',
            title: `💳 Fee Payment Proof: ${target.fullName}`,
            desc: `${proof.feeAmount || qrCfg.feeAmountINR || 'Membership Fee'} • UTR: ${proof.utr || 'Receipt Attached'} — review in Officers & Members.`,
            targetTab: 'users'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        });
        writeStore({ ...store, users: nextUsers, notifications: notifState.notifications });
        broadcastLeadEvent('member_updated', {
          action: 'payment_proof_submitted',
          memberId: target.id,
          fullName: target.fullName
        });
        return sendJson(res, 200, { ok: true, users: nextUsers, member: updated });
      }

      if (memberIds.length === 0) {
        return sendJson(res, 400, { ok: false, error: 'Select at least one member.' });
      }

      const idSet = new Set(memberIds);
      const targets = existingUsers.filter((u) => u && idSet.has(u.id));
      let nextUsers = [...existingUsers];
      let notifState = { ...store, notifications: store.notifications };
      let transporter = null;
      if (sendEmail && cfg.configured && action !== 'update_payment_status') {
        try {
          const resT = await createSmtpTransporter(store);
          transporter = resT.transporter;
        } catch (err) {
          console.warn('SMTP transporter init skipped:', err.message);
        }
      }

      let emailsSent = 0;
      const emailErrors = [];
      const setupUrls = [];

      for (const m of targets) {
        if (action === 'invite') {
          const token = m.inviteToken || `jci-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
          const setupUrl = `${originUrl}/#setup-account?email=${encodeURIComponent(m.email || '')}&token=${encodeURIComponent(token)}`;
          setupUrls.push({ memberId: m.id, fullName: m.fullName, email: m.email, setupUrl });

          nextUsers = nextUsers.map((u) =>
            u.id === m.id
              ? { ...u, inviteToken: token, accountStatus: u.accountStatus === 'ACTIVE' ? 'ACTIVE' : 'INVITED', lastInvitedAt: nowIso }
              : u
          );

          const r = appendNotification(notifState, {
            userId: m.id,
            eventType: 'INVITE_SENT',
            title: 'Welcome to JCI Tirupati Innovations Portal',
            desc: 'Sign in anytime using Continue with Google or your registered email.',
            targetTab: 'profile'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };

          if (transporter && m.email) {
            try {
              await transporter.sendMail({
                from: cfg.from,
                to: m.email,
                subject: 'You Are Invited: Login to JCI Tirupati Innovations Portal',
                html: buildHtmlEmail({
                  toEmail: m.email,
                  fullName: m.fullName,
                  designation: m.designation,
                  membershipId: m.membershipId,
                  setupUrl,
                  type: 'INVITE'
                })
              });
              emailsSent++;
            } catch (err) {
              emailErrors.push({ email: m.email, error: err.message });
            }
          }
        } else if (action === 'profile_reminder') {
          const missingFields = (payload.missingByMemberId && Array.isArray(payload.missingByMemberId[m.id]))
            ? payload.missingByMemberId[m.id]
            : [];
          nextUsers = nextUsers.map((u) =>
            u.id === m.id
              ? {
                  ...u,
                  profileReminderActive: true,
                  profileReminderNote: customNote || 'Please complete your profile details, photo, business logo, and offerings.',
                  profileReminderMissing: missingFields,
                  profileReminderAt: nowIso
                }
              : u
          );
          const desc = missingFields.length > 0
            ? `Missing: ${missingFields.slice(0, 4).join(', ')}${missingFields.length > 4 ? ` +${missingFields.length - 4} more` : ''}`
            : (customNote || 'Tap to complete your personal & business profile.');
          const r = appendNotification(notifState, {
            userId: m.id,
            eventType: 'PROFILE_REMINDER',
            title: 'Action Needed: Complete Your Profile',
            desc,
            targetTab: 'profile'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };

          if (transporter && m.email) {
            try {
              await transporter.sendMail({
                from: cfg.from,
                to: m.email,
                subject: 'Action Required: Complete Your JCI Tirupati Innovations Profile',
                html: buildProfileReminderEmailHtml({ fullName: m.fullName, missingFields, customNote })
              });
              emailsSent++;
            } catch (err) {
              emailErrors.push({ email: m.email, error: err.message });
            }
          }
        } else if (action === 'payment_reminder') {
          const amount = String(payload.feeDueAmount || m.feeDueAmount || qrCfg.feeAmountINR || '₹ 6,500').trim();
          const dueDate = String(payload.feeDueDate || m.feeDueDate || '').trim();
          nextUsers = nextUsers.map((u) =>
            u.id === m.id
              ? {
                  ...u,
                  feePaymentStatus: 'UNPAID',
                  feeDueAmount: amount,
                  feeDueDate: dueDate,
                  feeReminderActive: true,
                  feeReminderNote: customNote || 'Please complete your membership fee payment and upload your receipt / UTR.',
                  feeReminderAt: nowIso
                }
              : u
          );
          const r = appendNotification(notifState, {
            userId: m.id,
            eventType: 'PAYMENT_REMINDER',
            title: `Payment Reminder: ${amount} Due`,
            desc: `${dueDate ? `Due by ${dueDate} • ` : ''}${customNote || 'Scan the chapter Payment QR and upload your receipt / UTR.'}`,
            targetTab: 'profile'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };

          if (transporter && m.email) {
            try {
              await transporter.sendMail({
                from: cfg.from,
                to: m.email,
                subject: `Reminder: JCI Tirupati Innovations Membership Fee (${amount})`,
                html: buildPaymentReminderEmailHtml({
                  fullName: m.fullName,
                  amount,
                  dueDate,
                  upiId: qrCfg.upiId || '',
                  customNote
                })
              });
              emailsSent++;
            } catch (err) {
              emailErrors.push({ email: m.email, error: err.message });
            }
          }
        } else if (action === 'update_payment_status') {
          const status = String(payload.feePaymentStatus || 'PAID').toUpperCase();
          const clearReminder = status === 'PAID' || status === 'EXEMPT';
          nextUsers = nextUsers.map((u) =>
            u.id === m.id
              ? {
                  ...u,
                  feePaymentStatus: status,
                  feeDueAmount: payload.feeDueAmount !== undefined ? String(payload.feeDueAmount).trim() : (u.feeDueAmount || qrCfg.feeAmountINR || ''),
                  feeDueDate: payload.feeDueDate !== undefined ? String(payload.feeDueDate).trim() : (u.feeDueDate || ''),
                  feeReminderNote: payload.customNote !== undefined ? String(payload.customNote).trim() : (u.feeReminderNote || ''),
                  feeReminderActive: !clearReminder && status === 'UNPAID' ? true : (clearReminder ? false : Boolean(u.feeReminderActive)),
                  feePaidAt: status === 'PAID' ? nowIso : (u.feePaidAt || '')
                }
              : u
          );
          const r = appendNotification(notifState, {
            userId: m.id,
            eventType: status === 'PAID' ? 'PAYMENT_CONFIRMED' : 'PAYMENT_STATUS_UPDATED',
            title: status === 'PAID' ? '✓ Membership Fee Confirmed' : `Fee Status Updated: ${status.replace(/_/g, ' ')}`,
            desc: status === 'PAID'
              ? 'Thank you! Your membership payment has been verified by Chapter Admin.'
              : (customNote || 'Check your dashboard for payment status details.'),
            targetTab: 'profile'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        }
      }

      writeStore({ ...store, users: nextUsers, notifications: notifState.notifications });
      broadcastLeadEvent('member_updated', {
        action,
        memberIds,
        count: targets.length
      });

      return sendJson(res, 200, {
        ok: true,
        users: nextUsers,
        processedCount: targets.length,
        smtpConfigured: cfg.configured,
        emailsSent,
        emailErrors,
        setupUrls
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

// ---- Encrypted Chapter Assets Vault Helpers (AES-256-GCM at rest) ----
const VAULT_KEY_PATH = path.join(DATA_DIR, '.vault_key');

function getVaultKeyBuffer() {
  const envKey = String(process.env.ASSET_VAULT_KEY || '').trim();
  if (envKey) {
    return crypto.createHash('sha256').update(envKey).digest();
  }
  try {
    if (fs.existsSync(VAULT_KEY_PATH)) {
      const hex = fs.readFileSync(VAULT_KEY_PATH, 'utf8').trim();
      if (/^[0-9a-f]{64}$/i.test(hex)) {
        return Buffer.from(hex, 'hex');
      }
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const generated = crypto.randomBytes(32);
    fs.writeFileSync(VAULT_KEY_PATH, generated.toString('hex'), { mode: 0o600 });
    return generated;
  } catch (err) {
    console.warn('Vault key persistence fallback:', err.message);
    return crypto.createHash('sha256').update('jci-innovations-local-fallback-key').digest();
  }
}

function encryptVaultSecret(plainText) {
  const text = String(plainText ?? '');
  if (!text) return '';
  const key = getVaultKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptVaultSecret(payload) {
  const str = String(payload || '');
  if (!str || !str.startsWith('v1:')) return str;
  try {
    const [, ivHex, tagHex, dataHex] = str.split(':');
    const key = getVaultKeyBuffer();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  } catch (err) {
    console.warn('Vault decrypt error:', err.message);
    return '';
  }
}

function canViewerAccessDigitalSecret(asset, viewerId = '', viewerRole = '', viewerChapterId = '') {
  const role = String(viewerRole || '').toLowerCase();
  if (role === 'super_admin') return true;
  const assetCid = resolveChapterIdServer(asset);
  const viewerCid = viewerChapterId ? slugifyChapterId(viewerChapterId) : DEFAULT_CHAPTER_ID;
  if ((role === 'president' || role === 'admin') && viewerCid === assetCid) {
    return true;
  }
  if (viewerId && Array.isArray(asset?.allowedViewerIds) && asset.allowedViewerIds.includes(viewerId)) {
    return true;
  }
  return false;
}

function sanitizeAssetForViewer(asset, viewerId = '', viewerRole = '', viewerChapterId = '') {
  if (!asset || typeof asset !== 'object') return asset;
  const assetType = String(asset.assetType || 'TANGIBLE').toUpperCase() === 'DIGITAL' ? 'DIGITAL' : 'TANGIBLE';
  const base = {
    ...asset,
    chapterId: resolveChapterIdServer(asset),
    assetType,
    holdingHistory: Array.isArray(asset.holdingHistory) ? asset.holdingHistory : [],
    serviceHistory: Array.isArray(asset.serviceHistory) ? asset.serviceHistory : [],
    auditLog: Array.isArray(asset.auditLog) ? asset.auditLog : [],
    allowedViewerIds: Array.isArray(asset.allowedViewerIds) ? asset.allowedViewerIds : []
  };
  delete base.passwordEnc;
  delete base.backupCodesEnc;
  delete base.password;
  delete base.backupCodes;

  if (assetType === 'DIGITAL') {
    const allowed = canViewerAccessDigitalSecret(asset, viewerId, viewerRole, viewerChapterId);
    return {
      ...base,
      hasPassword: Boolean(asset.passwordEnc),
      hasBackupCodes: Boolean(asset.backupCodesEnc),
      canViewSecret: allowed,
      recoveryEmail: allowed ? (asset.recoveryEmail || '') : (asset.recoveryEmail ? '••• Restricted •••' : ''),
      recoveryPhone: allowed ? (asset.recoveryPhone || '') : (asset.recoveryPhone ? '••• Restricted •••' : ''),
      backupNotes: allowed ? (asset.backupNotes || '') : ''
    };
  }
  return base;
}

  // Shared Encrypted Chapter Assets Vault & Tangible Lifecycle Register (/api/assets)
  if (req.method === 'GET' && reqPath === '/api/assets') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const viewerId = urlObj.searchParams.get('viewerId') || '';
    const viewerRole = urlObj.searchParams.get('viewerRole') || '';
    const chapterIdFilter = urlObj.searchParams.get('chapterId') || '';
    const isSuper = String(viewerRole).toLowerCase() === 'super_admin';
    const allAssets = Array.isArray(store.assets) ? store.assets : [];
    const scoped =
      chapterIdFilter && chapterIdFilter !== 'ALL'
        ? allAssets.filter((a) => a && resolveChapterIdServer(a) === slugifyChapterId(chapterIdFilter))
        : isSuper
        ? allAssets
        : allAssets.filter((a) => a && resolveChapterIdServer(a) === DEFAULT_CHAPTER_ID);
    const assets = scoped.map((a) => sanitizeAssetForViewer(a, viewerId, viewerRole, chapterIdFilter));
    return sendJson(res, 200, { ok: true, assets });
  }

  if (req.method === 'POST' && reqPath === '/api/assets') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const action = String(payload.action || 'save').trim();
      const viewerId = String(payload.viewerId || '').trim();
      const viewerRole = String(payload.viewerRole || '').trim();
      const viewerName = String(payload.viewerName || 'Officer').trim();
      const viewerChapterId = payload.viewerChapterId ? slugifyChapterId(payload.viewerChapterId) : DEFAULT_CHAPTER_ID;
      const isSuper = viewerRole.toLowerCase() === 'super_admin';
      const isTopAdmin = ['super_admin', 'president', 'admin'].includes(viewerRole.toLowerCase());
      const existingAssets = Array.isArray(store.assets) ? store.assets : [];
      const nowIso = new Date().toISOString();
      const todayStr = nowIso.slice(0, 10);

      const respondWithAssets = (nextAssets, extra = {}) => {
        const filtered =
          !isSuper && viewerChapterId
            ? nextAssets.filter((a) => a && resolveChapterIdServer(a) === viewerChapterId)
            : nextAssets;
        return sendJson(res, 200, {
          ok: true,
          assets: filtered.map((a) => sanitizeAssetForViewer(a, viewerId, viewerRole, viewerChapterId)),
          ...extra
        });
      };

      if (action === 'reveal_secret' && payload.assetId) {
        const idx = existingAssets.findIndex((a) => a && a.id === payload.assetId);
        if (idx < 0) return sendJson(res, 404, { ok: false, error: 'Asset not found' });
        const target = existingAssets[idx];
        if (!canViewerAccessDigitalSecret(target, viewerId, viewerRole, viewerChapterId)) {
          return sendJson(res, 403, { ok: false, error: 'Access denied. Ask Chapter President to grant access for this asset.' });
        }
        const entry = {
          id: `aud-${Date.now()}`,
          at: nowIso,
          by: viewerName,
          action: 'Viewed Password & Recovery Details'
        };
        const updated = {
          ...target,
          auditLog: [entry, ...(Array.isArray(target.auditLog) ? target.auditLog : [])].slice(0, 60)
        };
        const nextAssets = existingAssets.map((a, i) => (i === idx ? updated : a));
        writeStore({ ...store, assets: nextAssets });
        return sendJson(res, 200, {
          ok: true,
          password: decryptVaultSecret(target.passwordEnc),
          backupCodes: decryptVaultSecret(target.backupCodesEnc),
          recoveryEmail: target.recoveryEmail || '',
          recoveryPhone: target.recoveryPhone || '',
          backupNotes: target.backupNotes || '',
          asset: sanitizeAssetForViewer(updated, viewerId, viewerRole, viewerChapterId)
        });
      }

      if (action === 'save' && payload.asset) {
        const incoming = payload.asset;
        const isDigital = String(incoming.assetType || 'TANGIBLE').toUpperCase() === 'DIGITAL';
        const assetId = incoming.id || `ast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const existingIdx = existingAssets.findIndex((a) => a && a.id === assetId);
        const prev = existingIdx >= 0 ? existingAssets[existingIdx] : null;

        if (isDigital && prev && !isTopAdmin && !canViewerAccessDigitalSecret(prev, viewerId, viewerRole, viewerChapterId)) {
          return sendJson(res, 403, { ok: false, error: 'Only President/Super Admin or authorized holders can update this digital asset.' });
        }
        if (prev && !isSuper && viewerChapterId && resolveChapterIdServer(prev) !== viewerChapterId) {
          return sendJson(res, 403, { ok: false, error: 'You cannot modify another LO’s asset.' });
        }

        const tangibleCount = existingAssets.filter((a) => String(a?.assetType || 'TANGIBLE').toUpperCase() !== 'DIGITAL').length;
        const autoTag = prev?.assetTag || incoming.assetTag || (isDigital ? `JCI-DIG-${String(existingAssets.length + 1).padStart(3, '0')}` : `JCI-AST-${String(tangibleCount + 1).padStart(3, '0')}`);

        const nextAudit = Array.isArray(prev?.auditLog) ? [...prev.auditLog] : [];
        let passwordEnc = prev?.passwordEnc || '';
        let backupCodesEnc = prev?.backupCodesEnc || '';
        let lastPasswordRotatedAt = prev?.lastPasswordRotatedAt || '';

        if (isDigital) {
          if (incoming.password !== undefined && String(incoming.password) !== '') {
            passwordEnc = encryptVaultSecret(String(incoming.password));
            lastPasswordRotatedAt = nowIso;
            nextAudit.unshift({
              id: `aud-${Date.now()}-pw`,
              at: nowIso,
              by: viewerName,
              action: prev ? 'Password rotated / updated' : 'Initial password vaulted (AES-256 encrypted)'
            });
          } else if (!prev) {
            nextAudit.unshift({
              id: `aud-${Date.now()}-cr`,
              at: nowIso,
              by: viewerName,
              action: 'Digital asset registered'
            });
          }
          if (incoming.backupCodes !== undefined && String(incoming.backupCodes) !== '') {
            backupCodesEnc = encryptVaultSecret(String(incoming.backupCodes));
            nextAudit.unshift({
              id: `aud-${Date.now()}-bc`,
              at: nowIso,
              by: viewerName,
              action: 'Recovery backup codes updated (encrypted)'
            });
          }
        }

        const nextHoldingHistory = Array.isArray(prev?.holdingHistory) ? [...prev.holdingHistory] : [];
        if (!isDigital && !prev && incoming.custodian) {
          nextHoldingHistory.unshift({
            id: `hld-${Date.now()}`,
            date: incoming.purchaseDate || todayStr,
            fromCustodian: 'Chapter Procurement / Initial Entry',
            toCustodian: String(incoming.custodian).trim(),
            condition: incoming.condition || 'Good',
            location: incoming.location || 'Chapter Secretariat, Tirupati',
            notes: incoming.notes || 'Initial custodian assignment',
            recordedBy: viewerName
          });
        }

        const record = {
          ...(prev || {}),
          id: assetId,
          chapterId: resolveChapterIdServer(prev || incoming || { chapterId: viewerChapterId }),
          assetTag: autoTag,
          assetType: isDigital ? 'DIGITAL' : 'TANGIBLE',
          name: String(incoming.name || 'Chapter Asset').trim(),
          category: String(incoming.category || (isDigital ? 'Social Media' : 'Audio / Visual')).trim(),
          custodian: String(incoming.custodian || '').trim(),
          notes: String(incoming.notes || '').trim(),
          updatedAt: nowIso,
          createdAt: prev?.createdAt || nowIso,
          loginUrl: isDigital ? String(incoming.loginUrl || '').trim() : '',
          handle: isDigital ? String(incoming.handle || '').trim() : '',
          username: isDigital ? String(incoming.username || '').trim() : '',
          recoveryEmail: isDigital ? String(incoming.recoveryEmail ?? prev?.recoveryEmail ?? '').trim() : '',
          recoveryPhone: isDigital ? String(incoming.recoveryPhone ?? prev?.recoveryPhone ?? '').trim() : '',
          twoFactorMethod: isDigital ? String(incoming.twoFactorMethod || 'SMS OTP').trim() : '',
          twoFactorHolder: isDigital ? String(incoming.twoFactorHolder || '').trim() : '',
          backupNotes: isDigital ? String(incoming.backupNotes ?? prev?.backupNotes ?? '').trim() : '',
          renewalDate: isDigital ? String(incoming.renewalDate || '').trim() : '',
          annualCostINR: isDigital ? (Number(incoming.annualCostINR) || 0) : 0,
          allowedViewerIds: isDigital
            ? (isTopAdmin && Array.isArray(incoming.allowedViewerIds) ? incoming.allowedViewerIds : (prev?.allowedViewerIds || []))
            : [],
          passwordEnc: isDigital ? passwordEnc : '',
          backupCodesEnc: isDigital ? backupCodesEnc : '',
          lastPasswordRotatedAt: isDigital ? lastPasswordRotatedAt : '',
          auditLog: nextAudit.slice(0, 60),
          brandModel: !isDigital ? String(incoming.brandModel || '').trim() : '',
          serialNumber: !isDigital ? String(incoming.serialNumber || '').trim() : '',
          purchaseDate: !isDigital ? String(incoming.purchaseDate || '').trim() : '',
          valuationINR: !isDigital ? (Number(incoming.valuationINR) || 0) : (Number(incoming.annualCostINR) || 0),
          condition: !isDigital ? String(incoming.condition || 'Good').trim() : 'Active',
          location: !isDigital ? String(incoming.location || 'Chapter Secretariat, Tirupati').trim() : '',
          photoUrl: !isDigital ? String(incoming.photoUrl ?? prev?.photoUrl ?? '').trim() : '',
          invoiceUrl: !isDigital ? String(incoming.invoiceUrl ?? prev?.invoiceUrl ?? '').trim() : '',
          nextServiceDue: !isDigital ? String(incoming.nextServiceDue ?? prev?.nextServiceDue ?? '').trim() : '',
          lastAudited: todayStr,
          holdingHistory: nextHoldingHistory,
          serviceHistory: Array.isArray(prev?.serviceHistory) ? prev.serviceHistory : []
        };

        const nextAssets =
          existingIdx >= 0
            ? existingAssets.map((a, i) => (i === existingIdx ? record : a))
            : [record, ...existingAssets];
        writeStore({ ...store, assets: nextAssets });
        broadcastLeadEvent('assets_updated', { action: 'save', assetId: record.id, assetType: record.assetType });
        return respondWithAssets(nextAssets, { asset: sanitizeAssetForViewer(record, viewerId, viewerRole, viewerChapterId) });
      }

      if (action === 'update_access' && payload.assetId) {
        if (!isTopAdmin) {
          return sendJson(res, 403, { ok: false, error: 'Only President or Super Admin can modify digital asset permissions.' });
        }
        const idx = existingAssets.findIndex((a) => a && a.id === payload.assetId);
        if (idx < 0) return sendJson(res, 404, { ok: false, error: 'Asset not found' });
        const prev = existingAssets[idx];
        if (!isSuper && viewerChapterId && resolveChapterIdServer(prev) !== viewerChapterId) {
          return sendJson(res, 403, { ok: false, error: 'You cannot modify another LO’s asset permissions.' });
        }
        const allowedViewerIds = Array.isArray(payload.allowedViewerIds) ? payload.allowedViewerIds : [];
        const entry = {
          id: `aud-${Date.now()}`,
          at: nowIso,
          by: viewerName,
          action: `Updated credential access (${allowedViewerIds.length} member(s) granted)`
        };
        const updated = {
          ...prev,
          allowedViewerIds,
          auditLog: [entry, ...(Array.isArray(prev.auditLog) ? prev.auditLog : [])].slice(0, 60),
          updatedAt: nowIso
        };
        const nextAssets = existingAssets.map((a, i) => (i === idx ? updated : a));
        writeStore({ ...store, assets: nextAssets });
        broadcastLeadEvent('assets_updated', { action: 'update_access', assetId: updated.id });
        return respondWithAssets(nextAssets);
      }

      if (action === 'transfer_custody' && payload.assetId) {
        const idx = existingAssets.findIndex((a) => a && a.id === payload.assetId);
        if (idx < 0) return sendJson(res, 404, { ok: false, error: 'Asset not found' });
        const prev = existingAssets[idx];
        const toCustodian = String(payload.toCustodian || '').trim();
        if (!toCustodian) return sendJson(res, 400, { ok: false, error: 'New custodian name is required.' });
        const holdEntry = {
          id: `hld-${Date.now()}`,
          date: String(payload.date || todayStr),
          fromCustodian: prev.custodian || 'Chapter Secretariat',
          toCustodian,
          condition: String(payload.condition || prev.condition || 'Good'),
          location: String(payload.location || prev.location || ''),
          notes: String(payload.notes || '').trim(),
          photoUrl: String(payload.photoUrl || '').trim(),
          recordedBy: viewerName
        };
        const updated = {
          ...prev,
          custodian: toCustodian,
          condition: holdEntry.condition,
          location: holdEntry.location || prev.location,
          lastAudited: holdEntry.date,
          holdingHistory: [holdEntry, ...(Array.isArray(prev.holdingHistory) ? prev.holdingHistory : [])],
          updatedAt: nowIso
        };
        const nextAssets = existingAssets.map((a, i) => (i === idx ? updated : a));
        writeStore({ ...store, assets: nextAssets });
        broadcastLeadEvent('assets_updated', { action: 'transfer_custody', assetId: updated.id });
        return respondWithAssets(nextAssets);
      }

      if (action === 'add_service' && payload.assetId && payload.serviceRecord) {
        const idx = existingAssets.findIndex((a) => a && a.id === payload.assetId);
        if (idx < 0) return sendJson(res, 404, { ok: false, error: 'Asset not found' });
        const prev = existingAssets[idx];
        const sr = payload.serviceRecord;
        const entry = {
          id: `srv-${Date.now()}`,
          date: String(sr.date || todayStr),
          type: String(sr.type || 'Repair / Service').trim(),
          vendorName: String(sr.vendorName || '').trim(),
          vendorPhone: String(sr.vendorPhone || '').trim(),
          costINR: Number(sr.costINR) || 0,
          workDone: String(sr.workDone || '').trim(),
          nextServiceDue: String(sr.nextServiceDue || '').trim(),
          receiptImage: String(sr.receiptImage || '').trim(),
          recordedBy: viewerName
        };
        const updated = {
          ...prev,
          lastServiceDate: entry.date,
          nextServiceDue: entry.nextServiceDue || prev.nextServiceDue || '',
          serviceHistory: [entry, ...(Array.isArray(prev.serviceHistory) ? prev.serviceHistory : [])],
          updatedAt: nowIso
        };
        const nextAssets = existingAssets.map((a, i) => (i === idx ? updated : a));
        writeStore({ ...store, assets: nextAssets });
        broadcastLeadEvent('assets_updated', { action: 'add_service', assetId: updated.id });
        return respondWithAssets(nextAssets);
      }

      if (action === 'delete_service' && payload.assetId && payload.serviceId) {
        const idx = existingAssets.findIndex((a) => a && a.id === payload.assetId);
        if (idx < 0) return sendJson(res, 404, { ok: false, error: 'Asset not found' });
        const prev = existingAssets[idx];
        const updated = {
          ...prev,
          serviceHistory: (Array.isArray(prev.serviceHistory) ? prev.serviceHistory : []).filter((s) => s.id !== payload.serviceId),
          updatedAt: nowIso
        };
        const nextAssets = existingAssets.map((a, i) => (i === idx ? updated : a));
        writeStore({ ...store, assets: nextAssets });
        broadcastLeadEvent('assets_updated', { action: 'delete_service', assetId: updated.id });
        return respondWithAssets(nextAssets);
      }

      if (action === 'delete' && payload.assetId) {
        const target = existingAssets.find((a) => a && a.id === payload.assetId);
        if (target && String(target.assetType).toUpperCase() === 'DIGITAL' && !isTopAdmin) {
          return sendJson(res, 403, { ok: false, error: 'Only President or Super Admin can delete digital assets.' });
        }
        const nextAssets = existingAssets.filter((a) => a && a.id !== payload.assetId);
        writeStore({ ...store, assets: nextAssets });
        broadcastLeadEvent('assets_updated', { action: 'delete', assetId: payload.assetId });
        return respondWithAssets(nextAssets);
      }

      return sendJson(res, 400, { ok: false, error: 'Invalid assets action' });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // ---- Dog Feeders for Tirupati — Permanent Community Project APIs ----
  if (req.method === 'GET' && reqPath === '/api/dog-feeders') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const viewerId = urlObj.searchParams.get('viewerId') || '';
    const viewerRole = String(urlObj.searchParams.get('viewerRole') || '').toLowerCase();
    const df = store.dogFeeders || DEFAULT_STORE.dogFeeders;
    const managerIds = Array.isArray(df.settings?.managerIds) ? df.settings.managerIds : [];
    const isTopAdmin = ['super_admin', 'president', 'admin'].includes(viewerRole);
    const canManage = isTopAdmin || (Boolean(viewerId) && managerIds.includes(viewerId));

    const approvedDonorsPublic = (df.donors || [])
      .filter((d) => d && d.status === 'APPROVED')
      .map((d) => ({
        id: d.id,
        name: d.anonymous ? 'Anonymous Well-Wisher' : d.name,
        contributionType: d.contributionType,
        quantity: d.quantity || 1,
        amountINR: Number(d.amountINR) || 0,
        message: d.message || '',
        createdAt: d.createdAt
      }));

    const stats = {
      activeLocations: (df.locations || []).filter((l) => l && l.status === 'ACTIVE').length,
      totalLocations: (df.locations || []).length,
      plannedLocations: (df.locations || []).filter((l) => l && l.status === 'PLANNED').length,
      needsRefillCount: (df.locations || []).filter((l) => l && l.status === 'NEEDS_REFILL').length,
      approvedDonors: approvedDonorsPublic.length,
      approvedVolunteers: (df.volunteers || []).filter((v) => v && v.status === 'APPROVED').length
    };

    if (canManage) {
      return sendJson(res, 200, {
        ok: true,
        canManage: true,
        isTopAdmin,
        stats,
        locations: df.locations || [],
        donors: df.donors || [],
        publicDonors: approvedDonorsPublic,
        volunteers: df.volunteers || [],
        suggestedLocations: df.suggestedLocations || [],
        settings: df.settings || DEFAULT_STORE.dogFeeders.settings
      });
    }

    return sendJson(res, 200, {
      ok: true,
      canManage: false,
      isTopAdmin: false,
      stats,
      locations: df.locations || [],
      donors: approvedDonorsPublic,
      publicDonors: approvedDonorsPublic,
      settings: {
        unitCostINR: df.settings?.unitCostINR || 1500,
        feedBagCostINR: df.settings?.feedBagCostINR || 800,
        contactPhone: df.settings?.contactPhone || '7997991101'
      }
    });
  }

  if (req.method === 'POST' && reqPath === '/api/dog-feeders/public-submit') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const df = store.dogFeeders || DEFAULT_STORE.dogFeeders;
      const action = String(payload.action || '').trim();
      const nowIso = new Date().toISOString();
      const allUsers = Array.isArray(store.users) ? store.users : [];
      const managerIds = Array.isArray(df.settings?.managerIds) ? df.settings.managerIds : [];
      const notifyTargets = [
        ...getAdminRecipients(allUsers),
        ...allUsers.filter((u) => u && managerIds.includes(u.id))
      ].filter((u, idx, arr) => u && u.id && arr.findIndex((x) => x.id === u.id) === idx);

      let notifState = { ...store, notifications: store.notifications };
      const nextDf = {
        ...df,
        locations: [...(df.locations || [])],
        donors: [...(df.donors || [])],
        volunteers: [...(df.volunteers || [])],
        suggestedLocations: [...(df.suggestedLocations || [])]
      };

      let savedRecord = null;
      if (action === 'donate') {
        if (!payload.name || (!payload.phone && !payload.email)) {
          return sendJson(res, 400, { ok: false, error: 'Please provide your Name and Phone or Email.' });
        }
        savedRecord = {
          id: `dfd-${Date.now()}`,
          name: String(payload.name).trim(),
          email: String(payload.email || '').trim(),
          phone: String(payload.phone || '').trim(),
          contributionType: String(payload.contributionType || 'FEEDER').toUpperCase(),
          quantity: Number(payload.quantity) || 1,
          amountINR: Number(payload.amountINR) || 0,
          anonymous: Boolean(payload.anonymous),
          utr: String(payload.utr || '').trim(),
          receiptImage: String(payload.receiptImage || '').trim(),
          message: String(payload.message || '').trim(),
          status: 'PENDING',
          createdAt: nowIso
        };
        nextDf.donors.unshift(savedRecord);
        notifyTargets.forEach((adm) => {
          const r = appendNotification(notifState, {
            userId: adm.id,
            eventType: 'DOG_FEEDER_DONOR',
            title: `🐾 New Feeder Donor: ${savedRecord.name}`,
            desc: `${savedRecord.contributionType} contribution (${savedRecord.amountINR > 0 ? `₹${savedRecord.amountINR}` : `Qty ${savedRecord.quantity}`}) awaiting approval.`,
            targetTab: 'dog-feeders'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        });
      } else if (action === 'suggest_location') {
        if (!payload.areaName || (!payload.phone && !payload.email)) {
          return sendJson(res, 400, { ok: false, error: 'Please provide Area / Landmark and Phone or Email.' });
        }
        if (!payload.photoUrl || !String(payload.photoUrl).trim()) {
          return sendJson(res, 400, { ok: false, error: 'A clear spot photo is mandatory when suggesting a feeder location.' });
        }
        savedRecord = {
          id: `dfs-${Date.now()}`,
          areaName: String(payload.areaName).trim(),
          landmark: String(payload.landmark || '').trim(),
          lat: Number(payload.lat) || 13.6288,
          lng: Number(payload.lng) || 79.4192,
          dogCount: String(payload.dogCount || '').trim(),
          submitterName: String(payload.name || 'Tirupati Resident').trim(),
          phone: String(payload.phone || '').trim(),
          email: String(payload.email || '').trim(),
          notes: String(payload.notes || '').trim(),
          photoUrl: String(payload.photoUrl || '').trim(),
          status: 'PENDING',
          createdAt: nowIso
        };
        nextDf.suggestedLocations.unshift(savedRecord);
        notifyTargets.forEach((adm) => {
          const r = appendNotification(notifState, {
            userId: adm.id,
            eventType: 'DOG_FEEDER_LOCATION',
            title: `📍 Feeder Location Suggested: ${savedRecord.areaName}`,
            desc: `Submitted by ${savedRecord.submitterName} — review & add to map.`,
            targetTab: 'dog-feeders'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        });
      } else if (action === 'volunteer') {
        if (!payload.name || (!payload.phone && !payload.email)) {
          return sendJson(res, 400, { ok: false, error: 'Please provide your Name and Phone or Email.' });
        }
        savedRecord = {
          id: `dfv-${Date.now()}`,
          name: String(payload.name).trim(),
          email: String(payload.email || '').trim(),
          phone: String(payload.phone || '').trim(),
          area: String(payload.area || 'Tirupati').trim(),
          role: String(payload.role || 'Refilling & Water').trim(),
          availability: String(payload.availability || '').trim(),
          notes: String(payload.notes || '').trim(),
          status: 'PENDING',
          createdAt: nowIso
        };
        nextDf.volunteers.unshift(savedRecord);
        notifyTargets.forEach((adm) => {
          const r = appendNotification(notifState, {
            userId: adm.id,
            eventType: 'DOG_FEEDER_VOLUNTEER',
            title: `🤝 New Feeder Volunteer: ${savedRecord.name}`,
            desc: `${savedRecord.role} • ${savedRecord.area}`,
            targetTab: 'dog-feeders'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        });
      } else if (action === 'report_refill' && payload.locationId) {
        nextDf.locations = nextDf.locations.map((loc) =>
          loc && loc.id === payload.locationId ? { ...loc, status: 'NEEDS_REFILL', lastReportedAt: nowIso } : loc
        );
        const locObj = nextDf.locations.find((l) => l.id === payload.locationId);
        notifyTargets.forEach((adm) => {
          const r = appendNotification(notifState, {
            userId: adm.id,
            eventType: 'DOG_FEEDER_REFILL',
            title: `🥣 Refill Needed: ${locObj?.areaName || locObj?.unitCode || 'Feeder'}`,
            desc: 'A visitor reported this feeder needs food/water refill.',
            targetTab: 'dog-feeders'
          });
          notifState = { ...notifState, notifications: r.nextNotifications };
        });
      } else {
        return sendJson(res, 400, { ok: false, error: 'Invalid submission action.' });
      }

      writeStore({ ...store, dogFeeders: nextDf, notifications: notifState.notifications });
      broadcastLeadEvent('dog_feeders_updated', { action });
      return sendJson(res, 200, { ok: true, record: savedRecord });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && reqPath === '/api/dog-feeders/manage') {
    try {
      const payload = await readJsonBody(req);
      const store = readStore();
      const df = store.dogFeeders || DEFAULT_STORE.dogFeeders;
      const viewerId = String(payload.viewerId || '').trim();
      const viewerRole = String(payload.viewerRole || '').toLowerCase();
      const managerIds = Array.isArray(df.settings?.managerIds) ? df.settings.managerIds : [];
      const isTopAdmin = ['super_admin', 'president', 'admin'].includes(viewerRole);
      const canManage = isTopAdmin || (Boolean(viewerId) && managerIds.includes(viewerId));
      if (!canManage) {
        return sendJson(res, 403, { ok: false, error: 'Access denied. Ask Chapter President to delegate Dog Feeders management.' });
      }

      const action = String(payload.action || '').trim();
      const nowIso = new Date().toISOString();
      const nextDf = {
        ...df,
        locations: [...(df.locations || [])],
        donors: [...(df.donors || [])],
        volunteers: [...(df.volunteers || [])],
        suggestedLocations: [...(df.suggestedLocations || [])],
        settings: { ...(df.settings || DEFAULT_STORE.dogFeeders.settings) }
      };

      if (action === 'save_location' && payload.location) {
        const l = payload.location;
        const id = l.id || `dfl-${Date.now()}`;
        const idx = nextDf.locations.findIndex((x) => x.id === id);
        const unitCode = (idx >= 0 && nextDf.locations[idx].unitCode) || l.unitCode || `DF-TPT-${String(nextDf.locations.length + 1).padStart(3, '0')}`;
        const rec = {
          ...(idx >= 0 ? nextDf.locations[idx] : {}),
          id,
          unitCode,
          areaName: String(l.areaName || 'Tirupati Location').trim(),
          landmark: String(l.landmark || '').trim(),
          lat: Number(l.lat) || 13.6288,
          lng: Number(l.lng) || 79.4192,
          unitType: String(l.unitType || 'FOOD_AND_WATER'),
          status: String(l.status || 'ACTIVE'),
          sponsorName: String(l.sponsorName || '').trim(),
          assignedVolunteer: String(l.assignedVolunteer || '').trim(),
          installedDate: String(l.installedDate || nowIso.slice(0, 10)),
          lastRefilledAt: String(l.lastRefilledAt || (idx >= 0 ? nextDf.locations[idx].lastRefilledAt : '') || nowIso.slice(0, 10)),
          photoUrl: String(l.photoUrl || '').trim(),
          notes: String(l.notes || '').trim(),
          updatedAt: nowIso
        };
        nextDf.locations = idx >= 0
          ? nextDf.locations.map((x, i) => (i === idx ? rec : x))
          : [rec, ...nextDf.locations];
      } else if (action === 'mark_refilled' && payload.locationId) {
        nextDf.locations = nextDf.locations.map((l) =>
          l.id === payload.locationId ? { ...l, status: 'ACTIVE', lastRefilledAt: nowIso.slice(0, 10), updatedAt: nowIso } : l
        );
      } else if (action === 'delete_location' && payload.locationId) {
        nextDf.locations = nextDf.locations.filter((l) => l.id !== payload.locationId);
      } else if (action === 'save_donor' && payload.donor) {
        const d = payload.donor;
        const id = d.id || `dfd-${Date.now()}`;
        const rec = {
          id,
          name: String(d.name || 'Donor').trim(),
          email: String(d.email || '').trim(),
          phone: String(d.phone || '').trim(),
          contributionType: String(d.contributionType || 'FEEDER').toUpperCase(),
          quantity: Number(d.quantity) || 1,
          amountINR: Number(d.amountINR) || 0,
          anonymous: Boolean(d.anonymous),
          utr: String(d.utr || '').trim(),
          receiptImage: String(d.receiptImage || '').trim(),
          message: String(d.message || '').trim(),
          status: String(d.status || 'APPROVED'),
          createdAt: d.createdAt || nowIso
        };
        nextDf.donors = [rec, ...nextDf.donors.filter((x) => x.id !== id)];
      } else if (action === 'donor_status' && payload.donorId) {
        nextDf.donors = nextDf.donors.map((d) =>
          d.id === payload.donorId ? { ...d, status: payload.status === 'APPROVED' ? 'APPROVED' : 'REJECTED' } : d
        );
      } else if (action === 'delete_donor' && payload.donorId) {
        nextDf.donors = nextDf.donors.filter((d) => d.id !== payload.donorId);
      } else if (action === 'approve_suggestion' && payload.suggestionId) {
        const sug = nextDf.suggestedLocations.find((s) => s.id === payload.suggestionId);
        if (sug) {
          const newLoc = {
            id: `dfl-${Date.now()}`,
            unitCode: `DF-TPT-${String(nextDf.locations.length + 1).padStart(3, '0')}`,
            areaName: sug.areaName,
            landmark: sug.landmark || '',
            lat: Number(sug.lat) || 13.6288,
            lng: Number(sug.lng) || 79.4192,
            unitType: 'FOOD_AND_WATER',
            status: payload.installStatus || 'PLANNED',
            sponsorName: '',
            assignedVolunteer: '',
            installedDate: nowIso.slice(0, 10),
            lastRefilledAt: '',
            photoUrl: sug.photoUrl || '',
            notes: `Suggested by ${sug.submitterName}${sug.dogCount ? ` • Est. ${sug.dogCount} dogs` : ''}. ${sug.notes || ''}`.trim(),
            updatedAt: nowIso
          };
          nextDf.locations.unshift(newLoc);
          nextDf.suggestedLocations = nextDf.suggestedLocations.map((s) =>
            s.id === payload.suggestionId ? { ...s, status: 'APPROVED' } : s
          );
        }
      } else if (action === 'delete_suggestion' && payload.suggestionId) {
        nextDf.suggestedLocations = nextDf.suggestedLocations.filter((s) => s.id !== payload.suggestionId);
      } else if (action === 'volunteer_status' && payload.volunteerId) {
        nextDf.volunteers = nextDf.volunteers.map((v) =>
          v.id === payload.volunteerId ? { ...v, status: payload.status === 'APPROVED' ? 'APPROVED' : 'REJECTED' } : v
        );
      } else if (action === 'delete_volunteer' && payload.volunteerId) {
        nextDf.volunteers = nextDf.volunteers.filter((v) => v.id !== payload.volunteerId);
      } else if (action === 'update_settings') {
        if (!isTopAdmin) {
          return sendJson(res, 403, { ok: false, error: 'Only President or Super Admin can delegate project permissions.' });
        }
        nextDf.settings = {
          ...nextDf.settings,
          managerIds: Array.isArray(payload.managerIds) ? payload.managerIds : nextDf.settings.managerIds,
          unitCostINR: Number(payload.unitCostINR) || nextDf.settings.unitCostINR || 1500,
          feedBagCostINR: Number(payload.feedBagCostINR) || nextDf.settings.feedBagCostINR || 800,
          contactPhone: String(payload.contactPhone || nextDf.settings.contactPhone || '7997991101')
        };
      } else {
        return sendJson(res, 400, { ok: false, error: 'Invalid manage action.' });
      }

      writeStore({ ...store, dogFeeders: nextDf });
      broadcastLeadEvent('dog_feeders_updated', { action });
      return sendJson(res, 200, {
        ok: true,
        canManage: true,
        isTopAdmin,
        locations: nextDf.locations,
        donors: nextDf.donors,
        volunteers: nextDf.volunteers,
        suggestedLocations: nextDf.suggestedLocations,
        settings: nextDf.settings
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // DP Frame Studio API (/api/dp-frames) — Public view/download, Super Admin ONLY management
  if (req.method === 'GET' && reqPath === '/api/dp-frames') {
    const store = readStore();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const viewerRole = String(urlObj.searchParams.get('viewerRole') || '').toLowerCase();
    const isSuper = viewerRole === 'super_admin';
    const raw = Array.isArray(store.dpFrames) ? store.dpFrames : [];
    const sorted = [...raw].sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
    const frames = isSuper ? sorted : sorted.filter((f) => f && f.active !== false);
    return sendJson(res, 200, { ok: true, frames });
  }

  if (req.method === 'POST' && reqPath === '/api/dp-frames') {
    try {
      const payload = await readJsonBody(req, 15 * 1024 * 1024);
      const store = readStore();
      const action = String(payload.action || 'save').trim();
      const existing = Array.isArray(store.dpFrames) ? [...store.dpFrames] : [];
      const nowIso = new Date().toISOString();

      // Lightweight public download counter
      if (action === 'track_download' && payload.frameId) {
        const nextFrames = existing.map((f) =>
          f && f.id === payload.frameId
            ? { ...f, downloadsCount: (Number(f.downloadsCount) || 0) + 1 }
            : f
        );
        writeStore({ ...store, dpFrames: nextFrames });
        return sendJson(res, 200, { ok: true });
      }

      // All management actions are strictly Super Admin only
      const viewerRole = String(payload.viewerRole || '').toLowerCase();
      if (viewerRole !== 'super_admin') {
        return sendJson(res, 403, { ok: false, error: 'Only Super Admin can upload, edit, reorder, or delete DP frames.' });
      }

      let nextFrames = existing;
      if (action === 'save' && payload.frame) {
        const incoming = payload.frame;
        const frameId = incoming.id || `frame-${Date.now()}`;
        const prevIdx = existing.findIndex((f) => f && f.id === frameId);
        const prev = prevIdx >= 0 ? existing[prevIdx] : null;
        if (!prev && !incoming.imageUrl) {
          return sendJson(res, 400, { ok: false, error: 'Frame PNG image is required.' });
        }
        const record = {
          ...(prev || {}),
          id: frameId,
          title: String(incoming.title || 'JCI DP Frame').trim(),
          campaignTag: String(incoming.campaignTag || 'Jaycee Pride').trim(),
          shape: incoming.shape === 'square' ? 'square' : 'circle',
          scope: String(incoming.scope || 'ALL_TIRUPATI_LOS').trim(),
          imageUrl: incoming.imageUrl || prev?.imageUrl || '',
          allowLoName: incoming.allowLoName !== false,
          allowUserText: incoming.allowUserText !== false,
          loNameTopPct: Number.isFinite(Number(incoming.loNameTopPct)) ? Number(incoming.loNameTopPct) : 17.5,
          infoBottomPct: Number.isFinite(Number(incoming.infoBottomPct)) ? Number(incoming.infoBottomPct) : 21.5,
          active: incoming.active !== false,
          sortOrder: prev ? (Number(prev.sortOrder) || 0) : (existing.length + 1) * 10,
          downloadsCount: Number(prev?.downloadsCount) || 0,
          updatedAt: nowIso,
          createdAt: prev?.createdAt || nowIso
        };
        nextFrames = prevIdx >= 0
          ? existing.map((f, i) => (i === prevIdx ? record : f))
          : [...existing, record];
      } else if (action === 'toggle_active' && payload.frameId) {
        nextFrames = existing.map((f) =>
          f && f.id === payload.frameId ? { ...f, active: f.active === false, updatedAt: nowIso } : f
        );
      } else if (action === 'reorder' && Array.isArray(payload.orderedIds)) {
        const orderMap = new Map(payload.orderedIds.map((id, i) => [id, (i + 1) * 10]));
        nextFrames = existing.map((f) =>
          f && orderMap.has(f.id) ? { ...f, sortOrder: orderMap.get(f.id) } : f
        );
      } else if (action === 'delete' && payload.frameId) {
        nextFrames = existing.filter((f) => f && f.id !== payload.frameId);
      } else {
        return sendJson(res, 400, { ok: false, error: 'Invalid DP frame action.' });
      }

      nextFrames.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
      writeStore({ ...store, dpFrames: nextFrames });
      broadcastLeadEvent('dp_frames_updated', { action });
      return sendJson(res, 200, { ok: true, frames: nextFrames });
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
      const store = readStore();
      const cfg = getSmtpConfig(store);
      if (!cfg.configured) {
        return sendJson(res, 503, {
          error: 'SMTP not configured on server. Configure SMTP in Admin -> Officers & Members (Email/SMTP Setup) or .env on VPS.'
        });
      }
      await sendViaNodemailer(payload, store);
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
