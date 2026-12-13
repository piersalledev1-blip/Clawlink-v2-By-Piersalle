import React from 'react';

interface ClawlinkAiIconProps {
  className?: string;
}

/**
 * Crisp geometric Clawlink AI emblem (4 curved segmented pincers/swirl, matching WhatsApp Business AI button proportions)
 */
export const ClawlinkAiIcon: React.FC<ClawlinkAiIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Top-left curved claw */}
    <path d="M9.5 4.2C6.4 5 4.2 7.2 3.8 10.3" />
    <path d="M9.5 4.2L9.2 8.4" />
    {/* Top-right curved claw */}
    <path d="M19.8 9.5C19 6.4 16.8 4.2 13.7 3.8" />
    <path d="M19.8 9.5L15.6 9.2" />
    {/* Bottom-right curved claw */}
    <path d="M14.5 19.8C17.6 19 19.8 16.8 20.2 13.7" />
    <path d="M14.5 19.8L14.8 15.6" />
    {/* Bottom-left curved claw */}
    <path d="M4.2 14.5C5 17.6 7.2 19.8 10.3 20.2" />
    <path d="M4.2 14.5L8.4 14.8" />
    {/* Inner core spark */}
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
  </svg>
);
