import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { analyzeOpportunityGaps } from '../gemini';
import { 
  ShieldAlert, Sparkles, Loader2, Award, ArrowUpRight, 
  MapPin, HelpCircle, Users, HardHat, TrendingUp, Check
} from 'lucide-react';

const WARD_GAP_DATA = [
  {
    ward: "Ward 1",
    population: "48,000",
    income: "Low",
    youthPct: "51%",
    waterAccess: "45%",
    pavedRoads: "30%",
    clinics: 0,
    schools: 1,
    wasteFrequency: "Bi-weekly"
  },
  {
    ward: "Ward 2",
    population: "32,000",
    income: "Low-Middle",
    youthPct: "42%",
    waterAccess: "82%",
    pavedRoads: "65%",
    clinics: 1,
    schools: 3,
    wasteFrequency: "Weekly"
  },
  {
    ward: "Ward 3",
    population: "55,000",
    income: "High-Middle",
    youthPct: "28%",
    waterAccess: "98%",
    pavedRoads: "95%",
    clinics: 4,
    schools: 8,
    wasteFrequency: "Daily"
  },
  {
    ward: "Ward 4",
    population: "42,000",
    income: "Low-Middle",
    youthPct: "39%",
    waterAccess: "70%",
    pavedRoads: "50%",
    clinics: 0,
    schools: 3,
    wasteFrequency: "Weekly"
  },
  {
    ward: "Ward 5",
    population: "25,000",
    income: "Low",
    youthPct: "48%",
    waterAccess: "55%",
    pavedRoads: "40%",
    clinics: 1,
    schools: 1,
    wasteFrequency: "Weekly"
  }
];

