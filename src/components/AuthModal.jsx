import React, { useState, useEffect } from 'react';
import { 
  X, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  UserCheck, 
  Award, 
  Briefcase, 
  Building2, 
  Phone,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import JciLogo from './JciLogo';
import MemberOnboardingModal from './MemberOnboardingModal';
import LoPresidentSignupModal from './LoPresidentSignupModal';
import { getStoredChapters } from '../utils/chapters';
import { signInWithGoogle } from '../config/firebase';
import { saveStoredData } from '../utils/storage';
import { DatabaseService } from '../services/databaseService';
import { findMemberByEmail, getAllMembersRaw, upsertStoredMember, fetchMembersFromServer, isMemberSuspended } from '../utils/memberData';
import { apiPost } from '../services/vpsApi';

export default function AuthModal({ siteSettings, initialMode = 'login', onClose, onLoginSuccess }) {
  const [authMode, setAuthMode] = useState(initialMode === 'signup' ? 'signup' : 'login'); // 'login' | 'signup'

  useEffect(() => {
    setAuthMode(initialMode === 'signup' ? 'signup' : 'login');
    setErrorMsg('');
  }, [initialMode]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [pendingSubmittedUser, setPendingSubmittedUser] = useState(null);
  const [onboardingUser, setOnboardingUser] = useState(null);
  const [showLoPresidentSignup, setShowLoPresidentSignup] = useState(false);

  // Sign up fields
  const [signupForm, setSignupForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    chapter: 'JCI Tirupati Innovations',
    role: 'member',
    businessName: '',
    businessCategory: 'Technology & Software'
  });

  // Handle standard Email & Password Login (server-verified first so Super Admin password is never exposed)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    const serverAuth = await apiPost('/api/auth/login', { email: trimmedEmail, password });
    let foundUser = serverAuth?.ok && serverAuth?.data?.user ? serverAuth.data.user : null;

    if (!foundUser) {
      await fetchMembersFromServer();
      const liveUsers = getAllMembersRaw();
      foundUser = liveUsers.find(
        u => u.email?.toLowerCase() === trimmedEmail && u.password && u.password === password
      );
    }

    if (foundUser) {
      if (isMemberSuspended(foundUser)) {
        setErrorMsg('This chapter account has been suspended. Please contact the Chapter President.');
        return;
      }
      if (foundUser.role === 'president' && foundUser.approvalStatus === 'PENDING_APPROVAL') {
        setErrorMsg(`Your LO President request for ${foundUser.chapter || 'your LO'} is awaiting Super Admin verification. You will be able to sign in once approved.`);
        return;
      }
      onLoginSuccess(foundUser);
    } else {
      setErrorMsg(
        serverAuth?.data?.error ||
        serverAuth?.error ||
        'Invalid email or password. If you received an Admin invite email, please complete your account setup link first.'
      );
    }
  };

  // Google OAuth 2.0 Handler with First-Time Signup Queuing & Approval Gate
  const handleGoogleOAuth = async () => {
    setIsGoogleLoading(true);
    setErrorMsg('');

    try {
      const response = await signInWithGoogle();
      await fetchMembersFromServer();
      setIsGoogleLoading(false);
      const googleUser = response.user;
      const existingMatch = findMemberByEmail(googleUser.email);

      if (existingMatch) {
        if (isMemberSuspended(existingMatch)) {
          setErrorMsg('This chapter account has been suspended. Please contact the Chapter President.');
          return;
        }
        const needsSync =
          existingMatch.accountStatus !== 'ACTIVE' ||
          (googleUser.avatar && existingMatch.avatar !== googleUser.avatar);
        const userToSave = {
          ...existingMatch,
          avatar: googleUser.avatar || existingMatch.avatar,
          accountStatus: 'ACTIVE',
          approvalStatus: existingMatch.approvalStatus || 'APPROVED'
        };
        const updatedUsers = upsertStoredMember(userToSave, { skipServerSync: !needsSync });
        saveStoredData('jci_auth_user', userToSave);
        if (needsSync) {
          DatabaseService.saveUser(userToSave, updatedUsers);
        }
        onLoginSuccess(userToSave);
        return;
      }

      // First-time Google signup: launch the 4-step JCI Membership + Payment QR + Password + Business + Products wizard
      setOnboardingUser({
        ...googleUser,
        source: 'Google Multi-Step Onboarding'
      });
    } catch (err) {
      setIsGoogleLoading(false);
      console.error(err);
      if (err.code === 'auth/unauthorized-domain') {
        setErrorMsg('Domain not authorized in Firebase! Please add "jcitirupatiinnovations.com" to Firebase Console -> Authentication -> Settings -> Authorized Domains.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google login popup was closed. Please try again.');
      } else {
        setErrorMsg(err.message || 'Failed to authenticate with Google OAuth. Check Firebase configuration.');
      }
    }
  };

  // Start Email Multi-Step Signup Wizard
  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!signupForm.fullName.trim() || !signupForm.email.trim()) {
      setErrorMsg('Please enter your Full Name and Email to begin onboarding.');
      return;
    }

    await fetchMembersFromServer();
    const existingMatch = findMemberByEmail(signupForm.email);
    if (existingMatch) {
      setErrorMsg('An account with this email already exists in the chapter directory. Please switch to the Sign In tab.');
      return;
    }

    setOnboardingUser({
      id: `user-${Date.now()}`,
      fullName: signupForm.fullName.trim(),
      email: signupForm.email.trim(),
      phone: signupForm.phone.trim(),
      businessName: signupForm.businessName.trim(),
      businessCategory: signupForm.businessCategory,
      chapter: signupForm.chapter,
      source: 'Multi-Step Self-Signup'
    });
  };

  if (showLoPresidentSignup) {
    return (
      <LoPresidentSignupModal
        chapters={getStoredChapters()}
        onClose={onClose}
        onGoToLogin={(registeredEmail) => {
          setEmail(registeredEmail || '');
          setShowLoPresidentSignup(false);
          setAuthMode('login');
        }}
      />
    );
  }

  if (onboardingUser) {
    return (
      <MemberOnboardingModal
        initialUser={onboardingUser}
        siteSettings={siteSettings}
        onClose={onClose}
        onCompleteSignup={() => {}}
        onGoToEmailLogin={(registeredEmail) => {
          setEmail(registeredEmail || '');
          setOnboardingUser(null);
          setAuthMode('login');
        }}
      />
    );
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1300,
      background: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '480px',
        maxHeight: '92vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid #e2e8f0'
      }}>
        {/* Top Header */}
        <div style={{
          padding: '24px 28px 16px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f1f5f9'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <JciLogo height={44} />
            <div>
              <h2 style={{ fontSize: '1.14rem', fontWeight: '800', color: '#005696', margin: 0, lineHeight: 1.2 }}>
                JCI Tirupati Innovations
              </h2>
              <span style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: '500' }}>
                Secure Member Authentication & RBAC
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#64748b',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Toggle: Sign In vs Sign Up */}
        {!pendingSubmittedUser && (
          <div style={{
            display: 'flex',
            padding: '4px',
            margin: '16px 28px 0',
            background: '#f1f5f9',
            borderRadius: '12px'
          }}>
            <button
              onClick={() => { setAuthMode('login'); setErrorMsg(''); }}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                background: authMode === 'login' ? '#ffffff' : 'transparent',
                color: authMode === 'login' ? '#005696' : '#64748b',
                fontWeight: authMode === 'login' ? '700' : '600',
                fontSize: '0.84rem',
                cursor: 'pointer',
                boxShadow: authMode === 'login' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
              }}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode('signup'); setErrorMsg(''); }}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                background: authMode === 'signup' ? '#ffffff' : 'transparent',
                color: authMode === 'signup' ? '#005696' : '#64748b',
                fontWeight: authMode === 'signup' ? '700' : '600',
                fontSize: '0.84rem',
                cursor: 'pointer',
                boxShadow: authMode === 'signup' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
              }}
            >
              Create Jaycee Account
            </button>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div style={{
          padding: '20px 28px 28px',
          overflowY: 'auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}>
          {pendingSubmittedUser ? (
            <div style={{ textAlign: 'center', padding: '12px 4px' }}>
              <div style={{
                width: '62px',
                height: '62px',
                borderRadius: '50%',
                background: '#dcfce7',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px'
              }}>
                <CheckCircle2 size={34} />
              </div>
              <h3 style={{ fontSize: '1.18rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                Registration Sent for Admin Acceptance
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#475569', lineHeight: '1.6', marginBottom: '16px' }}>
                Thank you, <strong>{pendingSubmittedUser.fullName}</strong>! Your account ({pendingSubmittedUser.email}) has been queued for JCI Tirupati Innovations Chapter Admin &amp; Super Admin approval. Your public profile will go live as soon as your application is approved.
              </p>
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '12px',
                padding: '12px 14px',
                fontSize: '0.78rem',
                color: '#92400e',
                marginBottom: '18px',
                textAlign: 'left'
              }}>
                <strong>Want to prepare your profile in advance?</strong> Once submitted, you can sign in anytime on the <strong>Sign In</strong> tab to add products/services—your public page remains private until approved.
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(pendingSubmittedUser.email || '');
                    setPendingSubmittedUser(null);
                    setAuthMode('login');
                  }}
                  style={{
                    flex: 1,
                    background: '#005696',
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Go to Sign In
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '10px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
          {/* Error Message banner */}
          {errorMsg && (
            <div style={{
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#b91c1c',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Continue with Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleOAuth}
            disabled={isGoogleLoading}
            style={{
              width: '100%',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '12px',
              padding: '11px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              fontSize: '0.88rem',
              fontWeight: '700',
              color: '#1e293b',
              cursor: isGoogleLoading ? 'default' : 'pointer',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              transition: 'background 0.2s'
            }}
          >
            {/* Multi-color Google SVG Logo */}
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>{isGoogleLoading ? 'Connecting to Google OAuth 2.0...' : 'Continue with Google'}</span>
          </button>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '4px 0' }}>
            <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700' }}>
              {authMode === 'signup' ? 'OR CREATE ACCOUNT WITH EMAIL' : 'OR SIGN IN WITH EMAIL'}
            </span>
            <div style={{ flex: 1, height: '1px', background: '#e2e8f0' }} />
          </div>

          {/* LOGIN FORM */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '6px' }}>
                  Registered Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                  <input
                    type="email"
                    required
                    placeholder="name@innovations.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px 10px 38px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      fontSize: '0.86rem',
                      outline: 'none',
                      color: '#0f172a'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 38px 10px 38px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '10px',
                      fontSize: '0.86rem',
                      outline: 'none',
                      color: '#0f172a'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '10px',
                      background: 'none',
                      border: 'none',
                      color: '#94a3b8',
                      cursor: 'pointer'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                style={{
                  background: 'linear-gradient(135deg, #005696, #0284c7)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '11px',
                  borderRadius: '10px',
                  fontSize: '0.88rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(0, 86, 150, 0.25)',
                  marginTop: '4px'
                }}
              >
                <span>Sign In to Jaycee Portal</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          {/* SIGN UP FORM */}
          {authMode === 'signup' && (
            <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Full Name (Jaycee)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. K. Naresh Kumar"
                  value={signupForm.fullName}
                  onChange={(e) => setSignupForm({ ...signupForm, fullName: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="name@domain.com"
                    value={signupForm.email}
                    onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Phone / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="+91 98490 12345"
                    value={signupForm.phone}
                    onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{
                background: '#eff6ff',
                border: '1px solid #bae6fd',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '0.76rem',
                color: '#0369a1',
                lineHeight: '1.45'
              }}>
                Next steps: <strong>JCI Details &amp; Payment QR Receipt</strong> → <strong>Setup Password</strong> → <strong>Business Details</strong> → <strong>Products &amp; Services</strong>.
              </div>

              <button
                type="submit"
                style={{
                  background: '#005696',
                  color: '#ffffff',
                  border: 'none',
                  padding: '11px',
                  borderRadius: '10px',
                  fontSize: '0.88rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  marginTop: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>Start 4-Step JCI Membership Onboarding</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          {/* Other Tirupati LO President Signup CTA */}
          <div
            style={{
              marginTop: '4px',
              padding: '11px 14px',
              background: '#f8fafc',
              border: '1px dashed #94a3b8',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.35 }}>
              <strong>Other Tirupati LO President?</strong>
              <div style={{ color: '#64748b', fontSize: '0.71rem' }}>
                Launch your own isolated LO workspace.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLoPresidentSignup(true)}
              style={{
                background: '#0b1f44',
                color: '#fbbf24',
                border: 'none',
                borderRadius: '8px',
                padding: '7px 12px',
                fontSize: '0.74rem',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap'
              }}
            >
              <Building2 size={13} />
              <span>Register Your LO</span>
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
