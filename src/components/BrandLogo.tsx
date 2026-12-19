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

  if (resolvedUrl && !imgFailed) {
    const imgContainer =
      size === 'sm'
        ? 'h-9 max-w-[140px] px-2 py-1 rounded-xl'
        : size === 'lg'
          ? 'h-14 sm:h-16 max-w-[240px] px-4 py-2 rounded-2xl'
          : 'h-11 max-w-[180px] px-3 py-1.5 rounded-xl';

    return (
      <div
        title={siteName}
        className={`${imgContainer} bg-white border border-orange-200/70 inline-flex items-center justify-center shadow-xs overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={resolvedUrl}
          alt={siteName}
          onError={() => setImgFailed(true)}
          className="h-full w-auto max-w-full object-contain"
        />
      </div>
    );
  }

  const fallbackSize =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const iconClasses =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div
      title={siteName}
      className={`${fallbackSize} rounded-2xl bg-gradient-to-br from-[#FF6000] via-[#FF7A00] to-[#FF922B] text-white flex items-center justify-center shadow-[0_4px_14px_rgba(255,96,0,0.3)] shrink-0 ${className}`}
    >
      <Wallet className={iconClasses} />
    </div>
  );
};
