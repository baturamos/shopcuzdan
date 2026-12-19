import React from 'react';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  children: React.ReactNode;
  showBottomNav?: boolean;
  bgClass?: string;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  showBottomNav = false,
  bgClass = 'bg-[#F5F6F8]',
}) => {
  return (
    <div className="min-h-screen w-full bg-[#ECEEF2] sm:bg-[#F5F6F8] flex justify-center">
      <div
        className={`w-full max-w-[480px] min-h-screen ${bgClass} relative shadow-sm sm:border-x sm:border-gray-200/70 flex flex-col ${
          showBottomNav ? 'pb-20' : 'pb-6'
        }`}
      >
        {children}
        {showBottomNav && <BottomNav />}
      </div>
    </div>
  );
};
