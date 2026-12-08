import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';
import { User, Phone, MapPin, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  
  // Display authenticated user information (no hardcoded personal fallback data)
  const displayName = user?.name || "User";

  return (
    <div className={`w-[340px] h-screen border-r flex flex-col p-10 fixed left-0 top-0 z-30 transition-colors duration-300 ${
      isDark ? 'bg-[#0d0e26] border-white/5' : 'bg-white border-slate-200 shadow-xl shadow-slate-200/50'
    }`}>
      {/* Profile Section */}
      <div className="flex flex-col gap-10 mb-10">
        <div className="flex items-center gap-5">
            <div className="w-20 h-20 bg-gradient-to-br from-[#7c3aed] to-[#d946ef] rounded-3xl flex items-center justify-center shadow-[0_0_20px_rgba(124,58,237,0.4)]">
                <User size={40} className="text-white" strokeWidth={1.5} />
            </div>
            <div>
                <h3 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{displayName}</h3>
                <p className={`text-sm font-medium tracking-wide ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>SafeRoute Profile</p>
            </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-6 pl-2">
            <div className={`flex items-center gap-5 group cursor-default ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                  isDark ? 'bg-white/5 group-hover:bg-white/10' : 'bg-slate-100 group-hover:bg-slate-200/80 text-indigo-600'
                }`}>
                    <Phone size={22} />
                </div>
                <span className="text-lg font-medium tracking-tighter">{user?.phone || "No phone linked"}</span>
            </div>
            
            <div className={`flex items-center gap-5 group cursor-default ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                  isDark ? 'bg-white/5 group-hover:bg-white/10' : 'bg-slate-100 group-hover:bg-slate-200/80 text-pink-600'
                }`}>
                    <MapPin size={22} />
                </div>
                <span className="text-lg font-medium tracking-tighter">{user?.address || "No address specified"}</span>
            </div>
        </div>
      </div>

      {/* Navigation / Theme Section */}
      <div className="my-auto space-y-4">
        <div className={`p-4 rounded-2xl border flex items-center justify-between ${
          isDark ? 'bg-[#131429] border-white/5' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex flex-col">
            <span className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>Appearance</span>
            <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
              {isDark ? 'Dark Mode' : 'Light Mode'}
            </span>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {/* Logout Section */}
      <motion.button 
        onClick={logout}
        whileHover={{ x: 5 }}
        className="flex items-center gap-4 text-[#e11d48] font-bold text-lg p-5 rounded-2xl bg-[#e11d48]/5 border border-[#e11d48]/10 hover:bg-[#e11d48]/10 transition-all mt-auto"
      >
        <div className="w-6 h-6 border-2 border-[#e11d48] rounded-md flex items-center justify-center">
            <LogOut size={14} className="rotate-180 ml-[1px]" />
        </div>
        Logout
      </motion.button>

      {/* Bottom Small Logo */}
      <div className="mt-8 flex items-center justify-between">
        <div className={`w-10 h-10 border rounded-full flex items-center justify-center ${
          isDark ? 'bg-white/5 border-white/5' : 'bg-slate-100 border-slate-200'
        }`}>
           <span className={`font-black italic text-xl ${isDark ? 'text-white/50' : 'text-slate-400'}`}>N</span>
        </div>
        <span className={`text-xs font-semibold ${isDark ? 'text-gray-600' : 'text-slate-400'}`}>SheSecure v2.0</span>
      </div>
    </div>
  );
};

export default Sidebar;
