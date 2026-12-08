import React from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldCheck, AlertTriangle, Navigation, MapPin, Users, Phone, ChevronRight, Sparkles, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const HomeTab = ({ onNavigateTab, onTriggerSOS }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();

  const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-4 px-4 py-2">
      {/* 1. "You're Safe" Hero Safety Status Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-[2rem] p-6 bg-gradient-to-br from-[#161838] via-[#1a1b42] to-[#12132b] border border-white/10 shadow-[0_15px_35px_rgba(0,0,0,0.4)] text-white"
      >
        {/* Decorative background glow */}
        <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-gradient-to-br from-emerald-500/20 to-purple-500/20 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-black uppercase tracking-wider mb-3">
              <ShieldCheck size={14} className="text-emerald-400" />
              <span>Current Status: Safe</span>
            </div>
            
            <h2 className="text-3xl font-black tracking-tight text-white">
              You're Safe
            </h2>
            <p className="text-xs text-gray-300 mt-1 max-w-[220px] leading-relaxed">
              SafeRoute real-time intelligence is actively monitoring your surroundings.
            </p>
          </div>

          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 border border-white/15 flex items-center justify-center shadow-[0_0_20px_rgba(217,70,239,0.3)] flex-shrink-0">
            <Shield size={34} className="text-pink-400" strokeWidth={2.2} />
          </div>
        </div>

        <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
          <div className="flex items-center gap-1.5">
            <Clock size={13} className="text-gray-400" />
            <span>Last updated: <strong className="text-gray-200">Just now ({currentTime})</strong></span>
          </div>
          <span className="text-[11px] font-bold text-pink-400">Protected</span>
        </div>
      </motion.div>

      {/* 2. Quick Actions (2-Column Mobile Grid) */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500 px-1">
          Quick Actions
        </h3>

        <div className="grid grid-cols-2 gap-3">
          {/* Action 1: SOS */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onTriggerSOS}
            className="flex flex-col text-left p-4 rounded-2xl bg-gradient-to-br from-rose-950/40 via-[#1f1224] to-[#1a1020] border border-rose-500/30 hover:border-rose-500/60 shadow-[0_8px_20px_rgba(244,63,94,0.15)] transition-all touch-manipulation min-h-[105px]"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(244,63,94,0.5)] mb-3">
              <AlertTriangle size={20} />
            </div>
            <span className="text-base font-black text-rose-300 tracking-tight">
              🚨 SOS
            </span>
            <span className="text-[11px] text-gray-400 font-medium">
              Emergency assistance
            </span>
          </motion.button>

          {/* Action 2: Safe Route */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => onNavigateTab('route')}
            className="flex flex-col text-left p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-purple-500/20 dark:border-purple-500/20 light:border-slate-200 shadow-sm transition-all touch-manipulation min-h-[105px]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(124,58,237,0.4)] mb-3">
              <Navigation size={20} />
            </div>
            <span className="text-base font-black text-white dark:text-white light:text-slate-900 tracking-tight">
              🗺️ Safe Route
            </span>
            <span className="text-[11px] text-gray-400 dark:text-gray-400 light:text-slate-500 font-medium">
              Find safer route
            </span>
          </motion.button>

          {/* Action 3: Risk Map */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => onNavigateTab('map')}
            className="flex flex-col text-left p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-pink-500/20 dark:border-pink-500/20 light:border-slate-200 shadow-sm transition-all touch-manipulation min-h-[105px]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-600 to-rose-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(236,72,153,0.4)] mb-3">
              <MapPin size={20} />
            </div>
            <span className="text-base font-black text-white dark:text-white light:text-slate-900 tracking-tight">
              📍 Risk Map
            </span>
            <span className="text-[11px] text-gray-400 dark:text-gray-400 light:text-slate-500 font-medium">
              View danger zones
            </span>
          </motion.button>

          {/* Action 4: Trusted Contacts */}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => onNavigateTab('profile')}
            className="flex flex-col text-left p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 shadow-sm transition-all touch-manipulation min-h-[105px]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(16,185,129,0.4)] mb-3">
              <Users size={20} />
            </div>
            <span className="text-base font-black text-white dark:text-white light:text-slate-900 tracking-tight">
              👥 Contacts
            </span>
            <span className="text-[11px] text-gray-400 dark:text-gray-400 light:text-slate-500 font-medium">
              Manage trusted list
            </span>
          </motion.button>
        </div>
      </section>

      {/* 3. Live Active Safety Advisory Card */}
      <section 
        onClick={() => onNavigateTab('alerts')}
        className="p-4 rounded-2xl bg-[#f43f5e]/10 border border-[#f43f5e]/30 flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all"
      >
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-[#f43f5e] rounded-full animate-ping flex-shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#f43f5e] font-black uppercase tracking-wider">
                1 Active Caution Zone
              </span>
            </div>
            <p className="text-[11px] text-gray-300 dark:text-gray-300 light:text-slate-700">
              Low-lighting risk identified near Majestic transit hub after 10 PM.
            </p>
          </div>
        </div>
        <ChevronRight size={18} className="text-[#f43f5e] flex-shrink-0" />
      </section>

      {/* 4. Speed Dial Emergency Callers */}
      <section className="space-y-2">
        <h3 className="text-sm font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500 px-1">
          Instant Emergency Call
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <a
            href="tel:112"
            className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 dark:bg-white/5 light:bg-slate-100 border border-white/10 dark:border-white/10 light:border-slate-200 text-white dark:text-white light:text-slate-900 active:scale-95 transition-all min-h-[48px]"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
                <Phone size={16} />
              </div>
              <div>
                <p className="text-xs font-bold leading-tight">National Police</p>
                <p className="text-[11px] font-mono text-rose-400">112</p>
              </div>
            </div>
          </a>

          <a
            href="tel:1091"
            className="flex items-center justify-between p-3.5 rounded-2xl bg-white/5 dark:bg-white/5 light:bg-slate-100 border border-white/10 dark:border-white/10 light:border-slate-200 text-white dark:text-white light:text-slate-900 active:scale-95 transition-all min-h-[48px]"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-pink-500/20 text-pink-400 flex items-center justify-center">
                <Phone size={16} />
              </div>
              <div>
                <p className="text-xs font-bold leading-tight">Women Helpline</p>
                <p className="text-[11px] font-mono text-pink-400">1091</p>
              </div>
            </div>
          </a>
        </div>
      </section>

      {/* 5. Scientific Methodology & AI Assistant Teaser */}
      <section 
        onClick={() => onNavigateTab('alerts')}
        className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/30 to-pink-950/30 border border-purple-500/20 flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Sparkles size={18} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-purple-300">SheSecure Legal & Safety Bot</h4>
            <p className="text-[11px] text-gray-400">Ask safety questions, FIR procedures, and legal rights</p>
          </div>
        </div>
        <ChevronRight size={18} className="text-purple-400" />
      </section>
    </div>
  );
};

export default HomeTab;
