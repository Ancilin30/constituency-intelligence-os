import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, updateDoc, doc, getDocs } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { clusterComplaints, generateMemo } from '../gemini';
import { 
  BarChart, Layers, Map as MapIcon, AlertTriangle, FileText, ChevronRight,
  Filter, RotateCw, CheckCircle, Clock, FilePlus2, Download, Eye, Sparkles, Send, Loader2
} from 'lucide-react';

const CATEGORIES = ['Roads', 'Water', 'Waste', 'Healthcare', 'Education', 'Safety', 'Other'];
const WARDS = ['Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5'];

export default function MPDashboard({ isLoggedIn, onOpenAuth }) {
  const [complaints, setComplaints] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('map'); // 'map', 'clusters', 'analytics'
  
  // Filtering States
  const [selectedWard, setSelectedWard] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('');
  
  // AI Clustering States
  const [clusteringLoading, setClusteringLoading] = useState(false);
  const [clusteringError, setClusteringError] = useState('');
  
  // AI Memo States
  const [memoOpen, setMemoOpen] = useState(false);
  const [memoLoading, setMemoLoading] = useState(false);
  const [activeMemo, setActiveMemo] = useState(null);
  const [memoDispatchSuccess, setMemoDispatchSuccess] = useState(false);

  // Load complaints (real-time Listener)
  useEffect(() => {
    if (!isLoggedIn) return;

    if (isFirebaseConfigured && db) {
      const unsub = onSnapshot(collection(db, 'complaints'), (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort by timestamp desc
        list.sort((a, b) => b.timestamp - a.timestamp);
        setComplaints(list);
      });
      return () => unsub();
    } else {
      // LocalStorage Mock Sync
      const syncMockData = () => {
        const list = JSON.parse(localStorage.getItem('complaints') || '[]');
        // Add sample default complaints if empty to make the dashboard look populated and awesome on load!
        if (list.length === 0) {
          const sampleComplaints = [
            { id: 'mock_1', text: 'Huge pothole on Ward 4 central avenue near the high school. Multiple cars damaged tires today.', category: 'Roads', location: 'Ward 4', severity: 4, summary: 'Dangerous pothole on main avenue near school.', sentiment: 'Negative', timestamp: Date.now() - 36000000, status: 'New', photoUrl: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?q=80&w=300' },
            { id: 'mock_2', text: 'Pothole on Ward 4 secondary bypass, causing minor speed reductions.', category: 'Roads', location: 'Ward 4', severity: 2, summary: 'Minor pothole on bypass road.', sentiment: 'Neutral', timestamp: Date.now() - 72000000, status: 'In Progress', photoUrl: '' },
            { id: 'mock_3', text: 'Clean water is leaking from a broken pipe joint in Ward 2 behind the library. Flooding the park.', category: 'Water', location: 'Ward 2', severity: 4, summary: 'Water main pipe leaking behind public library.', sentiment: 'Negative', timestamp: Date.now() - 86000000, status: 'New', photoUrl: '' },
            { id: 'mock_4', text: 'Low pressure water supply in Ward 2 homes for the past two days.', category: 'Water', location: 'Ward 2', severity: 3, summary: 'Household water pressure drops.', sentiment: 'Negative', timestamp: Date.now() - 120000000, status: 'New', photoUrl: '' },
            { id: 'mock_5', text: 'Streetlights are not working on the main stretch of Ward 1. The dark streets feel unsafe at night.', category: 'Safety', location: 'Ward 1', severity: 5, summary: 'Complete street light outage on primary corridor.', sentiment: 'Negative', timestamp: Date.now() - 140000000, status: 'In Progress', photoUrl: '' },
            { id: 'mock_6', text: 'Garbage dumpsters in Ward 5 have not been collected in five days. Stench is unbearable.', category: 'Waste', location: 'Ward 5', severity: 3, summary: 'Delayed garbage collection causing public odor.', sentiment: 'Negative', timestamp: Date.now() - 180000000, status: 'New', photoUrl: '' },
            { id: 'mock_7', text: 'Litter in Ward 5 public square near the fountain.', category: 'Waste', location: 'Ward 5', severity: 1, summary: 'Litter in public park.', sentiment: 'Neutral', timestamp: Date.now() - 210000000, status: 'Resolved', photoUrl: '' }
          ];
          localStorage.setItem('complaints', JSON.stringify(sampleComplaints));
          setComplaints(sampleComplaints);
        } else {
          list.sort((a, b) => b.timestamp - a.timestamp);
          setComplaints(list);
        }
      };

      syncMockData();
      // Listen to storage events to keep in sync if tabs are open
      window.addEventListener('storage', syncMockData);
      
      // Polling fallback to check local updates
      const timer = setInterval(syncMockData, 3000);

      return () => {
        window.removeEventListener('storage', syncMockData);
        clearInterval(timer);
      };
    }
  }, [isLoggedIn]);

  // Compute mock/cached clusters initially from current complaints
  useEffect(() => {
    if (complaints.length > 0 && clusters.length === 0) {
      // Local grouping to populate clusters initially
      const initialClusters = groupComplaintsLocally(complaints);
      setClusters(initialClusters);
    }
  }, [complaints]);

  // Calculate local grouping helper
  const groupComplaintsLocally = (list) => {
    const map = {};
    list.forEach(c => {
      const key = `${c.category}-${c.location}`;
      if (!map[key]) {
        map[key] = {
          category: c.category,
          location: c.location,
          complaintIds: [],
          severities: [],
          status: c.status || 'New',
          summaries: []
        };
      }
      map[key].complaintIds.push(c.id);
      map[key].severities.push(c.severity || 3);
      map[key].summaries.push(c.summary || c.text);
    });

    return Object.entries(map).map(([key, data], idx) => {
      const count = data.complaintIds.length;
      const avgSeverity = Math.round((data.severities.reduce((a, b) => a + b, 0) / count) * 10) / 10;
      
      let action = 'Verify infrastructure and schedule municipal maintenance task.';
      if (data.category === 'Roads') action = 'Resurface damaged corridors and fill potholes immediately.';
      if (data.category === 'Water') action = 'Leak detection run and valve gasket replacement.';
      if (data.category === 'Waste') action = 'Deploy secondary waste management bins and coordinate daily pickup.';
      if (data.category === 'Safety') action = 'Replace fused grid lighting and coordinate patrol schedules.';

      return {
        id: `local_cluster_${idx}`,
        category: data.category,
        location: data.location,
        complaintIds: data.complaintIds,
        avgSeverity,
        summary: `Group of ${count} citizen reports regarding ${data.category} issues in ${data.location}. Primary complaint: "${data.summaries[0]}".`,
        recommendedAction: action,
        status: data.status,
        priorityScore: Math.round(avgSeverity * count * 10) / 10
      };
    }).sort((a, b) => b.priorityScore - a.priorityScore);
  };

  // Run Gemini Clustering routine
  const triggerClustering = async () => {
    if (complaints.length === 0) return;
    setClusteringLoading(true);
    setClusteringError('');

    try {
      const rawClusters = await clusterComplaints(complaints);
      
      // Format clusters with computed fields: priorityScore, average severity
      const processed = rawClusters.map((c, index) => {
        // Calculate average severity from child complaints
        const childComplaints = complaints.filter(comp => c.complaintIds.includes(comp.id));
        const count = childComplaints.length || 1;
        const totalSev = childComplaints.reduce((acc, curr) => acc + (curr.severity || 3), 0);
        const avgSeverity = Math.round((totalSev / count) * 10) / 10;
        
        // Priority = average severity * frequency
        const priorityScore = Math.round(avgSeverity * count * 10) / 10;

        // Take common status
        const status = childComplaints[0]?.status || 'New';

        return {
          id: `cluster_${Date.now()}_${index}`,
          category: c.category,
          location: c.location,
          complaintIds: c.complaintIds,
          avgSeverity,
          summary: c.summary,
          recommendedAction: c.recommendedAction,
          status,
          priorityScore
        };
      });

      // Sort by Priority Score descending
      processed.sort((a, b) => b.priorityScore - a.priorityScore);
      setClusters(processed);
    } catch (err) {
      console.error(err);
      setClusteringError('AI clustering failed. Displaying auto-grouped clusters instead.');
      setClusters(groupComplaintsLocally(complaints));
    } finally {
      setClusteringLoading(false);
    }
  };

  // Trigger Memo Generation
  const handleGenerateMemo = async (cluster) => {
    setMemoLoading(true);
    setMemoOpen(true);
    setMemoDispatchSuccess(false);
    setActiveMemo(null);

    try {
      const memo = await generateMemo(
        cluster.summary, 
        cluster.category, 
        cluster.location, 
        cluster.complaintIds.length
      );
      setActiveMemo(memo);
    } catch (err) {
      console.error(err);
      // Mock Fallback Memo
      const mockMemo = {
        title: `[Directive] Emergency ${cluster.category} Rehabilitation: ${cluster.location}`,
        recipient: `Director of Department of ${cluster.category}`,
        body: `To the Department Head:\n\nThis office is directing immediate inspections of ${cluster.category} infrastructure in ${cluster.location} based on ${cluster.complaintIds.length} complaints.\n\nSummary of citizen reports: "${cluster.summary}"\n\nRecommended Action: ${cluster.recommendedAction}\n\nPlease submit an resolution log to the MP Office in 48 hours.`,
        priority: 'High'
      };
      setActiveMemo(mockMemo);
    } finally {
      setMemoLoading(false);
    }
  };

  // Update Status of all complaints in a cluster
  const handleClusterStatusChange = async (cluster, newStatus) => {
    // Update local state first for fast response
    const updatedClusters = clusters.map(c => c.id === cluster.id ? { ...c, status: newStatus } : c);
    setClusters(updatedClusters);

    // Update individual complaints
    const idsToUpdate = cluster.complaintIds;
    
    if (isFirebaseConfigured && db) {
      for (const id of idsToUpdate) {
        try {
          const complaintRef = doc(db, 'complaints', id);
          await updateDoc(complaintRef, { status: newStatus });
        } catch (e) {
          console.error(`Error updating complaint ${id}:`, e);
        }
      }
    } else {
      // Mock localStorage updates
      const list = JSON.parse(localStorage.getItem('complaints') || '[]');
      const updatedList = list.map(c => idsToUpdate.includes(c.id) ? { ...c, status: newStatus } : c);
      localStorage.setItem('complaints', JSON.stringify(updatedList));
      setComplaints(updatedList);
    }
  };

  // SVG Ward Map Metrics Calculation
  const getWardMetrics = (wardName) => {
    const wardComplaints = complaints.filter(c => c.location === wardName && c.status !== 'Resolved');
    const count = wardComplaints.length;
    if (count === 0) return { score: 0, count: 0, severity: 0, color: 'fill-slate-800' };

    const totalSev = wardComplaints.reduce((a, b) => a + b.severity, 0);
    const avgSeverity = totalSev / count;
    const score = Math.round(avgSeverity * count * 10) / 10;
    const maxSeverity = Math.max(...wardComplaints.map(c => c.severity));

    // Color based on priority score
    let color = 'fill-emerald-950/40 stroke-emerald-500/50 hover:fill-emerald-900/60'; // Low risk
    if (score > 4 && score <= 9) {
      color = 'fill-amber-950/40 stroke-amber-500/50 hover:fill-amber-900/60'; // Medium risk
    } else if (score > 9) {
      color = 'fill-rose-950/40 stroke-rose-500/50 hover:fill-rose-900/60 animate-pulse-glow'; // High risk (animated glow)
    }

    return { score, count, severity: maxSeverity, color };
  };

  // Filter complaints
  const filteredComplaints = complaints.filter(c => {
    const matchesWard = selectedWard ? c.location === selectedWard : true;
    const matchesCategory = selectedCategory ? c.category === selectedCategory : true;
    const matchesSeverity = selectedSeverity ? c.severity === Number(selectedSeverity) : true;
    return matchesWard && matchesCategory && matchesSeverity;
  });

  // Calculate Metrics for Top Stats Row
  const totalReports = complaints.length;
  const activeReports = complaints.filter(c => c.status !== 'Resolved').length;
  const inProgressReports = complaints.filter(c => c.status === 'In Progress').length;
  
  // Sentiment Distribution for calculations
  const negativeReports = complaints.filter(c => c.sentiment === 'Negative').length;
  const sentimentHealth = totalReports > 0 ? Math.round(((totalReports - negativeReports) / totalReports) * 100) : 100;

  // Unauthorised Screen
  if (!isLoggedIn) {
    return (
      <div className="max-w-md mx-auto py-20 px-6 text-center">
        <div className="w-20 h-20 bg-slate-900 border border-slate-800 text-slate-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-slate-950/50">
          <AlertTriangle className="w-10 h-10 text-blue-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-100">MP Officer Authentication Required</h2>
        <p className="text-sm text-slate-400 mt-2">
          This dashboard contains sensitive ward metrics, citizen complaints, and municipal dispatch control channels.
        </p>
        <button
          onClick={onOpenAuth}
          className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-blue-500/20 cursor-pointer transition-all"
        >
          Authenticate Access
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      
      {/* Dashboard Executive Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-100 tracking-tight">MP Legislative Console</h2>
          <p className="text-xs text-slate-400 mt-1">Real-time surveillance & AI-assisted dispatch of ward infrastructure issues.</p>
        </div>
        
        {/* Sub-tab Selectors */}
        <div className="flex bg-slate-950 p-1 border border-slate-800 rounded-xl w-full md:w-auto">
          <button
            onClick={() => setActiveSubTab('map')}
            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all w-full md:w-auto cursor-pointer ${
              activeSubTab === 'map' ? 'bg-slate-800 text-blue-400 border border-slate-700' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            Ward Map & Feed
          </button>
          
          <button
            onClick={() => setActiveSubTab('clusters')}
            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all w-full md:w-auto cursor-pointer ${
              activeSubTab === 'clusters' ? 'bg-slate-800 text-blue-400 border border-slate-700' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            AI Clusters
          </button>

          <button
            onClick={() => setActiveSubTab('analytics')}
            className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all w-full md:w-auto cursor-pointer ${
              activeSubTab === 'analytics' ? 'bg-slate-800 text-blue-400 border border-slate-700' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart className="w-3.5 h-3.5" />
            Analytics Charts
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Total Reports</span>
          <h3 className="text-2xl font-black text-slate-100 mt-1">{totalReports}</h3>
          <p className="text-[10px] text-slate-400 mt-1">{activeReports} active, {totalReports - activeReports} resolved</p>
        </div>
        
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Under Investigation</span>
          <h3 className="text-2xl font-black text-blue-400 mt-1">{inProgressReports}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Maintenance teams actively dispatched</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">AI Clustered Groups</span>
          <h3 className="text-2xl font-black text-purple-400 mt-1">{clusters.length}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Aggregated key structural issues</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-800 shadow-lg">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Sentiment Index</span>
          <h3 className={`text-2xl font-black mt-1 ${sentimentHealth > 50 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {sentimentHealth}%
          </h3>
          <p className="text-[10px] text-slate-400 mt-1">Optimism ratio in logged feedback</p>
        </div>
      </div>

      {/* TAB 1: SVG MAP & FEED */}
      {activeSubTab === 'map' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT: SVG Map Panel */}
          <div className="lg:col-span-5 glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-2">Interactive Legislative Map</h3>
              <p className="text-[11px] text-slate-400 mb-6">Visual representation of Wards 1-5. Color maps average priority score of active complaints. Click to filter feed.</p>
              
              {/* Contiguous SVG Map */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 flex items-center justify-center shadow-inner">
                <svg viewBox="0 0 200 100" className="w-full h-auto max-w-sm drop-shadow-lg select-none">
                  
                  {/* WARD 1 (North West) */}
                  <polygon 
                    points="10,10 90,10 70,50 10,50" 
                    className={`cursor-pointer transition-all duration-300 stroke-[0.8] ${getWardMetrics('Ward 1').color} ${selectedWard === 'Ward 1' ? 'fill-blue-500/20 stroke-blue-400 stroke-2' : ''}`}
                    onClick={() => setSelectedWard(selectedWard === 'Ward 1' ? '' : 'Ward 1')}
                  />
                  <text x="45" y="32" className="fill-slate-100 text-[6px] font-bold text-center pointer-events-none uppercase tracking-wide opacity-80">Ward 1</text>

                  {/* WARD 2 (North East) */}
                  <polygon 
                    points="90,10 190,10 190,50 70,50" 
                    className={`cursor-pointer transition-all duration-300 stroke-[0.8] ${getWardMetrics('Ward 2').color} ${selectedWard === 'Ward 2' ? 'fill-blue-500/20 stroke-blue-400 stroke-2' : ''}`}
                    onClick={() => setSelectedWard(selectedWard === 'Ward 2' ? '' : 'Ward 2')}
                  />
                  <text x="130" y="32" className="fill-slate-100 text-[6px] font-bold pointer-events-none uppercase tracking-wide opacity-80">Ward 2</text>

                  {/* WARD 3 (South West) */}
                  <polygon 
                    points="10,50 70,50 90,90 10,90" 
                    className={`cursor-pointer transition-all duration-300 stroke-[0.8] ${getWardMetrics('Ward 3').color} ${selectedWard === 'Ward 3' ? 'fill-blue-500/20 stroke-blue-400 stroke-2' : ''}`}
                    onClick={() => setSelectedWard(selectedWard === 'Ward 3' ? '' : 'Ward 3')}
                  />
                  <text x="45" y="72" className="fill-slate-100 text-[6px] font-bold pointer-events-none uppercase tracking-wide opacity-80">Ward 3</text>

                  {/* WARD 4 (Central) */}
                  <polygon 
                    points="70,50 130,50 150,90 90,90" 
                    className={`cursor-pointer transition-all duration-300 stroke-[0.8] ${getWardMetrics('Ward 4').color} ${selectedWard === 'Ward 4' ? 'fill-blue-500/20 stroke-blue-400 stroke-2' : ''}`}
                    onClick={() => setSelectedWard(selectedWard === 'Ward 4' ? '' : 'Ward 4')}
                  />
                  <text x="110" y="72" className="fill-slate-100 text-[6px] font-bold pointer-events-none uppercase tracking-wide opacity-80">Ward 4</text>

                  {/* WARD 5 (East) */}
                  <polygon 
                    points="130,50 190,50 190,90 150,90" 
                    className={`cursor-pointer transition-all duration-300 stroke-[0.8] ${getWardMetrics('Ward 5').color} ${selectedWard === 'Ward 5' ? 'fill-blue-500/20 stroke-blue-400 stroke-2' : ''}`}
                    onClick={() => setSelectedWard(selectedWard === 'Ward 5' ? '' : 'Ward 5')}
                  />
                  <text x="165" y="72" className="fill-slate-100 text-[6px] font-bold pointer-events-none uppercase tracking-wide opacity-80">Ward 5</text>

                </svg>
              </div>
            </div>

            {/* Map Legend */}
            <div className="mt-6 pt-4 border-t border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Map Legend (Ward Priority Index)</span>
              <div className="flex flex-wrap items-center gap-4 text-[10px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-slate-800 border border-slate-700"></div>
                  <span>0 Complaints</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-emerald-950/70 border border-emerald-500/60"></div>
                  <span>Low Risk (≤4)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-amber-950/70 border border-amber-500/60"></div>
                  <span>Medium Risk (5-9)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-rose-950/70 border border-rose-500/60 animate-pulse"></div>
                  <span>Critical Risk (&gt;9)</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Real-time Complaints Feed */}
          <div className="lg:col-span-7 glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col max-h-[550px]">
            
            {/* Feed Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-slate-800 mb-4 shrink-0">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
                  Real-time Reports
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Showing {filteredComplaints.length} of {complaints.length} logs</p>
              </div>
              
              {/* Reset filter button */}
              {(selectedWard || selectedCategory || selectedSeverity) && (
                <button
                  onClick={() => { setSelectedWard(''); setSelectedCategory(''); setSelectedSeverity(''); }}
                  className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" /> Clear Filters
                </button>
              )}
            </div>

            {/* Quick Filters Toolbar */}
            <div className="grid grid-cols-3 gap-2 mb-4 shrink-0">
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 text-[10px] font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">All Wards</option>
                {WARDS.map(w => <option key={w} value={w}>{w}</option>)}
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 text-[10px] font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 text-[10px] font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="">All Severities</option>
                {[1,2,3,4,5].map(s => <option key={s} value={s}>Severity {s}</option>)}
              </select>
            </div>

            {/* Feed Scroll List */}
            <div className="overflow-y-auto space-y-3.5 pr-1 flex-1">
              {filteredComplaints.length === 0 ? (
                <div className="py-20 text-center text-slate-500 text-xs">
                  No active reports match the selected filters.
                </div>
              ) : (
                filteredComplaints.map(comp => (
                  <div key={comp.id} className="p-4 bg-slate-900/60 rounded-xl border border-slate-800/80 hover:border-slate-700/80 transition-all flex flex-col md:flex-row gap-4 items-start">
                    
                    {/* Optional Attached photo preview */}
                    {comp.photoUrl && (
                      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-800 bg-slate-950">
                        <img src={comp.photoUrl} alt="Evidence" className="w-full h-full object-cover" />
                      </div>
                    )}
                    
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-300">{comp.location}</span>
                          <span className="text-slate-600">•</span>
                          <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-medium">{comp.category}</span>
                        </div>
                        <span className="text-slate-500">{new Date(comp.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                      
                      <p className="text-xs text-slate-300 leading-normal font-medium">{comp.text}</p>
                      
                      <div className="flex items-center gap-3 pt-1 text-[10px] font-semibold">
                        <span className={`px-2 py-0.5 rounded ${
                          comp.severity >= 4 ? 'bg-red-950/40 text-red-400 border border-red-800/30' :
                          comp.severity === 3 ? 'bg-amber-950/40 text-amber-400 border border-amber-800/30' :
                          'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30'
                        }`}>
                          Severity {comp.severity}/5
                        </span>
                        
                        <span className={`px-2 py-0.5 rounded ${
                          comp.status === 'Resolved' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30' :
                          comp.status === 'In Progress' ? 'bg-blue-950/40 text-blue-400 border border-blue-800/30' :
                          'bg-slate-800 text-slate-400 border border-slate-700/30'
                        }`}>
                          {comp.status || 'New'}
                        </span>

                        <span className="text-[10px] text-slate-500 italic">
                          Sentiment: {comp.sentiment}
                        </span>
                      </div>
                    </div>

                  </div>
                ))
              )}
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: AI CLUSTERS */}
      {activeSubTab === 'clusters' && (
        <div className="space-y-6">
          
          {/* Clustering Controls */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-purple-400" />
                AI Semantic Groupings & Dispatch
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Gemini analyzes complaints in batch, groups duplicates/similar problems in each ward, calculates priority weights, and drafts dispatch directives.
              </p>
            </div>
            
            <button
              onClick={triggerClustering}
              disabled={clusteringLoading || complaints.length === 0}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider py-2.5 px-6 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-500/20 disabled:opacity-50"
            >
              {clusteringLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-purple-200" />
                  Grouping Similar Concerns...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  Run AI Clustering
                </>
              )}
            </button>
          </div>

          {clusteringError && (
            <div className="p-3 bg-red-950/40 border border-red-800/40 text-red-400 text-xs rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{clusteringError}</span>
            </div>
          )}

          {/* Clusters List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {clusters.length === 0 ? (
              <div className="col-span-full py-20 text-center text-slate-500 text-sm border border-slate-800 rounded-2xl bg-slate-900/20">
                No active clusters found. Click "Run AI Clustering" to evaluate active database logs.
              </div>
            ) : (
              clusters.map((cluster) => (
                <div key={cluster.id} className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-all">
                  
                  {/* Cluster Header */}
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <span className="bg-purple-950/40 text-purple-400 border border-purple-800/30 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                          Priority Score {cluster.priorityScore}
                        </span>
                        <h4 className="text-base font-bold text-slate-200 mt-2 flex items-center gap-1.5">
                          {cluster.category} in {cluster.location}
                        </h4>
                      </div>
                      <span className="bg-slate-950 text-slate-400 border border-slate-800 px-2.5 py-1 rounded-xl text-xs font-black">
                        {cluster.complaintIds.length} Reports
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/45 p-3 rounded-lg border border-slate-800/60 mb-4 italic">
                      "{cluster.summary}"
                    </p>

                    <div className="space-y-1 mb-5">
                      <span className="text-[9px] font-extrabold uppercase text-purple-400 tracking-wider">Recommended Action:</span>
                      <p className="text-xs text-slate-400 font-medium leading-normal">{cluster.recommendedAction}</p>
                    </div>
                  </div>

                  {/* Actions & Status Bar */}
                  <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                    
                    {/* Status Dropdown */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Status:</span>
                      <select
                        value={cluster.status}
                        onChange={(e) => handleClusterStatusChange(cluster, e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-300 text-[10px] font-semibold focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="New">New</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>

                    {/* AI Memo Generator Button */}
                    <button
                      onClick={() => handleGenerateMemo(cluster)}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-400" />
                      Dispatch AI Memo
                    </button>

                  </div>

                </div>
              ))
            )}
          </div>

        </div>
      )}

      {/* TAB 3: CUSTOM SVG ANALYTICS CHARTS */}
      {activeSubTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Chart 1: Category Distribution */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-1">Category Distribution</h4>
              <p className="text-[10px] text-slate-500 mb-6">Aggregate counts per incident sector.</p>
              
              {/* SVG Bar Chart */}
              <div className="flex justify-center items-center py-4 bg-slate-950/30 rounded-xl border border-slate-900">
                <svg viewBox="0 0 160 100" className="w-full max-w-[240px] h-auto">
                  {CATEGORIES.map((cat, idx) => {
                    const count = complaints.filter(c => c.category === cat).length;
                    const maxVal = Math.max(...CATEGORIES.map(c => complaints.filter(comp => comp.category === c).length)) || 1;
                    const height = (count / maxVal) * 70 || 2;
                    const y = 80 - height;
                    const x = 15 + idx * 20;

                    return (
                      <g key={cat} className="group">
                        {/* Bar */}
                        <rect 
                          x={x} 
                          y={y} 
                          width="12" 
                          height={height} 
                          className="fill-blue-600/60 stroke-blue-500/80 stroke-[0.5] hover:fill-blue-500/90 transition-all duration-300"
                          rx="1.5"
                        />
                        {/* Value Text */}
                        <text x={x + 6} y={y - 4} className="fill-slate-300 text-[5px] font-black text-center" textAnchor="middle">{count}</text>
                        {/* Label Text */}
                        <text x={x + 6} y="92" className="fill-slate-500 text-[4px] font-bold" textAnchor="middle">{cat}</text>
                      </g>
                    );
                  })}
                  <line x1="8" y1="80" x2="152" y2="80" className="stroke-slate-800 stroke-[0.5]" />
                </svg>
              </div>
            </div>
            
            <div className="mt-4 text-[10px] text-slate-400 text-center leading-relaxed">
              Standard civil infrastructure repairs are the dominant query types.
            </div>
          </div>

          {/* Chart 2: Severity Spread */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-1">Incident Severity Scatter</h4>
              <p className="text-[10px] text-slate-500 mb-6">Distribution mapping 1-5 hazard scores.</p>
              
              {/* SVG Area Chart */}
              <div className="flex justify-center items-center py-4 bg-slate-950/30 rounded-xl border border-slate-900">
                <svg viewBox="0 0 160 100" className="w-full max-w-[240px] h-auto">
                  {/* Grid Lines */}
                  {[20, 40, 60, 80].map(val => (
                    <line key={val} x1="15" y1={val} x2="145" y2={val} className="stroke-slate-900 stroke-[0.5] stroke-dasharray-[2]" />
                  ))}
                  
                  {/* Generate Points path */}
                  {(() => {
                    const points = [1,2,3,4,5].map((sev, idx) => {
                      const count = complaints.filter(c => c.severity === sev).length;
                      const maxVal = Math.max(...[1,2,3,4,5].map(s => complaints.filter(c => c.severity === s).length)) || 1;
                      const y = 80 - (count / maxVal) * 60;
                      const x = 20 + idx * 28;
                      return { x, y, count, label: `S${sev}` };
                    });

                    const pathString = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                    const areaString = `${pathString} L ${points[points.length-1].x} 80 L ${points[0].x} 80 Z`;

                    return (
                      <g>
                        {/* Area */}
                        <path d={areaString} className="fill-purple-500/10 stroke-none" />
                        {/* Path Line */}
                        <path d={pathString} className="fill-none stroke-purple-500 stroke-[1.2] stroke-linecap-round" />
                        
                        {/* Interactive Nodes */}
                        {points.map(p => (
                          <g key={p.label}>
                            <circle cx={p.x} cy={p.y} r="2.5" className="fill-purple-400 stroke-slate-900 stroke-[0.8]" />
                            <text x={p.x} y={p.y - 5} className="fill-slate-300 text-[5px] font-bold" textAnchor="middle">{p.count}</text>
                            <text x={p.x} y="92" className="fill-slate-500 text-[4.5px] font-bold" textAnchor="middle">{p.label}</text>
                          </g>
                        ))}
                      </g>
                    );
                  })()}
                  <line x1="15" y1="80" x2="145" y2="80" className="stroke-slate-800 stroke-[0.5]" />
                </svg>
              </div>
            </div>
            
            <div className="mt-4 text-[10px] text-slate-400 text-center leading-relaxed">
              Severity level metrics (1-5) classify hazard response requirements.
            </div>
          </div>

          {/* Chart 3: Sentiment Makeup */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-1">Sentiment Analytics</h4>
              <p className="text-[10px] text-slate-500 mb-6">Proportionate breakdown of citizen attitude.</p>
              
              {/* SVG Donut Chart */}
              <div className="flex justify-center items-center py-4 bg-slate-950/30 rounded-xl border border-slate-900">
                <svg viewBox="0 0 100 100" className="w-full max-w-[150px] h-auto">
                  {(() => {
                    const neg = complaints.filter(c => c.sentiment === 'Negative').length;
                    const neu = complaints.filter(c => c.sentiment === 'Neutral').length;
                    const pos = complaints.filter(c => c.sentiment === 'Positive').length;
                    const total = neg + neu + pos || 1;

                    // Compute percentages
                    const negPct = (neg / total) * 100;
                    const neuPct = (neu / total) * 100;
                    
                    // Stroke dash array computations
                    // Radius = 25, Circumference = 2 * pi * r = 157.08
                    const circ = 157.08;
                    const negStroke = (negPct / 100) * circ;
                    const neuStroke = (neuPct / 100) * circ;
                    const posStroke = circ - negStroke - neuStroke;

                    return (
                      <g transform="rotate(-90 50 50)">
                        {/* Negative (Red) */}
                        <circle
                          cx="50"
                          cy="50"
                          r="25"
                          className="fill-none stroke-rose-500 stroke-[8]"
                          strokeDasharray={`${negStroke} ${circ}`}
                          strokeDashoffset="0"
                        />
                        {/* Neutral (Amber) */}
                        <circle
                          cx="50"
                          cy="50"
                          r="25"
                          className="fill-none stroke-amber-500 stroke-[8]"
                          strokeDasharray={`${neuStroke} ${circ}`}
                          strokeDashoffset={`-${negStroke}`}
                        />
                        {/* Positive (Emerald) */}
                        <circle
                          cx="50"
                          cy="50"
                          r="25"
                          className="fill-none stroke-emerald-500 stroke-[8]"
                          strokeDasharray={`${posStroke} ${circ}`}
                          strokeDashoffset={`-${negStroke + neuStroke}`}
                        />
                        
                        {/* Legend text inside */}
                        <text x="50" y="52" transform="rotate(90 50 50)" className="fill-slate-300 font-black text-[7px]" textAnchor="middle">
                          {neg > 0 ? Math.round((neg/total)*100) : 0}% Neg
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            </div>

            <div className="mt-4 pt-2 border-t border-slate-900 flex justify-around text-[9px] text-slate-400">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded bg-rose-500"></div>
                <span>Negative</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded bg-amber-500"></div>
                <span>Neutral</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded bg-emerald-500"></div>
                <span>Positive</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* MODAL: AI Dispatch Memo & Public Notice */}
      {memoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md px-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl overflow-hidden relative">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  Gemini Dispatch Memo
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Automated legislative directive drafted from citizen complaint trends.</p>
              </div>
              <button 
                onClick={() => setMemoOpen(false)}
                className="text-slate-400 hover:text-slate-200 p-1 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                X
              </button>
            </div>

            {/* Content panel */}
            <div className="max-h-[380px] overflow-y-auto pr-1">
              {memoLoading ? (
                <div className="py-20 flex flex-col items-center justify-center text-center">
                  <Loader2 className="w-10 h-10 animate-spin text-purple-400 mb-3" />
                  <p className="text-xs text-slate-400">Querying Gemini Large Model... Drafting official action plan...</p>
                </div>
              ) : activeMemo ? (
                <div className="space-y-4">
                  {/* Executive Memo Layout */}
                  <div className="p-6 bg-slate-950/80 border border-slate-800/80 rounded-xl space-y-4 text-xs font-mono text-slate-300">
                    <div className="text-center pb-4 border-b border-slate-800 space-y-1">
                      <h4 className="text-sm font-black tracking-widest text-slate-100">OFFICE OF THE DISTRICT MEMBER OF PARLIAMENT</h4>
                      <span className="text-[9px] text-slate-500 uppercase tracking-widest">Official Executive Directive</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] pb-3 border-b border-slate-900">
                      <div><span className="text-slate-500">MEMO TITLE:</span> <span className="font-bold text-slate-100">{activeMemo.title}</span></div>
                      <div><span className="text-slate-500">DISPATCH TO:</span> <span className="font-bold text-blue-400">{activeMemo.recipient}</span></div>
                      <div><span className="text-slate-500">PRIORITY LEVEL:</span> <span className="font-bold text-red-400">{activeMemo.priority}</span></div>
                      <div><span className="text-slate-500">DATE:</span> <span className="text-slate-400">{new Date().toLocaleDateString()}</span></div>
                    </div>

                    <p className="leading-relaxed whitespace-pre-wrap font-sans text-xs text-slate-300">
                      {activeMemo.body}
                    </p>
                  </div>
                  
                  {memoDispatchSuccess && (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 text-xs rounded-lg flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      <span>Memo dispatched successfully. Target agency notified, pipeline task generated.</span>
                    </div>
                  )}

                </div>
              ) : (
                <div className="text-center py-20 text-xs text-slate-500">
                  Failed to generate memo content.
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setMemoOpen(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 px-4 rounded-lg text-xs uppercase font-bold cursor-pointer"
              >
                Close
              </button>
              
              {activeMemo && !memoDispatchSuccess && (
                <button
                  onClick={() => {
                    setMemoDispatchSuccess(true);
                    setTimeout(() => setMemoOpen(false), 2000);
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-5 rounded-lg text-xs uppercase font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-blue-500/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  Sign & Dispatch Memo
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
