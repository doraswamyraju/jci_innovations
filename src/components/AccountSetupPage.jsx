import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Building2,
  User,
  Phone,
  ArrowLeft
} from 'lucide-react';
import { findMemberByEmail, upsertStoredMember, fetchMembersFromServer, isMemberSuspended } from '../utils/memberData';
import { DatabaseService } from '../services/databaseService';
import { signInWithGoogle } from '../config/firebase';

export default function AccountSetupPage({ email, token, onSetupComplete, onBackHome }) {
  const [invitedUser, setInvitedUser] = useState(() => findMemberByEmail(email));

  useEffect(() => {
    fetchMembersFromServer().then(() => {
      const fresh = findMemberByEmail(email);
      if (fresh) {
        setInvitedUser(fresh);
        setForm((prev) => ({
          ...prev,
          fullName: prev.fullName || fresh.fullName || '',
          phone: prev.phone || fresh.phone || '',
          businessName: prev.businessName || fresh.businessName || '',
          businessCategory: prev.businessCategory || fresh.businessCategory || 'Technology & Software'
        }));
      }
    });
  }, [email]);

  const [form, setForm] = useState({
    fullName: invitedUser?.fullName || '',
    phone: invitedUser?.phone || '',
    businessName: invitedUser?.businessName || '',
    businessCategory: invitedUser?.businessCategory || 'Technology & Software',
    password: '',
    confirmPassword: ''
  });
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleContinueWithGoogle = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      const result = await signInWithGoogle();
      const googleUser = result?.user;
      if (!googleUser?.email) {
        setErrorMsg('Google Sign-In did not return an email address.');
        return;
      }
      if (invitedUser?.email && googleUser.email.toLowerCase() !== invitedUser.email.toLowerCase()) {
        setErrorMsg(`Please select your invited Gmail account (${invitedUser.email}), or contact Admin to update your email.`);
        return;
      }
      const activatedUser = {
        ...invitedUser,
        avatar: invitedUser?.avatar && !invitedUser.avatar.includes('photo-1534528741775-53994a69daeb')
          ? invitedUser.avatar
          : (googleUser.avatar || invitedUser?.avatar),
        accountStatus: 'ACTIVE',
        googleLinked: true,
        inviteAcceptedAt: new Date().toISOString()
      };
      const nextList = upsertStoredMember(activatedUser);
      DatabaseService.saveUser(activatedUser, nextList);
      onSetupComplete(activatedUser);
    } catch (err) {
      setErrorMsg(err?.message || 'Google Sign-In was cancelled or failed. You can also set a password below.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const isSuspended = isMemberSuspended(invitedUser);
  const tokenMatches =
    invitedUser &&
    !isSuspended &&
    (!invitedUser.inviteToken || !token || invitedUser.inviteToken === token);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isMemberSuspended(invitedUser)) {
      setErrorMsg('This chapter account has been suspended. Please contact the Chapter President.');
      return;
    }

    if (!form.password || form.password.length < 6) {
      setErrorMsg('Please set a password with at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter carefully.');
      return;
    }

    const updatedUser = {
      ...invitedUser,
      fullName: form.fullName.trim() || invitedUser.fullName,
      phone: form.phone.trim() || invitedUser.phone,
      whatsapp: (form.phone || invitedUser.phone || '').replace(/[^0-9]/g, ''),
      businessName: form.businessName.trim() || invitedUser.businessName,
      businessCategory: form.businessCategory,
      password: form.password,
      accountStatus: 'ACTIVE',
      inviteAcceptedAt: new Date().toISOString()
    };

    const nextList = upsertStoredMember(updatedUser);
    DatabaseService.saveUser(updatedUser, nextList);
    onSetupComplete(updatedUser);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <section
        style={{
          background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 60%, #040a17 100%)',
          color: '#ffffff',
          padding: '150px 0 80px'
        }}
      >
        <div className="container" style={{ maxWidth: '620px' }}>
          <button
            onClick={onBackHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: '#e0f2fe',
              padding: '7px 14px',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: '700',
              marginBottom: '20px',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </button>

          <div
            style={{
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: '24px',
              padding: '32px',
              boxShadow: '0 24px 60px rgba(4, 10, 23, 0.45)',
              border: '1px solid #e2e8f0'
            }}
          >
            {isSuspended ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <AlertCircle size={40} color="#dc2626" style={{ marginBottom: '12px' }} />
                <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                  Account Suspended
                </h2>
                <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: '1.6', marginBottom: '20px' }}>
                  This chapter account (<strong>{email || invitedUser?.email}</strong>) has been suspended by Chapter Administration. Please contact the Chapter President for assistance.
                </p>
                <button onClick={onBackHome} className="btn btn-primary">
                  Return to Homepage
                </button>
              </div>
            ) : !invitedUser || !tokenMatches ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <AlertCircle size={40} color="#dc2626" style={{ marginBottom: '12px' }} />
                <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                  Invalid or Expired Account Setup Link
                </h2>
                <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: '1.6', marginBottom: '20px' }}>
                  We could not verify an active invite for <strong>{email || 'this email'}</strong>. Please ask your Chapter Admin / President to resend your setup email from Officers & Members.
                </p>
                <button onClick={onBackHome} className="btn btn-primary">
                  Return to Homepage
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                  <span
                    style={{
                      background: '#dcfce7',
                      color: '#065f46',
                      padding: '4px 12px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <ShieldCheck size={14} />
                    PRE-APPROVED CHAPTER INVITE • ZONE XXVI (26)
                  </span>
                </div>

                <h1 style={{ fontSize: '1.65rem', fontWeight: '900', color: '#0b1f44', marginBottom: '6px' }}>
                  Setup Your Jaycee Account
                </h1>
                <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '18px' }}>
                  Inducted as <strong>{invitedUser.designation}</strong> ({invitedUser.membershipId}). Activate in 1 click with Google or create a password below.
                </p>

                {/* Option 1: Continue with Google */}
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '14px', marginBottom: '18px', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                    Fastest Option • Recommended
                  </div>
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={handleContinueWithGoogle}
                    style={{
                      width: '100%',
                      background: '#ffffff',
                      border: '1.5px solid #cbd5e1',
                      color: '#0f172a',
                      padding: '11px 16px',
                      borderRadius: '10px',
                      fontSize: '0.9rem',
                      fontWeight: '700',
                      cursor: googleLoading ? 'wait' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px'
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>{googleLoading ? 'Connecting Google...' : `Continue with Google (${invitedUser.email})`}</span>
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', color: '#94a3b8', fontSize: '0.72rem', fontWeight: '700' }}>
                  <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                  <span>OR SET A PASSWORD</span>
                  <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
                </div>

                {errorMsg && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      fontSize: '0.82rem',
                      fontWeight: '600',
                      marginBottom: '16px'
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Full Name
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0 10px' }}>
                        <User size={15} color="#64748b" />
                        <input
                          type="text"
                          required
                          value={form.fullName}
                          onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                          style={{ width: '100%', padding: '10px 8px', border: 'none', background: 'transparent', outline: 'none', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Phone / WhatsApp
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0 10px' }}>
                        <Phone size={15} color="#64748b" />
                        <input
                          type="text"
                          required
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          style={{ width: '100%', padding: '10px 8px', border: 'none', background: 'transparent', outline: 'none', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Enterprise / Business Name
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0 10px' }}>
                      <Building2 size={15} color="#64748b" />
                      <input
                        type="text"
                        required
                        value={form.businessName}
                        onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                        style={{ width: '100%', padding: '10px 8px', border: 'none', background: 'transparent', outline: 'none', fontSize: '0.88rem' }}
                      />
                    </div>
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Create Password
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0 10px' }}>
                        <Lock size={15} color="#64748b" />
                        <input
                          type={showPass ? 'text' : 'password'}
                          required
                          placeholder="Min 6 characters"
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          style={{ width: '100%', padding: '10px 8px', border: 'none', background: 'transparent', outline: 'none', fontSize: '0.88rem' }}
                        />
                        <button type="button" onClick={() => setShowPass(!showPass)} style={{ color: '#64748b' }}>
                          {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Confirm Password
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '0 10px' }}>
                        <Lock size={15} color="#64748b" />
                        <input
                          type={showPass ? 'text' : 'password'}
                          required
                          placeholder="Re-enter password"
                          value={form.confirmPassword}
                          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                          style={{ width: '100%', padding: '10px 8px', border: 'none', background: 'transparent', outline: 'none', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-gold"
                    style={{ width: '100%', borderRadius: '12px', padding: '13px', marginTop: '6px' }}
                  >
                    <CheckCircle2 size={17} />
                    <span>Activate Account & Enter Member Portal</span>
                    <ArrowRight size={16} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
