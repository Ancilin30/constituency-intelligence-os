import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import CitizenPortal from './components/CitizenPortal';
import MPDashboard from './components/MPDashboard';
import OpportunityFinder from './components/OpportunityFinder';
import AuthModal from './components/AuthModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('citizen');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  // Restore session from sessionStorage if present (crucial for hackathon reload testing)
  useEffect(() => {
    const session = sessionStorage.getItem('cios_officer_session');
    if (session === 'active') {
      setIsLoggedIn(true);
    }
  }, []);

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    sessionStorage.setItem('cios_officer_session', 'active');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    sessionStorage.removeItem('cios_officer_session');
    // If logged out from MP dashboard, route them back to the Citizen portal for safety
    if (activeTab === 'mp') {
      setActiveTab('citizen');
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white antialiased">
      
      {/* Sleek Header navigation */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        isLoggedIn={isLoggedIn}
        onLogout={handleLogout}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-2">
        {activeTab === 'citizen' && <CitizenPortal />}
        {activeTab === 'mp' && (
          <MPDashboard 
            isLoggedIn={isLoggedIn} 
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === 'opportunities' && <OpportunityFinder />}
      </main>

      {/* Footer Branding */}
      <footer className="py-6 border-t border-slate-900 bg-slate-950/40 text-center shrink-0">
        <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase">
          Constituency Intelligence OS © 2026 • Powered by Gemini AI & Firebase
        </p>
      </footer>

      {/* MP Login Modal Trigger Overlay */}
      <AuthModal 
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

    </div>
  );
}
