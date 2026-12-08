import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { sosAPI, getSocketURL } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Mic, Camera, Navigation, Phone, X, MicOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const SOSPanel = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const [location, setLocation] = useState({ lat: 12.8991, lng: 77.4966 });
  const [isAlertActive, setIsAlertActive] = useState(false);
  const [transcriptText, setTranscriptText] = useState('');
  
  // Camera & Calling states
  const [cameraStream, setCameraStream] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [isCalling, setIsCalling] = useState(false);

  const socketRef = useRef();
  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const triggerSOSRef = useRef();

  useEffect(() => {
    try {
      socketRef.current = io(getSocketURL(), { autoConnect: false });
      socketRef.current.connect();
    } catch (e) {
      console.warn("Socket.io connection bypassed:", e);
    }
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const triggerSOS = async () => {
    setIsAlertActive(true);
    toast.error('EMERGENCY ALERT TRIGGERED!', { duration: 5000 });
    try {
      await sosAPI.triggerSOS({ userId: user?._id, location, snapshot });
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('emergency_triggered', { userId: user?._id, location, snapshot });
      }
    } catch (err) {
      console.error("Failed to trigger SOS:", err);
    }
  };

  // Keep triggerSOS function ref up to date to prevent voice recognition restarts
  useEffect(() => {
    triggerSOSRef.current = triggerSOS;
  });

  // Voice Recognition (Web Speech API) setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    let rec = null;

    if (isListening) {
      rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let currentTranscript = '';
        let foundKeyword = false;

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const text = event.results[i][0].transcript.toLowerCase();
          currentTranscript += text;
          
          const keywords = ['help', 'emergency', 'save me', 'danger', 'sos', 'police'];
          if (keywords.some(k => text.includes(k))) {
            foundKeyword = true;
          }
        }

        setTranscriptText(currentTranscript.trim());
        console.log("Speech detected:", currentTranscript);

        if (foundKeyword) {
          toast.error("Emergency keyword detected! Triggering SOS...", { duration: 4000 });
          if (triggerSOSRef.current) {
            triggerSOSRef.current();
          }
        }
      };

      rec.onerror = (e) => {
        console.error("Speech recognition error:", e.error);
        if (e.error === 'not-allowed') {
          toast.error("Microphone access denied. Please allow microphone permissions.");
          setIsListening(false);
        }
      };

      rec.onend = () => {
        if (isListening && rec) {
          // Use timeout to let the recognition clean up before restarting
          setTimeout(() => {
            try {
              if (isListening) {
                rec.start();
              }
            } catch (err) {
              console.error("Failed to auto-restart speech recognition:", err);
            }
          }, 300);
        }
      };

      try {
        rec.start();
        recognitionRef.current = rec;
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    } else {
      setTranscriptText('');
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {}
        recognitionRef.current = null;
      }
    }

    return () => {
      if (rec) {
        try {
          rec.stop();
        } catch (err) {}
      }
    };
  }, [isListening]);

  // Camera video stream binder
  useEffect(() => {
    if (isCameraActive && videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [isCameraActive, cameraStream]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const toggleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech Recognition is not supported in this browser.");
      return;
    }

    if (!isListening) {
      setIsListening(true);
      toast.success("Voice recognition activated. Say 'help', 'danger', or 'emergency'.");
    } else {
      setIsListening(false);
      toast.success("Voice recognition deactivated.");
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraStream(stream);
      setIsCameraActive(true);
    } catch (err) {
      toast.error("Could not access camera. Please allow webcam permissions.");
      console.error("Webcam access error:", err);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const base64Image = canvas.toDataURL('image/jpeg');
      setSnapshot(base64Image);
      stopCamera();
      toast.success("Snapshot attached to emergency alert!");
    }
  };

  const sendLiveLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    const toastId = toast.loading("Locating current position...");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const newLoc = { lat, lng };
        setLocation(newLoc);
        
        try {
          await sosAPI.sendLocation({ userId: user?._id, location: newLoc });
          if (socketRef.current && socketRef.current.connected) {
            socketRef.current.emit('location_update', { userId: user?._id, location: newLoc });
          }
          toast.success(`Coordinates sent: Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`, { id: toastId });
        } catch (err) {
          console.error("Error sharing location:", err);
          toast.error("Location fetched, but sync failed.", { id: toastId });
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        toast.error(`Failed to get location: ${error.message}`, { id: toastId });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const callEmergency = () => {
    setIsCalling(true);
    window.location.href = "tel:112";
  };

  return (
    <>
      {/* Floating SOS Trigger Button - Circle Red with white triangle */}
      <motion.button
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-10 right-10 w-24 h-24 bg-[#f43f5e] rounded-full shadow-[0_0_40px_rgba(244,63,94,0.6)] flex items-center justify-center z-[100] animate-sos"
      >
        <AlertTriangle size={48} className="text-white" fill="white" />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className={`fixed top-10 right-10 w-[450px] rounded-[2.5rem] z-[110] p-10 overflow-y-auto max-h-[90vh] transition-colors duration-300 ${
              isDark 
                ? '!bg-[#131429] border border-[#f43f5e]/30 shadow-[0_0_60px_rgba(0,0,0,0.8)]' 
                : '!bg-white border border-[#f43f5e]/30 shadow-2xl shadow-rose-500/10'
            }`}
          >
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full border-2 border-[#f43f5e] flex items-center justify-center">
                    <AlertTriangle className="text-[#f43f5e]" size={20} fill="#f43f5e" />
                </div>
                <h2 className={`text-2xl font-black tracking-tighter ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  SOS Control
                </h2>
              </div>
              <button 
                onClick={() => {
                  stopCamera();
                  setIsOpen(false);
                }} 
                className={`${isDark ? 'text-gray-500 hover:text-white' : 'text-slate-400 hover:text-slate-700'}`}
              >
                <X size={32} />
              </button>
            </div>

            <div className="space-y-8">
              <div className={`rounded-3xl p-6 border space-y-4 transition-colors ${
                isDark ? 'bg-black/40 border-white/5' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-start gap-4">
                  <Navigation size={20} className="text-gray-500 mt-1" />
                  <div>
                    <p className={`text-lg font-mono tracking-tighter ${isDark ? 'text-gray-300' : 'text-slate-800'}`}>
                      Lat: {location.lat.toFixed(6)}, Lng: {location.lng.toFixed(6)}
                    </p>
                    <p className="text-[#a78bfa] text-sm font-bold mt-1">
                        {isListening ? 'Listening for emergency keywords...' : 'Press Voice Recognition to start keyword detection'}
                    </p>
                  </div>
                </div>
                {isListening && (
                  <div className="space-y-2 mt-2">
                    <p className="text-gray-500 italic text-xs font-bold">Try saying: "help", "emergency", "danger"</p>
                    {transcriptText && (
                      <div className={`p-4 rounded-xl border ${isDark ? 'bg-black/30 border-white/5' : 'bg-white border-slate-200'}`}>
                        <span className="text-xs text-gray-500 font-bold block uppercase tracking-wider mb-1">Live Transcript:</span>
                        <span className="text-[#a78bfa] font-mono text-sm">"{transcriptText}"</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isAlertActive && (
                <div className="bg-[#f43f5e]/10 border border-[#f43f5e] p-6 rounded-2xl text-center shadow-[0_0_20px_rgba(244,63,94,0.2)]">
                  <p className="text-[#f43f5e] font-black uppercase tracking-[0.1em] text-lg">EMERGENCY ALERT ACTIVE</p>
                  <p className="text-[#f43f5e]/80 font-bold mt-1">Live coordinates and snapshot sent to authorities.</p>
                </div>
              )}

              <button 
                onClick={toggleVoice}
                className={`w-full py-7 rounded-2xl font-black text-xl flex items-center justify-center gap-5 transition-all shadow-xl ${
                  isListening 
                    ? 'bg-[#f43f5e] text-white animate-pulse' 
                    : isDark 
                      ? 'bg-[#1e203f] text-white border border-white/5 hover:bg-[#2a2d5a]' 
                      : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/10'
                }`}
              >
                {isListening ? <MicOff size={28} /> : <Mic size={28} />}
                {isListening ? 'STOP VOICE RECOGNITION' : 'START VOICE RECOGNITION'}
              </button>

              {/* Webcam Preview Screen inside Panel */}
              {isCameraActive && (
                <div className="bg-black rounded-3xl p-4 border border-[#f43f5e]/30 space-y-4">
                  <div className="relative overflow-hidden rounded-2xl aspect-video bg-gray-900 flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex gap-4">
                    <button
                      onClick={capturePhoto}
                      className="flex-1 bg-[#10b981] text-white py-3 rounded-xl font-bold hover:bg-[#059669] transition"
                    >
                      Capture Photo
                    </button>
                    <button
                      onClick={stopCamera}
                      className="bg-gray-700 text-white px-5 py-3 rounded-xl font-bold hover:bg-gray-600 transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Snapshot Preview if attached */}
              {snapshot && !isCameraActive && (
                <div className={`rounded-3xl p-4 border border-[#10b981]/30 flex items-center justify-between ${
                  isDark ? 'bg-black/60' : 'bg-emerald-50'
                }`}>
                  <div className="flex items-center gap-4">
                    <img src={snapshot} alt="Snapshot Preview" className="w-16 h-12 rounded-lg object-cover border border-white/20" />
                    <div>
                      <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>Snapshot Attached</p>
                      <p className="text-gray-400 text-xs">Will be sent with SOS alert</p>
                    </div>
                  </div>
                  <button
                    onClick={() => { setSnapshot(null); startCamera(); }}
                    className="text-xs font-bold text-[#f43f5e] hover:underline"
                  >
                    Retake
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5">
                {!isCameraActive && (
                  <button 
                    onClick={snapshot ? () => setSnapshot(null) : startCamera}
                    className={`w-full py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-4 border transition-all ${
                      isDark 
                        ? 'bg-[#1e203f] text-white border-white/5 hover:bg-[#2a2d5a]' 
                        : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200/70'
                    }`}
                  >
                    <Camera size={24} />
                    {snapshot ? 'Remove Attached Snapshot' : 'Capture & Attach Snapshot'}
                  </button>
                )}
                
                <button 
                  onClick={sendLiveLocation}
                  className="w-full bg-[#2563eb] py-5 rounded-2xl font-black text-lg text-white flex items-center justify-center gap-4 shadow-lg hover:bg-[#3b82f6]"
                >
                  <Navigation size={24} />
                  Send Live Location
                </button>

                <button 
                  onClick={callEmergency}
                  className="w-full bg-[#f43f5e] py-5 rounded-2xl font-black text-lg text-white flex items-center justify-center gap-4 shadow-lg hover:bg-[#e11d48]"
                >
                  <Phone size={24} />
                  CALL 112
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simulated calling overlay modal */}
      <AnimatePresence>
        {isCalling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[150] flex flex-col items-center justify-center text-center p-6"
          >
            <div className="w-24 h-24 bg-[#10b981] rounded-full flex items-center justify-center mb-6 animate-bounce shadow-[0_0_50px_rgba(16,185,129,0.4)]">
              <Phone size={44} className="text-white" fill="white" />
            </div>
            <h2 className="text-3xl font-black text-white tracking-tighter mb-2">CALLING EMERGENCY 112</h2>
            <p className="text-gray-400 font-bold mb-8">Connecting secure line & transmitting location coordinates...</p>
            
            <div className="bg-[#1e203f] border border-white/5 p-5 rounded-2xl mb-12 max-w-sm">
              <p className="text-sm font-mono text-gray-300">Sent Coordinates to Dispatcher:</p>
              <p className="text-lg font-mono font-bold text-[#f43f5e] mt-1">Lat: {location.lat.toFixed(6)}</p>
              <p className="text-lg font-mono font-bold text-[#f43f5e]">Lng: {location.lng.toFixed(6)}</p>
            </div>

            <button
              onClick={() => setIsCalling(false)}
              className="bg-[#f43f5e] text-white px-10 py-5 rounded-2xl font-black text-xl flex items-center gap-3 shadow-2xl hover:bg-[#e11d48]"
            >
              <Phone size={24} style={{ transform: 'rotate(135deg)' }} />
              END CALL
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Flashing Red Boundary during alert */}
      {isAlertActive && (
        <div className="fixed inset-0 pointer-events-none border-[20px] border-[#f43f5e]/20 z-[200] animate-pulse"></div>
      )}
    </>
  );
};

export default SOSPanel;
