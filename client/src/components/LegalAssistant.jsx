import React, { useState } from 'react';
import { safetyAPI } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, X, Bot } from 'lucide-react';

const LegalAssistant = () => {
  const { isDark } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Hello! I am your SheSecure Legal Assistant. How can I help you today?' }
  ]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await safetyAPI.askLegalBot(input);
      setMessages(prev => [...prev, { role: 'bot', text: res.data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', text: 'Sorry, I am having trouble connecting.' }]);
    }
    setLoading(false);
  };

  return (
    <>
      {/* Bot Icon precisely next to SOS */}
      <button 
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-10 right-40 w-24 h-24 rounded-full shadow-2xl flex items-center justify-center z-[90] transition-all transform hover:scale-110 ${
          isDark 
            ? 'bg-[#1e203f] border border-white/10 text-gray-400 hover:text-white' 
            : 'bg-white border border-slate-200 text-indigo-600 hover:text-indigo-700 shadow-indigo-500/15'
        }`}
      >
        <MessageSquare size={40} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-40 right-10 w-[450px] h-[650px] rounded-[2.5rem] z-[110] border flex flex-col overflow-hidden shadow-4xl transition-colors duration-300 ${
              isDark 
                ? '!bg-[#131429] border-white/5 shadow-black/80' 
                : '!bg-white border-slate-200 shadow-2xl shadow-indigo-500/10'
            }`}
          >
            <div className={`p-8 border-b flex items-center justify-between transition-colors ${
              isDark ? 'bg-[#1e203f] border-white/5' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-gradient-to-br from-[#7c3aed] to-[#d946ef] rounded-2xl flex items-center justify-center shadow-lg">
                    <Bot size={32} className="text-white" />
                </div>
                <div>
                    <h3 className={`text-xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      Legal Assistant
                    </h3>
                    <p className={`text-sm font-bold tracking-widest uppercase ${isDark ? 'text-gray-500' : 'text-slate-400'}`}>
                      SafeRoute AI Engine
                    </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className={`${isDark ? 'text-gray-500 hover:text-white' : 'text-slate-400 hover:text-slate-700'}`}>
                <X size={32} />
              </button>
            </div>

            <div className={`flex-1 overflow-y-auto p-10 space-y-8 ${isDark ? 'bg-[#131429]' : 'bg-slate-50/50'}`}>
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-6 rounded-[2rem] text-lg font-medium leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-[#7c3aed] text-white rounded-tr-none shadow-xl' 
                      : isDark 
                        ? 'bg-[#1a1b3a] text-gray-200 rounded-tl-none border border-white/10' 
                        : 'bg-white text-slate-800 rounded-tl-none border border-slate-200 shadow-sm'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className={`p-6 rounded-[2rem] text-lg italic font-bold animate-pulse ${
                    isDark ? 'bg-[#1a1b3a] text-gray-400' : 'bg-white text-slate-400 border border-slate-200'
                  }`}>
                    Bot is thinking...
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={sendMessage} className={`p-8 border-t flex gap-4 transition-colors ${
              isDark ? 'border-white/5 bg-[#0d0e26]' : 'border-slate-200 bg-white'
            }`}>
              <input 
                type="text" 
                className={`flex-1 rounded-2xl px-6 py-5 text-lg transition-all ${
                  isDark 
                    ? '!bg-[#1a1b3a] border border-white/10 text-white focus:border-purple-500/50' 
                    : '!bg-slate-50 border border-slate-200 text-slate-900 focus:border-purple-500'
                }`}
                placeholder="Ask about women safety laws..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button className="bg-[#7c3aed] p-5 rounded-2xl text-white hover:bg-purple-600 transition-all shadow-lg hover:shadow-purple-500/20">
                <Send size={28} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default LegalAssistant;
