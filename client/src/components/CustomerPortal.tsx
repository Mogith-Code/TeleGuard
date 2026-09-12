import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, Clock, Signal, DollarSign, Smartphone, FileText, ChevronDown, ChevronUp, Bell, Zap, Activity } from 'lucide-react';
import { SpeedTestModal } from './SpeedTestModal';

interface CustomerDetails {
  id: string;
  name: string;
  phone: string;
  simAgeYears: number;
  deviceModel: string;
  is5GCapable: boolean;
  package: { name: string; dataLimitGb: number; price: number; addons: string };
  site: { id: string; name: string; status: string; signalQuality: number };
  notifications: Array<{ id: string; title: string; message: string; createdAt: string }>;
  credits: Array<{ id: string; amount: number; reason: string; createdAt: string }>;
  usageLogs: Array<{ date: string; dataUsedMb: number }>;
  billingLogs: Array<{ date: string; amount: number; description: string; isExtra: boolean }>;
}

interface Complaint {
  id: string;
  type: string;
  userNote: string | null;
  status: 'open' | 'checking' | 'resolved' | 'ticketed' | 'need_info';
  checkResults: string | null;
  verdict: string | null;
  createdAt: string;
}

interface CustomerPortalProps {
  customerId: string;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({ customerId }) => {
  const [customer, setCustomer] = useState<CustomerDetails | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [issueType, setIssueType] = useState('slow_data');
  const [userNote, setUserNote] = useState('');
  const [expandedComplaintId, setExpandedComplaintId] = useState<string | null>(null);

  // Speed Test Modal State
  const [speedTestComplaintId, setSpeedTestComplaintId] = useState<string | null>(null);

  // Fetch Customer Details & Complaints
  const fetchData = async () => {
    if (!customerId) return;
    try {
      const [custRes, compRes] = await Promise.all([
        fetch(`/api/customers/${customerId}/details`),
        fetch(`/api/complaints/customer/${customerId}`)
      ]);

      if (custRes.ok) setCustomer(await custRes.json());
      if (compRes.ok) setComplaints(await compRes.json());
    } catch (err) {
      console.error("Error fetching customer data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll every 5 seconds for live status updates
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [customerId]);

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId, type: issueType, userNote })
      });

      if (res.ok) {
        setUserNote('');
        fetchData();
      }
    } catch (err) {
      console.error("Error submitting complaint:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !customer) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Activity className="h-8 w-8 text-cyan-400 animate-spin" />
          <p className="text-xs font-mono text-slate-400">Loading Customer Telemetry...</p>
        </div>
      </div>
    );
  }

  const siteStatusColor =
    customer.site.status === 'up'
      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-800'
      : customer.site.status === 'overloaded'
      ? 'bg-amber-500/10 text-amber-400 border-amber-800'
      : 'bg-rose-500/10 text-rose-400 border-rose-800';

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Customer Profile & Cell Tower Status Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Account Info */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Subscribed Plan</span>
            <span className="px-2 py-0.5 text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-800 rounded-full">
              {customer.package.name}
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-100">{customer.name}</h2>
          <p className="text-xs text-slate-400 font-mono mb-4">{customer.phone}</p>
          
          <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-800/80 pt-3">
            <div>
              <span className="text-slate-400 text-[10px] block">DATA ALLOWANCE</span>
              <span className="font-semibold text-slate-200">{customer.package.dataLimitGb} GB / Month</span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] block">MONTHLY BASE</span>
              <span className="font-semibold text-slate-200">${customer.package.price.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Handset & Provisioning */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Handset Provisioning</span>
            <Smartphone className="h-4 w-4 text-cyan-400" />
          </div>
          <h3 className="text-base font-bold text-slate-100">{customer.deviceModel}</h3>
          <p className="text-xs text-slate-400 mb-4">SIM Profile Age: {customer.simAgeYears} {customer.simAgeYears === 1 ? 'year' : 'years'}</p>
          
          <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
            <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${customer.is5GCapable ? 'bg-cyan-950 text-cyan-300 border-cyan-800' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
              {customer.is5GCapable ? '5G SA/NSA Supported' : '4G LTE Only'}
            </span>
            <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-800 text-slate-300 border border-slate-700">
              VoLTE Active
            </span>
          </div>
        </div>

        {/* Serving Cell Tower Status */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Connected Cell Tower</span>
            <Signal className="h-4 w-4 text-cyan-400" />
          </div>
          <h3 className="text-base font-bold text-slate-100">{customer.site.name}</h3>
          <div className="flex items-center gap-3 my-2">
            <span className={`px-2.5 py-0.5 text-xs font-bold uppercase rounded-md border ${siteStatusColor}`}>
              Status: {customer.site.status}
            </span>
            <span className="text-xs font-mono text-slate-400">
              Signal: <strong className="text-slate-200">{customer.site.signalQuality}%</strong>
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {customer.site.status === 'up'
              ? 'Serving cell tower is functioning within baseline operational metrics.'
              : '⚠️ Serving cell tower is currently impaired or experiencing active fault alarms.'}
          </p>
        </div>

      </div>

      {/* Notifications & Credits Feed (if present) */}
      {(customer.notifications.length > 0 || customer.credits.length > 0) && (
        <div className="bg-slate-900/60 border border-cyan-900/40 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold tracking-wide uppercase">
            <Bell className="h-4 w-4" />
            <span>Autonomous Self-Care Live Alerts</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customer.notifications.slice(0, 2).map((n) => (
              <div key={n.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs">
                <span className="font-bold text-slate-200 block mb-1">{n.title}</span>
                <p className="text-slate-400 text-[11px]">{n.message}</p>
              </div>
            ))}
            {customer.credits.slice(0, 2).map((c) => (
              <div key={c.id} className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3 text-xs flex items-center gap-3">
                <DollarSign className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <span className="font-bold text-emerald-300 block">Goodwill Credit: +${c.amount.toFixed(2)}</span>
                  <p className="text-emerald-200/80 text-[11px]">{c.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report an Issue Form & Active Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Submit Complaint Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 h-fit">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Report a Service Issue</h3>
              <p className="text-xs text-slate-400">Triggers immediate 5-Stage AI diagnosis</p>
            </div>
          </div>

          <form onSubmit={handleSubmitComplaint} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Issue Category</label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                <option value="slow_data">⚡ Slow Data / High Latency</option>
                <option value="dropped_call">📞 Dropped Calls / Voice Mute</option>
                <option value="billing">💳 Unexpected Billing Deduction</option>
                <option value="no_signal">🚫 No Signal / Service Interruption</option>
                <option value="device_config">📱 Device 5G Provisioning Issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Optional Notes / Details</label>
              <textarea
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                placeholder="e.g., Internet slowed down suddenly at 2 PM, or extra $15 charge on bill..."
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-cyan-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Activity className="h-4 w-4 animate-spin" />
                  <span>Running AI Diagnostics...</span>
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4" />
                  <span>Submit & Run AI Diagnostic</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Complaints Timeline & AI Verdicts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-400" />
              <span>My Service Reports & AI Diagnostics</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Auto-polling live status (5s)</span>
          </div>

          {complaints.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-slate-600 mx-auto mb-3" />
              <p className="text-sm text-slate-300 font-medium">No service issues reported.</p>
              <p className="text-xs text-slate-500 mt-1">Submit a report on the left if you experience connectivity or billing problems.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {complaints.map((c) => {
                let verdictData: any = null;
                let checkResultsData: any = null;

                try {
                  if (c.verdict) verdictData = JSON.parse(c.verdict);
                  if (c.checkResults) checkResultsData = JSON.parse(c.checkResults);
                } catch {}

                const isExpanded = expandedComplaintId === c.id;

                // Status Badge Color Logic
                let badgeClass = 'bg-amber-500/10 text-amber-400 border-amber-800';
                let statusText = c.status.toUpperCase();

                if (c.status === 'resolved') {
                  badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-800';
                  statusText = 'RESOLVED';
                } else if (c.status === 'ticketed') {
                  badgeClass = 'bg-indigo-500/10 text-indigo-400 border-indigo-800';
                  statusText = 'TICKETED FOR FIELD TEAM';
                } else if (c.status === 'need_info') {
                  badgeClass = 'bg-cyan-500/10 text-cyan-400 border-cyan-800';
                  statusText = 'ACTION NEEDED (SPEED TEST)';
                } else if (c.status === 'checking') {
                  badgeClass = 'bg-cyan-500/10 text-cyan-300 border-cyan-800 animate-pulse';
                  statusText = 'DIAGNOSING...';
                }

                return (
                  <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden transition-all">
                    
                    {/* Header Row */}
                    <div
                      onClick={() => setExpandedComplaintId(isExpanded ? null : c.id)}
                      className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                          <AlertCircle className="h-4 w-4 text-cyan-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-100 capitalize">
                              {c.type.replace('_', ' ')}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              #{c.id.substring(0, 8)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 line-clamp-1">
                            {c.userNote || 'Standard automated diagnostic check requested.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border ${badgeClass}`}>
                          {statusText}
                        </span>
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                      </div>
                    </div>

                    {/* Expandable AI Diagnostic Drawer */}
                    {isExpanded && (
                      <div className="bg-slate-950/80 border-t border-slate-800 p-4 space-y-4 text-xs">
                        
                        {/* Speed Test Interactive Trigger for need_info status */}
                        {c.status === 'need_info' && (
                          <div className="bg-cyan-950/50 border border-cyan-800 rounded-xl p-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-cyan-300">
                              <Zap className="h-4 w-4 text-cyan-400" />
                              <span>AI Diagnostic requires a speed test to complete resolution.</span>
                            </div>
                            <button
                              onClick={() => setSpeedTestComplaintId(c.id)}
                              className="px-3 py-1.5 bg-cyan-500 text-slate-950 font-bold rounded-lg text-xs hover:bg-cyan-400 transition-colors shadow-md shadow-cyan-500/20"
                            >
                              Run Speed Test Now
                            </button>
                          </div>
                        )}

                        {/* Verdict Summary Box */}
                        {verdictData && (
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                                AI Aggregator Root-Cause Verdict
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-400">Confidence:</span>
                                <span className="font-mono font-bold text-cyan-400">
                                  {Math.round(verdictData.confidence * 100)}%
                                </span>
                              </div>
                            </div>

                            <p className="font-bold text-sm text-slate-100 text-cyan-300">{verdictData.verdict}</p>
                            <p className="text-slate-300 text-xs leading-relaxed">{verdictData.reason}</p>

                            {verdictData.recommended_action && (
                              <div className="mt-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                                <strong className="text-slate-300">Action Executed:</strong> {verdictData.recommended_action}
                              </div>
                            )}
                          </div>
                        )}

                        {/* The 5 Diagnostic Checks Breakdown Grid */}
                        {checkResultsData && (
                          <div className="space-y-2">
                            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                              5-Stage Diagnostic Telemetry Output
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              
                              {/* 1. Coverage Check */}
                              <div className={`p-2.5 rounded-xl border ${checkResultsData.coverage?.flag ? 'bg-rose-950/30 border-rose-800 text-rose-200' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                                <div className="flex items-center justify-between font-bold mb-1">
                                  <span>1. Coverage (System)</span>
                                  <span className={checkResultsData.coverage?.flag ? 'text-rose-400' : 'text-emerald-400'}>
                                    {checkResultsData.coverage?.flag ? 'FLAGGED' : 'NORMAL'}
                                  </span>
                                </div>
                                <p className="text-[11px] opacity-90">{checkResultsData.coverage?.detail}</p>
                              </div>

                              {/* 2. Signal Check */}
                              <div className={`p-2.5 rounded-xl border ${checkResultsData.signal?.flag ? 'bg-amber-950/30 border-amber-800 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                                <div className="flex items-center justify-between font-bold mb-1">
                                  <span>2. Signal (Propagation)</span>
                                  <span className={checkResultsData.signal?.flag ? 'text-amber-400' : 'text-emerald-400'}>
                                    {checkResultsData.signal?.flag ? 'FLAGGED' : 'NORMAL'}
                                  </span>
                                </div>
                                <p className="text-[11px] opacity-90">{checkResultsData.signal?.detail}</p>
                              </div>

                              {/* 3. Usage Check */}
                              <div className={`p-2.5 rounded-xl border ${checkResultsData.usage?.flag ? 'bg-cyan-950/30 border-cyan-800 text-cyan-200' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                                <div className="flex items-center justify-between font-bold mb-1">
                                  <span>3. Usage (Gemini AI)</span>
                                  <span className={checkResultsData.usage?.flag ? 'text-cyan-400' : 'text-emerald-400'}>
                                    {checkResultsData.usage?.flag ? 'SPIKE DETECTED' : 'NORMAL'}
                                  </span>
                                </div>
                                <p className="text-[11px] opacity-90">{checkResultsData.usage?.detail}</p>
                              </div>

                              {/* 4. Billing Check */}
                              <div className={`p-2.5 rounded-xl border ${checkResultsData.billing?.flag ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                                <div className="flex items-center justify-between font-bold mb-1">
                                  <span>4. Billing (Gemini AI)</span>
                                  <span className={checkResultsData.billing?.flag ? 'text-emerald-400' : 'text-emerald-400'}>
                                    {checkResultsData.billing?.flag ? 'EXTRA CHARGE' : 'MATCHED'}
                                  </span>
                                </div>
                                <p className="text-[11px] opacity-90">{checkResultsData.billing?.detail}</p>
                              </div>

                              {/* 5. Device Check */}
                              <div className={`p-2.5 rounded-xl border ${checkResultsData.device?.flag ? 'bg-indigo-950/30 border-indigo-800 text-indigo-200' : 'bg-slate-900 border-slate-800 text-slate-300'} sm:col-span-2`}>
                                <div className="flex items-center justify-between font-bold mb-1">
                                  <span>5. Device & SIM (System)</span>
                                  <span className={checkResultsData.device?.flag ? 'text-indigo-400' : 'text-emerald-400'}>
                                    {checkResultsData.device?.flag ? 'LEGACY SIM' : 'COMPATIBLE'}
                                  </span>
                                </div>
                                <p className="text-[11px] opacity-90">{checkResultsData.device?.detail}</p>
                              </div>

                            </div>
                          </div>
                        )}

                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Speed Test Modal */}
      {speedTestComplaintId && (
        <SpeedTestModal
          complaintId={speedTestComplaintId}
          onClose={() => setSpeedTestComplaintId(null)}
          onComplete={() => {
            fetchData();
          }}
        />
      )}

    </div>
  );
};
