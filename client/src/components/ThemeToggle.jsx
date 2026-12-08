import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';

const ThemeToggle = ({ className = '', showLabel = false }) => {
  const { theme, toggleTheme, isDark } = useTheme();

  return (
    <motion.button
      onClick={toggleTheme}
      whileTap={{ scale: 0.94 }}
      whileHover={{ scale: 1.04 }}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
      className={`relative inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border transition-all duration-300 ${
        isDark
          ? 'bg-[#131429] hover:bg-[#1e203f] border-white/10 text-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.15)]'
          : 'bg-white hover:bg-slate-50 border-slate-200 text-indigo-600 shadow-[0_4px_16px_rgba(79,70,229,0.12)]'
      } ${className}`}
    >
      <div className="relative w-6 h-6 flex items-center justify-center">
        <motion.div
          key={isDark ? 'moon' : 'sun'}
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {isDark ? (
            <Sun size={20} className="text-yellow-400 fill-yellow-400/20" strokeWidth={2.2} />
          ) : (
            <Moon size={19} className="text-indigo-600 fill-indigo-600/20" strokeWidth={2.2} />
          )}
        </motion.div>
      </div>

      {showLabel && (
        <span className={`text-xs font-black uppercase tracking-wider ${
          isDark ? 'text-gray-300' : 'text-slate-700'
        }`}>
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </span>
      )}
    </motion.button>
  );
};

export default ThemeToggle;
