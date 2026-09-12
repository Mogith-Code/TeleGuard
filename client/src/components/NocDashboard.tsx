import React, { useState, useEffect } from 'react';
import { Activity, AlertTriangle, Radio, ShieldAlert, Wrench, RefreshCw, CheckCircle2, ChevronRight, Zap } from 'lucide-react';

interface CellSite {
  id: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
  status: 'up' | 'overloaded' | 'maintenance' | 'down';
  signalQuality: number;
  alarms: Array<{ id: string; type: string; severity: string; createdAt: string }>;
  _count: { customers: number; fieldTickets: number };
}

interface Complaint {
  id: string;
  type: string;
  status: string;
  checkResults: string | null;
  verdict: string | null;
  createdAt: string;
  customer: {
    name: string;
    phone: string;
    site: { name: string; status: string };
  };
}

interface Alarm {
  id: string;
  type: string;
  severity: string;
  createdAt: string;
  site: { name: string };
}

interface NocDashboardProps {
  onSimulateFeed: () => void;
  isSimulating: boolean;
}

export const NocDashboard: React.FC<NocDashboardProps> = ({ onSimulateFeed, isSimulating }) => {
  const [sites, setSites] = useState<CellSite[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [loading, setLoading] = useState(true);

  // Dispatch Modal State
  const [selectedSiteForDispatch, setSelectedSiteForDispatch] = useState<CellSite | null>(null);
  const [dispatchReason, setDispatchReason] = useState('');
  const [dispatching, setDispatching] = useState(false);

  const fetchNocData = async () => {
    try {
      const [sitesRes, compRes, alarmRes] = await Promise.all([
        fetch('/api/sites'),
        fetch('/api/complaints'),
        fetch('/api/alarms')
      ]);

      if (sitesRes.ok) setSites(await sitesRes.ok ? await sitesRes.json() : []);
      if (compRes.ok) setComplaints(await compRes.ok ? await compRes.json() : []);
      if (alarmRes.ok) setAlarms(await alarmRes.ok ? await alarmRes.json() : []);
    } catch (err) {
      console.error("NOC data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNocData();
    const interval = setInterval(fetchNocData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteForDispatch) return;
    setDispatching(true);

    try {
      const res = await fetch(`/api/sites/${selectedSiteForDispatch.id}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `NOC Emergency Dispatch: ${selectedSiteForDispatch.name}`,
          description: dispatchReason || 'Site sector failure triggered from NOC Operations map dashboard.',
          assignedTo: 'Field Repair Unit Alpha'
        })
      });

      if (res.ok) {
        setSelectedSiteForDispatch(null);
        setDispatchReason('');
        fetchNocData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDispatching(false);
    }
  };

  // Status Metrics
  const totalSites = sites.length;
  const downSites = sites.filter((s) => s.status === 'down').length;
  const overloadedSites = sites.filter((s) => s.status === 'overloaded').length;
  const upSites = sites.filter((s) => s.status === 'up').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* NOC Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
            <Radio className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Network Operations Center (NOC)</h2>
            <p className="text-xs text-slate-400">Real-Time Cell Site Topology & AI Root-Cause Diagnostic Matrix</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={fetchNocData}
            className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            title="Refresh Telemetry"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          <button
            onClick={onSimulateFeed}
            disabled={isSimulating}
            className="flex-1 md:flex-none px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Zap className={`h-4 w-4 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>Simulate Live Network Failure</span>
          </button>
        </div>
      </div>

      {/* Topology KPI Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Total Monitored Sites</span>
          <span className="text-2xl font-black text-slate-100">{totalSites}</span>
          <span className="text-[11px] text-slate-500 block mt-1">Macro & Micro Cells</span>
        </div>

        <div className="bg-slate-900 border border-emerald-900/50 rounded-2xl p-4">
          <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider block">Operational (UP)</span>
          <span className="text-2xl font-black text-emerald-400">{upSites}</span>
          <span className="text-[11px] text-emerald-500/80 block mt-1">100% Signal Baseline</span>
        </div>

        <div className="bg-slate-900 border border-amber-900/50 rounded-2xl p-4">
          <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block">Overloaded</span>
          <span className="text-2xl font-black text-amber-400">{overloadedSites}</span>
          <span className="text-[11px] text-amber-500/80 block mt-1">Capacity Throttling</span>
        </div>

        <div className="bg-slate-900 border border-rose-900/50 rounded-2xl p-4">
          <span className="text-[10px] font-mono text-rose-400 uppercase tracking-wider block">Critical Outage (DOWN)</span>
          <span className="text-2xl font-black text-rose-400">{downSites}</span>
          <span className="text-[11px] text-rose-500/80 block mt-1">Auto-Broadcast Triggered</span>
        </div>
      </div>

      {/* Cell Sites Live Grid Map */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Radio className="h-4 w-4 text-cyan-400" />
            <span>Cell Tower Health Status Grid</span>
          </h3>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> UP
            </span>
            <span className="flex items-center gap-1.5 text-amber-400">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> OVERLOADED
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="h-2 w-2 rounded-full bg-slate-500" /> MAINTENANCE
            </span>
            <span className="flex items-center gap-1.5 text-rose-400">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" /> DOWN
            </span>
          </div>
        </div>

        {/* Grid of 25 Cell Sites */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {sites.map((site) => {
            let cardStyle = 'bg-slate-950 border-slate-800 hover:border-slate-700';
            let statusDot = 'bg-emerald-500';
            let statusBadge = 'text-emerald-400 bg-emerald-950/60 border-emerald-800';

            if (site.status === 'down') {
              cardStyle = 'bg-rose-950/30 border-rose-800/80 glow-red';
              statusDot = 'bg-rose-500 animate-ping';
              statusBadge = 'text-rose-300 bg-rose-950 border-rose-700 font-bold';
            } else if (site.status === 'overloaded') {
              cardStyle = 'bg-amber-950/20 border-amber-800/60 glow-amber';
              statusDot = 'bg-amber-500';
              statusBadge = 'text-amber-300 bg-amber-950 border-amber-700';
            } else if (site.status === 'maintenance') {
              cardStyle = 'bg-slate-900 border-slate-700';
              statusDot = 'bg-slate-400';
              statusBadge = 'text-slate-300 bg-slate-800 border-slate-600';
            }

            return (
              <div key={site.id} className={`border rounded-xl p-3 space-y-2 relative transition-all ${cardStyle}`}>
                <div className="flex items-center justify-between">
                  <span className={`h-2 w-2 rounded-full ${statusDot}`} />
                  <span className={`px-1.5 py-0.5 text-[9px] font-mono rounded border uppercase ${statusBadge}`}>
                    {site.status}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-xs text-slate-100 line-clamp-1">{site.name}</h4>
                  <span className="text-[10px] text-slate-400 font-mono block">{site.region}</span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-800/60 pt-2">
                  <span>Signal: <strong className="text-slate-200">{site.signalQuality}%</strong></span>
                  <span>{site._count.customers} users</span>
                </div>

                {site.status !== 'up' && (
                  <button
                    onClick={() => setSelectedSiteForDispatch(site)}
                    className="w-full py-1 mt-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-800 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors"
                  >
                    <Wrench className="h-3 w-3" />
                    <span>Dispatch Team</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Global Complaints Matrix & Live Telemetry Alarms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Complaints Table (2 cols) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-cyan-400" />
              <span>Customer Complaints Telemetry Matrix</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Live Ingestion Feed</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Customer / Tower</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">5 Checks</th>
                  <th className="py-2.5 px-3">AI Verdict Cause</th>
                  <th className="py-2.5 px-3">Conf %</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {complaints.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No active complaints logged in telemetry matrix.
                    </td>
                  </tr>
                ) : (
                  complaints.map((c) => {
                    let verdictData: any = null;
                    let checkResultsData: any = null;
                    try {
                      if (c.verdict) verdictData = JSON.parse(c.verdict);
                      if (c.checkResults) checkResultsData = JSON.parse(c.checkResults);
                    } catch {}

                    return (
                      <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-100 block">{c.customer.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{c.customer.site.name}</span>
                        </td>
                        <td className="py-3 px-3 capitalize font-medium text-slate-300">
                          {c.type.replace('_', ' ')}
                        </td>
                        
                        {/* 5 Check Dots */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1" title="Coverage | Signal | Usage | Billing | Device">
                            <span className={`h-2.5 w-2.5 rounded-full ${checkResultsData?.coverage?.flag ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                            <span className={`h-2.5 w-2.5 rounded-full ${checkResultsData?.signal?.flag ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                            <span className={`h-2.5 w-2.5 rounded-full ${checkResultsData?.usage?.flag ? 'bg-cyan-500' : 'bg-emerald-500'}`} />
                            <span className={`h-2.5 w-2.5 rounded-full ${checkResultsData?.billing?.flag ? 'bg-emerald-400' : 'bg-emerald-500'}`} />
                            <span className={`h-2.5 w-2.5 rounded-full ${checkResultsData?.device?.flag ? 'bg-indigo-500' : 'bg-emerald-500'}`} />
                          </div>
                        </td>

                        <td className="py-3 px-3 uppercase font-mono text-[11px] font-bold text-cyan-300">
                          {verdictData?.cause || 'CALCULATING'}
                        </td>

                        <td className="py-3 px-3 font-mono font-bold text-slate-200">
                          {verdictData ? `${Math.round(verdictData.confidence * 100)}%` : '--'}
                        </td>

                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                            c.status === 'resolved' ? 'bg-emerald-950 text-emerald-300 border-emerald-800' :
                            c.status === 'ticketed' ? 'bg-indigo-950 text-indigo-300 border-indigo-800' :
                            c.status === 'need_info' ? 'bg-cyan-950 text-cyan-300 border-cyan-800' :
                            'bg-amber-950 text-amber-300 border-amber-800 animate-pulse'
                          }`}>
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time Alarm Stream Feed */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>Real-Time Network Alarm Stream</span>
            </h3>
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
          </div>

          <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
            {alarms.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No network alarms recorded.</p>
            ) : (
              alarms.map((a) => (
                <div key={a.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{a.site.name}</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold rounded uppercase border ${
                      a.severity === 'Critical' ? 'bg-rose-950 text-rose-400 border-rose-800' : 'bg-amber-950 text-amber-400 border-amber-800'
                    }`}>
                      {a.severity}
                    </span>
                  </div>
                  <p className="text-cyan-300 font-mono text-[11px]">{a.type}</p>
                  <span className="text-[10px] text-slate-500 font-mono block">
                    {new Date(a.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Dispatch Field Team Modal */}
      {selectedSiteForDispatch && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-rose-950 border border-rose-800 text-rose-400">
                <Wrench className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Dispatch Field Repair Team</h3>
                <p className="text-xs text-slate-400">Site: {selectedSiteForDispatch.name}</p>
              </div>
            </div>

            <form onSubmit={handleDispatch} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Repair Order Description</label>
                <textarea
                  value={dispatchReason}
                  onChange={(e) => setDispatchReason(e.target.value)}
                  placeholder="Describe failure parameters, replacement hardware, or sector fault..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSiteForDispatch(null)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatching}
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-lg shadow-rose-500/20"
                >
                  {dispatching ? 'Dispatching...' : 'Dispatch Field Engineer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
