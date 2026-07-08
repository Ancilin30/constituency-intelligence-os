import React, { useState, useEffect } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from '../firebase';
import { extractComplaintData } from '../gemini';
import { Mic, MicOff, Camera, Upload, AlertCircle, FileCheck, HelpCircle, Loader2, Sparkles, CheckCircle } from 'lucide-react';

const CATEGORIES = ['Roads', 'Water', 'Waste', 'Healthcare', 'Education', 'Safety', 'Other'];
const WARDS = ['Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5'];

export default function CitizenPortal() {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('Ward 1');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  
  // Speech Recognition States
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [recognition, setRecognition] = useState(null);

  // Form Submission States
  const [loading, setLoading] = useState(false);
  const [statusStep, setStatusStep] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setSpeechError('');
      };

      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setDescription(prev => prev ? prev + ' ' + transcript : transcript);
      };

      rec.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setSpeechError(`Speech recognition failed: ${event.error}`);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  const handleVoiceInput = () => {
    if (!recognition) {
      setSpeechError('Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description.trim()) {
      setSubmitError('Please enter a description of the issue.');
      return;
    }

    setLoading(true);
    setSubmitError('');
    setSubmitSuccess(false);

    try {
      let uploadedPhotoUrl = '';
      
      // Step 1: Upload Photo
      if (photo) {
        setStatusStep('Uploading photo to secure vault...');
        if (isFirebaseConfigured && storage) {
          const fileRef = ref(storage, `complaints/${Date.now()}_${photo.name}`);
          const snapshot = await uploadBytes(fileRef, photo);
          uploadedPhotoUrl = await getDownloadURL(snapshot.ref);
        } else {
          // In mock mode, the photo preview (base64 string) is saved locally
          uploadedPhotoUrl = photoPreview || '';
        }
      }

      // Step 2: Extract structured data from Gemini
      setStatusStep('AI analyzing complaint text...');
      const extractedData = await extractComplaintData(description, location);
      console.log('Gemini Extracted Data:', extractedData);

      // Step 3: Save to database
      setStatusStep('Saving complaint record...');
      
      const newComplaint = {
        text: description,
        category: extractedData.category || category || 'Other',
        location: extractedData.location || location,
        severity: Number(extractedData.severity) || 3,
        summary: extractedData.summary || description.substring(0, 100),
        sentiment: extractedData.sentiment || 'Negative',
        photoUrl: uploadedPhotoUrl,
        timestamp: Date.now(),
        status: 'New', // New status for status tracker
        clusterId: null,
      };

      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'complaints'), newComplaint);
      } else {
        // Offline Mock Database Persistence
        const localComplaints = JSON.parse(localStorage.getItem('complaints') || '[]');
        newComplaint.id = `mock_${Date.now()}`;
        localComplaints.push(newComplaint);
        localStorage.setItem('complaints', JSON.stringify(localComplaints));
      }

      setSubmitSuccess(true);
      setDescription('');
      setPhoto(null);
      setPhotoPreview(null);
      
    } catch (err) {
      console.error(err);
      setSubmitError(err.message || 'Submission failed. Please check network and credentials.');
    } finally {
      setLoading(false);
      setStatusStep('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      
      {/* Intro Hero Header */}
      <div className="text-center mb-10">
        <span className="bg-blue-500/10 border border-blue-500/30 text-blue-400 font-semibold text-xs tracking-widest uppercase px-3 py-1 rounded-full">
          Citizen Feedback Portal
        </span>
        <h2 className="text-3xl font-extrabold text-slate-100 tracking-tight mt-3">
          Voice Your Concerns, Empower Your Ward
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-xl mx-auto">
          Submit complaints instantly. Our AI automatically classifies your report, parses severity, and routes it to municipal authorities for resolution.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Submission Form */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl relative">
          
          {submitSuccess && (
            <div className="absolute inset-0 bg-slate-900/95 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center text-center p-6 z-10 transition-all">
              <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-100">Complaint Submitted Successfully</h3>
              <p className="text-xs text-slate-400 mt-2 max-w-sm">
                Your report has been received and processed by our Gemini OS. It is now queued for ward officer assignment.
              </p>
              <button
                onClick={() => setSubmitSuccess(false)}
                className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-5 rounded-lg text-xs tracking-wider uppercase cursor-pointer"
              >
                File Another Complaint
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {submitError && (
              <div className="p-3 bg-red-950/40 border border-red-800/40 text-red-400 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Description Text Area */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-bold uppercase text-slate-400">
                  Detailed Complaint Description
                </label>
                {window.SpeechRecognition || window.webkitSpeechRecognition ? (
                  <span className="text-[10px] text-slate-500">Voice Transcribe Enabled</span>
                ) : null}
              </div>
              <div className="relative">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your issue in detail. (e.g. 'There is a massive water pipe leak leaking clean water onto Ward 2 main street. It has been happening for 3 days and is flooding the road...')"
                  rows={4}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-slate-100 text-sm focus:outline-none focus:border-blue-500 placeholder-slate-500 transition-colors pr-12"
                  disabled={loading}
                />
                
                {/* Voice Record Button */}
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  className={`absolute right-3 bottom-3 p-2.5 rounded-lg transition-all flex items-center justify-center cursor-pointer ${
                    isListening 
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse' 
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  }`}
                  title="Speech-to-Text Voice Input"
                  disabled={loading}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic.name className="w-4 h-4" />}
                </button>
              </div>
              {speechError && (
                <p className="text-[10px] text-red-400 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {speechError}
                </p>
              )}
            </div>

            {/* Location & Category Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  General Location / Ward
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                  disabled={loading}
                >
                  {WARDS.map(w => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">AI will verify or override based on text analysis.</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                  Category Backup (Optional)
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-slate-100 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                  disabled={loading}
                >
                  <option value="">Select category fallback...</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-500 mt-1 block">AI will auto-generate classification.</span>
              </div>
            </div>

            {/* Photo Uploader */}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">
                Upload Photo Evidence
              </label>
              
              <div className="flex flex-col md:flex-row gap-4 items-center">
                <label className={`w-full md:w-auto shrink-0 flex items-center justify-center gap-2 border border-dashed border-slate-700 bg-slate-900/50 hover:bg-slate-900/80 px-6 py-8 rounded-xl text-slate-400 hover:text-slate-200 transition-colors cursor-pointer text-xs font-semibold uppercase tracking-wider ${loading ? 'opacity-50 pointer-events-none' : ''}`}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                    disabled={loading}
                  />
                  <Camera className="w-5 h-5 text-blue-500" />
                  <span>Choose Image</span>
                </label>

                {photoPreview ? (
                  <div className="relative w-full h-32 md:w-32 border border-slate-700 rounded-xl overflow-hidden group">
                    <img 
                      src={photoPreview} 
                      alt="Upload Preview" 
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhoto(null);
                        setPhotoPreview(null);
                      }}
                      className="absolute inset-0 bg-red-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-bold text-red-300"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="w-full border border-dashed border-slate-800 rounded-xl py-8 px-4 flex flex-col items-center justify-center text-center bg-slate-950/20 text-slate-500">
                    <Upload className="w-5 h-5 text-slate-600 mb-1" />
                    <span className="text-[10px]">No image attached (JPEG/PNG/HEIC supported)</span>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Button & AI Loader */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-3 shadow-lg shadow-blue-500/20"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-blue-200" />
                    <span>{statusStep}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
                    <span>Dispatch Complaint to Gemini OS</span>
                  </>
                )}
              </button>
            </div>
          </form>

        </div>

        {/* Portal Rules & Info Sidebar */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl">
            <h3 className="text-sm font-bold text-slate-200 mb-3 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Gemini OS Integration
            </h3>
            
            <div className="space-y-4 text-xs">
              <div className="flex gap-3">
                <div className="w-6 h-6 bg-slate-800 text-blue-400 border border-slate-700 rounded-full shrink-0 flex items-center justify-center font-bold">1</div>
                <div>
                  <h4 className="font-semibold text-slate-200">Transcription Processing</h4>
                  <p className="text-slate-400 mt-1">Our system transcribes voice input directly to clean text, ensuring correct spelling of localized terminology.</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-6 h-6 bg-slate-800 text-blue-400 border border-slate-700 rounded-full shrink-0 flex items-center justify-center font-bold">2</div>
                <div>
                  <h4 className="font-semibold text-slate-200">Semantic Classification</h4>
                  <p className="text-slate-400 mt-1">Gemini analyzes structural context to identify complaint categories and maps details to correct legislative bounds.</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="w-6 h-6 bg-slate-800 text-blue-400 border border-slate-700 rounded-full shrink-0 flex items-center justify-center font-bold">3</div>
                <div>
                  <h4 className="font-semibold text-slate-200">Severity Assessment</h4>
                  <p className="text-slate-400 mt-1">Assigns a critical severity score (1-5) depending on hazard levels, prioritizing structural risks to ensure safe operations.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 bg-gradient-to-br from-blue-950/20 to-indigo-950/20 border border-blue-900/30 rounded-2xl shadow-lg text-xs">
            <h3 className="font-semibold text-slate-200 flex items-center gap-1.5 mb-2">
              <HelpCircle className="w-4 h-4 text-blue-400" />
              Evaluation Tips
            </h3>
            <p className="text-slate-400 leading-relaxed">
              Try dictating or typing issues like:
              <br />
              <em className="text-slate-300 mt-1 block">"There is a deep road pothole on Ward 4 central corridor causing traffic accidents. Please resurface it."</em>
              <br />
              The AI will extract <strong>Roads</strong>, tag it for <strong>Ward 4</strong>, assign a severity of <strong>4 or 5</strong>, and draft an executive action plan.
            </p>
          </div>
        </div>

      </div>
      
    </div>
  );
}

// Fixed Lucide Mic rendering bug
Mic.name = 'Mic';
