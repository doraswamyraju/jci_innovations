import React, { useState, useEffect } from 'react';
import {
  X,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  UserCheck,
  Lock,
  Building2,
  Package,
  QrCode,
  Upload,
  Eye,
  EyeOff,
  PlusCircle,
  Trash2,
  AlertCircle,
  Sparkles,
  LogIn,
  Heart,
  ShieldCheck
} from 'lucide-react';
import JciLogo from './JciLogo';
import { BUSINESS_CATEGORIES } from '../data/mockData';
import { getSiteSettings, fetchSiteSettingsFromCloud, readAndCompressImageFile } from '../utils/siteSettings';
import { slugifyProductName, upsertStoredMember, syncMemberUpsertToServer, normalizeSocialLinks } from '../utils/memberData';
import { MEMBER_SOCIAL_PLATFORMS } from './SocialLinksRow';

const STEPS = [
  { id: 1, title: 'JCI Details & Payment', short: 'Membership', icon: UserCheck },
  { id: 2, title: 'Setup Password', short: 'Password', icon: Lock },
  { id: 3, title: 'Business Profile', short: 'Business', icon: Building2 },
  { id: 4, title: 'Products & Services', short: 'Offerings', icon: Package }
];

const EMPTY_OFFERING_DRAFT = {
  name: '',
  category: '',
  displayMode: 'PRICE',
  price: '',
  featured: true,
  desc: '',
  highlightsText: ''
};