export default function OpportunityFinder() {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeComplaintsCount, setActiveComplaintsCount] = useState({});

  // Fetch current complaint frequencies per Ward
  useEffect(() => {
    const fetchFrequencies = async () => {
      const counts = { "Ward 1": 0, "Ward 2": 0, "Ward 3": 0, "Ward 4": 0, "Ward 5": 0 };
      
      try {
        if (isFirebaseConfigured && db) {
          const snapshot = await getDocs(collection(db, 'complaints'));
          snapshot.forEach(doc => {
            const data = doc.data();
            if (data.location && counts[data.location] !== undefined && data.status !== 'Resolved') {
              counts[data.location]++;
            }
          });
        } else {
          // Mock data count
          const list = JSON.parse(localStorage.getItem('complaints') || '[]');
          list.forEach(c => {
            if (c.location && counts[c.location] !== undefined && c.status !== 'Resolved') {
              counts[c.location]++;
            }
          });
        }
        setActiveComplaintsCount(counts);
      } catch (err) {
        console.error('Error fetching complaint frequency:', err);
      }
    };

    fetchFrequencies();
    const interval = setInterval(fetchFrequencies, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRunAnalysis = async () => {
    setLoading(true);
    setError('');
    setOpportunities([]);

    try {
      const results = await analyzeOpportunityGaps(WARD_GAP_DATA, activeComplaintsCount);
      setOpportunities(results);
    } catch (err) {
      console.error(err);
      setError('AI analysis failed. Using preset legislative opportunities fallback.');
      
      // Preset recommendations fallback
      const fallbackResults = [
        {
          title: "Ward 1 Decentralized Solar Filtration Grid",
          ward: "Ward 1",
          opportunity: "Install solar-powered clean water filtration nodes in densely populated blocks.",
          reasoning: "Ward 1 has 48,000 residents but only 45% water access. Despite having only a few active complaints, the infrastructure gap represents a massive health vulnerability.",
          difficulty: "Medium",
          impact: "Transformational"
        },
        {
          title: "Ward 4 Primary Healthcare Mobilization",
          ward: "Ward 4",
          opportunity: "Deploy a mobile diagnostic clinic and initiate construction of a primary outpatient ward.",
          reasoning: "Ward 4 has a population of 42,000 with 0 local health clinics. Citizens are traveling far for simple medical tests, which is not captured in basic repair complaint logs.",
          difficulty: "High",
          impact: "High"
        },
        {
          title: "Ward 5 Public Vocational Sandbox",
          ward: "Ward 5",
          opportunity: "Establish a public digital workspace and vocational skills sandbox inside the industrial district.",
          reasoning: "Ward 5 has a 48% youth population with low average income and only 1 school. This project targets local underemployment and equips youth with modern technical skills.",
          difficulty: "Low",
          impact: "High"
        }
      ];
      setOpportunities(fallbackResults);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      
      {/* Page Header */}
      <div className="text-center mb-10">
        <span className="bg-blue-500/10 border border-blue-500/30 text-blue-400 font-semibold text-xs tracking-widest uppercase px-3 py-1 rounded-full">
          Opportunity Finder Module
        </span>
        <h2 className="text-3xl font-extrabold text-slate-100 tracking-tight mt-3">
          Demographic Gaps & Underserved Wards
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl mx-auto">
          We cross-reference static census data against active citizen complaint volumes to find "silent zones"—areas where infrastructure is missing but complaints are low due to digital isolation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT: Ward Demographic & Gap Data Table */}
        <div className="lg:col-span-8 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Constituency Baseline Matrix</h3>
              <span className="text-[10px] text-slate-500 italic">Static Demographic Indicators</span>
            </div>

            {/* Responsive Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800/80 text-slate-500 uppercase text-[9px] font-bold">
                    <th className="py-3 px-2">Ward Name</th>
                    <th className="py-3 px-2">Population</th>
                    <th className="py-3 px-2">Income</th>
                    <th className="py-3 px-2">Youth %</th>
                    <th className="py-3 px-2">Water Access</th>
                    <th className="py-3 px-2">Paved Roads</th>
                    <th className="py-3 px-2">Clinics</th>
                    <th className="py-3 px-2">Schools</th>
                    <th className="py-3 px-2">Active Complaints</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium text-slate-300">
                  {WARD_GAP_DATA.map((data) => {
                    const complaintCount = activeComplaintsCount[data.ward] || 0;
                    const isSilentVulnerable = (data.waterAccess === "45%" || data.clinics === 0) && complaintCount <= 3;
                    
                    return (
                      <tr 
                        key={data.ward} 
                        className={`hover:bg-slate-850/40 transition-colors ${
                          isSilentVulnerable ? 'bg-amber-950/10 border-l-2 border-l-amber-500' : ''
                        }`}
                      >
                        <td className="py-3 px-2 font-bold text-slate-200">{data.ward}</td>
                        <td className="py-3 px-2">{data.population}</td>
                        <td className="py-3 px-2">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                            data.income === 'Low' ? 'bg-red-950/20 text-red-400 border border-red-900/30' :
                            data.income === 'Low-Middle' ? 'bg-amber-950/20 text-amber-400 border border-amber-900/30' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {data.income}
                          </span>
                        </td>
                        <td className="py-3 px-2">{data.youthPct}</td>
                        <td className={`py-3 px-2 ${data.waterAccess.replace('%', '') < 60 ? 'text-red-400 font-semibold' : ''}`}>{data.waterAccess}</td>
                        <td className={`py-3 px-2 ${data.pavedRoads.replace('%', '') < 40 ? 'text-red-400 font-semibold' : ''}`}>{data.pavedRoads}</td>
                        <td className={`py-3 px-2 ${data.clinics === 0 ? 'text-rose-400 font-semibold' : ''}`}>{data.clinics}</td>
                        <td className="py-3 px-2">{data.schools}</td>
                        <td className="py-3 px-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            complaintCount >= 5 ? 'bg-red-950 text-red-400 border border-red-800/40' :
                            complaintCount > 0 ? 'bg-blue-950 text-blue-400 border border-blue-800/40' :
                            'bg-slate-950 text-slate-500 border border-slate-900'
                          }`}>
                            {complaintCount} Active
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2 text-[10px] text-slate-500 leading-normal">
              <span className="inline-block w-2.5 h-2.5 bg-amber-950 border border-amber-500 rounded"></span>
              <span>Highlighted row indicates a **Silent Vulnerability Zone** (Severe infrastructure gap, low citizen complaints).</span>
            </div>
          </div>
        </div>

        {/* RIGHT: AI Opportunity trigger panel */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                Gemini GAP Analysis
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                Trigger Gemini reasoning. The model evaluates public database vectors, detects budget voids, and recommends 3 legislative investment opportunities.
              </p>
            </div>

            <button
              onClick={handleRunAnalysis}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-blue-200" />
                  Running Gap Calculations...
                </>
              ) : (
                <>
                  <HardHat className="w-4 h-4" />
                  Identify Opportunities
                </>
              )}
            </button>
          </div>
        </div>

      </div>

      {error && (
        <div className="mt-6 p-3 bg-red-950/40 border border-red-800/40 text-red-400 text-xs rounded-xl flex items-center gap-2 max-w-4xl mx-auto">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* OPPORTUNITIES RESULTS ROW */}
      {opportunities.length > 0 && (
        <div className="mt-10 space-y-6 max-w-7xl mx-auto">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-bold text-slate-200 tracking-tight">AI Recommended Ward Projects</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {opportunities.map((opp, idx) => (
              <div key={idx} className="glass-panel p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all">
                
                <div>
                  {/* Badge */}
                  <div className="flex justify-between items-center mb-3">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-blue-400 bg-blue-950/40 border border-blue-900/30 px-2.5 py-0.5 rounded-full">
                      <MapPin className="w-3 h-3" />
                      {opp.ward}
                    </span>
                    <span className={`text-[9px] font-bold uppercase border px-2 py-0.5 rounded ${
                      opp.impact === 'Transformational' ? 'bg-purple-950/40 text-purple-400 border-purple-800/30' :
                      opp.impact === 'High' ? 'bg-blue-950/40 text-blue-400 border-blue-800/30' :
                      'bg-slate-800 text-slate-400 border-slate-700/30'
                    }`}>
                      {opp.impact} Impact
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-slate-200 mb-2.5 flex items-start gap-1">
                    {opp.title}
                  </h4>

                  <p className="text-xs text-slate-300 leading-relaxed mb-4">
                    {opp.opportunity}
                  </p>

                  <div className="bg-slate-950/50 border border-slate-850 rounded-xl p-3.5 space-y-2 text-[11px] mb-4">
                    <div className="font-bold text-slate-400 uppercase text-[9px] tracking-wider flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
                      Policy Gaps Reasoning:
                    </div>
                    <p className="text-slate-400 font-medium leading-relaxed italic">
                      "{opp.reasoning}"
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-850 flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase">
                  <span>Project Difficulty:</span>
                  <span className={`px-2 py-0.5 rounded ${
                    opp.difficulty === 'High' ? 'bg-red-950/20 text-red-400 border border-red-900/30' :
                    opp.difficulty === 'Medium' ? 'bg-amber-950/20 text-amber-400 border border-amber-900/30' :
                    'bg-emerald-950/20 text-emerald-400 border border-emerald-900/30'
                  }`}>
                    {opp.difficulty}
                  </span>
                </div>

              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
