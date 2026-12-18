/**
 * Account Setup & Approval Email Invite Service
 * Connects to the VPS Node/SMTP mail endpoint (/api/send-invite) and provides
 * a safe setup URL fallback so admins can also share via Copy Link or WhatsApp.
 */

export function generateInviteToken() {
  const part1 = Math.random().toString(36).slice(2, 10);
  const part2 = Date.now().toString(36);
  return `jci-${part2}-${part1}`;
}

export function buildAccountSetupUrl(email, token) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://jcitirupatiinnovations.com';
  return `${origin}/#setup-account?email=${encodeURIComponent(email || '')}&token=${encodeURIComponent(token || '')}`;
}

export async function sendMemberSetupInviteEmail({
  toEmail,
  fullName,
  designation,
  membershipId,
  setupUrl,
  type = 'INVITE' // 'INVITE' | 'APPROVED'
}) {
  const endpoint = import.meta.env.VITE_MAIL_API_URL || '/api/send-invite';

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        toEmail,
        fullName,
        designation,
        membershipId,
        setupUrl,
        type,
        chapter: 'JCI Tirupati Innovations',
        zone: 'Zone XXVI (26)'
      })
    });

    if (response.ok) {
      const data = await response.json().catch(() => ({}));
      return {
        delivered: true,
        channel: 'smtp',
        setupUrl,
        message: data.message || `Setup email sent to ${toEmail} via VPS SMTP!`
      };
    }

    const errData = await response.json().catch(() => ({}));
    return {
      delivered: false,
      channel: 'fallback',
      setupUrl,
      message: errData.error
        ? `Email failed (${response.status}): ${errData.error}`
        : `SMTP endpoint returned ${response.status}. Use the generated Setup Link / WhatsApp button below.`
    };
  } catch (err) {
    return {
      delivered: false,
      channel: 'fallback',
      setupUrl,
      message: `Mail API unreachable in current environment. Copy or share the Setup Link below.`
    };
  }
}
