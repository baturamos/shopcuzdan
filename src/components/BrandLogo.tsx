import React from 'react';
import { Wallet } from 'lucide-react';
import { BRAND_NAME } from '../config/brand';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const sizeClasses =
    size === 'sm'
      ? 'w-9 h-9'
      : size === 'lg'
        ? 'w-14 h-14'
        : 'w-11 h-11';
  const iconClasses =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div
      title={BRAND_NAME}
      className={`${sizeClasses} rounded-full bg-gradient-to-br from-[#111827] to-[#374151] text-white flex items-center justify-center shadow-sm ring-2 ring-white shrink-0 ${className}`}
    >
      <Wallet className={iconClasses} />
    </div>
  );
};
