import React from 'react';

/** Glowing white line headphones (matches the kinetic captions). */
export const Headphones: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    style={{ overflow: 'visible', filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.9)) drop-shadow(0 0 26px rgba(150,210,255,0.85))' }}
  >
    <path d="M16 62 V50 A34 34 0 0 1 84 50 V62" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
    <rect x="8" y="56" width="22" height="34" rx="9" fill="#fff" />
    <rect x="70" y="56" width="22" height="34" rx="9" fill="#fff" />
  </svg>
);

export const SendIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    <path d="M6 23 L42 8 L32 42 L23 28 Z" fill="#fff" />
    <path d="M23 28 L42 8" stroke="#2F86FF" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const Ticks: React.FC<{ color: string; size?: number }> = ({ color, size = 26 }) => (
  <svg width={size * 1.4} height={size} viewBox="0 0 28 20">
    <path d="M2 11 L7 16 L16 5" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M11 14 L13 16 L22 5" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
