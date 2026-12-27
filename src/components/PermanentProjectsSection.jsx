import React, { useEffect, useState } from 'react';
import { ArrowRight, Heart, MapPin, Users, Sparkles } from 'lucide-react';
import dogFeedersPoster from '../assets/dog-feeders-poster.jpg';
import { DatabaseService } from '../services/databaseService';

export default function PermanentProjectsSection({ onOpenDogFeeders }) {
  const [stats, setStats] = useState({
    activeLocations: 0,
    totalLocations: 0,
    approvedDonors: 0,
    approvedVolunteers: 0
  });

  useEffect(() => {
    let active = true;
    DatabaseService.getDogFeeders(null).then((res) => {
      if (active && res?.ok && res.data?.stats) {
        setStats(res.data.stats);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="permanent-projects"
      className="section-padding"
      style={{
        background: 'linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%)',
        position: 'relative'
      }}
    >
      <div className="container">
        <div className="section-header">
          <div className="badge-tag badge-gold">
            <Sparkles size={13} />
            <span>Lifelong Community Impact</span>
          </div>
          <h2 className="section-title">Our Permanent Projects</h2>
          <p className="section-subtitle">
            Sustained initiatives by JCI Tirupati Innovations built for year-round impact across Tirupati with public participation, sponsors &amp; volunteers.
          </p>
        </div>

        {/* Dog Feeders for Tirupati Featured Card */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #bae6fd',
            borderRadius: '26px',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0, 86, 150, 0.1)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            alignItems: 'center'
          }}
        >
          <div
            onClick={onOpenDogFeeders}
            style={{ background: '#091a38', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
          >
            <img
              src={dogFeedersPoster}
              alt="Dog Feeders for Tirupati — JCI Tirupati Innovations"
              style={{ width: '100%', maxHeight: '430px', objectFit: 'contain', borderRadius: '16px', display: 'block' }}
            />
          </div>

          <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fef3c7', color: '#92400e', padding: '5px 12px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', alignSelf: 'flex-start' }}>
              <Heart size={13} />
              <span>PERMANENT INITIATIVE • LIVE CITY MAP</span>
            </div>

            <h3 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: '900', color: '#0b1f44', margin: 0, lineHeight: '1.15' }}>
              Dog Feeders for Tirupati
            </h3>

            <p style={{ fontSize: '0.96rem', color: '#475569', lineHeight: '1.65', margin: 0 }}>
              Installing food &amp; water dispenser units across Tirupati for community dogs through transparent donor sponsorships, city-wide map tracking, and local volunteer care.
            </p>

            {/* Live Impact Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginTop: '4px' }}>
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '14px', padding: '12px', textAlign: 'center' }}>
                <MapPin size={16} color="#059669" style={{ marginBottom: '4px' }} />
                <div style={{ fontSize: '1.3rem', fontWeight: '900', color: '#065f46' }}>{stats.totalLocations}</div>
                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#047857' }}>Map Units</div>
              </div>
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '14px', padding: '12px', textAlign: 'center' }}>
                <Heart size={16} color="#d97706" style={{ marginBottom: '4px' }} />
                <div style={{ fontSize: '1.3rem', fontWeight: '900', color: '#92400e' }}>{stats.approvedDonors}</div>
                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#b45309' }}>Donors</div>
              </div>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '12px', textAlign: 'center' }}>
                <Users size={16} color="#005696" style={{ marginBottom: '4px' }} />
                <div style={{ fontSize: '1.3rem', fontWeight: '900', color: '#0b1f44' }}>{stats.approvedVolunteers}</div>
                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#0369a1' }}>Volunteers</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
              <button
                type="button"
                onClick={onOpenDogFeeders}
                className="btn btn-gold"
                style={{ borderRadius: '999px', padding: '12px 24px', fontWeight: '800' }}
              >
                <span>Open Live Map, Donors &amp; Support</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
