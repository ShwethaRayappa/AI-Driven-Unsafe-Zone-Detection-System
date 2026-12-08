import React from 'react';
import { Home, Navigation, MapPin, Bell, User } from 'lucide-react';

const BottomNav = ({ activeTab, onTabChange, alertCount = 1 }) => {
  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'route', label: 'Safe Route', icon: Navigation },
    { id: 'map', label: 'Risk Map', icon: MapPin },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: alertCount },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav 
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-[#0d0e26]/95 dark:bg-[#0d0e26]/95 light:bg-white/95 border-t border-white/10 dark:border-white/10 light:border-slate-200 backdrop-blur-xl transition-colors duration-200 safe-area-pb"
    >
      <div className="max-w-md mx-auto px-2 flex items-center justify-around h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 py-1.5 transition-all duration-200 min-h-[48px] touch-manipulation ${
                isActive 
                  ? 'text-pink-500 font-bold scale-105' 
                  : 'text-gray-400 dark:text-gray-400 light:text-slate-500 hover:text-gray-200 font-medium'
              }`}
            >
              {/* Active glow / background pill */}
              {isActive && (
                <span className="absolute -top-1 w-8 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full shadow-[0_0_8px_rgba(236,72,153,0.8)]" />
              )}

              <div className="relative">
                <Icon 
                  size={20} 
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? 'filter drop-shadow-[0_0_6px_rgba(236,72,153,0.5)]' : ''} 
                />
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 bg-[#f43f5e] text-white text-[10px] font-black rounded-full flex items-center justify-center border border-[#0d0e26]">
                    {tab.badge}
                  </span>
                ) : null}
              </div>

              <span className={`text-[11px] mt-1 tracking-tight truncate max-w-[64px] ${isActive ? 'text-pink-400 font-bold' : ''}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
