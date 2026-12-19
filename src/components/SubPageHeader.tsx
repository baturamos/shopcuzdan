import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

interface SubPageHeaderProps {
  title: string;
  backTo?: string;
  rightSlot?: React.ReactNode;
  showBack?: boolean;
}

export const SubPageHeader: React.FC<SubPageHeaderProps> = ({
  title,
  backTo,
  rightSlot,
  showBack = true,
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 md:static z-20 bg-white/85 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none border-b border-neutral-200/70 md:border-none h-14 px-3.5 md:px-0 md:pt-5 md:pb-2 flex items-center justify-between">
      <div className="w-20 flex items-center">
        {showBack && (
          <button
            type="button"
            onClick={handleBack}
            aria-label="Geri"
            className="w-9 h-9 -ml-1 md:ml-0 rounded-xl bg-neutral-100/80 md:bg-white border border-transparent md:border-neutral-200/80 md:shadow-2xs flex items-center justify-center text-neutral-900 hover:border-neutral-300 hover:bg-neutral-100 active:scale-95 transition"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
          </button>
        )}
      </div>
      <h1 className="text-[15px] md:text-lg font-extrabold text-neutral-950 tracking-tight truncate text-center flex-1">
        {title}
      </h1>
      <div className="w-20 flex items-center justify-end">{rightSlot}</div>
    </header>
  );
};
