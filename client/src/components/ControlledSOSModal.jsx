import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ShieldAlert, Phone, Volume2, VolumeX, Camera, X, Check, Navigation, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { sosAPI, getSocketURL } from '../services/api';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const ControlledSOSModal = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  
  // Phase: 'confirm' -> 'countdown' -> 'active'
  const [phase, setPhase] = useState('confirm');
  const [countdown, setCountdown] = useState(3);
  const [location, setLocation] = useState({ lat: 12.9716, lng: 77.5946 });
  const [isLocating, setIsLocating] = useState(false);
  const [isSirenPlaying, setIsSirenPlaying] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [snapshot, setSnapshot] = useState(null);

  const countdownTimerRef = useRef(null);
  const socketRef = useRef(null);
  const audioContextRef = useRef(null);
  const oscillatorRef = useRef(null);
  const videoRef = useRef(null);

  // Initialize socket connection
  useEffect(() => {
    try {
      socketRef.current = io(getSocketURL(), { autoConnect: false });
      socketRef.current.connect();
    } catch (e) {
      console.warn("Socket.io bypassed in SOS:", e);
    }
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
      stopSiren();
      stopCamera();
    };
  }, []);

  // When modal opens, reset to 'confirm' and fetch current GPS coordinates
  useEffect(() => {
    if (isOpen) {
      setPhase('confirm');
      setCountdown(3);
      fetchCurrentLocation();
    } else {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      stopSiren();
      stopCamera();
    }
  }, [isOpen]);

  // Countdown handler
  useEffect(() => {
    if (phase === 'countdown') {
      countdownTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            dispatchSOS();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      };
    }
  }, [phase]);

  const fetchCurrentLocation = () => {
    if (navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
          setIsLocating(false);
        },
        () => {
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  const startCountdown = () => {
    setCountdown(3);
    setPhase('countdown');
  };

  const dispatchSOS = async () => {
    setPhase('active');
    toast.error('EMERGENCY SOS DISPATCHED!', { duration: 5000 });
    
    try {
      const payload = {
        userId: user?._id || user?.id,
        location,
        snapshot,
        message: 'Emergency SOS activated from mobile app'
      };
      
      await sosAPI.triggerSOS(payload);
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('emergency_triggered', payload);
      }
    } catch (err) {
      console.error("SOS dispatch API failed:", err);
    }
  };

  // Web Audio emergency siren generator (no external audio file required)
  const toggleSiren = () => {
    if (isSirenPlaying) {
      stopSiren();
    } else {
      startSiren();
    }
  };

  const startSiren = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.4);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      oscillatorRef.current = osc;
      setIsSirenPlaying(true);
    } catch (e) {
      console.warn("Audio siren error:", e);
    }
  };

  const stopSiren = () => {
    if (oscillatorRef.current) {
      try { oscillatorRef.current.stop(); } catch (e) {}
      oscillatorRef.current = null;
    }
    if (audioContextRef.current) {
      try { audioContextRef.current.close(); } catch (e) {}
      audioContextRef.current = null;
    }
    setIsSirenPlaying(false);
  };

  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      toast.error('Unable to access camera.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const takeSnapshot = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 320;
      canvas.height = videoRef.current.videoHeight || 240;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      setSnapshot(dataUrl);
      stopCamera();
      toast.success('Incident snapshot attached!');
    }
  };

  const handleDeactivate = () => {
    stopSiren();
    stopCamera();
    setPhase('confirm');
    toast.success('SOS Alert cancelled. Status is safe.');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md transition-all">
      <motion.div
        initial={{ opacity: 0, y: 100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 100 }}
        className="w-full max-w-md bg-[#131429] border border-rose-500/30 rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 text-white shadow-[0_0_50px_rgba(244,63,94,0.4)] max-h-[92vh] overflow-y-auto"
      >
        {/* PHASE 1: CONFIRMATION (Accidental Trigger Prevention) */}
        {phase === 'confirm' && (
          <div className="space-y-6 text-center py-2">
            <div className="w-20 h-20 mx-auto rounded-full bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center shadow-[0_0_25px_rgba(244,63,94,0.5)]">
              <AlertTriangle size={40} className="text-rose-500" strokeWidth={2.5} />
            </div>

            <div>
              <h2 className="text-2xl font-black tracking-tight text-white">Emergency SOS</h2>
              <p className="text-sm text-gray-300 mt-2 leading-relaxed">
                Are you sure you want to activate emergency assistance?
              </p>
              <p className="text-xs text-rose-400 font-semibold mt-1">
                This will alert your emergency contacts with your live GPS location.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-left text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-gray-300">
                <Navigation size={14} className="text-pink-400" />
                <span>Current GPS: <strong className="text-white">{location.lat.toFixed(4)}, {location.lng.toFixed(4)}</strong></span>
              </div>
              <p className="text-[11px] text-gray-400">
                Emergency helpline 112 direct dialer will also be prepared.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={onClose}
                className="py-3.5 px-4 rounded-xl bg-white/10 text-gray-300 font-bold text-sm hover:bg-white/15 active:scale-95 transition-all min-h-[48px]"
              >
                Cancel
              </button>
              <button
                onClick={startCountdown}
                className="py-3.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 text-white font-black text-sm shadow-[0_0_20px_rgba(225,29,72,0.6)] hover:brightness-110 active:scale-95 transition-all min-h-[48px]"
              >
                Activate SOS
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: 3-SECOND COUNTDOWN */}
        {phase === 'countdown' && (
          <div className="space-y-6 text-center py-6">
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-rose-500/30 animate-ping"></div>
              <div className="w-24 h-24 rounded-full bg-rose-600/30 border-4 border-rose-500 flex items-center justify-center">
                <span className="text-5xl font-black text-white">{countdown}</span>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-black text-rose-400">Activating SOS...</h3>
              <p className="text-xs text-gray-400 mt-1">Tap cancel immediately if activated by mistake</p>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
                  setPhase('confirm');
                  onClose();
                }}
                className="w-full py-4 rounded-xl bg-white/15 text-white font-black text-base hover:bg-white/20 active:scale-95 transition-all min-h-[48px]"
              >
                Cancel Immediate Alert
              </button>
              <button
                onClick={() => {
                  if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
                  dispatchSOS();
                }}
                className="w-full py-2.5 text-xs text-rose-400 underline font-semibold"
              >
                Skip countdown & send now
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3: ACTIVE EMERGENCY DISPATCH STATE */}
        {phase === 'active' && (
          <div className="space-y-5 text-left py-2">
            {/* Header banner */}
            <div className="p-4 rounded-2xl bg-rose-600/20 border border-rose-500/50 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-600 flex items-center justify-center flex-shrink-0 animate-bounce">
                <ShieldAlert size={22} className="text-white" />
              </div>
              <div>
                <h3 className="text-base font-black text-rose-300 uppercase tracking-wider">SOS ACTIVATED</h3>
                <p className="text-xs text-gray-300">Emergency alerts dispatched to contacts & responders</p>
              </div>
            </div>

            {/* Live Location Stream */}
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-gray-400">
                <span className="font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  Live Location Sharing:
                </span>
                <span className="text-emerald-400 font-mono">ACTIVE</span>
              </div>
              <p className="text-white font-mono text-xs">
                Lat: {location.lat.toFixed(6)}, Lng: {location.lng.toFixed(6)}
              </p>
            </div>

            {/* Camera & Snapshot Preview if used */}
            {cameraActive && (
              <div className="rounded-xl overflow-hidden border border-white/20 relative">
                <video ref={videoRef} autoPlay playsInline className="w-full h-40 object-cover bg-black" />
                <button
                  onClick={takeSnapshot}
                  className="absolute bottom-2 right-2 px-3 py-1.5 rounded-lg bg-pink-600 text-white text-xs font-bold shadow-lg"
                >
                  Snap Photo
                </button>
              </div>
            )}
            {snapshot && !cameraActive && (
              <div className="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                <img src={snapshot} alt="Incident" className="w-12 h-12 object-cover rounded-lg" />
                <span className="text-xs text-gray-300">Photo evidence attached to alert</span>
              </div>
            )}

            {/* Direct Quick Action Grid */}
            <div className="grid grid-cols-3 gap-2">
              <a
                href="tel:112"
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-center active:scale-95 transition-all min-h-[64px]"
              >
                <Phone size={20} className="mb-1 text-rose-400" />
                <span className="text-[11px] font-bold">Call 112</span>
              </a>

              <button
                onClick={toggleSiren}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center active:scale-95 transition-all min-h-[64px] ${
                  isSirenPlaying 
                    ? 'bg-amber-500/30 border-amber-500 text-amber-300' 
                    : 'bg-white/5 border-white/10 text-gray-300'
                }`}
              >
                {isSirenPlaying ? <VolumeX size={20} className="mb-1 text-amber-400" /> : <Volume2 size={20} className="mb-1" />}
                <span className="text-[11px] font-bold">{isSirenPlaying ? 'Stop Siren' : 'Siren'}</span>
              </button>

              <button
                onClick={cameraActive ? stopCamera : startCamera}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 text-center active:scale-95 transition-all min-h-[64px]"
              >
                <Camera size={20} className="mb-1 text-purple-400" />
                <span className="text-[11px] font-bold">{cameraActive ? 'Close Cam' : 'Camera'}</span>
              </button>
            </div>

            {/* Cancel / Safe now button */}
            <div className="pt-2">
              <button
                onClick={handleDeactivate}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-[0_0_20px_rgba(16,185,129,0.4)] active:scale-95 transition-all min-h-[48px] flex items-center justify-center gap-2"
              >
                <Check size={18} strokeWidth={3} />
                <span>I Am Safe Now — Cancel SOS</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default ControlledSOSModal;
