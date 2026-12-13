import React from 'react';
import { User, Users } from 'lucide-react';

interface AvatarProps {
  src?: string;
  name: string;
  isGroup?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  bgColor?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-9 h-9',
  sm: 'w-10 h-10',
  md: 'w-[52px] h-[52px]',
  lg: 'w-[54px] h-[54px]',
  xl: 'w-28 h-28',
};

const ICON_SIZE_MAP = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-6 h-6',
  lg: 'w-6 h-6',
  xl: 'w-12 h-12',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  isGroup = false,
  size = 'md',
  bgColor = '#2a3942',
  className = '',
}) => {
  const sizeClass = SIZE_MAP[size];
  const iconClass = ICON_SIZE_MAP[size];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-[#1f2c33] ${className}`}
      />
    );
  }

  // Authentic WhatsApp Business fallback silhouette when user has not uploaded a profile photo
  return (
    <div
      className={`${sizeClass} rounded-full shrink-0 flex items-center justify-center text-[#cfd8dc] ${className}`}
      style={{ backgroundColor: bgColor }}
      aria-label={name}
    >
      {isGroup ? (
        <Users className={`${iconClass} opacity-90`} />
      ) : (
        <User className={`${iconClass} opacity-90`} />
      )}
    </div>
  );
};
