import React from 'react';
import { ShieldCheck, UserCheck, LogIn, LogOut, LayoutDashboard, Landmark, MapPin } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, isLoggedIn, onLogout, onOpenAuth }) {
  return (
    <nav className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand/Logo */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 bg-blue-600/10 border border-blue-500/30 text-blue-400 rounded-xl flex items-center justify-center shadow-inner">
            <Landmark className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-1.5">
              Constituency Intelligence
              <span className="bg-blue-600/15 text-blue-400 border border-blue-500/30 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase">OS</span>
            </h1>
            <p className="text-[10px] text-slate-400 leading-none mt-0.5">Hackathon Executive Demo</p>
          </div>
        </div>

        {/* Tab Links */}
        <div className="flex items-center bg-slate-950/60 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('citizen')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all duration-200 cursor-pointer ${
              activeTab === 'citizen'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Citizen Portal
          </button>
          
          <button
            onClick={() => setActiveTab('mp')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all duration-200 cursor-pointer ${
              activeTab === 'mp'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            MP Dashboard
          </button>

          <button
            onClick={() => setActiveTab('opportunities')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all duration-200 cursor-pointer ${
              activeTab === 'opportunities'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Opportunity Finder
          </button>
        </div>

        {/* Authentication Action */}
        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 bg-emerald-950/40 border border-emerald-800/40 px-3 py-1.5 rounded-lg text-xs text-emerald-400 font-medium">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Officer Workspace Active</span>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 hover:text-red-400 text-slate-300 font-semibold text-xs tracking-wider uppercase py-2 px-3 rounded-lg border border-slate-700 transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs tracking-wider uppercase py-2 px-4 rounded-lg shadow-lg shadow-blue-500/10 transition-all cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              MP Portal Access
            </button>
          )}
        </div>

      </div>
    </nav>
  );
}
