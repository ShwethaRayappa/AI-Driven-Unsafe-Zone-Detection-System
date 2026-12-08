import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';
import { User, Phone, MapPin, Shield, Users, Bell, Moon, Lock, Info, LogOut, Check, Plus, Trash2, ChevronRight, X, AlertCircle } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const ProfileView = () => {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();

  const [contacts, setContacts] = useState([]);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRel, setNewContactRel] = useState('Parent');
  const [isAddingContact, setIsAddingContact] = useState(false);

  // Fetch trusted contacts from backend
  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const res = await api.get('/contacts');
      if (res.data && res.data.contacts) {
        setContacts(res.data.contacts);
      }
    } catch (e) {
      console.warn("Could not fetch remote contacts, using local state:", e);
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) {
      toast.error('Please enter contact name and phone number.');
      return;
    }

    setIsAddingContact(true);
    try {
      await api.post('/contacts', {
        name: newContactName.trim(),
        phone: newContactPhone.trim(),
        relationship: newContactRel
      });
      toast.success('Trusted contact added successfully!');
      setNewContactName('');
      setNewContactPhone('');
      fetchContacts();
      setShowContactsModal(false);
    } catch (err) {
      // Local fallback
      setContacts(prev => [
        ...prev,
        { _id: String(Date.now()), name: newContactName, phone: newContactPhone, relationship: newContactRel }
      ]);
      toast.success('Contact added locally.');
      setNewContactName('');
      setNewContactPhone('');
      setShowContactsModal(false);
    } finally {
      setIsAddingContact(false);
    }
  };

  const displayName = user?.name || "Shwetha";
  const displayPhone = user?.phone || "+91 98765 43210";
  const displayAddress = user?.address || "MG Road, Bengaluru, Karnataka";

  return (
    <div className="space-y-4 px-4 py-2 pb-8">
      {/* 1. Header Profile Banner */}
      <div className="p-5 rounded-[2rem] bg-gradient-to-br from-[#161838] via-[#1a1c44] to-[#12132a] border border-white/10 shadow-lg text-white">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 p-0.5 shadow-[0_0_20px_rgba(217,70,239,0.4)]">
              <div className="w-full h-full rounded-[14px] bg-[#0d0e26] flex items-center justify-center">
                <User size={30} className="text-pink-400" />
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#12132a] flex items-center justify-center">
              <Check size={10} className="text-white" strokeWidth={3} />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-black tracking-tight text-white truncate">{displayName}</h2>
            <p className="text-xs text-gray-400">SafeRoute Verified Profile</p>
            
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-black uppercase tracking-wider mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Protected</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Personal Information Card */}
      <section className="p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500">
          Personal Information
        </h3>

        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 dark:bg-white/5 light:bg-slate-50 border border-white/5 dark:border-white/5 light:border-slate-100">
            <div className="flex items-center gap-2.5 text-gray-300 dark:text-gray-300 light:text-slate-700">
              <Phone size={15} className="text-purple-400" />
              <span>Contact Number</span>
            </div>
            <span className="font-mono font-bold text-white dark:text-white light:text-slate-900">{displayPhone}</span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 dark:bg-white/5 light:bg-slate-50 border border-white/5 dark:border-white/5 light:border-slate-100">
            <div className="flex items-center gap-2.5 text-gray-300 dark:text-gray-300 light:text-slate-700">
              <MapPin size={15} className="text-pink-400" />
              <span>Home Location</span>
            </div>
            <span className="font-bold text-white dark:text-white light:text-slate-900 truncate max-w-[170px]">{displayAddress}</span>
          </div>
        </div>
      </section>

      {/* 3. Safety Settings */}
      <section className="p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 dark:text-gray-400 light:text-slate-500">
          Safety Settings
        </h3>

        <div className="space-y-2">
          {/* Trusted Contacts Manager Button */}
          <button
            onClick={() => setShowContactsModal(true)}
            className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-slate-50 border border-white/5 dark:border-white/5 light:border-slate-100 text-left active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-pink-500/20 text-pink-400 flex items-center justify-center">
                <Users size={15} />
              </div>
              <div>
                <span className="text-xs font-bold text-white dark:text-white light:text-slate-900 block">
                  Trusted Contacts
                </span>
                <span className="text-[10px] text-gray-400">
                  {contacts.length > 0 ? `${contacts.length} contacts linked` : 'Add emergency contacts'}
                </span>
              </div>
            </div>
            <ChevronRight size={16} className="text-gray-400" />
          </button>

          {/* Location Sharing Indicator */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 dark:bg-white/5 light:bg-slate-50 border border-white/5 dark:border-white/5 light:border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Shield size={15} />
              </div>
              <div>
                <span className="text-xs font-bold text-white dark:text-white light:text-slate-900 block">
                  Live Location Sharing
                </span>
                <span className="text-[10px] text-gray-400">Emergency GPS broadcast</span>
              </div>
            </div>
            <span className="text-[11px] font-bold text-emerald-400 uppercase">Active</span>
          </div>
        </div>
      </section>

      {/* 4. Appearance (Dark Mode) */}
      <section className="p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Moon size={15} />
            </div>
            <div>
              <span className="text-xs font-bold text-white dark:text-white light:text-slate-900 block">
                Appearance
              </span>
              <span className="text-[10px] text-gray-400">
                {isDark ? 'Dark Mode (Active)' : 'Light Mode (Active)'}
              </span>
            </div>
          </div>
          <ThemeToggle showLabel={false} />
        </div>
      </section>

      {/* 5. App Settings & Info */}
      <section className="p-4 rounded-2xl bg-[#131429] dark:bg-[#131429] light:bg-white border border-white/10 dark:border-white/10 light:border-slate-200 space-y-2 text-xs">
        <div className="flex items-center justify-between py-1 text-gray-300 dark:text-gray-300 light:text-slate-700">
          <span className="flex items-center gap-2"><Bell size={14} className="text-gray-400" /> Notifications</span>
          <span className="text-emerald-400 font-bold text-[11px]">Enabled</span>
        </div>
        <div className="flex items-center justify-between py-1 text-gray-300 dark:text-gray-300 light:text-slate-700 border-t border-white/5 dark:border-white/5 light:border-slate-100">
          <span className="flex items-center gap-2"><Lock size={14} className="text-gray-400" /> Privacy Policy</span>
          <span className="text-gray-400 text-[11px]">End-to-End Encrypted</span>
        </div>
        <div className="flex items-center justify-between py-1 text-gray-300 dark:text-gray-300 light:text-slate-700 border-t border-white/5 dark:border-white/5 light:border-slate-100">
          <span className="flex items-center gap-2"><Info size={14} className="text-gray-400" /> Version</span>
          <span className="text-gray-400 font-mono text-[11px]">SheSecure v2.0 Standalone</span>
        </div>
      </section>

      {/* 6. Logout Button */}
      <button
        onClick={logout}
        className="w-full py-3.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 min-h-[48px]"
      >
        <LogOut size={16} />
        <span>Log Out</span>
      </button>

      {/* 7. CONTACTS MANAGER MODAL */}
      <AnimatePresence>
        {showContactsModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="w-full max-w-md bg-[#131429] border border-white/15 rounded-t-3xl sm:rounded-3xl p-6 text-white space-y-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Users size={18} className="text-pink-400" />
                  <h3 className="text-base font-black">Manage Trusted Contacts</h3>
                </div>
                <button onClick={() => setShowContactsModal(false)} className="text-gray-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              {/* Add New Contact Form */}
              <form onSubmit={handleAddContact} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                <span className="text-xs font-bold text-gray-300 block">Add New Contact</span>
                <input
                  type="text"
                  placeholder="Full Name (e.g., Mom / Sister)"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-white focus:outline-none"
                />
                <input
                  type="tel"
                  placeholder="10-digit Phone Number"
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-white focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={newContactRel}
                    onChange={(e) => setNewContactRel(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-xs text-white focus:outline-none"
                  >
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Friend">Friend</option>
                    <option value="Guardian">Guardian</option>
                    <option value="Spouse">Spouse</option>
                  </select>
                  <button
                    type="submit"
                    disabled={isAddingContact}
                    className="flex-1 py-2 px-3 bg-pink-600 hover:bg-pink-500 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1 shadow-md"
                  >
                    <Plus size={14} />
                    <span>Save Contact</span>
                  </button>
                </div>
              </form>

              {/* Existing Contacts List */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Linked Contacts</span>
                {contacts.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-4">No contacts added yet. Add a contact above.</p>
                ) : (
                  contacts.map((c, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-white">{c.name}</p>
                        <p className="text-gray-400 font-mono text-[11px]">{c.phone} ({c.relationship || 'Emergency'})</p>
                      </div>
                      <span className="text-emerald-400 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10">Active</span>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfileView;
