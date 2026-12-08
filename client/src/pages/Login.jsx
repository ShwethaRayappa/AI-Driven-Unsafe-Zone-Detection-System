import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getBaseURL, checkHealth } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Server, Activity, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const Login = () => {
  // Always strictly start empty on fresh open
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [customServerUrl, setCustomServerUrl] = useState(localStorage.getItem('shesecure_api_url') || '');
  const [isPinging, setIsPinging] = useState(false);
  const [connStatus, setConnStatus] = useState('checking'); // 'checking' | 'online' | 'error'

  const { login } = useAuth();
  const navigate = useNavigate();

  const verifyConnection = async () => {
    const result = await checkHealth();
    setConnStatus(result.ok ? 'online' : 'error');
  };

  useEffect(() => {
    setPhone('');
    verifyConnection();
  }, []);

  const validateIndianPhone = (phoneNumber) => {
    const cleanNumber = phoneNumber.trim().replace(/\s+/g, '');
    const regex = /^[6-9]\d{9}$/;
    if (!regex.test(cleanNumber)) {
      return false;
    }
    if (/^([0-9])\1{9}$/.test(cleanNumber)) {
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const trimmedPhone = phone.trim().replace(/[-+\s()]/g, '');
    if (!trimmedPhone) {
      toast.error('Please enter your contact number.');
      return;
    }

    if (!validateIndianPhone(trimmedPhone)) {
      toast.error('Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).');
      return;
    }

    setIsSubmitting(true);
    const loadingToastId = toast.loading('Logging in...');

    try {
      await login(trimmedPhone);
      toast.dismiss(loadingToastId);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.dismiss(loadingToastId);
      const friendlyMessage = getErrorMessage(err, 'Login failed. Check your phone number or sign up.');
      toast.error(friendlyMessage, { duration: 6000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestConnection = async () => {
    setIsPinging(true);
    const testToastId = toast.loading('Pinging backend server...');
    const result = await checkHealth();
    setIsPinging(false);
    toast.dismiss(testToastId);

    if (result.ok) {
      setConnStatus('online');
      toast.success(`Connected successfully! Server is active (${result.data?.message || 'OK'}).`, { duration: 5000 });
    } else {
      setConnStatus('error');
      const errDetail = getErrorMessage(result.error);
      toast.error(`Connection failed: ${errDetail}`, { duration: 6000 });
    }
  };

  const handleSaveServerUrl = () => {
    if (customServerUrl && customServerUrl.trim()) {
      let formatted = customServerUrl.trim();
      if (!formatted.startsWith('http://') && !formatted.startsWith('https://')) {
        if (/^(\d{1,3}\.){3}\d{1,3}/.test(formatted)) {
          formatted = 'http://' + formatted;
        } else {
          formatted = 'https://' + formatted;
        }
      }
      if (!formatted.endsWith('/api')) {
        formatted = formatted.replace(/\/+$/, '') + '/api';
      }
      localStorage.setItem('shesecure_api_url', formatted);
      toast.success(`Server URL updated: ${formatted}`);
      handleTestConnection();
    } else {
      localStorage.removeItem('shesecure_api_url');
      toast.success('Reset to default Cloud URL');
      handleTestConnection();
    }
    setShowServerConfig(false);
  };

  return (
    <div className="h-screen w-full flex items-center justify-center relative overflow-hidden bg-[#0a0b1e]">
      {/* Top right Server Settings Icon */}
      <div className="absolute top-8 right-8 z-20">
        <button
          type="button"
          onClick={() => setShowServerConfig(true)}
          title="Server Settings"
          className="p-3 rounded-2xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <Settings size={20} />
        </button>
      </div>

      {/* Background Gradients */}
      <div className="absolute top-[-20%] right-[-10%] w-[60%] h-[60%] bg-purple-900/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[60%] h-[60%] bg-pink-900/10 blur-[150px] rounded-full pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card w-[450px] text-center !p-16 border border-white/5 shadow-3xl !bg-[#131429] relative z-10"
      >
        <h1 className="brand-logo mb-2 tracking-tighter">
          <span className="text-white">She</span>
          <span className="text-neon">Secure</span>
        </h1>
        <h2 className="text-3xl font-bold mb-2 text-white">
          Welcome Back
        </h2>
        <p className="text-lg mb-6 text-gray-400">
          Log in to access safe routes and alerts.
        </p>

        {/* Live Backend Connection Status */}
        <div className="flex items-center justify-center gap-2 mb-6">
          <span className={`w-2.5 h-2.5 rounded-full ${
            connStatus === 'online' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' :
            connStatus === 'error' ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' :
            'bg-amber-400 animate-pulse'
          }`} />
          <span className={`text-xs font-bold tracking-wider uppercase ${
            connStatus === 'online' ? 'text-emerald-400' :
            connStatus === 'error' ? 'text-rose-400' :
            'text-amber-400'
          }`}>
            {connStatus === 'online' ? 'Online' : connStatus === 'error' ? 'Offline' : 'Connecting...'}
          </span>
        </div>

        {connStatus === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-start gap-3 text-xs text-left"
          >
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">Backend Unreachable ({getBaseURL()})</p>
              <p className="mt-1 text-rose-300/80">
                Please verify your mobile network or internet connection.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowServerConfig(true)}
              className="text-xs underline font-bold text-white shrink-0"
            >
              Configure
            </button>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8" autoComplete="off">
          <div className="text-left">
            <label className="block text-sm font-semibold mb-3 text-gray-400">
              Contact Number
            </label>
            <input
              type="tel"
              maxLength={10}
              autoComplete="off"
              data-form-type="other"
              placeholder="Enter your 10-digit mobile number"
              disabled={isSubmitting}
              className="w-full rounded-2xl px-6 py-5 transition-all !bg-[#131429] border border-white/10 text-white placeholder:text-gray-600 focus:border-purple-500/50"
              value={phone}
              onChange={(e) => {
                const numericOnly = e.target.value.replace(/\D/g, '');
                setPhone(numericOnly);
              }}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full btn-neon py-5 rounded-2xl text-xl font-bold tracking-wide disabled:opacity-50"
          >
            {isSubmitting ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="mt-10 text-lg text-gray-400">
          New User? <Link to="/signup" className="text-[#a78bfa] font-bold hover:underline">Sign Up</Link>
        </p>
      </motion.div>
      
      {/* Footer Logo Icon */}
      <div className="absolute bottom-8 left-8">
        <div className="w-10 h-10 bg-[#e11d48] rounded-full flex items-center justify-center shadow-lg transform rotate-[-5deg]">
           <span className="text-white font-black italic text-xl">N</span>
        </div>
      </div>

      {/* Server Settings Dark Modal */}
      <AnimatePresence>
        {showServerConfig && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setShowServerConfig(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card w-full max-w-md !p-8 !bg-[#131429] border border-white/10 shadow-2xl relative text-left"
            >
              <button
                type="button"
                onClick={() => setShowServerConfig(false)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                  <Server size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Cloud Server Settings</h3>
                  <p className="text-xs text-gray-400">Current Base: {getBaseURL()}</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-gray-400">
                    Production API URL:
                  </label>
                  <input
                    type="text"
                    placeholder="https://<your-service>.onrender.com/api"
                    className="w-full rounded-xl px-4 py-3 font-mono text-sm !bg-[#1a1b3a] border border-white/10 text-white placeholder:text-gray-600 focus:border-purple-500/50"
                    value={customServerUrl}
                    onChange={(e) => setCustomServerUrl(e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-gray-500 leading-normal">
                  • <strong>Custom Cloud URL:</strong> <code>https://&lt;your-app&gt;.onrender.com/api</code><br />
                  Works worldwide from any phone on mobile data or Wi-Fi.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveServerUrl}
                  className="flex-1 btn-neon py-3 rounded-xl font-bold text-xs"
                >
                  Save URL
                </button>
                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isPinging}
                  className="px-3 py-3 rounded-xl font-bold text-xs bg-purple-600/30 border border-purple-500/40 text-purple-200 hover:bg-purple-600/50 flex items-center gap-1"
                >
                  <Activity size={14} />
                  Ping
                </button>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('shesecure_api_url');
                    setCustomServerUrl('');
                    toast.success('Reset to default Cloud URL');
                    setShowServerConfig(false);
                  }}
                  className="px-3 py-3 rounded-xl font-bold text-xs border border-white/10 text-gray-400 hover:bg-white/5"
                >
                  Reset
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;
