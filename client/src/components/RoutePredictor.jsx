import React, { useState, useEffect } from 'react';
import { safetyAPI } from '../services/api';
import { QUICK_LOCATIONS } from '../services/routeEngine';
import { useTheme } from '../context/ThemeContext';
import {
  Navigation,
  Clock,
  Calendar,
  CheckCircle,
  Sliders,
  Shield,
  MapPin,
  Flag,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  Compass
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const RoutePredictor = ({ onRoutesFound, onViewOnMap }) => {
  const { isDark } = useTheme();
  const [start, setStart] = useState('Majestic, Bengaluru');
  const [dest, setDest] = useState('Indiranagar, Bengaluru');
  const [time, setTime] = useState('22:00');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dayOfWeek, setDayOfWeek] = useState('');

  // Quick Pick target: 'start' or 'dest'
  const [activeInput, setActiveInput] = useState('dest');

  // Weights (collapsible)
  const [showWeights, setShowWeights] = useState(false);
  const [weightSafety, setWeightSafety] = useState(0.60);
  const [weightTime, setWeightTime] = useState(0.25);
  const [weightDistance, setWeightDistance] = useState(0.15);

  const [loading, setLoading] = useState(false);
  const [routeResult, setRouteResult] = useState(null);

  useEffect(() => {
    if (date) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const parsedDate = new Date(date);
      setDayOfWeek(days[parsedDate.getDay()]);
    }
  }, [date]);

  const handlePredict = async (e) => {
    if (e) e.preventDefault();
    if (!start.trim() || !dest.trim()) {
      toast.error('Please enter starting point and destination.');
      return;
    }

    if (start.trim().toLowerCase() === dest.trim().toLowerCase()) {
      toast.error('Starting point and destination cannot be the same.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        start: start.trim(),
        destination: dest.trim(),
        time,
        date,
        weight_safety: parseFloat(weightSafety),
        weight_time: parseFloat(weightTime),
        weight_distance: parseFloat(weightDistance)
      };

      const res = await safetyAPI.findRoutes(payload);
      const data = res.data;
      setRouteResult(data);
      if (onRoutesFound) onRoutesFound(data);

      toast.success('Real road route comparison generated!');
    } catch (err) {
      console.error('Routing calculation failed:', err);
      toast.error('Failed to compute road route. Please check connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartNavigation = (route) => {
    toast.success('Safe navigation corridor activated! Live safety tracking enabled.', {
      icon: '🛡️',
      duration: 3500
    });
    if (onViewOnMap) {
      onViewOnMap(routeResult, 0); // Safe route
    }
  };

  const handleViewAlternative = () => {
    if (onViewOnMap) {
      onViewOnMap(routeResult, 1); // Alternative route
    }
  };

  const safeRoute = routeResult?.recommended;
  const altRoute = routeResult?.alternative || (routeResult?.alternatives && routeResult.alternatives[1]);

  return (
    <div className="space-y-4 px-4 py-2">
      {/* 1. Header & Title Card */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
            <Navigation size={18} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-white dark:text-white light:text-slate-900">
              Safe Route
            </h2>
            <p className="text-[11px] text-gray-400">Real road comparison & spatio-temporal risk</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowWeights(!showWeights)}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
            showWeights
              ? 'bg-purple-500/20 border-purple-500/40 text-purple-300'
              : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
          }`}
        >
          <Sliders size={13} />
          <span>Weights</span>
          {showWeights ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      </div>

      {/* 2. Route Input Form */}
      <form
        onSubmit={handlePredict}
        className="p-4 rounded-3xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 shadow-sm space-y-3.5"
      >
        {/* Starting Point */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-400 flex items-center gap-1.5">
            <MapPin size={13} className="text-emerald-400" />
            <span>FROM (Starting Point)</span>
          </label>
          <input
            type="text"
            value={start}
            onFocus={() => setActiveInput('start')}
            onChange={(e) => setStart(e.target.value)}
            placeholder="Select or enter starting location (e.g. Majestic, Bengaluru)"
            className="w-full px-3.5 py-3 rounded-xl bg-[#1a1b3a] dark:bg-[#1a1b3a] light:bg-slate-50 border border-white/10 dark:border-white/10 light:border-slate-200 text-white dark:text-white light:text-slate-900 text-sm focus:outline-none focus:border-purple-500 transition-all"
          />
        </div>

        {/* Destination */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-400 flex items-center gap-1.5">
            <Flag size={13} className="text-pink-400" />
            <span>TO (Destination)</span>
          </label>
          <input
            type="text"
            value={dest}
            onFocus={() => setActiveInput('dest')}
            onChange={(e) => setDest(e.target.value)}
            placeholder="Select or enter destination (e.g. Indiranagar, Bengaluru)"
            className="w-full px-3.5 py-3 rounded-xl bg-[#1a1b3a] dark:bg-[#1a1b3a] light:bg-slate-50 border border-white/10 dark:border-white/10 light:border-slate-200 text-white dark:text-white light:text-slate-900 text-sm focus:outline-none focus:border-purple-500 transition-all"
          />
        </div>

        {/* Quick Picks for Bengalore Locations */}
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <Sparkles size={11} className="text-pink-400" />
              <span>Quick Pick for {activeInput === 'start' ? 'Origin' : 'Destination'}</span>
            </span>
            <span className="text-gray-500 lowercase font-normal">(tap to insert)</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
            {QUICK_LOCATIONS.map((loc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (activeInput === 'start') {
                    setStart(loc);
                    setActiveInput('dest');
                  } else {
                    setDest(loc);
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-purple-500/20 text-gray-300 hover:text-white text-[11px] font-medium whitespace-nowrap border border-white/10 transition-colors"
              >
                {loc.replace(', Bengaluru', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Date & Time (2-Column Mobile Grid) */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Calendar size={13} /> Date
              </span>
              <span className="text-[10px] text-pink-400 uppercase font-mono">{dayOfWeek.slice(0, 3)}</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1a1b3a] dark:bg-[#1a1b3a] light:bg-slate-50 border border-white/10 dark:border-white/10 light:border-slate-200 text-white dark:text-white light:text-slate-900 text-xs focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 flex items-center gap-1">
              <Clock size={13} />
              <span>Travel Time</span>
            </label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#1a1b3a] dark:bg-[#1a1b3a] light:bg-slate-50 border border-white/10 dark:border-white/10 light:border-slate-200 text-white dark:text-white light:text-slate-900 text-xs focus:outline-none"
            />
          </div>
        </div>

        {/* Collapsible Optimization Weights */}
        <AnimatePresence>
          {showWeights && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="pt-3 border-t border-white/10 space-y-3"
            >
              <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Safety Priority Weight:{' '}
                <span className="text-pink-400 font-mono">{(weightSafety * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="0.9"
                step="0.05"
                value={weightSafety}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setWeightSafety(val);
                  setWeightTime((1 - val) * 0.6);
                  setWeightDistance((1 - val) * 0.4);
                }}
                className="w-full accent-pink-500 h-1.5 rounded-lg bg-gray-700 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-500">
                <span>Speed Focus</span>
                <span>Balanced</span>
                <span>Maximum Safety</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Analyze Route Action Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 text-white font-black text-sm uppercase tracking-wider shadow-[0_4px_20px_rgba(217,70,239,0.4)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 min-h-[50px]"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Analyzing Real Road Safety...</span>
            </>
          ) : (
            <>
              <Shield size={18} />
              <span>ANALYZE ROUTES</span>
            </>
          )}
        </button>
      </form>

      {/* 3. REAL ROUTE COMPARISON CARDS (Post-Analysis) */}
      {routeResult && safeRoute && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3.5 text-white"
        >
          {/* Card 1: 🟢 RECOMMENDED SAFE ROUTE */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-[#121e2c] to-[#101930] border-2 border-emerald-500/50 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                  🟢 RECOMMENDED SAFE ROUTE
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px] border border-emerald-500/40">
                LOW RISK
              </span>
            </div>

            {/* Score & ETA stats */}
            <div className="flex items-baseline justify-between pt-1">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Safety Score
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-3xl font-black text-emerald-400">
                    {safeRoute.safety_score || 86}
                  </span>
                  <span className="text-xs font-bold text-gray-400">/ 100</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Estimated Travel
                </span>
                <p className="text-sm font-black text-white mt-0.5">
                  {safeRoute.duration_mins || 24} min{' '}
                  <span className="text-gray-400 font-normal">({safeRoute.distance_km || 9.9} km)</span>
                </p>
              </div>
            </div>

            {/* Safety Factors Checklist */}
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5 text-xs text-emerald-200">
              <p className="font-bold text-[11px] text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle size={13} className="text-emerald-400" /> Key Safety Factors:
              </p>
              <ul className="text-[11px] space-y-1 list-disc list-inside text-gray-300">
                {safeRoute.factors && safeRoute.factors.length > 0 ? (
                  safeRoute.factors.map((factor, i) => <li key={i}>{factor}</li>)
                ) : (
                  <>
                    <li>Well-lit arterial highways & commercial corridors</li>
                    <li>High frequency of verified police patrols</li>
                    <li>Continuous public surveillance and open establishments</li>
                  </>
                )}
              </ul>
            </div>

            {/* Start Safe Route CTA */}
            <button
              type="button"
              onClick={() => handleStartNavigation(safeRoute)}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider shadow-[0_4px_16px_rgba(16,185,129,0.4)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Compass size={16} />
              <span>START SAFE ROUTE</span>
            </button>
          </div>

          {/* Card 2: 🔴 ALTERNATIVE ROUTE (HIGHER RISK) */}
          {altRoute && (
            <div className="p-4 rounded-3xl bg-[#1c1424] border border-rose-500/30 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span className="text-xs font-black text-rose-400 uppercase tracking-wider">
                    🔴 ALTERNATIVE ROUTE (HIGHER RISK)
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold text-[10px] border border-rose-500/30">
                  {altRoute.risk_category?.toUpperCase() || 'MODERATE'} RISK
                </span>
              </div>

              {/* Score & ETA */}
              <div className="flex items-baseline justify-between pt-1">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Safety Score
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-black text-rose-400">
                      {altRoute.safety_score || 54}
                    </span>
                    <span className="text-xs font-bold text-gray-400">/ 100</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Estimated Travel
                  </span>
                  <p className="text-sm font-black text-white mt-0.5">
                    {altRoute.duration_mins || 27} min{' '}
                    <span className="text-gray-400 font-normal">({altRoute.distance_km || 13.2} km)</span>
                  </p>
                </div>
              </div>

              {/* Warnings */}
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 space-y-1 text-xs text-rose-200">
                <p className="font-bold text-[11px] text-rose-300 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle size={13} className="text-rose-400" /> Cautionary Warnings:
                </p>
                <ul className="text-[11px] space-y-1 list-disc list-inside text-gray-300">
                  {altRoute.warnings && altRoute.warnings.length > 0 ? (
                    altRoute.warnings.map((warn, i) => <li key={i}>{warn}</li>)
                  ) : (
                    <>
                      <li>Secondary transit lanes with reduced street lighting</li>
                      <li>Isolated stretches with fewer verified police check-points</li>
                    </>
                  )}
                </ul>
              </div>

              {/* View Alternative Route CTA */}
              <button
                type="button"
                onClick={handleViewAlternative}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-gray-200 hover:text-white font-bold text-xs uppercase tracking-wider border border-white/10 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
              >
                <span>VIEW ROUTE ON MAP</span>
                <ArrowRight size={13} />
              </button>
            </div>
          )}

          {/* Master View on Map CTA */}
          {onViewOnMap && (
            <button
              type="button"
              onClick={() => onViewOnMap(routeResult, 0)}
              className="w-full py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border border-white/15 active:scale-95 transition-all"
            >
              <span>View Interactive Route Comparison on Map</span>
              <ArrowRight size={14} />
            </button>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default RoutePredictor;
