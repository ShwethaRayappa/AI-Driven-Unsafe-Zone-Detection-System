import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { Info, BookOpen, AlertCircle, Cpu } from 'lucide-react';

const Methodology = () => {
  const { isDark } = useTheme();
  const [methodologyData, setMethodologyData] = useState({
    limitation_statement: "Loading limitation context...",
    environmental_statement: "Loading environmental context...",
    dbscan_statement: "Loading DBSCAN clustering details..."
  });

  useEffect(() => {
    api.get('/methodology')
      .then(res => {
        setMethodologyData(res.data);
      })
      .catch(err => {
        console.error("Error fetching methodology:", err);
      });
  }, []);

  return (
    <div className={`glass-card !rounded-[2.5rem] !p-12 space-y-10 transition-colors duration-300 ${
      isDark ? '!bg-[#131429] border border-white/5 shadow-3xl' : '!bg-white border border-slate-200 shadow-xl shadow-slate-200/50'
    }`}>
      <div className="flex items-center gap-3">
        <BookOpen size={28} className="text-pink-500" strokeWidth={2.5} />
        <h2 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
          System Methodology & Scientific Limitations
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Spatial Proxy Card */}
        <div className={`p-8 rounded-[2rem] space-y-4 border transition-colors ${
          isDark ? 'bg-[#1e203f]/40 border-white/5' : 'bg-slate-50 border-slate-200/80 shadow-sm'
        }`}>
          <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/30 rounded-2xl flex items-center justify-center text-pink-500">
            <AlertCircle size={24} />
          </div>
          <h3 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Derived Spatial Risk Proxies
          </h3>
          <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
            {methodologyData.limitation_statement}
          </p>
          <div className="bg-pink-500/5 text-pink-500 text-xs font-semibold px-4 py-2 rounded-xl inline-block border border-pink-500/15">
            Methodology Category: Proxy Modeling
          </div>
        </div>

        {/* Weather Card */}
        <div className={`p-8 rounded-[2rem] space-y-4 border transition-colors ${
          isDark ? 'bg-[#1e203f]/40 border-white/5' : 'bg-slate-50 border-slate-200/80 shadow-sm'
        }`}>
          <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/30 rounded-2xl flex items-center justify-center text-purple-500">
            <Info size={24} />
          </div>
          <h3 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Environmental Context
          </h3>
          <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
            {methodologyData.environmental_statement}
          </p>
          <div className="bg-purple-500/5 text-purple-600 dark:text-purple-400 text-xs font-semibold px-4 py-2 rounded-xl inline-block border border-purple-500/15">
            Methodology Category: Weather Adjustments
          </div>
        </div>

        {/* DBSCAN Card */}
        <div className={`p-8 rounded-[2rem] space-y-4 border transition-colors ${
          isDark ? 'bg-[#1e203f]/40 border-white/5' : 'bg-slate-50 border-slate-200/80 shadow-sm'
        }`}>
          <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center justify-center text-blue-500">
            <Cpu size={24} />
          </div>
          <h3 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Spatial Density Clustering
          </h3>
          <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
            {methodologyData.dbscan_statement}
          </p>
          <div className="bg-blue-500/5 text-blue-600 dark:text-blue-400 text-xs font-semibold px-4 py-2 rounded-xl inline-block border border-blue-500/15">
            Methodology Category: DBSCAN Spatial Groups
          </div>
        </div>
      </div>

      <div className="p-6 bg-pink-500/5 border border-pink-500/20 rounded-2xl">
        <p className="text-pink-500 text-sm font-bold flex items-center gap-2">
          <span>⚠️</span> Scientific Note: This system is designed for planning assistance. Safety assessments are modeled spatial indicators based on historical aggregates and temporal proxies, not active real-time incident reports.
        </p>
      </div>
    </div>
  );
};

export default Methodology;
