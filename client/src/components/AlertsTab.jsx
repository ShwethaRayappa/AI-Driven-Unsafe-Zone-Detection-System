import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, MessageSquare, Send, Phone, Clock, ExternalLink, Bot, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { safetyAPI } from '../services/api';
import api from '../services/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const AlertsTab = () => {
  const { isDark } = useTheme();

  // SOS History
  const [sosHistory, setSosHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Legal Chat Assistant
  const [chatMessages, setChatMessages] = useState([
    { role: 'bot', text: 'Hello! I am your SheSecure Legal & Safety Assistant. Ask me about women safety laws, zero FIR, helpline protocols, or legal protections.' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Fetch SOS History on mount
  useEffect(() => {
    fetchSOSHistory();
  }, []);

  const fetchSOSHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/sos/history');
      if (res.data && res.data.sosHistory) {
        setSosHistory(res.data.sosHistory);
      }
    } catch (e) {
      console.warn("Could not fetch SOS history:", e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingMessage) return;

    const userText = chatInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userText }]);
    setChatInput('');
    setSendingMessage(true);

    try {
      const res = await safetyAPI.askLegalBot(userText);
      const reply = res.data?.response || "I am here to guide your safety rights under Indian Law.";
      setChatMessages(prev => [...prev, { role: 'bot', text: reply }]);
    } catch (err) {
      // Intelligent fallback responses for safety
      let fallbackReply = "Under Indian Criminal Law (BNS/CrPC), you can register a Zero FIR at any police station regardless of jurisdiction. For emergency assistance dial 112.";
      if (userText.toLowerCase().includes('fir') || userText.toLowerCase().includes('police')) {
        fallbackReply = "A Zero FIR allows you to lodge a complaint at any police station irrespective of where the incident took place. It is later transferred to the relevant police precinct.";
      } else if (userText.toLowerCase().includes('harass') || userText.toLowerCase().includes('stalk')) {
        fallbackReply = "Stalking and harassment are cognizable offenses under Indian law. You have the right to request woman police officers and file complaints via National Women Helpline 1091.";
      }
      setChatMessages(prev => [...prev, { role: 'bot', text: fallbackReply }]);
    } finally {
      setSendingMessage(false);
    }
  };

  return (
    <div className="space-y-4 px-4 py-2 pb-8">
      {/* 1. Header Card */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
          <ShieldAlert size={18} strokeWidth={2.5} />
        </div>
        <div>
          <h2 className="text-xl font-black tracking-tight text-white dark:text-white light:text-slate-900">
            Safety Alerts & Records
          </h2>
          <p className="text-[11px] text-gray-400">Real-time incident advisories and emergency history</p>
        </div>
      </div>

      {/* 2. Active Safety Advisories */}
      <section className="space-y-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500 px-1">
          Active Safety Advisories
        </h3>

        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1.5">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            <span>Caution Zone: Majestic Bus Terminal Area</span>
          </div>
          <p className="text-[11px] text-gray-300 dark:text-gray-300 light:text-slate-700 leading-relaxed">
            Historical incident cluster and reduced illumination noted after 10:00 PM. Arterial route recommended.
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2.5 text-xs text-amber-300">
          <AlertTriangle size={16} className="text-amber-400 flex-shrink-0" />
          <span>Night travel advisory: Share live tracking with trusted contacts for late journeys.</span>
        </div>
      </section>

      {/* 3. SOS Event History */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500">
            Emergency SOS History
          </h3>
          <button onClick={fetchSOSHistory} className="text-[10px] text-pink-400 font-bold hover:underline">
            Refresh
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 space-y-2.5">
          {sosHistory.length === 0 ? (
            <div className="text-center py-3 text-xs text-gray-400">
              <CheckCircle size={20} className="text-emerald-400 mx-auto mb-1 opacity-70" />
              <span>No active emergencies. Your past SOS log is clean.</span>
            </div>
          ) : (
            sosHistory.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-white">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    <span>SOS Dispatch Event</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Recent alert'}
                  </p>
                </div>
                {item.trackingUrl && (
                  <a
                    href={item.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[11px] text-pink-400 font-bold hover:underline"
                  >
                    <span>Track</span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. AI Legal & Safety Assistant (Native Mobile Chat) */}
      <section className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <Bot size={15} className="text-purple-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500">
            AI Legal & Safety Assistant
          </h3>
        </div>

        <div className="rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 overflow-hidden flex flex-col h-[340px] shadow-sm">
          {/* Chat Messages Log */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5 text-xs">
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-2xl leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-tr-none'
                      : 'bg-white/10 dark:bg-white/10 light:bg-slate-100 text-gray-200 dark:text-gray-200 light:text-slate-800 rounded-tl-none border border-white/5'
                  }`}
                >
                  <p className="text-xs">{msg.text}</p>
                </div>
              </div>
            ))}
            {sendingMessage && (
              <div className="flex justify-start">
                <div className="bg-white/10 text-gray-300 p-2.5 rounded-2xl rounded-tl-none text-xs flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-pink-400 animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-pink-400 animate-bounce delay-100"></div>
                  <div className="w-2 h-2 rounded-full bg-pink-400 animate-bounce delay-200"></div>
                </div>
              </div>
            )}
          </div>

          {/* Chat Input Bar */}
          <form onSubmit={handleSendMessage} className="p-2 border-t border-white/10 flex items-center gap-1.5 bg-[#0d0e26]/50">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about FIR, legal rights, safety..."
              className="flex-1 px-3 py-2 rounded-xl bg-[#1a1b3a] dark:bg-[#1a1b3a] light:bg-slate-50 border border-white/10 text-xs text-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingMessage || !chatInput.trim()}
              className="w-8 h-8 rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white flex items-center justify-center flex-shrink-0 active:scale-95 transition-all"
            >
              <Send size={13} />
            </button>
          </form>
        </div>
      </section>

      {/* 5. Emergency Helpline Directory */}
      <section className="space-y-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500 px-1">
          Official Emergency Numbers
        </h3>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <a href="tel:112" className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-gray-300 hover:text-white">
            <span>National Emergency</span>
            <span className="font-mono font-bold text-rose-400">112</span>
          </a>
          <a href="tel:1091" className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-gray-300 hover:text-white">
            <span>Women Helpline</span>
            <span className="font-mono font-bold text-pink-400">1091</span>
          </a>
          <a href="tel:1098" className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-gray-300 hover:text-white">
            <span>Child Helpline</span>
            <span className="font-mono font-bold text-amber-400">1098</span>
          </a>
          <a href="tel:108" className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-gray-300 hover:text-white">
            <span>Ambulance</span>
            <span className="font-mono font-bold text-emerald-400">108</span>
          </a>
        </div>
      </section>
    </div>
  );
};

export default AlertsTab;
