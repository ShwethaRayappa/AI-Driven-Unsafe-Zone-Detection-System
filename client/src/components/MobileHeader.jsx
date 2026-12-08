import React from 'react';
import { Shield, Bell, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const MobileHeader = ({ onNavigateTab, alertCount = 1, onTriggerSOS }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();

  return (
    <header className="sticky top-0 z-30 w-full bg-[#0a0b1e]/90 dark:bg-[#0a0b1e]/90 light:bg-white/90 backdrop-blur-md border-b border-white/5 dark:border-white/5 light:border-slate-200 px-4 py-3 transition-colors duration-200">
      <div className="flex items-center justify-between">
        {/* Left: Brand logo and title */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center shadow-[0_0_15px_rgba(217,70,239,0.35)]">
            <Shield size={20} className="text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black italic tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-pink-500 bg-clip-text text-transparent">
                SheSecure
              </h1>
            </div>
            <div className="flex items-center gap-1.5 -mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                System Operational
              </span>
            </div>
          </div>
        </div>

        {/* Right: Quick actions */}
        <div className="flex items-center gap-2">
          {/* Quick SOS Trigger in Header */}
          {onTriggerSOS && (
            <button
              onClick={onTriggerSOS}
              className="px-2.5 py-1 bg-rose-500/15 border border-rose-500/30 text-rose-400 rounded-lg text-xs font-black tracking-wider flex items-center gap-1 hover:bg-rose-500/25 active:scale-95 transition-all touch-manipulation min-h-[36px]"
              aria-label="Trigger Emergency SOS"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              <span>SOS</span>
            </button>
          )}

          {/* Notifications button */}
          <button
            onClick={() => onNavigateTab('alerts')}
            className="relative w-9 h-9 rounded-xl bg-white/5 dark:bg-white/5 light:bg-slate-100 border border-white/10 dark:border-white/10 light:border-slate-200 flex items-center justify-center text-gray-300 dark:text-gray-300 light:text-slate-700 hover:text-white active:scale-95 transition-all min-h-[36px] min-w-[36px]"
            aria-label="View Safety Alerts"
          >
            <Bell size={18} />
            {alertCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-pink-500 rounded-full border-2 border-[#0a0b1e]"></span>
            )}
          </button>

          {/* User Profile Avatar button */}
          <button
            onClick={() => onNavigateTab('profile')}
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center text-pink-400 active:scale-95 transition-all min-h-[36px] min-w-[36px]"
            aria-label="Open Profile Settings"
          >
            <User size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;
