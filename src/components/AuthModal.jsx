import React, { useState } from 'react';
import { signInAnonymously, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';
import { Lock, Mail, CheckCircle2, ShieldAlert, Sparkles, X } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        setSuccess(true);
        setTimeout(() => {
          onLoginSuccess();
          onClose();
        }, 1200);
      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to authenticate. Check credentials.');
      } finally {
        setLoading(false);
      }
    } else {
      // Mock Login Mode
      setTimeout(() => {
        if (email === 'mp@constituency.gov.in' && password === 'admin123') {
          setSuccess(true);
          setTimeout(() => {
            onLoginSuccess();
            onClose();
          }, 1200);
        } else {
          setError('Invalid credentials for Mock Mode. Use email "mp@constituency.gov.in" and password "admin123".');
        }
        setLoading(false);
      }, 1000);
    }
  };

  const handleDemoBypass = async () => {
    setLoading(true);
    setError('');

    if (isFirebaseConfigured && auth) {
      try {
        // Authenticate anonymously in Firebase
        await signInAnonymously(auth);
        setSuccess(true);
        setTimeout(() => {
          onLoginSuccess();
          onClose();
        }, 1200);
      } catch (err) {
        console.error(err);
        setError('Firebase Anonymous authentication failed. Try demo credentials instead.');
      } finally {
        setLoading(false);
      }
    } else {
      // Offline/Mock Bypass
      setTimeout(() => {
        setSuccess(true);
        setTimeout(() => {
          onLoginSuccess();
          onClose();
        }, 1200);
        setLoading(false);
      }, 800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md px-4">
      <div className="relative w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden">
        
        {/* Animated Background Glow */}
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-blue-600/20 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-indigo-600/20 rounded-full blur-2xl pointer-events-none"></div>

        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
              <Lock className="w-6 h-6 text-blue-400" />
              MP Authentication
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Access the executive Constituency Intelligence Dashboard
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Database Status Alert */}
        <div className={`mb-5 p-3 rounded-lg border flex items-center gap-2.5 text-xs ${
          isFirebaseConfigured 
            ? 'bg-emerald-950/40 border-emerald-800/40 text-emerald-400' 
            : 'bg-amber-950/40 border-amber-800/40 text-amber-400'
        }`}>
          {isFirebaseConfigured ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Connected to Live Firebase Database</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Offline Mock Mode Active. Use Demo Login or credentials below.</span>
            </>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/40 border border-red-800/40 text-red-400 text-xs rounded-lg flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="py-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-full flex items-center justify-center mb-4 animate-bounce">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-slate-100">Access Granted</h3>
            <p className="text-sm text-slate-400 mt-1">Redirecting to MP Workspace...</p>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Government Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isFirebaseConfigured ? "mp@constituency.gov.in" : "mp@constituency.gov.in (Mock Demo)"}
                  className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
                Dashboard Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isFirebaseConfigured ? "••••••••" : "admin123 (Mock Demo)"}
                  className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-500/20"
            >
              {loading ? 'Authenticating...' : 'Sign In as Officer'}
            </button>

            <div className="relative my-6 flex items-center justify-center">
              <hr className="w-full border-slate-800" />
              <span className="absolute bg-slate-900 px-3 text-xs text-slate-500 font-medium">OR FOR EVALUATION</span>
            </div>

            <button
              type="button"
              onClick={handleDemoBypass}
              disabled={loading}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2.5 px-4 rounded-lg text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              Instant Demo Bypass Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
