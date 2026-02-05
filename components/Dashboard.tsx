
import React, { useMemo, useState } from 'react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, LineChart, Line 
} from 'recharts';
import { GlucoseReading, ReadingSlot } from '../types';
import { analyzeHealthData } from '../services/geminiService';
import { syncToGoogleSheets, exportToCSV, getGoogleAppsScriptCode } from '../services/sheetsService';

interface DashboardProps {
  readings: GlucoseReading[];
  username?: string;
}

const slotOrder = [
  ReadingSlot.FASTING,
  ReadingSlot.BEFORE_BREAKFAST,
  ReadingSlot.AFTER_BREAKFAST,
  ReadingSlot.BEFORE_LUNCH,
  ReadingSlot.AFTER_LUNCH,
  ReadingSlot.BEFORE_DINNER,
  ReadingSlot.AFTER_DINNER
];

const Dashboard: React.FC<DashboardProps> = ({ readings, username = 'User' }) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [syncUrl, setSyncUrl] = useState(localStorage.getItem('sheets_sync_url') || '');
  const [syncing, setSyncing] = useState(false);
  const [showSyncConfig, setShowSyncConfig] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);
  
  // Navigation State for Profile Chart
  const [profileIndex, setProfileIndex] = useState<number>(-1); 

  const sortedReadings = useMemo(() => {
    return [...readings].sort((a, b) => a.date.localeCompare(b.date));
  }, [readings]);

  const stats = useMemo(() => {
    if (readings.length === 0) return null;
    let allValues: number[] = [];
    readings.forEach(r => {
      Object.values(r.readings).forEach(v => {
        if (typeof v === 'number') allValues.push(v);
      });
    });
    if (allValues.length === 0) return null;
    const sum = allValues.reduce((a, b) => a + b, 0);
    const avg = sum / allValues.length;
    const min = Math.min(...allValues);
    const max = Math.max(...allValues);
    return { avg, min, max, count: allValues.length };
  }, [readings]);

  const dailyTrendData = useMemo(() => {
    return sortedReadings.map(r => {
      const vals = Object.values(r.readings).filter(v => v !== undefined) as number[];
      const dailyAvg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      return {
        date: r.date.split('-').slice(1).join('/'),
        avg: Math.round(dailyAvg),
      };
    }).filter(d => d.avg > 0);
  }, [sortedReadings]);

  const profileChartData = useMemo(() => {
    if (profileIndex === -1) {
      return slotOrder.map(slot => {
        const values = readings.map(r => r.readings[slot]).filter(v => v !== undefined) as number[];
        const avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
        return {
          slot: slot.replace('Before ', 'B. ').replace('After ', 'A. '),
          value: Math.round(avg),
        };
      }).filter(d => d.value > 0);
    } else {
      const selectedDay = sortedReadings[profileIndex];
      if (!selectedDay) return [];
      return slotOrder.map(slot => ({
        slot: slot.replace('Before ', 'B. ').replace('After ', 'A. '),
        value: selectedDay.readings[slot] || 0,
      })).filter(d => d.value > 0);
    }
  }, [readings, sortedReadings, profileIndex]);

  const handleAnalyze = async () => {
    setLoadingAnalysis(true);
    try {
      const result = await analyzeHealthData(readings);
      setAnalysis(result);
    } catch (e) {
      setAnalysis("Analysis error. Check API key.");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleSync = async () => {
    if (!syncUrl) {
      setShowSyncConfig(true);
      return;
    }
    setSyncing(true);
    try {
      await syncToGoogleSheets(syncUrl, readings);
      localStorage.setItem('sheets_sync_url', syncUrl);
      alert("Data sent to Google Sheets!");
    } catch (e) {
      alert("Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  const navNext = () => setProfileIndex(prev => Math.min(prev + 1, sortedReadings.length - 1));
  const navPrev = () => setProfileIndex(prev => Math.max(prev - 1, -1));

  if (readings.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
        <i className="fas fa-chart-pie text-5xl text-slate-200 mb-4"></i>
        <h3 className="text-xl font-bold text-slate-600">No data logged yet</h3>
        <p className="text-slate-400 text-sm">Submit your first reading to unlock insights.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Avg Glucose" value={`${Math.round(stats?.avg || 0)}`} unit="mg/dL" color="blue" icon="fa-chart-line" />
        <StatCard label="Peak Level" value={`${stats?.max || 0}`} unit="mg/dL" color="rose" icon="fa-arrow-trend-up" />
        <StatCard label="Low Level" value={`${stats?.min || 0}`} unit="mg/dL" color="emerald" icon="fa-arrow-trend-down" />
        <StatCard label="Total Logs" value={`${stats?.count || 0}`} unit="readings" color="amber" icon="fa-clipboard-list" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Average Trend */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Historical Average Trend</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendData}>
                <defs>
                  <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis domain={[40, 'auto']} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Area type="monotone" dataKey="avg" stroke="#f43f5e" strokeWidth={3} fillOpacity={1} fill="url(#colorAvg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Intra-day Profile Navigator */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800">
                {profileIndex === -1 ? 'All-time Average Profile' : `Daily Profile: ${sortedReadings[profileIndex].date}`}
              </h3>
              <p className="text-slate-400 text-xs">Viewing {profileIndex === -1 ? 'aggregated' : 'specific day'} trends</p>
            </div>
            <div className="flex gap-1">
              <button 
                onClick={navPrev}
                disabled={profileIndex <= -1}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 text-slate-600 disabled:opacity-30 hover:bg-slate-100"
              >
                <i className="fas fa-chevron-left text-xs"></i>
              </button>
              <button 
                onClick={() => setProfileIndex(-1)}
                className={`px-3 h-8 rounded-lg text-xs font-bold transition-all ${profileIndex === -1 ? 'bg-rose-500 text-white' : 'bg-slate-50 text-slate-600'}`}
              >
                Avg
              </button>
              <button 
                onClick={navNext}
                disabled={profileIndex >= sortedReadings.length - 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 text-slate-600 disabled:opacity-30 hover:bg-slate-100"
              >
                <i className="fas fa-chevron-right text-xs"></i>
              </button>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={profileChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="slot" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis domain={[40, 'auto']} stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke={profileIndex === -1 ? "#3b82f6" : "#f43f5e"} 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: profileIndex === -1 ? "#3b82f6" : "#f43f5e", strokeWidth: 2, stroke: '#fff' }} 
                  name="mg/dL" 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spreadsheet Hub */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <i className="fas fa-file-spreadsheet text-emerald-500"></i>
              Spreadsheet Engine
            </h3>
            <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-1 rounded-md uppercase tracking-widest">Auto-Export</span>
          </div>

          <div className="space-y-4">
            <button 
              onClick={() => exportToCSV(readings)}
              className="w-full flex items-center justify-between p-4 bg-emerald-50 rounded-2xl border border-emerald-100 hover:bg-emerald-100 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
                  <i className="fas fa-download"></i>
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-emerald-900">Create Local Sheet</p>
                  <p className="text-[10px] text-emerald-600 font-medium">Download as formatted CSV</p>
                </div>
              </div>
              <i className="fas fa-chevron-right text-emerald-300 group-hover:translate-x-1 transition-transform"></i>
            </button>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-700">Live Google Sheets Sync</p>
                <button 
                  onClick={() => setShowScriptModal(true)}
                  className="text-[10px] text-rose-500 font-bold hover:underline"
                >
                  Setup Instructions
                </button>
              </div>
              
              {showSyncConfig ? (
                <div className="space-y-3 animate-fadeIn">
                  <input 
                    type="text" 
                    placeholder="Paste Apps Script Web App URL..."
                    value={syncUrl}
                    onChange={(e) => setSyncUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={() => { setShowSyncConfig(false); localStorage.setItem('sheets_sync_url', syncUrl); }}
                      className="flex-1 bg-slate-900 text-white text-[10px] font-bold py-2 rounded-lg"
                    >
                      Save & Close
                    </button>
                    <button 
                      onClick={() => setShowSyncConfig(false)}
                      className="px-3 bg-slate-200 text-slate-600 text-[10px] font-bold py-2 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={handleSync}
                  disabled={syncing}
                  className="w-full bg-white border border-slate-200 hover:border-rose-200 p-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 group"
                >
                  <div className={`w-2 h-2 rounded-full ${syncUrl ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
                  <span className="text-xs font-bold text-slate-600 group-hover:text-rose-600">
                    {syncing ? 'Syncing...' : syncUrl ? 'Sync to Google Sheet' : 'Configure Live Sync'}
                  </span>
                  {!syncUrl && <i className="fas fa-cog text-slate-300 ml-auto"></i>}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* AI Health Insights */}
        <div className="bg-slate-900 text-white p-8 rounded-2xl shadow-xl relative overflow-hidden flex flex-col justify-center">
          <div className="absolute -top-10 -right-10 p-8 opacity-5">
            <i className="fas fa-brain text-[200px]"></i>
          </div>
          <div className="relative z-10">
            <h3 className="text-2xl font-black mb-2 flex items-center gap-3">
              <i className="fas fa-sparkles text-rose-400"></i>
              Smart Trends
            </h3>
            {analysis ? (
              <div className="bg-slate-800/40 p-5 rounded-2xl text-sm leading-relaxed border border-slate-700/50 backdrop-blur-sm max-h-[200px] overflow-y-auto custom-scrollbar">
                <div className="whitespace-pre-wrap text-slate-200">{analysis}</div>
                <button onClick={() => setAnalysis(null)} className="mt-4 text-xs font-bold text-rose-400 underline">Clear Analysis</button>
              </div>
            ) : (
              <button 
                onClick={handleAnalyze}
                disabled={loadingAnalysis}
                className="w-full bg-white text-slate-900 font-black py-4 px-6 rounded-2xl hover:bg-slate-100 transition-all flex items-center justify-center gap-3"
              >
                {loadingAnalysis ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-bolt-lightning text-rose-500"></i>}
                {loadingAnalysis ? 'Analyzing...' : 'Generate AI Insight'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* AI Script Modal */}
      {showScriptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-slideUp">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">Setup Live Google Sync</h3>
              <button onClick={() => setShowScriptModal(false)} className="w-8 h-8 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-slate-100 transition-colors">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-rose-50 p-4 rounded-2xl">
                <p className="text-xs text-rose-800 leading-relaxed font-medium">
                  Copy this AI-generated script into your Google Sheet's Apps Script editor to enable automatic "Live Sync".
                </p>
              </div>
              <div className="relative group">
                <pre className="bg-slate-900 text-slate-300 p-4 rounded-2xl text-[10px] overflow-x-auto h-48 custom-scrollbar font-mono leading-relaxed">
                  {getGoogleAppsScriptCode(username)}
                </pre>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(getGoogleAppsScriptCode(username));
                    alert("Script copied to clipboard!");
                  }}
                  className="absolute top-2 right-2 bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg backdrop-blur-md transition-all"
                >
                  <i className="fas fa-copy mr-1"></i> Copy
                </button>
              </div>
              <div className="pt-2">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-2">Next Steps</p>
                <ul className="text-xs text-slate-600 space-y-2 font-medium">
                  <li className="flex gap-2"><span className="w-4 h-4 rounded-full bg-slate-100 flex-shrink-0 flex items-center justify-center text-[8px] font-black">1</span> Open a Sheet &gt; Extensions &gt; Apps Script</li>
                  <li className="flex gap-2"><span className="w-4 h-4 rounded-full bg-slate-100 flex-shrink-0 flex items-center justify-center text-[8px] font-black">2</span> Paste code and click Deploy &gt; New Deployment</li>
                  <li className="flex gap-2"><span className="w-4 h-4 rounded-full bg-slate-100 flex-shrink-0 flex items-center justify-center text-[8px] font-black">3</span> Set access to "Anyone" and copy the Web App URL back here</li>
                </ul>
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100">
              <button 
                onClick={() => { setShowScriptModal(false); setShowSyncConfig(true); }}
                className="w-full bg-slate-900 text-white font-bold py-3 rounded-xl text-sm"
              >
                I have the URL, let's configure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string; unit: string; color: string; icon: string }> = ({ label, value, unit, color, icon }) => {
  const colorMap: any = { rose: 'text-rose-600 bg-rose-50', blue: 'text-blue-600 bg-blue-50', emerald: 'text-emerald-600 bg-emerald-50', amber: 'text-amber-600 bg-amber-50' };
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${colorMap[color]}`}><i className={`fas ${icon}`}></i></div>
      <div>
        <p className="text-slate-400 text-[10px] font-bold uppercase">{label}</p>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-2xl font-black text-slate-800">{value}</span>
          <span className="text-[10px] text-slate-400 font-bold uppercase">{unit}</span>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
