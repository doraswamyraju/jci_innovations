import React from 'react';
import {
  TrendingUp,
  Coins,
  Handshake,
  CheckCircle2,
  Building,
  ArrowRight,
  PlusCircle,
  Package,
  ShieldCheck
} from 'lucide-react';
import { computeActualChapterMetrics } from '../utils/siteSettings';

export default function ConnectTrackerSection({
  connectFeed = [],
  siteSettings,
  onOpenLogConnect,
  onOpenBusinessNetworkPage,
  hidePageCta = false
}) {
  const isLiveMetrics = siteSettings?.publicB2BMode === 'LIVE_METRICS';
  const metrics = computeActualChapterMetrics(connectFeed);

  return (
    <section
      id="connect-tracker"
      className="section-padding"
      style={{
        background: 'linear-gradient(180deg, #090e17 0%, #0d1b33 100%)',
        color: 'white',
        position: 'relative'
      }}
    >
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <div className="badge-tag badge-gold">
            {isLiveMetrics ? <Coins size={14} /> : <Handshake size={14} />}
            <span>
              {isLiveMetrics ? 'Live Jaycee B2B Value Tracker' : 'Jaycee Member-to-Member Referral Desk'}
            </span>
          </div>
          <h2 className="section-title" style={{ color: '#ffffff' }}>
            {isLiveMetrics
              ? 'Tirupati Jaycees Business Connect & Value Tracker'
              : 'Member-to-Member Referral & Business Desk'}
          </h2>
          <p className="section-subtitle" style={{ color: '#94a3b8' }}>
            {isLiveMetrics
              ? 'Live verified connects, active member storefronts, and real closed business transactions logged across JCI Tirupati Innovations.'
              : 'Discover verified Jaycee-owned enterprises, open dedicated product & service storefronts, and pass direct warm referrals to fellow chapter members.'}
          </p>
        </div>

        {/* Top 3 Metric Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px',
            marginBottom: '40px'
          }}
        >
          {/* Card 1 */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(217, 119, 6, 0.05) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: '20px',
              padding: '28px',
              backdropFilter: 'blur(10px)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isLiveMetrics ? 'Actual Verified Closed Value' : 'Verified Member Storefronts'}
              </span>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(245, 158, 11, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
                {isLiveMetrics ? <Coins size={22} /> : <Building size={22} />}
              </div>
            </div>
            <div style={{ fontSize: '2.4rem', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.02em', marginBottom: '8px' }}>
              {isLiveMetrics ? metrics.formattedFullINR : `${metrics.businessesCount} Businesses`}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              {isLiveMetrics
                ? `${metrics.closedDealsCount} verified closed ${metrics.closedDealsCount === 1 ? 'deal' : 'deals'} recorded`
                : 'Each with a dedicated multi-page mini-website'}
            </div>
          </div>

          {/* Card 2 */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(3, 105, 161, 0.05) 100%)',
              border: '1px solid rgba(2, 132, 199, 0.35)',
              borderRadius: '20px',
              padding: '28px',
              backdropFilter: 'blur(10px)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isLiveMetrics ? 'Actual Connects Passed' : 'Catalog Offerings Live'}
              </span>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(2, 132, 199, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8' }}>
                {isLiveMetrics ? <Handshake size={22} /> : <Package size={22} />}
              </div>
            </div>
            <div style={{ fontSize: '2.4rem', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.02em', marginBottom: '8px' }}>
              {isLiveMetrics
                ? `${metrics.connectsCount} ${metrics.connectsCount === 1 ? 'Connect' : 'Connects'}`
                : `${metrics.offeringsCount} Offerings`}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              {isLiveMetrics
                ? 'Live qualified referrals & closed deals logged'
                : 'Direct pricing & enquiry pages per product or service'}
            </div>
          </div>

          {/* Card 3 */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.05) 100%)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '20px',
              padding: '28px',
              backdropFilter: 'blur(10px)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {isLiveMetrics ? 'Actual Listed Businesses' : 'Verified Chapter Directory'}
              </span>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34d399' }}>
                <ShieldCheck size={22} />
              </div>
            </div>
            <div style={{ fontSize: '2.4rem', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.02em', marginBottom: '8px' }}>
              {isLiveMetrics ? `${metrics.businessesCount} Businesses` : `${metrics.approvedMembersCount} Jaycees`}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              {isLiveMetrics
                ? `${metrics.approvedMembersCount} approved Jaycees in Zone XXVI (26)`
                : 'Active verified members in JCI Zone XXVI (26)'}
            </div>
          </div>
        </div>

        {/* Bottom Panel: Either Referral Workflow (Option 3) OR Live Verified Activity Feed (LIVE_METRICS) */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '24px',
            padding: '30px',
            backdropFilter: 'blur(16px)'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px',
              flexWrap: 'wrap',
              gap: '16px'
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={20} color="#f59e0b" />
                {isLiveMetrics ? 'Recent Verified B2B Deals & Connects' : 'How Jaycee Business Connects Work'}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                {isLiveMetrics
                  ? 'Real connects and closed transactions recorded by chapter members'
                  : 'All connects and closed deals passed here are stored securely for chapter verification'}
              </p>
            </div>

            <button
              onClick={onOpenLogConnect}
              className="btn btn-gold btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <PlusCircle size={16} />
              <span>Pass a Connect / Log Deal</span>
            </button>
          </div>

          {!isLiveMetrics ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '16px'
              }}
            >
              {[
                {
                  step: '01',
                  title: 'Explore Member Storefronts',
                  desc: 'Open any Jaycee’s dedicated webpage to inspect their business profile, offerings, pricing, or enquiry options.'
                },
                {
                  step: '02',
                  title: 'Pass a Warm Connect',
                  desc: 'Introduce trusted clients, corporate buyers, or peers directly using our structured referral log.'
                },
                {
                  step: '03',
                  title: 'Build Real Chapter Impact',
                  desc: 'Every referral and closed business outcome is logged transparently for member recognition & Super Admin audit.'
                }
              ].map((item) => (
                <div
                  key={item.step}
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '16px',
                    padding: '20px'
                  }}
                >
                  <div style={{ fontSize: '0.74rem', fontWeight: '900', color: '#fbbf24', letterSpacing: '0.08em', marginBottom: '6px' }}>
                    STEP {item.step}
                  </div>
                  <div style={{ fontSize: '1.02rem', fontWeight: '800', color: '#ffffff', marginBottom: '6px' }}>
                    {item.title}
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: 0, lineHeight: '1.55' }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          ) : metrics.realConnects.length === 0 ? (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px dashed rgba(255, 255, 255, 0.18)',
                borderRadius: '16px',
                padding: '32px 20px',
                textAlign: 'center'
              }}
            >
              <Handshake size={32} color="#38bdf8" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#ffffff', marginBottom: '6px' }}>
                No Verified Connects Logged Yet
              </div>
              <p style={{ fontSize: '0.86rem', color: '#94a3b8', maxWidth: '460px', margin: '0 auto 16px' }}>
                Be the first member to pass a qualified business connect or record a closed transaction for JCI Tirupati Innovations.
              </p>
              <button onClick={onOpenLogConnect} className="btn btn-gold btn-sm">
                <PlusCircle size={15} />
                <span>Log First Connect</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {metrics.realConnects.map((feed) => (
                <div
                  key={feed.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '16px',
                    padding: '18px 24px',
                    flexWrap: 'wrap',
                    gap: '16px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #0284c7 0%, #005696 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white'
                      }}
                    >
                      <Handshake size={22} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '700', color: '#f8fafc', fontSize: '0.98rem' }}>
                          {feed.fromMember} ({feed.fromChapter})
                        </span>
                        <ArrowRight size={14} color="#f59e0b" />
                        <span style={{ fontWeight: '700', color: '#38bdf8', fontSize: '0.98rem' }}>
                          {feed.toMember} ({feed.toChapter})
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '2px' }}>
                        Deal: <strong>{feed.category}</strong> • <span style={{ color: '#64748b' }}>{feed.timeAgo}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: '800', color: feed.status === 'CLOSED_WON' ? '#10b981' : '#38bdf8' }}>
                        {feed.valueINR}
                      </div>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.72rem',
                          fontWeight: '800',
                          color: feed.status === 'CLOSED_WON' ? '#059669' : '#0284c7',
                          background: feed.status === 'CLOSED_WON' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(2, 132, 199, 0.15)',
                          padding: '2px 8px',
                          borderRadius: '99px'
                        }}
                      >
                        <CheckCircle2 size={12} />
                        {feed.status === 'CLOSED_WON' ? 'CLOSED DEAL' : 'REFERRAL LOGGED'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {!hidePageCta && onOpenBusinessNetworkPage && (
          <div style={{ textAlign: 'center', marginTop: '34px' }}>
            <button
              onClick={onOpenBusinessNetworkPage}
              className="btn btn-gold"
              style={{ borderRadius: '999px', padding: '13px 28px' }}
            >
              <span>Open Full Business Network & Referral Desk Page</span>
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
