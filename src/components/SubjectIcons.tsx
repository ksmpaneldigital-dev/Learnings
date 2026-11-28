import React from 'react';

export function SubjectArtwork({ iconKey, className = 'w-14 h-14' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'books':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#EAF2FF" />
          <rect x="14" y="34" width="36" height="11" rx="3" fill="#2563EB" />
          <rect x="16" y="23" width="32" height="10" rx="3" fill="#F59E0B" />
          <rect x="15" y="12" width="34" height="10" rx="3" fill="#10B981" />
          <rect x="18" y="37" width="26" height="3" rx="1.5" fill="#DBEAFE" />
          <rect x="20" y="26" width="22" height="3" rx="1.5" fill="#FEF3C7" />
        </svg>
      );
    case 'calculator':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#E0F2FE" />
          <rect x="16" y="10" width="32" height="44" rx="6" fill="#0284C7" />
          <rect x="20" y="15" width="24" height="10" rx="2" fill="#BAE6FD" />
          <circle cx="24" cy="32" r="3" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="3" fill="#FFFFFF" />
          <circle cx="40" cy="32" r="3" fill="#FFC928" />
          <circle cx="24" cy="40" r="3" fill="#FFFFFF" />
          <circle cx="32" cy="40" r="3" fill="#FFFFFF" />
          <rect x="37" y="37" width="6" height="12" rx="2.5" fill="#20C66B" />
          <circle cx="24" cy="47" r="3" fill="#FFFFFF" />
          <circle cx="32" cy="47" r="3" fill="#FFFFFF" />
        </svg>
      );
    case 'atom':
    case 'flask':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#ECFDF5" />
          <path d="M23 14h6v12l8 16a4 4 0 0 1-3.6 5.8H18.6A4 4 0 0 1 15 42l8-16V14z" fill="#38BDF8" fillOpacity="0.28" stroke="#0284C7" strokeWidth="2.5" />
          <path d="M17.5 40h17l3.2 5.5a2 2 0 0 1-1.7 3H16a2 2 0 0 1-1.7-3L17.5 40z" fill="#0EA5E9" />
          <path d="M40 16h5v16a5 5 0 0 1-10 0V16h5z" fill="#F43F5E" fillOpacity="0.2" stroke="#E11D48" strokeWidth="2.2" />
          <rect x="36" y="27" width="8" height="10" rx="4" fill="#F43F5E" />
        </svg>
      );
    case 'dna':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#DCFCE7" />
          <path d="M20 14c0 12 24 12 24 24M44 14c0 12-24 12-24 24M20 38c0 6 8 10 24 12M44 38c0 6-8 10-24 12" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <line x1="24" y1="19" x2="40" y2="19" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="24" y1="32" x2="40" y2="32" stroke="#0EA5E9" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="24" y1="45" x2="40" y2="45" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'globe':
    case 'map':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#FEF3C7" />
          <circle cx="32" cy="30" r="16" fill="#38BDF8" />
          <path d="M23 21c4-1 7 2 8 6s-4 7-3 11 6 5 9 2c2-2 5-6 3-11s-7-9-11-10" fill="#20C66B" />
          <path d="M22 49h20M32 46v3" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'flag':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#FEE2E2" />
          <rect x="13" y="17" width="38" height="28" rx="4" fill="#1D4ED8" />
          <path d="M13 17l38 28M51 17L13 45" stroke="#FFFFFF" strokeWidth="5.5" />
          <path d="M13 17l38 28M51 17L13 45" stroke="#DC2626" strokeWidth="2.5" />
          <path d="M32 17v28M13 31h38" stroke="#FFFFFF" strokeWidth="7" />
          <path d="M32 17v28M13 31h38" stroke="#DC2626" strokeWidth="4" />
        </svg>
      );
    case 'laptop':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#E0E7FF" />
          <rect x="15" y="16" width="34" height="24" rx="3" fill="#1E293B" />
          <rect x="18" y="19" width="28" height="18" rx="1.5" fill="#38BDF8" />
          <path d="M24 25l4 3-4 3M31 31h6" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M11 43h42l-3 5H14l-3-5z" fill="#64748B" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="14" fill="#F3E8FF" />
          <path d="M32 14l4.5 9.5 10.5 1.5-7.5 7.3 1.8 10.4L32 37.8l-9.3 4.9 1.8-10.4-7.5-7.3 10.5-1.5L32 14z" fill="#8B5CF6" />
        </svg>
      );
  }
}

export function RightTriangleDiagram({ className = 'w-56 h-40' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 175" className={className} role="img" aria-label="Right triangle with sides a, b, and c">
      <polygon
        points="60,25 60,135 215,135"
        fill="rgba(18, 85, 232, 0.08)"
        stroke="#1E293B"
        className="dark:stroke-slate-200"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polyline
        points="60,117 78,117 78,135"
        fill="none"
        stroke="#1255E8"
        strokeWidth="2.2"
      />
      <text x="40" y="88" className="fill-slate-800 dark:fill-slate-200 text-lg font-semibold italic">
        b
      </text>
      <text x="135" y="158" className="fill-slate-800 dark:fill-slate-200 text-lg font-semibold italic">
        a
      </text>
      <text x="148" y="72" className="fill-slate-800 dark:fill-slate-200 text-lg font-semibold italic">
        c
      </text>
    </svg>
  );
}
