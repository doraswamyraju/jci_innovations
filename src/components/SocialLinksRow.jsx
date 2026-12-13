import React from 'react';
import { normalizeSocialUrl } from '../utils/memberData';

export const MEMBER_SOCIAL_PLATFORMS = [
  {
    id: 'instagram',
    label: 'Instagram',
    placeholder: '@yourbusiness or https://instagram.com/...',
    hoverBg: '#e1306c',
    lightBg: '#fdf2f8',
    lightColor: '#db2777',
    lightBorder: '#fbcfe8',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    )
  },
  {
    id: 'facebook',
    label: 'Facebook',
    placeholder: 'Page name or https://facebook.com/...',
    hoverBg: '#1877f2',
    lightBg: '#eff6ff',
    lightColor: '#1d4ed8',
    lightBorder: '#bfdbfe',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.19 2.24.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
      </svg>
    )
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'Profile slug or https://linkedin.com/in/...',
    hoverBg: '#0a66c2',
    lightBg: '#f0f9ff',
    lightColor: '#0369a1',
    lightBorder: '#bae6fd',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    )
  },
  {
    id: 'youtube',
    label: 'YouTube',
    placeholder: '@channel or https://youtube.com/...',
    hoverBg: '#dc2626',
    lightBg: '#fef2f2',
    lightColor: '#dc2626',
    lightBorder: '#fecaca',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.5 20.5 12 20.5 12 20.5s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z" />
      </svg>
    )
  },
  {
    id: 'x',
    label: 'X / Twitter',
    placeholder: '@handle or https://x.com/...',
    hoverBg: '#0f172a',
    lightBg: '#f8fafc',
    lightColor: '#0f172a',
    lightBorder: '#cbd5e1',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    )
  }
];

export function MemberSocialLinks({ links = {}, size = 'sm', theme = 'light', showLabels = false }) {
  const entries = MEMBER_SOCIAL_PLATFORMS.map((p) => {
    const raw = links?.[p.id];
    const href = normalizeSocialUrl(raw, p.id);
    return href ? { ...p, href } : null;
  }).filter(Boolean);

  if (entries.length === 0) return null;

  const iconSize = size === 'sm' ? 14 : 16;
  const dim = size === 'sm' ? '30px' : '36px';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}
    >
      {entries.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          title={`Visit on ${item.label}`}
          aria-label={`Visit on ${item.label}`}
          style={{
            height: dim,
            width: showLabels ? 'auto' : dim,
            padding: showLabels ? '0 11px' : 0,
            borderRadius: showLabels ? '999px' : '10px',
            background: theme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : item.lightBg,
            border: `1px solid ${theme === 'dark' ? 'rgba(255, 255, 255, 0.24)' : item.lightBorder}`,
            color: theme === 'dark' ? '#f8fafc' : item.lightColor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            textDecoration: 'none',
            fontSize: '0.75rem',
            fontWeight: '700',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = item.hoverBg;
            e.currentTarget.style.borderColor = item.hoverBg;
            e.currentTarget.style.color = '#ffffff';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = theme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : item.lightBg;
            e.currentTarget.style.borderColor = theme === 'dark' ? 'rgba(255, 255, 255, 0.24)' : item.lightBorder;
            e.currentTarget.style.color = theme === 'dark' ? '#f8fafc' : item.lightColor;
            e.currentTarget.style.transform = 'none';
          }}
        >
          {item.icon(iconSize)}
          {showLabels && <span>{item.label}</span>}
        </a>
      ))}
    </div>
  );
}

const SOCIAL_HANDLES = [
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/profile.php?id=61597126713656',
    hoverBg: '#1877f2',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.19 2.24.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
      </svg>
    )
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/jcitirupatiinnovations',
    hoverBg: '#e1306c',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    )
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/jci-tirupati-innovations',
    hoverBg: '#0a66c2',
    icon: (size) => (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    )
  }
];

export default function SocialLinksRow({ variant = 'topbar' }) {
  const isTopbar = variant === 'topbar';
  const size = isTopbar ? 13 : 17;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: isTopbar ? '6px' : '10px' }}>
      {SOCIAL_HANDLES.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          title={`JCI Tirupati Innovations on ${item.label}`}
          aria-label={`JCI Tirupati Innovations on ${item.label}`}
          style={{
            width: isTopbar ? '24px' : '36px',
            height: isTopbar ? '24px' : '36px',
            borderRadius: isTopbar ? '999px' : '11px',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            color: '#e0f2fe',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            textDecoration: 'none',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = item.hoverBg;
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.6)';
            e.currentTarget.style.color = '#ffffff';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
            e.currentTarget.style.color = '#e0f2fe';
            e.currentTarget.style.transform = 'none';
          }}
        >
          {item.icon(size)}
        </a>
      ))}
    </div>
  );
}
