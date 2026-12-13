import React, { useState, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  X,
  Coins,
  Handshake,
  CheckCircle2,
  Building2,
  Flame,
  ShieldCheck
} from 'lucide-react';
import { TIRUPATI_CHAPTERS } from '../data/mockData';
import { getPublicChapterMembers } from '../utils/memberData';
import { DatabaseService } from '../services/databaseService';

const LEAD_TEMPERATURES = [
  'Hot — Expecting Call',
  'Warm — Mention My Name',
  'Quote / Proposal Requested'
];

export default function LogConnectModal({ preselectedBusiness, currentUser, onClose, onAddConnect }) {
  const [activeTab, setActiveTab] = useState('REFERRAL'); // 'REFERRAL' | 'CLOSED_DEAL'
  const [isSubmitting, setIsSubmitting] = useState(false);

  const liveMemberBusinesses = useMemo(() => {
    return getPublicChapterMembers()
      .filter((m) => m.businessName && String(m.businessName).trim().length > 0)
      .map((m) => ({
        id: m.id,
        name: m.businessName,
        ownerName: m.fullName,
        chapter: m.homeChapter || m.chapter || 'JCI Tirupati Innovations',
        email: m.email || '',
        phone: m.phone || '',
        member: m
      }));
  }, []);

  // Referral & Closed Deal Form State
  const [fromMember, setFromMember] = useState(currentUser?.fullName || '');
  const [fromChapter, setFromChapter] = useState(
    currentUser?.homeChapter || currentUser?.chapter || 'JCI Tirupati Innovations'
  );
  const [toBusinessId, setToBusinessId] = useState(() => {
    if (preselectedBusiness?.id && liveMemberBusinesses.some((b) => b.id === preselectedBusiness.id)) {
      return preselectedBusiness.id;
    }
    return liveMemberBusinesses[0]?.id || '';
  });

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [requirement, setRequirement] = useState('');
  const [temperature, setTemperature] = useState(LEAD_TEMPERATURES[0]);
  const [estimatedValueINR, setEstimatedValueINR] = useState('');
  const [clientAware, setClientAware] = useState(true);

  // Deal Form State
  const [dealValue, setDealValue] = useState('');
  const [dealDescription, setDealDescription] = useState('');

  const [submittedInfo, setSubmittedInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetBiz =
      liveMemberBusinesses.find((b) => b.id === toBusinessId) || liveMemberBusinesses[0];
    if (!targetBiz) return;

    setIsSubmitting(true);
    try {
      const connectId = 'con-' + Date.now();
      const isClosedDeal = activeTab === 'CLOSED_DEAL';

      if (isClosedDeal) {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 }
        });
      }

      const connectRecord = {
        id: connectId,
        fromMember: fromMember.trim() || 'Jaycee Member',
        fromChapter,
        toMember: targetBiz.ownerName,
        toChapter: targetBiz.chapter,
        toBusinessId: targetBiz.id,
        toBusinessName: targetBiz.name,
        category: isClosedDeal
          ? dealDescription.trim() || 'Commercial Trade Contract'
          : requirement.trim() || 'Business Lead Referral',
        valueINR: isClosedDeal
          ? `₹ ${Number(dealValue || 0).toLocaleString('en-IN')}`
          : Number(estimatedValueINR || 0) > 0
          ? `Est. ₹ ${Number(estimatedValueINR).toLocaleString('en-IN')}`
          : 'Lead Passed',
        numericValueINR: isClosedDeal ? Number(dealValue || 0) : 0,
        timeAgo: 'Just now',
        createdAt: new Date().toISOString(),
        status: isClosedDeal ? 'CLOSED_WON' : 'NEW_REFERRAL'
      };

      // Sync to Recipient's Live Leads CRM + Email + Push Notification Queue
      await DatabaseService.submitIncomingLead({
        targetMember: targetBiz.member,
        title: isClosedDeal
          ? dealDescription.trim() || `Closed Deal via ${fromMember}`
          : `${requirement.trim().slice(0, 65) || `Referral for ${targetBiz.name}`}`,
        clientName: isClosedDeal
          ? `Closed Trade via ${fromMember.trim()}`
          : clientName.trim(),
        clientPhone: isClosedDeal ? '' : clientPhone.trim(),
        source: isClosedDeal ? 'Direct Closed Deal Log' : `JCI Referral (${fromChapter})`,
        referrerName: fromMember.trim(),
        referrerUserId: currentUser?.id || '',
        temperature: isClosedDeal ? 'Closed Deal' : temperature,
        notes: isClosedDeal
          ? dealDescription.trim()
          : `${requirement.trim()}${clientAware ? ' [Client expecting call]' : ''}`,
        estimatedValueINR: isClosedDeal ? Number(dealValue || 0) : Number(estimatedValueINR || 0),
        actualClosedValueINR: isClosedDeal ? Number(dealValue || 0) : 0,
        stage: isClosedDeal ? 'CLOSED_WON' : 'NEW',
        connectId
      });

      if (onAddConnect) {
        onAddConnect(connectRecord);
      }

      setSubmittedInfo({
        targetOwner: targetBiz.ownerName,
        targetBusiness: targetBiz.name,
        isClosedDeal
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {!submittedInfo ? (
          <div style={{ padding: '32px' }}>
            <div style={{ marginBottom: '20px' }}>
              <div className="badge-tag badge-gold">
                <Coins size={14} />
                <span>Jaycee Business Exchange</span>
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#0b1f44', marginBottom: '6px' }}>
                Pass a Connect or Log Closed Deal
              </h3>
              <p style={{ fontSize: '0.88rem', color: '#64748b' }}>
                Referrals land straight in the recipient Jaycee&apos;s live CRM, Email &amp; notification center.
              </p>
            </div>

            {liveMemberBusinesses.length === 0 ? (
              <div
                style={{
                  background: '#f8fafc',
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: '16px',
                  padding: '32px 24px',
                  textAlign: 'center',
                  color: '#475569'
                }}
              >
                <Building2 size={36} color="#005696" style={{ margin: '0 auto 10px' }} />
                <div style={{ fontWeight: '800', fontSize: '1rem', color: '#0b1f44', marginBottom: '6px' }}>
                  No Verified Member Enterprises Yet
                </div>
                <p style={{ fontSize: '0.85rem', margin: '0 0 16px' }}>
                  Once Chapter Admin approves at least one member with business details, you can pass direct connects here.
                </p>
                <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
                  Close
                </button>
              </div>
            ) : (
              <>
                {/* Switch Tabs */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    background: '#f1f5f9',
                    padding: '6px',
                    borderRadius: '12px',
                    marginBottom: '22px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab('REFERRAL')}
                    style={{
                      padding: '10px',
                      borderRadius: '8px',
                      fontWeight: '700',
                      fontSize: '0.86rem',
                      background: activeTab === 'REFERRAL' ? '#ffffff' : 'transparent',
                      color: activeTab === 'REFERRAL' ? '#005696' : '#64748b',
                      boxShadow: activeTab === 'REFERRAL' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <Handshake size={16} />
                    <span>1. Pass a Referral Lead</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('CLOSED_DEAL')}
                    style={{
                      padding: '10px',
                      borderRadius: '8px',
                      fontWeight: '700',
                      fontSize: '0.86rem',
                      background: activeTab === 'CLOSED_DEAL' ? '#ffffff' : 'transparent',
                      color: activeTab === 'CLOSED_DEAL' ? '#d97706' : '#64748b',
                      boxShadow: activeTab === 'CLOSED_DEAL' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <Coins size={16} />
                    <span>2. Log Deal Closed (₹)</span>
                  </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {/* Common: From Jaycee */}
                  <div className="responsive-grid-2">
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                        Your Name (Referrer) *
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Jc. Your Full Name"
                        value={fromMember}
                        onChange={(e) => setFromMember(e.target.value)}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                        Your Chapter *
                      </label>
                      <select
                        value={fromChapter}
                        onChange={(e) => setFromChapter(e.target.value)}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', fontWeight: '600' }}
                      >
                        {TIRUPATI_CHAPTERS.map((ch) => (
                          <option key={ch.id} value={ch.name}>{ch.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Target Live Jaycee Business */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                      Target Verified Jaycee Enterprise *
                    </label>
                    <select
                      required
                      value={toBusinessId}
                      onChange={(e) => setToBusinessId(e.target.value)}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontWeight: '600', color: '#0f172a' }}
                    >
                      {liveMemberBusinesses.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} — {b.ownerName} ({b.chapter})
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeTab === 'REFERRAL' ? (
                    <>
                      <div className="responsive-grid-2">
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                            Client / Prospect Name *
                          </label>
                          <input
                            required
                            type="text"
                            placeholder="e.g. S. Murthy (Apex Corp)"
                            value={clientName}
                            onChange={(e) => setClientName(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                            Client Phone Number *
                          </label>
                          <input
                            required
                            type="tel"
                            placeholder="+91 98..."
                            value={clientPhone}
                            onChange={(e) => setClientPhone(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                          />
                        </div>
                      </div>

                      <div className="responsive-grid-2">
                        <div>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                            <Flame size={13} color="#ea580c" />
                            <span>Referral Temperature *</span>
                          </label>
                          <select
                            value={temperature}
                            onChange={(e) => setTemperature(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem', fontWeight: '600' }}
                          >
                            {LEAD_TEMPERATURES.map((temp) => (
                              <option key={temp} value={temp}>{temp}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                            Est. Opportunity Value (₹, Optional)
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="e.g. 50000"
                            value={estimatedValueINR}
                            onChange={(e) => setEstimatedValueINR(e.target.value)}
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                          />
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                          Requirement Details &amp; Warm Intro Brief *
                        </label>
                        <textarea
                          required
                          rows={3}
                          placeholder="e.g. Needs GST accounting ERP for 3 retail branches in Tirupati. Best time to call: 11 AM."
                          value={requirement}
                          onChange={(e) => setRequirement(e.target.value)}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem', fontFamily: 'inherit' }}
                        />
                      </div>

                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: '#f0f9ff',
                          border: '1px solid #bae6fd',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          fontSize: '0.8rem',
                          color: '#0369a1',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={clientAware}
                          onChange={(e) => setClientAware(e.target.checked)}
                        />
                        <ShieldCheck size={16} style={{ flexShrink: 0 }} />
                        <span>The prospect knows I am referring them and expects a call from this Jaycee member.</span>
                      </label>
                    </>
                  ) : (
                    <div
                      style={{
                        background: '#fffbeb',
                        border: '1px solid #fde68a',
                        padding: '16px',
                        borderRadius: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '800', color: '#92400e', marginBottom: '4px' }}>
                          Closed Deal Value in INR (₹) *
                        </label>
                        <input
                          required
                          type="number"
                          min="1"
                          placeholder="e.g. 250000"
                          value={dealValue}
                          onChange={(e) => setDealValue(e.target.value)}
                          style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '1.1rem', fontWeight: '800', color: '#0f172a' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: '800', color: '#92400e', marginBottom: '4px' }}>
                          Deal / Project Title &amp; Testimonial *
                        </label>
                        <input
                          required
                          type="text"
                          placeholder="e.g. Website & Digital Marketing Retainer"
                          value={dealDescription}
                          onChange={(e) => setDealDescription(e.target.value)}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn btn-gold"
                    style={{ width: '100%', padding: '14px', fontSize: '0.96rem', marginTop: '6px' }}
                  >
                    {isSubmitting
                      ? 'Syncing to CRM & Notification Desk...'
                      : activeTab === 'REFERRAL'
                      ? 'Send Qualified Referral to Member CRM'
                      : 'Record Closed Deal & Update Tracker'}
                  </button>
                </form>
              </>
            )}
          </div>
        ) : (
          <div style={{ padding: '44px 32px', textAlign: 'center' }}>
            <div
              style={{
                width: '70px',
                height: '70px',
                borderRadius: '50%',
                background: '#dcfce7',
                color: '#16a34a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px auto'
              }}
            >
              <CheckCircle2 size={40} />
            </div>

            <h3 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
              {submittedInfo.isClosedDeal ? 'Deal Closed & Recorded!' : 'Referral Delivered to CRM!'}
            </h3>
            <p style={{ color: '#475569', maxWidth: '440px', margin: '0 auto 22px auto', fontSize: '0.9rem', lineHeight: '1.6' }}>
              <strong>{submittedInfo.targetOwner}</strong> ({submittedInfo.targetBusiness}) has been alerted via Dashboard &amp; Email notification, and this connect is synced live.
            </p>

            <button onClick={onClose} className="btn btn-primary" style={{ padding: '10px 28px' }}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
