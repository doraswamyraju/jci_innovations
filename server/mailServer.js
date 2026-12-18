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

const DEFAULT_STORE = {
  siteSettings: null,
  users: null,
  deletedUserKeys: [],
  memberTypes: null,
  connectFeed: [],
  leads: [],
  notifications: [],
  deviceTokens: {}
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
      connectFeed: Array.isArray(parsed.connectFeed) ? parsed.connectFeed : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      deviceTokens:
        parsed.deviceTokens && typeof parsed.deviceTokens === 'object' ? parsed.deviceTokens : {}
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

async function sendLeadAlertEmail({ toEmail, recipientName, lead }) {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !toEmail) return;
  try {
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
      from: SMTP_FROM,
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
        const existingRec = idx >= 0 ? existingList[idx] : null;
        const mergedRecord = existingRec ? { ...existingRec, ...incoming } : { ...incoming };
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

        writeStore({ ...store, users: nextUsers, deletedUserKeys: nextDeleted, notifications: nextNotifications });
        broadcastLeadEvent('member_updated', {
          action: 'upsert',
          memberId: mergedRecord.id,
          fullName: mergedRecord.fullName || '',
          approvalStatus: mergedRecord.approvalStatus || 'APPROVED',
          status: mergedRecord.status || 'Active'
        });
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
    const allLeads = Array.isArray(store.leads) ? store.leads : [];
    const leads = userId
      ? allLeads.filter((l) => l.assignedToId === userId || l.referredByUserId === userId)
      : allLeads;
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
            lead: incoming
          });
        }
        admins.forEach((adm) => {
          const admEmail = String(adm.email || '').trim().toLowerCase();
          if (admEmail && !sentEmails.has(admEmail)) {
            sentEmails.add(admEmail);
            sendLeadAlertEmail({
              toEmail: adm.email,
              recipientName: `${adm.fullName} (Chapter Admin Alert for ${incoming.assignedToName || 'Member'})`,
              lead: incoming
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
