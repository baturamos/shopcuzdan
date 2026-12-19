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
    <header className="sticky top-0 z-20 bg-white border-b border-gray-100 h-13 px-3 flex items-center justify-between">
      <div className="w-16 flex items-center">
        {showBack && (
          <button
            type="button"
            onClick={handleBack}
            aria-label="Geri"
            className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-[#111827] hover:bg-gray-100 active:scale-95 transition"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
      </div>
      <h1 className="text-[16px] font-semibold text-[#111827] truncate text-center flex-1">
        {title}
      </h1>
      <div className="w-16 flex items-center justify-end">{rightSlot}</div>
    </header>
  );
};
