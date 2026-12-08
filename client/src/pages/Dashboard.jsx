import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import MobileHeader from '../components/MobileHeader';
import BottomNav from '../components/BottomNav';
import HomeTab from '../components/HomeTab';
import RoutePredictor from '../components/RoutePredictor';
import SafetyMap from '../components/SafetyMap';
import AlertsTab from '../components/AlertsTab';
import ProfileView from '../components/ProfileView';
import ControlledSOSModal from '../components/ControlledSOSModal';
import { motion, AnimatePresence } from 'framer-motion';

const Dashboard = () => {
  const { isDark } = useTheme();

  // Active navigation tab: 'home' | 'route' | 'map' | 'alerts' | 'profile'
  const [activeTab, setActiveTab] = useState('home');

  // Shared state for routes evaluated by AI Route Predictor
  const [routes, setRoutes] = useState(null);
  const [activeRouteIndex, setActiveRouteIndex] = useState(0);

  // Controlled SOS modal state
  const [isSOSOpen, setIsSOSOpen] = useState(false);

  return (
    <div
      className={`min-h-screen w-full transition-colors duration-200 overflow-x-hidden ${
        isDark ? 'bg-[#0a0b1e] text-white' : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* Mobile-centric constrained container for modern phones (360px - 430px) */}
      <div className="w-full max-w-md mx-auto min-h-screen flex flex-col relative pb-20">
        {/* Mobile Header Bar */}
        <MobileHeader
          onNavigateTab={(tab) => setActiveTab(tab)}
          alertCount={1}
          onTriggerSOS={() => setIsSOSOpen(true)}
        />

        {/* Tab Content with smooth transitions */}
        <main className="flex-1 w-full overflow-x-hidden pt-2">
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
              >
                <HomeTab
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onTriggerSOS={() => setIsSOSOpen(true)}
                />
              </motion.div>
            )}

            {activeTab === 'route' && (
              <motion.div
                key="route"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
              >
                <RoutePredictor
                  onRoutesFound={(data) => setRoutes(data)}
                  onViewOnMap={(data, idx = 0) => {
                    if (data) setRoutes(data);
                    setActiveRouteIndex(idx);
                    setActiveTab('map');
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'map' && (
              <motion.div
                key="map"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="px-4 py-2"
              >
                <SafetyMap
                  routes={routes}
                  initialRouteIndex={activeRouteIndex}
                  onSelectSaferRoute={() => setActiveTab('route')}
                />
              </motion.div>
            )}

            {activeTab === 'alerts' && (
              <motion.div
                key="alerts"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
              >
                <AlertsTab />
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
              >
                <ProfileView />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Global Bottom Navigation Bar */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab)}
          alertCount={1}
        />

        {/* Controlled SOS Modal */}
        <ControlledSOSModal
          isOpen={isSOSOpen}
          onClose={() => setIsSOSOpen(false)}
        />
      </div>
    </div>
  );
};

export default Dashboard;
