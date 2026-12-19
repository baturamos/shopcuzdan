import React, { useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
import { BRAND_NAME } from '../config/brand';
import { useAuth } from '../context/AuthContext';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'header' | 'auth' | 'footer';
  srcOverride?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'header',
  srcOverride,
  className = '',
}) => {
  const { settings } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  const siteName = settings.site_name?.trim() || BRAND_NAME;
  const resolvedUrl =
    srcOverride !== undefined
      ? srcOverride.trim()
      : variant === 'header'
        ? (settings.header_logo_url?.trim() || settings.auth_logo_url?.trim() || '')
        : (settings.auth_logo_url?.trim() || settings.header_logo_url?.trim() || '');

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUrl]);

  const sizeClasses =
    size === 'sm'
      ? 'w-9 h-9'
      : size === 'lg'
        ? 'w-14 h-14'
        : 'w-11 h-11';
  const iconClasses =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  if (resolvedUrl && !imgFailed) {
    return (
      <div
        title={siteName}
        className={`${sizeClasses} rounded-2xl bg-white border border-slate-200/80 p-1 flex items-center justify-center shadow-[0_2px_8px_rgba(15,23,42,0.06)] overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={resolvedUrl}
          alt={siteName}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      title={siteName}
      className={`${sizeClasses} rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(15,23,42,0.18)] ring-1 ring-white/20 shrink-0 ${className}`}
    >
      <Wallet className={iconClasses} />
    </div>
  );
};