export default function MemberOnboardingModal({
  initialUser,
  siteSettings: propSiteSettings,
  onClose,
  onCompleteSignup,
  onGoToEmailLogin
}) {
  const [liveSiteSettings, setLiveSiteSettings] = useState(() => propSiteSettings || getSiteSettings());

  useEffect(() => {
    let mounted = true;
    if (propSiteSettings) {
      setLiveSiteSettings(propSiteSettings);
    }
    fetchSiteSettingsFromCloud().then((cloudSettings) => {
      if (mounted && cloudSettings) {
        setLiveSiteSettings(cloudSettings);
      }
    });
    return () => {
      mounted = false;
    };
  }, [propSiteSettings]);

  const paymentConfig = liveSiteSettings?.membershipPaymentQR || {};

  const fallbackUpiUri = `upi://pay?pa=${encodeURIComponent(paymentConfig.upiId || 'jcitirupatiinnovations@sbi')}&pn=${encodeURIComponent(paymentConfig.payeeName || 'JCI Tirupati Innovations')}&tn=${encodeURIComponent('JCI Membership Fee')}`;
  const chapterQrSrc =
    paymentConfig.qrImageDataUrl ||
    `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(fallbackUpiUri)}&color=0b1f44&bgcolor=ffffff&qzone=1`;

  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSpouseCompressing, setIsSpouseCompressing] = useState(false);
  const [isAadhaarCompressing, setIsAadhaarCompressing] = useState(false);
  const [isJciIdCompressing, setIsJciIdCompressing] = useState(false);
  const [isLogoCompressing, setIsLogoCompressing] = useState(false);
  const [isBannerCompressing, setIsBannerCompressing] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMember, setSubmittedMember] = useState(null);

  const [form, setForm] = useState({
    fullName: initialUser?.fullName || '',
    email: initialUser?.email || '',
    phone: initialUser?.phone || '',
    bloodGroup: initialUser?.bloodGroup || 'O+ve',
    birthday: initialUser?.birthday || '',
    maritalStatus: 'UNMARRIED', // 'UNMARRIED' | 'MARRIED'
    anniversary: '',
    spouseName: '',
    spouseAvatar: '',
    spouseFileName: '',
    affiliationType: 'HOST_LO', // 'HOST_LO' | 'OTHER_LO'
    isPartnerLoLeader: false,
    homeChapterSelect: 'JCI Tirupati',
    homeChapterCustom: '',
    homeZone: 'Zone XXVI (26)',
    jciPositionHeld: 'Active Jaycee Member',
    jciIdProofImage: '',
    jciIdProofFileName: '',
    chapter: 'JCI Tirupati Innovations',
    existingMembershipId: '',
    bio: '',
    aadhaarImage: '',
    aadhaarFileName: '',
    aadhaarNumber: '',
    paymentReceiptImage: '',
    paymentReceiptFileName: '',
    paymentUTR: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    password: '',
    confirmPassword: '',
    businessName: initialUser?.businessName || '',
    businessCategory: initialUser?.businessCategory || 'Technology & Software',
    businessTagline: '',
    businessAddress: '',
    businessPhone: initialUser?.phone || '',
    website: '',
    memberDiscount: '',
    businessLogo: '',
    businessLogoFileName: '',
    businessBanner: '',
    businessBannerFileName: '',
    socialLinks: {
      instagram: '',
      facebook: '',
      linkedin: '',
      youtube: '',
      x: ''
    }
  });

  const [offerings, setOfferings] = useState([]);
  const [offeringDraft, setOfferingDraft] = useState({
    ...EMPTY_OFFERING_DRAFT,
    category: initialUser?.businessCategory || 'Technology & Software'
  });

  const handleSpousePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsSpouseCompressing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 600);
      setForm((prev) => ({
        ...prev,
        spouseAvatar: dataUrl,
        spouseFileName: file.name
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process spouse photo.');
    } finally {
      setIsSpouseCompressing(false);
    }
  };

  const handleAadhaarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsAadhaarCompressing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 960);
      setForm((prev) => ({
        ...prev,
        aadhaarImage: dataUrl,
        aadhaarFileName: file.name
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process Aadhaar copy image.');
    } finally {
      setIsAadhaarCompressing(false);
    }
  };

  const handleJciIdProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsJciIdCompressing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 900);
      setForm((prev) => ({
        ...prev,
        jciIdProofImage: dataUrl,
        jciIdProofFileName: file.name
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process JCI ID card image.');
    } finally {
      setIsJciIdCompressing(false);
    }
  };

  const handleBusinessLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsLogoCompressing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 480, true);
      setForm((prev) => ({
        ...prev,
        businessLogo: dataUrl,
        businessLogoFileName: file.name
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process business logo.');
    } finally {
      setIsLogoCompressing(false);
    }
  };

  const handleBusinessBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsBannerCompressing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 1100);
      setForm((prev) => ({
        ...prev,
        businessBanner: dataUrl,
        businessBannerFileName: file.name
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process business banner image.');
    } finally {
      setIsBannerCompressing(false);
    }
  };

  const handleReceiptUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setIsCompressing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 960);
      setForm((prev) => ({
        ...prev,
        paymentReceiptImage: dataUrl,
        paymentReceiptFileName: file.name
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process uploaded payment image.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleAddOffering = () => {
    setErrorMsg('');
    if (!offeringDraft.name.trim()) {
      setErrorMsg('Please enter the product or service name before adding.');
      return;
    }
    if (offeringDraft.displayMode === 'PRICE' && !offeringDraft.price.trim()) {
      setErrorMsg('Please enter the price or switch to "Enquiry Button Only".');
      return;
    }

    const highlights = (offeringDraft.highlightsText || '')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const newItem = {
      name: offeringDraft.name.trim(),
      slug: slugifyProductName(offeringDraft.name, offerings.length),
      category: offeringDraft.category?.trim() || form.businessCategory || 'Offerings',
      displayMode: offeringDraft.displayMode === 'ENQUIRY' ? 'ENQUIRY' : 'PRICE',
      price: offeringDraft.displayMode === 'ENQUIRY' ? '' : offeringDraft.price.trim(),
      featured: offeringDraft.featured !== false,
      image: '',
      desc: offeringDraft.desc.trim(),
      highlights
    };

    setOfferings((prev) => [...prev, newItem]);
    setOfferingDraft({
      ...EMPTY_OFFERING_DRAFT,
      category: form.businessCategory || ''
    });
  };

  const handleNextStep = () => {
    setErrorMsg('');
    if (step === 1) {
      if (!form.fullName.trim() || !form.email.trim() || !form.phone.trim()) {
        setErrorMsg('Please fill your Full Name, Email, and WhatsApp / Phone Number.');
        return;
      }
      if (!form.aadhaarImage) {
        setErrorMsg('Please upload a clear copy (photo/scan) of your Aadhaar Card for JCI KYC verification.');
        return;
      }
      if (form.affiliationType === 'OTHER_LO') {
        const resolvedHomeChapter =
          form.homeChapterSelect === 'Other' ? form.homeChapterCustom.trim() : form.homeChapterSelect;
        if (!resolvedHomeChapter) {
          setErrorMsg('Please enter your Home JCI Local Organization (LO) name.');
          return;
        }
        if (!form.existingMembershipId.trim()) {
          setErrorMsg('Please enter your existing JCI Membership ID for Other-LO verification.');
          return;
        }
      } else if (!form.paymentReceiptImage && !form.paymentUTR.trim()) {
        setErrorMsg('Please upload your Membership Payment receipt/screenshot or enter your UPI/UTR transaction reference.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!form.password || form.password.length < 6) {
        setErrorMsg('Please choose a password of at least 6 characters so you can sign in with Email.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setErrorMsg('Password and Confirm Password do not match.');
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!form.businessName.trim()) {
        setErrorMsg('Please enter your Business / Enterprise / Profession name.');
        return;
      }
      if (!offeringDraft.category) {
        setOfferingDraft((prev) => ({ ...prev, category: form.businessCategory }));
      }
      setStep(4);
    }
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (isSubmitting) return;
    setIsSubmitting(true);

    let finalOfferings = [...offerings];
    // Auto-include any filled-in draft offering if user didn't click "+ Add Offering"
    if (offeringDraft.name.trim()) {
      const highlights = (offeringDraft.highlightsText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      finalOfferings.push({
        name: offeringDraft.name.trim(),
        slug: slugifyProductName(offeringDraft.name, finalOfferings.length),
        category: offeringDraft.category?.trim() || form.businessCategory || 'Offerings',
        displayMode: offeringDraft.displayMode === 'ENQUIRY' ? 'ENQUIRY' : 'PRICE',
        price: offeringDraft.displayMode === 'ENQUIRY' ? '' : offeringDraft.price.trim(),
        featured: offeringDraft.featured !== false,
        image: '',
        desc: offeringDraft.desc.trim(),
        highlights
      });
    }

    const formattedName = form.fullName.trim().startsWith('Jc. ')
      ? form.fullName.trim()
      : `Jc. ${form.fullName.trim()}`;

    const cleanPhone = form.phone.trim();
    const waNumber = (form.businessPhone || cleanPhone).replace(/[^0-9]/g, '');

    const isOtherLo = form.affiliationType === 'OTHER_LO';
    const isOtherLoLeader =
      isOtherLo &&
      (Boolean(form.isPartnerLoLeader) || /president|secretary/i.test(form.jciPositionHeld || ''));
    const resolvedHomeChapter = isOtherLo
      ? (form.homeChapterSelect === 'Other' ? form.homeChapterCustom.trim() : form.homeChapterSelect) || 'Partner JCI LO'
      : 'JCI Tirupati Innovations';

    const savedMember = {
      id: initialUser?.id || `user-${Date.now()}`,
      role: isOtherLoLeader ? 'partner_leader' : 'member',
      memberTypeId: isOtherLoLeader ? 'type-partner-leader' : 'type-member',
      memberTypeName: isOtherLoLeader
        ? 'Tirupati Partner LO Leaders'
        : isOtherLo
        ? 'Partner LO Jaycees'
        : 'General Members',
      memberTypeSection: isOtherLo ? 'PARTNER_LO' : 'MEMBERS',
      roleTitle: isOtherLoLeader
        ? `Partner LO Leader • ${resolvedHomeChapter}`
        : isOtherLo
        ? `Partner LO Jaycee • ${resolvedHomeChapter}`
        : 'Member - Entrepreneur',
      fullName: formattedName,
      membershipId:
        form.existingMembershipId.trim() ||
        `JCI-TI-PEND-${Math.floor(1000 + Math.random() * 9000)}`,
      designation: isOtherLo
        ? (form.jciPositionHeld.trim() || (isOtherLoLeader ? 'LO President / Secretary' : 'Visiting / Partner LO Jaycee'))
        : 'Active Member / Entrepreneur',
      affiliationType: form.affiliationType,
      homeChapter: resolvedHomeChapter,
      homeZone: isOtherLo ? (form.homeZone.trim() || 'Zone XXVI (26)') : 'Zone XXVI (26)',
      chapter: resolvedHomeChapter,
      phone: cleanPhone,
      email: form.email.trim(),
      password: form.password,
      whatsapp: waNumber,
      avatar:
        initialUser?.avatar ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      bloodGroup: form.bloodGroup || 'O+ve',
      birthday: form.birthday.trim(),
      maritalStatus: form.maritalStatus,
      anniversary: form.maritalStatus === 'MARRIED' ? form.anniversary.trim() : '',
      spouseName: form.maritalStatus === 'MARRIED' && form.anniversary ? form.spouseName.trim() : '',
      spouseAvatar: form.maritalStatus === 'MARRIED' && form.anniversary ? form.spouseAvatar : '',
      businessName: form.businessName.trim(),
      businessCategory: form.businessCategory,
      businessTagline: form.businessTagline.trim(),
      businessAddress: form.businessAddress.trim() || 'Tirupati, AP, India',
      website: form.website.trim(),
      memberDiscount: form.memberDiscount.trim(),
      businessLogo: form.businessLogo || '',
      businessBanner: form.businessBanner || '',
      socialLinks: normalizeSocialLinks(form.socialLinks),
      tenantEnabled: false,
      cardTheme: 'royal-blue',
      approvalStatus: 'PENDING_APPROVAL',
      accountStatus: 'ACTIVE',
      source: isOtherLo
        ? `Other LO Jaycee (${resolvedHomeChapter})`
        : (initialUser?.source || 'Google Multi-Step Onboarding'),
      aadhaarProof: {
        image: form.aadhaarImage,
        fileName: form.aadhaarFileName,
        aadhaarNumber: form.aadhaarNumber.trim(),
        uploadedAt: new Date().toISOString()
      },
      jciIdProof: isOtherLo && form.jciIdProofImage
        ? {
            image: form.jciIdProofImage,
            fileName: form.jciIdProofFileName,
            uploadedAt: new Date().toISOString()
          }
        : null,
      paymentProof: isOtherLo
        ? null
        : {
            receiptImage: form.paymentReceiptImage,
            fileName: form.paymentReceiptFileName,
            utr: form.paymentUTR.trim(),
            paidDate: form.paymentDate,
            feeAmount: paymentConfig.feeAmountINR || '₹ 5,000'
          },
      jciJourney: {
        memberSince: '2026',
        bio:
          form.bio.trim() ||
          (isOtherLo
            ? `${formattedName} is an active JCI member of ${resolvedHomeChapter} connecting across the JCI Tirupati Innovations B2B Portal.`
            : `${formattedName} is an active member and entrepreneur of JCI Tirupati Innovations.`),
        milestones: [
          {
            year: '2026',
            role: isOtherLo
              ? `Partner LO Jaycee • ${resolvedHomeChapter}`
              : 'Applicant • Membership Onboarding Completed',
            highlight: isOtherLo
              ? `Connected via ${resolvedHomeChapter} (${form.homeZone || 'Zone XXVI'})`
              : 'Joined JCI Tirupati Innovations via verified onboarding'
          }
        ],
        awards: [isOtherLo ? `${resolvedHomeChapter} Member` : 'JCI Tirupati Innovations Member']
      },
      products: finalOfferings
    };

    try {
      upsertStoredMember(savedMember, { skipServerSync: true });
      const syncRes = await syncMemberUpsertToServer(savedMember);
      if (!syncRes?.ok) {
        setErrorMsg(syncRes?.error || 'Could not reach server to sync your signup. Your draft was saved locally—please retry submitting.');
        setIsSubmitting(false);
        return;
      }
      setSubmittedMember(savedMember);
      if (onCompleteSignup) onCompleteSignup(savedMember);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to submit application right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1350,
        background: 'rgba(6, 18, 44, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '760px',
          maxHeight: '94vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 28px 60px rgba(4, 10, 23, 0.35)',
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Top Modal Header */}
        <div
          style={{
            padding: '20px 26px',
            background: 'linear-gradient(135deg, #06122c 0%, #0b1f44 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: '#ffffff', padding: '5px 8px', borderRadius: '10px', display: 'flex', alignItems: 'center' }}>
              <JciLogo height={34} />
            </div>
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                JCI Tirupati Innovations • New Member Onboarding
              </div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#ffffff', margin: 0 }}>
                {submittedMember ? 'Application Submitted Successfully' : 'Complete Your Jaycee Profile & Payment'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: 'none',
              borderRadius: '10px',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Stepper Bar */}
        {!submittedMember && (
          <div
            style={{
              padding: '14px 24px',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '8px'
            }}
          >
            {STEPS.map((st) => {
              const Icon = st.icon;
              const isCurrent = step === st.id;
              const isCompleted = step > st.id;
              return (
                <div
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    borderRadius: '12px',
                    background: isCurrent ? '#e0f2fe' : isCompleted ? '#dcfce7' : '#ffffff',
                    border: isCurrent
                      ? '1.5px solid #0284c7'
                      : isCompleted
                      ? '1px solid #86efac'
                      : '1px solid #e2e8f0'
                  }}
                >
                  <div
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      background: isCurrent ? '#005696' : isCompleted ? '#10b981' : '#cbd5e1',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      flexShrink: 0
                    }}
                  >
                    {isCompleted ? <CheckCircle2 size={14} /> : <Icon size={13} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.64rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
                      Step {st.id}
                    </div>
                    <div
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: '800',
                        color: isCurrent ? '#005696' : '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {st.short}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 26px' }}>
          {errorMsg && (
            <div
              style={{
                background: '#fee2e2',
                border: '1px solid #fca5a5',
                color: '#b91c1c',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '0.82rem',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px'
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {submittedMember ? (
            <div style={{ textAlign: 'center', padding: '16px 8px' }}>
              <div
                style={{
                  width: '68px',
                  height: '68px',
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px'
                }}
              >
                <CheckCircle2 size={38} />
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#0b1f44', marginBottom: '8px' }}>
                Membership &amp; Payment Sent for Admin Approval!
              </h3>
              <p style={{ fontSize: '0.9rem', color: '#475569', maxWidth: '520px', margin: '0 auto 18px', lineHeight: '1.6' }}>
                Welcome, <strong>{submittedMember.fullName}</strong>! Your JCI membership details, payment proof, password, business profile (<strong>{submittedMember.businessName}</strong>), and <strong>{submittedMember.products.length} offering(s)</strong> have been submitted to the Chapter Admin / Super Admin queue.
              </p>

              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bae6fd',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  maxWidth: '520px',
                  margin: '0 auto 22px',
                  textAlign: 'left',
                  fontSize: '0.82rem',
                  color: '#0369a1',
                  lineHeight: '1.55'
                }}
              >
                <strong>You can Sign In anytime:</strong> Use <strong>Continue with Google</strong> OR <strong>Sign In with Email</strong> ({submittedMember.email}) using the password you just created to manage your draft profile while awaiting Admin approval. Your public webpage goes live automatically upon approval.
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => onGoToEmailLogin && onGoToEmailLogin(submittedMember.email)}
                  className="btn btn-primary"
                  style={{ borderRadius: '12px' }}
                >
                  <LogIn size={16} />
                  <span>Go to Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '10px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFinalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* =================================================================
                  STEP 1: JCI MEMBERSHIP DETAILS & MEMBERSHIP PAYMENT PROOF
                 ================================================================= */}
              {step === 1 && (
                <>
                  <div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 4px 0' }}>
                      1. Choose Membership Path &amp; JCI Details
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
                      Select whether you are joining <strong>JCI Tirupati Innovations</strong> or connecting as an existing Jaycee from another JCI LO.
                    </p>
                  </div>

                  {/* 2-Path Affiliation Selector */}
                  <div className="responsive-grid-2">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setForm({ ...form, affiliationType: 'HOST_LO', chapter: 'JCI Tirupati Innovations' });
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        borderRadius: '14px',
                        cursor: 'pointer',
                        border: form.affiliationType === 'HOST_LO' ? '2px solid #005696' : '1.5px solid #cbd5e1',
                        background: form.affiliationType === 'HOST_LO' ? 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)' : '#ffffff'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: '800', color: '#0b1f44' }}>
                          Join JCI Tirupati Innovations
                        </span>
                        <span style={{ fontSize: '0.66rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px', background: '#005696', color: '#ffffff' }}>
                          Host LO
                        </span>
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#475569', lineHeight: 1.4 }}>
                        New / Charter Member joining our LO with Aadhaar KYC &amp; Chapter Fee QR.
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setForm({ ...form, affiliationType: 'OTHER_LO' });
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        borderRadius: '14px',
                        cursor: 'pointer',
                        border: form.affiliationType === 'OTHER_LO' ? '2px solid #4f46e5' : '1.5px solid #cbd5e1',
                        background: form.affiliationType === 'OTHER_LO' ? 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)' : '#ffffff'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: '800', color: '#1e1b4b' }}>
                          Already a Jaycee (Another LO)
                        </span>
                        <span style={{ fontSize: '0.66rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px', background: '#4f46e5', color: '#ffffff' }}>
                          Partner LO
                        </span>
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#475569', lineHeight: 1.4 }}>
                        Existing JCI member from another chapter joining our B2B portal &amp; network.
                      </div>
                    </button>
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Full Name (with Jc. title) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Jc. K. Rajesh"
                        value={form.fullName}
                        onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Verified Email *
                      </label>
                      <input
                        type="email"
                        required
                        readOnly={Boolean(initialUser?.email)}
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '0.84rem',
                          background: initialUser?.email ? '#f1f5f9' : '#ffffff'
                        }}
                      />
                    </div>
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        WhatsApp / Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98490 12345"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value, businessPhone: prevOrSame(e.target.value, form.businessPhone, form.phone) })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Blood Group
                      </label>
                      <select
                        value={form.bloodGroup}
                        onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      >
                        {['O+ve', 'O-ve', 'A+ve', 'A-ve', 'B+ve', 'B-ve', 'AB+ve', 'AB-ve'].map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        {form.affiliationType === 'OTHER_LO' ? 'Home JCI LO / Chapter *' : 'Chapter (Local Organization)'}
                      </label>
                      {form.affiliationType === 'OTHER_LO' ? (
                        <select
                          value={form.homeChapterSelect}
                          onChange={(e) => setForm({ ...form, homeChapterSelect: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px', border: '1px solid #818cf8', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '700', color: '#312e81', background: '#eef2ff' }}
                        >
                          <option value="JCI Tirupati">JCI Tirupati</option>
                          <option value="JCI Tirupati Odyssey">JCI Tirupati Odyssey</option>
                          <option value="JCI Tirupati Power">JCI Tirupati Power</option>
                          <option value="JCI Tirupati Smart City">JCI Tirupati Smart City</option>
                          <option value="Other">Other JCI India LO (Specify below)</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          readOnly
                          value="JCI Tirupati Innovations"
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '8px',
                            fontSize: '0.84rem',
                            fontWeight: '700',
                            color: '#005696',
                            background: '#f1f5f9'
                          }}
                        />
                      )}
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Date of Birth (Birthday)
                      </label>
                      <input
                        type="date"
                        value={form.birthday}
                        onChange={(e) => setForm({ ...form, birthday: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  {form.affiliationType === 'OTHER_LO' && (
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: '#eef2ff',
                        border: '1px solid #c7d2fe',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        color: '#312e81'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(form.isPartnerLoLeader)}
                        onChange={(e) => setForm({ ...form, isPartnerLoLeader: e.target.checked })}
                        style={{ marginTop: '2px' }}
                      />
                      <span>
                        <strong>I am an LO President or Secretary</strong> — Request access to create &amp; promote my chapter’s projects and events on the Tirupati JCI platform.
                      </span>
                    </label>
                  )}

                  {/* Marital Status & Conditional Wedding Anniversary + Spouse Photo */}
                  <div
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: '800', color: '#0f172a' }}>
                        <Heart size={16} color="#e11d48" />
                        <span>Marital Status</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              maritalStatus: 'UNMARRIED',
                              anniversary: '',
                              spouseName: '',
                              spouseAvatar: '',
                              spouseFileName: ''
                            })
                          }
                          style={{
                            padding: '6px 14px',
                            borderRadius: '999px',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            border: form.maritalStatus === 'UNMARRIED' ? '2px solid #005696' : '1px solid #cbd5e1',
                            background: form.maritalStatus === 'UNMARRIED' ? '#e0f2fe' : '#ffffff',
                            color: form.maritalStatus === 'UNMARRIED' ? '#005696' : '#475569'
                          }}
                        >
                          Unmarried / Single
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, maritalStatus: 'MARRIED' })}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '999px',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            border: form.maritalStatus === 'MARRIED' ? '2px solid #e11d48' : '1px solid #cbd5e1',
                            background: form.maritalStatus === 'MARRIED' ? '#ffe4e6' : '#ffffff',
                            color: form.maritalStatus === 'MARRIED' ? '#be123c' : '#475569'
                          }}
                        >
                          Married
                        </button>
                      </div>
                    </div>

                    {form.maritalStatus === 'MARRIED' && (
                      <div className="responsive-grid-2">
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                            Wedding Anniversary Date
                          </label>
                          <input
                            type="date"
                            value={form.anniversary}
                            onChange={(e) => setForm({ ...form, anniversary: e.target.value })}
                            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                          />
                        </div>

                        {form.anniversary && (
                          <div>
                            <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                              Spouse Name (Optional)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Smt. K. Lakshmi"
                              value={form.spouseName}
                              onChange={(e) => setForm({ ...form, spouseName: e.target.value })}
                              style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {form.maritalStatus === 'MARRIED' && form.anniversary && (
                      <div>
                        <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#be123c', display: 'block', marginBottom: '4px' }}>
                          Upload Spouse Photo (for Chapter Anniversary Wishes)
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '8px 14px',
                              background: '#ffffff',
                              border: '1.5px dashed #fb7185',
                              borderRadius: '10px',
                              color: '#be123c',
                              fontSize: '0.78rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            <Upload size={15} />
                            <span>
                              {isSpouseCompressing
                                ? 'Processing photo...'
                                : form.spouseFileName
                                ? `Selected: ${form.spouseFileName}`
                                : 'Choose Spouse Photo'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleSpousePhotoUpload}
                              style={{ display: 'none' }}
                            />
                          </label>

                          {form.spouseAvatar && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <img
                                src={form.spouseAvatar}
                                alt="Spouse preview"
                                style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #fb7185' }}
                              />
                              <button
                                type="button"
                                onClick={() => setForm({ ...form, spouseAvatar: '', spouseFileName: '' })}
                                style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '5px 9px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Aadhaar Copy Upload (KYC) */}
                  <div
                    style={{
                      background: '#f0f9ff',
                      border: '1.5px solid #bae6fd',
                      borderRadius: '16px',
                      padding: '16px 18px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0369a1', fontWeight: '800', fontSize: '0.86rem' }}>
                        <ShieldCheck size={17} />
                        <span>Aadhaar Card Copy Upload (Member KYC) *</span>
                      </div>
                      <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#0284c7', background: '#ffffff', padding: '2px 9px', borderRadius: '999px', border: '1px solid #bae6fd' }}>
                        Admin Private Only
                      </span>
                    </div>

                    <div className="responsive-grid-2" style={{ alignItems: 'center' }}>
                      <div>
                        <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                          Upload Aadhaar Copy (Front / Combined Image) *
                        </label>
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '11px 14px',
                            background: '#ffffff',
                            border: '1.5px dashed #38bdf8',
                            borderRadius: '10px',
                            color: '#0369a1',
                            fontSize: '0.8rem',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          <Upload size={15} />
                          <span>
                            {isAadhaarCompressing
                              ? 'Processing Aadhaar...'
                              : form.aadhaarFileName
                              ? `Selected: ${form.aadhaarFileName}`
                              : 'Choose Aadhaar Copy Image'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAadhaarUpload}
                            style={{ display: 'none' }}
                          />
                        </label>
                      </div>

                      <div>
                        <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                          Aadhaar Number / Last 4 Digits (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. XXXX-XXXX-1234"
                          value={form.aadhaarNumber}
                          onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                        />
                      </div>
                    </div>

                    {form.aadhaarImage && (
                      <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px', background: '#ffffff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '8px 12px' }}>
                        <img
                          src={form.aadhaarImage}
                          alt="Aadhaar preview"
                          style={{ height: '56px', width: '88px', borderRadius: '6px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                        />
                        <div style={{ flex: 1, fontSize: '0.76rem', color: '#0369a1', fontWeight: '700' }}>
                          ✓ Aadhaar Copy Attached ({form.aadhaarFileName || 'Image'})
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, aadhaarImage: '', aadhaarFileName: '' })}
                          style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '5px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Conditional: Other-LO Verification OR Host-LO Payment QR & Receipt Upload */}
                  {form.affiliationType === 'OTHER_LO' ? (
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                        border: '1.5px solid #6366f1',
                        borderRadius: '16px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#312e81', fontWeight: '800', fontSize: '0.88rem' }}>
                          <Building2 size={18} />
                          <span>Existing JCI LO Membership Verification</span>
                        </div>
                        <span style={{ background: '#ffffff', color: '#4338ca', padding: '3px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', border: '1px solid #a5b4fc' }}>
                          No Host LO Fee Required
                        </span>
                      </div>

                      {form.homeChapterSelect === 'Other' && (
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#312e81', display: 'block', marginBottom: '4px' }}>
                            Enter Your JCI Local Organization (LO) Name *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. JCI Vijayawada / JCI Hyderabad Metro"
                            value={form.homeChapterCustom}
                            onChange={(e) => setForm({ ...form, homeChapterCustom: e.target.value })}
                            style={{ width: '100%', padding: '9px 12px', border: '1px solid #a5b4fc', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                          />
                        </div>
                      )}

                      <div className="responsive-grid-2">
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#312e81', display: 'block', marginBottom: '4px' }}>
                            Existing JCI Membership ID *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. JCI-IND-2026-4412"
                            value={form.existingMembershipId}
                            onChange={(e) => setForm({ ...form, existingMembershipId: e.target.value })}
                            style={{ width: '100%', padding: '9px 12px', border: '1px solid #a5b4fc', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#312e81', display: 'block', marginBottom: '4px' }}>
                            JCI Zone &amp; Number
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Zone XXVI (26)"
                            value={form.homeZone}
                            onChange={(e) => setForm({ ...form, homeZone: e.target.value })}
                            style={{ width: '100%', padding: '9px 12px', border: '1px solid #a5b4fc', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                          />
                        </div>
                      </div>

                      <div className="responsive-grid-2" style={{ alignItems: 'center' }}>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#312e81', display: 'block', marginBottom: '4px' }}>
                            Current / Past Position in Home LO
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Member / IPP / VP Business"
                            value={form.jciPositionHeld}
                            onChange={(e) => setForm({ ...form, jciPositionHeld: e.target.value })}
                            style={{ width: '100%', padding: '9px 12px', border: '1px solid #a5b4fc', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#312e81', display: 'block', marginBottom: '4px' }}>
                            Upload JCI ID Card / LO Letter (Optional)
                          </label>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                              padding: '9px 12px',
                              background: '#ffffff',
                              border: '1.5px dashed #6366f1',
                              borderRadius: '8px',
                              color: '#4338ca',
                              fontSize: '0.78rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            <Upload size={14} />
                            <span>
                              {isJciIdCompressing
                                ? 'Processing...'
                                : form.jciIdProofFileName
                                ? `Attached: ${form.jciIdProofFileName}`
                                : 'Upload JCI ID Card'}
                            </span>
                            <input type="file" accept="image/*" onChange={handleJciIdProofUpload} style={{ display: 'none' }} />
                          </label>
                        </div>
                      </div>
                    </div>
                  ) : (
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                      border: '1.5px solid #f59e0b',
                      borderRadius: '16px',
                      padding: '18px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#92400e', fontWeight: '800', fontSize: '0.88rem' }}>
                        <QrCode size={18} />
                        <span>JCI Membership Fee Payment QR &amp; Receipt Upload</span>
                      </div>
                      <span style={{ background: '#ffffff', color: '#b45309', padding: '3px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: '800', border: '1px solid #fcd34d' }}>
                        Fee: {paymentConfig.feeAmountINR || '₹ 5,000'}
                      </span>
                    </div>

                    <p style={{ fontSize: '0.78rem', color: '#78350f', margin: '0 0 14px 0', lineHeight: '1.5' }}>
                      {paymentConfig.instructions}
                    </p>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', alignItems: 'center' }}>
                      {/* Official Chapter Payment QR */}
                      <div
                        style={{
                          background: '#ffffff',
                          border: '1px solid #fde68a',
                          borderRadius: '14px',
                          padding: '14px',
                          textAlign: 'center'
                        }}
                      >
                        <img
                          src={chapterQrSrc}
                          alt="Chapter Membership Payment QR"
                          style={{
                            width: '150px',
                            height: '150px',
                            objectFit: 'contain',
                            margin: '0 auto 8px',
                            borderRadius: '8px',
                            border: '1px solid #f1f5f9'
                          }}
                        />
                        <div style={{ fontSize: '0.76rem', fontWeight: '800', color: '#0f172a' }}>
                          {paymentConfig.payeeName || 'JCI Tirupati Innovations'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: '700' }}>
                          UPI: {paymentConfig.upiId || 'jcitirupatiinnovations@sbi'}
                        </div>
                      </div>

                      {/* Payment Screenshot & UTR Inputs */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#78350f', display: 'block', marginBottom: '4px' }}>
                            Upload Payment Screenshot / Receipt *
                          </label>
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                              padding: '10px 12px',
                              background: '#ffffff',
                              border: '1.5px dashed #d97706',
                              borderRadius: '10px',
                              color: '#92400e',
                              fontSize: '0.8rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            <Upload size={16} />
                            <span>
                              {isCompressing
                                ? 'Processing image...'
                                : form.paymentReceiptFileName
                                ? `Uploaded: ${form.paymentReceiptFileName}`
                                : 'Choose Payment Receipt / QR Screenshot'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleReceiptUpload}
                              style={{ display: 'none' }}
                            />
                          </label>
                          {form.paymentReceiptImage && (
                            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <img
                                src={form.paymentReceiptImage}
                                alt="Uploaded payment proof"
                                style={{ width: '54px', height: '54px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #f59e0b' }}
                              />
                              <button
                                type="button"
                                onClick={() => setForm({ ...form, paymentReceiptImage: '', paymentReceiptFileName: '' })}
                                style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '5px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>

                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: '800', color: '#78350f', display: 'block', marginBottom: '4px' }}>
                            Transaction / UTR Reference ID *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 429812349876 / UPI Ref"
                            value={form.paymentUTR}
                            onChange={(e) => setForm({ ...form, paymentUTR: e.target.value })}
                            style={{ width: '100%', padding: '8px 12px', border: '1px solid #fcd34d', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  )}
                </>
              )}

              {/* =================================================================
                  STEP 2: SETUP PASSWORD FOR EMAIL LOGIN
                 ================================================================= */}
              {step === 2 && (
                <>
                  <div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 4px 0' }}>
                      2. Setup Password for Email Sign-In
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                      Create a password so you can log in using <strong>Sign In with Email &amp; Password</strong> (<strong>{form.email}</strong>) anytime, in addition to Google.
                    </p>
                  </div>

                  <div
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bae6fd',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      fontSize: '0.8rem',
                      color: '#0369a1'
                    }}
                  >
                    Email Login ID: <strong>{form.email}</strong>
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Create Password (min 6 characters) *
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showPass ? 'text' : 'password'}
                          placeholder="Enter strong password"
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          style={{ width: '100%', padding: '10px 38px 10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass(!showPass)}
                          style={{ position: 'absolute', right: '10px', top: '9px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
                        >
                          {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Confirm Password *
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showConfirmPass ? 'text' : 'password'}
                          placeholder="Re-enter password"
                          value={form.confirmPassword}
                          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                          style={{ width: '100%', padding: '10px 38px 10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.86rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPass(!showConfirmPass)}
                          style={{ position: 'absolute', right: '10px', top: '9px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
                        >
                          {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Short Introduction / JCI Journey Bio (Optional)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Tell fellow Jaycees about your background, expertise, and community interests..."
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                </>
              )}

              {/* =================================================================
                  STEP 3: BUSINESS / PROFESSION DETAILS
                 ================================================================= */}
              {step === 3 && (
                <>
                  <div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 4px 0' }}>
                      3. Business / Profession Details
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                      These details power your dedicated Member Website and Business Directory listing once approved.
                    </p>
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Business / Enterprise / Clinic Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Sri Krishna Soft Solutions"
                        value={form.businessName}
                        onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Industry Category *
                      </label>
                      <select
                        value={form.businessCategory}
                        onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      >
                        {BUSINESS_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Business Tagline / One-Line Summary
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Custom Web & Mobile Apps, Cloud ERP & Digital Transformation"
                      value={form.businessTagline}
                      onChange={(e) => setForm({ ...form, businessTagline: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>

                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Office / Business Address
                      </label>
                      <input
                        type="text"
                        placeholder="Street, Area, Tirupati, AP"
                        value={form.businessAddress}
                        onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                        Website URL (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://yourbusiness.com"
                        value={form.website}
                        onChange={(e) => setForm({ ...form, website: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                      Exclusive Jaycee Member Offer (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 15% Discount or Complimentary Consultation for Jaycees"
                      value={form.memberDiscount}
                      onChange={(e) => setForm({ ...form, memberDiscount: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>

                  {/* Business Logo & Business Banner Uploads */}
                  <div className="responsive-grid-2">
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '6px' }}>
                        Business Logo (Optional)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', background: '#ffffff', border: '1.5px dashed #38bdf8', borderRadius: '8px', color: '#0369a1', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}>
                        <Upload size={14} />
                        <span>{isLogoCompressing ? 'Processing...' : form.businessLogoFileName || 'Upload Business Logo'}</span>
                        <input type="file" accept="image/*" onChange={handleBusinessLogoUpload} style={{ display: 'none' }} />
                      </label>
                      {form.businessLogo && (
                        <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 8px', height: '48px', minWidth: '54px', maxWidth: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <img src={form.businessLogo} alt="Business Logo" style={{ width: 'auto', height: 'auto', maxWidth: '112px', maxHeight: '38px', objectFit: 'contain' }} />
                          </div>
                          <button type="button" onClick={() => setForm({ ...form, businessLogo: '', businessLogoFileName: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>
                            Remove
                          </button>
                        </div>
                      )}
                    </div>

                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '6px' }}>
                        Business Cover Banner (Wide Image, Optional)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '10px', background: '#ffffff', border: '1.5px dashed #38bdf8', borderRadius: '8px', color: '#0369a1', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}>
                        <Upload size={14} />
                        <span>{isBannerCompressing ? 'Processing...' : form.businessBannerFileName || 'Upload Business Banner'}</span>
                        <input type="file" accept="image/*" onChange={handleBusinessBannerUpload} style={{ display: 'none' }} />
                      </label>
                      {form.businessBanner && (
                        <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img src={form.businessBanner} alt="Business Banner" style={{ width: '76px', height: '44px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                          <button type="button" onClick={() => setForm({ ...form, businessBanner: '', businessBannerFileName: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Social Media Handles (Optional) */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: '800', color: '#0b1f44', marginBottom: '4px' }}>
                      Social Media Handles (Optional)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '10px' }}>
                      Paste full URLs or just your @username — clickable icons will appear on your Showcase Page &amp; Business Directory card.
                    </div>
                    <div className="responsive-grid-2">
                      {MEMBER_SOCIAL_PLATFORMS.map((platform) => (
                        <div key={platform.id}>
                          <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                            <span style={{ color: platform.lightColor, display: 'inline-flex' }}>{platform.icon(13)}</span>
                            <span>{platform.label}</span>
                          </label>
                          <input
                            type="text"
                            placeholder={platform.placeholder}
                            value={form.socialLinks?.[platform.id] || ''}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                socialLinks: {
                                  ...(prev.socialLinks || {}),
                                  [platform.id]: e.target.value
                                }
                              }))
                            }
                            style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.8rem', background: '#ffffff' }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* =================================================================
                  STEP 4: CREATE PRODUCTS / SERVICES CATALOG
                 ================================================================= */}
              {step === 4 && (
                <>
                  <div>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 4px 0' }}>
                      4. Create Your Products / Services
                    </h3>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                      Add offerings to showcase on your dedicated Member Website. Choose whether each displays its price or an Enquiry button.
                    </p>
                  </div>

                  {/* Add Offering Card */}
                  <div
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div className="responsive-grid-2">
                      <div>
                        <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Product / Service Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Website & ERP Package"
                          value={offeringDraft.name}
                          onChange={(e) => setOfferingDraft({ ...offeringDraft, name: e.target.value })}
                          style={{ width: '100%', padding: '8px 11px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Pricing Display Option
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => setOfferingDraft({ ...offeringDraft, displayMode: 'PRICE' })}
                            style={{
                              padding: '8px',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              border: offeringDraft.displayMode === 'PRICE' ? '2px solid #005696' : '1px solid #cbd5e1',
                              background: offeringDraft.displayMode === 'PRICE' ? '#e0f2fe' : '#ffffff',
                              color: offeringDraft.displayMode === 'PRICE' ? '#005696' : '#475569'
                            }}
                          >
                            Show Price
                          </button>
                          <button
                            type="button"
                            onClick={() => setOfferingDraft({ ...offeringDraft, displayMode: 'ENQUIRY' })}
                            style={{
                              padding: '8px',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              border: offeringDraft.displayMode === 'ENQUIRY' ? '2px solid #b45309' : '1px solid #cbd5e1',
                              background: offeringDraft.displayMode === 'ENQUIRY' ? '#fffbeb' : '#ffffff',
                              color: offeringDraft.displayMode === 'ENQUIRY' ? '#b45309' : '#475569'
                            }}
                          >
                            Enquiry Button
                          </button>
                        </div>
                      </div>
                    </div>

                    {offeringDraft.displayMode === 'PRICE' && (
                      <div>
                        <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Indicative Price / Starting Rate
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. ₹ 25,000 onwards"
                          value={offeringDraft.price}
                          onChange={(e) => setOfferingDraft({ ...offeringDraft, price: e.target.value })}
                          style={{ width: '100%', padding: '8px 11px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
                        />
                      </div>
                    )}

                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Description
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Key features, scope, and benefits..."
                        value={offeringDraft.desc}
                        onChange={(e) => setOfferingDraft({ ...offeringDraft, desc: e.target.value })}
                        style={{ width: '100%', padding: '8px 11px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', color: '#334155', fontWeight: '600', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={offeringDraft.featured !== false}
                          onChange={(e) => setOfferingDraft({ ...offeringDraft, featured: e.target.checked })}
                        />
                        <span>Feature on Landing Page</span>
                      </label>

                      <button
                        type="button"
                        onClick={handleAddOffering}
                        style={{
                          background: '#005696',
                          color: '#ffffff',
                          border: 'none',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <PlusCircle size={15} />
                        <span>Add Offering to List</span>
                      </button>
                    </div>
                  </div>

                  {/* Added Offerings List */}
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#475569', textTransform: 'uppercase', marginBottom: '8px' }}>
                      Added Offerings ({offerings.length})
                    </div>
                    {offerings.length === 0 ? (
                      <div style={{ fontSize: '0.8rem', color: '#64748b', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '14px', textAlign: 'center' }}>
                        No offerings added yet. Fill the box above and click <strong>Add Offering to List</strong> (or submit now and add later from your dashboard).
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {offerings.map((item, idx) => (
                          <div
                            key={idx}
                            style={{
                              background: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: '10px',
                              padding: '10px 14px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '10px'
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: '800', fontSize: '0.86rem', color: '#0f172a' }}>{item.name}</div>
                              <div style={{ fontSize: '0.74rem', color: item.displayMode === 'ENQUIRY' ? '#b45309' : '#005696', fontWeight: '700' }}>
                                {item.displayMode === 'ENQUIRY' ? 'Enquiry Button Mode' : item.price}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOfferings((prev) => prev.filter((_, i) => i !== idx))}
                              style={{ background: '#fee2e2', border: 'none', color: '#dc2626', borderRadius: '6px', padding: '6px', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Navigation Footer Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: '14px',
                  borderTop: '1px solid #e2e8f0',
                  gap: '10px'
                }}
              >
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setStep((prev) => prev - 1);
                    }}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      color: '#334155',
                      padding: '10px 16px',
                      borderRadius: '10px',
                      fontSize: '0.84rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <ArrowLeft size={15} />
                    <span>Previous</span>
                  </button>
                ) : (
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>Step {step} of 4</span>
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="btn btn-primary"
                    style={{ borderRadius: '10px' }}
                  >
                    <span>Continue to Step {step + 1}</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn btn-gold"
                    style={{ borderRadius: '10px', fontWeight: '800', opacity: isSubmitting ? 0.7 : 1, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                  >
                    <Sparkles size={16} />
                    <span>{isSubmitting ? 'Submitting to Chapter Admin...' : 'Submit Application for Admin Approval'}</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function prevOrSame(nextPhone, currentBizPhone, prevPhone) {
  if (!currentBizPhone || currentBizPhone === prevPhone) return nextPhone;
  return currentBizPhone;
}
