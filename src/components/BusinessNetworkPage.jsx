import React from 'react';
import { ArrowLeft, Building2, TrendingUp, Sparkles } from 'lucide-react';
import ConnectTrackerSection from './ConnectTrackerSection';
import BusinessDirectory from './BusinessDirectory';
import PartnerBenefits from './PartnerBenefits';

export default function BusinessNetworkPage({
  connectFeed = [],
  siteSettings,
  onBackHome,
  onOpenLogConnect,
  onSelectBusiness,
  onOpenRegister
}) {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Hero Banner */}
      <section
        style={{
          background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 60%, #040a17 100%)',
          color: '#ffffff',
          padding: '155px 0 64px'
        }}
      >
        <div className="container">
          <button
            onClick={onBackHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              backdropFilter: 'blur(12px)',
              color: '#e0f2fe',
              padding: '7px 14px',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              marginBottom: '22px'
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ maxWidth: '740px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(56, 189, 248, 0.18)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#e0f2fe',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: '800',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  marginBottom: '14px'
                }}
              >
                <Building2 size={14} color="#38bdf8" />
                <span>Tirupati Jaycees B2B Network • Zone XXVI (26)</span>
              </div>

              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.95rem)', fontWeight: '900', color: '#ffffff', marginBottom: '12px' }}>
                Business Network & B2B Trade Exchange
              </h1>
              <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: '1.65', margin: 0 }}>
                Explore verified Jaycee-owned businesses across Tirupati, log mutual P2P business connects, and unlock exclusive member-to-member merchant perks.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button onClick={onOpenLogConnect} className="btn btn-gold" style={{ borderRadius: '999px' }}>
                <TrendingUp size={16} />
                <span>Pass Business Connect</span>
              </button>
              <button onClick={onOpenRegister} className="btn btn-outline-white" style={{ borderRadius: '999px' }}>
                <Sparkles size={16} />
                <span>List Your Enterprise</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Complete Searchable Business Directory */}
      <BusinessDirectory
        onSelectBusiness={onSelectBusiness}
        onOpenRegister={onOpenRegister}
        hidePageCta={true}
      />

      {/* Referral Desk / B2B Trade Tracker */}
      <ConnectTrackerSection
        connectFeed={connectFeed}
        siteSettings={siteSettings}
        onOpenLogConnect={onOpenLogConnect}
        hidePageCta={true}
      />

      {/* Tirupati Partner Perks */}
      <PartnerBenefits />
    </div>
  );
}
