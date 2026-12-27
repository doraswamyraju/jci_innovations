import React, { useEffect, useState } from 'react';
import { Mail, CheckCircle2, AlertCircle, Send, Save, Server } from 'lucide-react';
import { DatabaseService } from '../services/databaseService';

export default function SmtpSettingsCard({ defaultTestEmail = '', onToast }) {
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({
    host: 'smtp.hostinger.com',
    port: '465',
    user: '',
    pass: '',
    from: ''
  });
  const [testEmail, setTestEmail] = useState(defaultTestEmail || '');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const loadStatus = async () => {
    const res = await DatabaseService.getMailStatus();
    if (res?.ok && res.data) {
      setStatus(res.data);
      setForm((prev) => ({
        ...prev,
        host: res.data.host || prev.host || 'smtp.hostinger.com',
        port: String(res.data.port || 465),
        user: res.data.user || '',
        from: res.data.from || ''
      }));
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setTestResult(null);
    const res = await DatabaseService.saveMailConfig({
      host: form.host.trim(),
      port: Number(form.port) || 465,
      user: form.user.trim(),
      pass: form.pass,
      from: form.from.trim()
    });
    setSaving(false);
    if (res?.ok && res.data) {
      setStatus(res.data);
      setForm((prev) => ({ ...prev, pass: '' }));
      if (onToast) onToast('✓ SMTP mail configuration saved on VPS!');
    } else {
      setTestResult({ ok: false, message: res?.error || 'Could not save SMTP settings.' });
    }
  };

  const handleSendTest = async () => {
    const target = testEmail.trim();
    if (!target || !target.includes('@')) {
      setTestResult({ ok: false, message: 'Enter a valid recipient email address for the test.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    const res = await DatabaseService.sendTestMail(target);
    setTesting(false);
    if (res?.ok && res.data?.ok) {
      setTestResult({ ok: true, message: res.data.message || `Test email sent to ${target}!` });
      if (onToast) onToast(`✓ Test email delivered to ${target}`);
    } else {
      setTestResult({
        ok: false,
        message: res?.data?.error || res?.error || 'SMTP test failed. Check credentials, port (465 SSL / 587 TLS), and mailbox.'
      });
    }
  };

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        padding: '20px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#eff6ff', color: '#005696', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Mail size={19} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Email Delivery Engine (Hostinger / SMTP)
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: '1rem', fontWeight: '800', color: '#0b1f44' }}>
              SMTP Configuration &amp; Live Mail Diagnostics
            </h3>
          </div>
        </div>

        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: '999px',
            fontSize: '0.74rem',
            fontWeight: '800',
            background: status?.configured ? '#dcfce7' : '#fef2f2',
            color: status?.configured ? '#15803d' : '#b91c1c',
            border: status?.configured ? '1px solid #86efac' : '1px solid #fecaca'
          }}
        >
          {status?.configured ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          <span>
            {status?.configured
              ? `SMTP Configured (${status.host}:${status.port})`
              : 'SMTP Not Configured — Emails Cannot Send'}
          </span>
        </span>
      </div>

      {/* Quick Provider Presets */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: '700', color: '#64748b' }}>Quick Preset:</span>
        <button
          type="button"
          onClick={() => setForm((prev) => ({
            ...prev,
            host: 'smtp.hostinger.com',
            port: '465',
            user: prev.user.includes('gmail.com') ? 'connect@jcitirupatiinnovations.com' : prev.user,
            from: prev.from.includes('gmail.com') ? '"JCI Tirupati Innovations" <connect@jcitirupatiinnovations.com>' : prev.from
          }))}
          style={{
            padding: '5px 11px',
            borderRadius: '999px',
            fontSize: '0.72rem',
            fontWeight: '700',
            cursor: 'pointer',
            border: form.host.includes('hostinger') ? '1.5px solid #005696' : '1px solid #cbd5e1',
            background: form.host.includes('hostinger') ? '#eff6ff' : '#ffffff',
            color: form.host.includes('hostinger') ? '#005696' : '#475569'
          }}
        >
          Hostinger SMTP
        </button>
        <button
          type="button"
          onClick={() => setForm((prev) => ({
            ...prev,
            host: 'smtp.gmail.com',
            port: '465',
            from: prev.user && prev.user.includes('gmail.com')
              ? `"JCI Tirupati Innovations" <${prev.user}>`
              : prev.from
          }))}
          style={{
            padding: '5px 11px',
            borderRadius: '999px',
            fontSize: '0.72rem',
            fontWeight: '700',
            cursor: 'pointer',
            border: form.host.includes('gmail') ? '1.5px solid #dc2626' : '1px solid #cbd5e1',
            background: form.host.includes('gmail') ? '#fef2f2' : '#ffffff',
            color: form.host.includes('gmail') ? '#b91c1c' : '#475569'
          }}
        >
          Gmail (App Password)
        </button>
      </div>

      {/gmail\.com|googlemail\.com/i.test(form.host) && (
        <div style={{
          background: '#fffbeb',
          border: '1px solid #fde68a',
          borderRadius: '10px',
          padding: '10px 14px',
          fontSize: '0.76rem',
          color: '#92400e',
          lineHeight: '1.5'
        }}>
          <strong>Gmail App Password Setup:</strong> Enable <strong>2-Step Verification</strong> on your Google Account → open <strong>Google Account → Security → App passwords</strong> → create one for <em>"Mail"</em> and paste the <strong>16-character App Password</strong> below (spaces are stripped automatically). Set <em>SMTP Mailbox</em> and <em>From Header</em> to that exact Gmail address.
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '10px', alignItems: 'end' }}>
        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
            SMTP Host *
          </label>
          <input
            type="text"
            required
            value={form.host}
            onChange={(e) => setForm({ ...form, host: e.target.value })}
            placeholder="smtp.hostinger.com"
            style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
            Port (465 SSL / 587 TLS) *
          </label>
          <input
            type="number"
            required
            value={form.port}
            onChange={(e) => setForm({ ...form, port: e.target.value })}
            placeholder="465"
            style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
            SMTP Mailbox / Username *
          </label>
          <input
            type="email"
            required
            value={form.user}
            onChange={(e) => {
              const nextUser = e.target.value;
              const isGmail = /@(gmail|googlemail)\.com$/i.test(nextUser.trim());
              setForm((prev) => ({
                ...prev,
                user: nextUser,
                host: isGmail && /hostinger/i.test(prev.host) ? 'smtp.gmail.com' : prev.host,
                port: isGmail && /hostinger/i.test(prev.host) ? '465' : prev.port,
                from: isGmail && (!prev.from || !prev.from.includes('@'))
                  ? `"JCI Tirupati Innovations" <${nextUser.trim()}>`
                  : prev.from
              }));
            }}
            placeholder="connect@jcitirupatiinnovations.com"
            style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
            {/gmail\.com|googlemail\.com/i.test(form.host) ? 'Gmail App Password' : 'SMTP Password'} {status?.hasPassword ? '(Saved — leave blank to keep)' : '*'}
          </label>
          <input
            type="password"
            required={!status?.hasPassword}
            value={form.pass}
            onChange={(e) => setForm({ ...form, pass: e.target.value })}
            placeholder={
              status?.hasPassword
                ? '••••••••••••'
                : (/gmail\.com|googlemail\.com/i.test(form.host) ? '16-char Google App Password' : 'Mailbox password')
            }
            style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
          />
        </div>

        <div>
          <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
            From Header (must match mailbox)
          </label>
          <input
            type="text"
            value={form.from}
            onChange={(e) => setForm({ ...form, from: e.target.value })}
            placeholder='"JCI Tirupati Innovations" <connect@jcitirupatiinnovations.com>'
            style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          style={{
            background: '#0f172a',
            color: '#ffffff',
            border: 'none',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '0.78rem',
            fontWeight: '700',
            cursor: saving ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            height: '34px'
          }}
        >
          <Save size={14} />
          <span>{saving ? 'Saving...' : 'Save SMTP'}</span>
        </button>
      </form>

      {/* Live Test Bar */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '10px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap'
        }}
      >
        <Server size={15} color="#005696" />
        <span style={{ fontSize: '0.76rem', fontWeight: '700', color: '#334155' }}>Test Live Delivery:</span>
        <input
          type="email"
          value={testEmail}
          onChange={(e) => setTestEmail(e.target.value)}
          placeholder="your-email@gmail.com"
          style={{ flex: 1, minWidth: '200px', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', fontSize: '0.8rem', background: '#ffffff' }}
        />
        <button
          type="button"
          disabled={testing}
          onClick={handleSendTest}
          style={{
            background: '#005696',
            color: '#ffffff',
            border: 'none',
            padding: '7px 14px',
            borderRadius: '8px',
            fontSize: '0.78rem',
            fontWeight: '700',
            cursor: testing ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Send size={13} />
          <span>{testing ? 'Sending...' : 'Send Test Email'}</span>
        </button>
      </div>

      {testResult && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.78rem',
            fontWeight: '700',
            background: testResult.ok ? '#ecfdf5' : '#fef2f2',
            color: testResult.ok ? '#065f46' : '#991b1b',
            border: testResult.ok ? '1px solid #a7f3d0' : '1px solid #fecaca'
          }}
        >
          {testResult.ok ? '✓ ' : '⚠ '}
          {testResult.message}
        </div>
      )}
    </div>
  );
}
