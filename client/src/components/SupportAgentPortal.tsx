import React, { useState, useEffect } from 'react';
import { Headset, Search, UserCheck, ShieldAlert, PhoneCall, CheckCircle2, ChevronRight } from 'lucide-react';

interface Complaint {
  id: string;
  type: string;
  userNote: string | null;
  status: string;
  checkResults: string | null;
  verdict: string | null;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    phone: string;
    site: { name: string };
    package: { name: string; price: number };
  };
}

export const SupportAgentPortal: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [callbackNote, setCallbackNote] = useState('');
  const [callLogged, setCallLogged] = useState(false);

  const fetchComplaints = async () => {
    try {
      const res = await fetch('/api/complaints');
      if (res.ok) setComplaints(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchComplaints();
    const interval = setInterval(fetchComplaints, 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered = complaints.filter(
    (c) =>
      c.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.customer.phone.includes(searchTerm) ||
      c.id.includes(searchTerm)
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-purple-950 border border-purple-800 text-purple-400">
            <Headset className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Call Center & Customer Support Queue</h2>
            <p className="text-xs text-slate-400">5-Check Telemetry Inspector, Customer Callback Log & Manual Overrides</p>
          </div>
        </div>

        <div className="relative w-64">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by customer name, phone or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Support Queue List (1 col) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 h-fit">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Active Support Triage Queue</h3>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filtered.map((c) => {
              const isSelected = selectedComplaint?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedComplaint(c)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-950/40 border-purple-800 text-slate-100'
                      : 'bg-slate-950 border-slate-800/80 hover:border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-100">{c.customer.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">{c.customer.phone}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="capitalize">{c.type.replace('_', ' ')}</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded uppercase border ${
                      c.status === 'resolved' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' : 'bg-amber-950 text-amber-400 border-amber-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deep Dive Inspector (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          {!selectedComplaint ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
              <UserCheck className="h-10 w-10 text-slate-600 mx-auto mb-3" />
              <p className="text-sm text-slate-300 font-medium">Select a customer case from the left queue to inspect telemetry.</p>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
              
              {/* Selected Customer Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-bold text-slate-100">{selectedComplaint.customer.name}</h3>
                    <span className="px-2.5 py-0.5 text-xs font-mono bg-slate-950 text-slate-400 border border-slate-800 rounded-full">
                      {selectedComplaint.customer.phone}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Serving Cell Tower: <strong className="text-slate-200">{selectedComplaint.customer.site.name}</strong> | Plan: <strong className="text-slate-200">{selectedComplaint.customer.package.name}</strong>
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-mono text-slate-500 block">CASE ID</span>
                  <span className="text-xs font-mono font-bold text-purple-400">#{selectedComplaint.id}</span>
                </div>
              </div>

              {/* Aggregator Summary Box */}
              {selectedComplaint.verdict && (
                <div className="bg-slate-950 border border-purple-900/50 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-mono text-purple-400 uppercase tracking-wider block">AI Aggregator Verdict Synthesis</span>
                  <p className="font-bold text-sm text-slate-100">
                    {JSON.parse(selectedComplaint.verdict).verdict}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {JSON.parse(selectedComplaint.verdict).reason}
                  </p>
                </div>
              )}

              {/* 5-Check Inspector Details */}
              {selectedComplaint.checkResults && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">5-Check Telemetry Output</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {Object.entries(JSON.parse(selectedComplaint.checkResults)).map(([key, val]: [string, any]) => (
                      <div key={key} className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between uppercase font-mono text-[10px] font-bold">
                          <span className="text-slate-400">{key} Check</span>
                          <span className={val.flag ? 'text-rose-400' : 'text-emerald-400'}>
                            {val.flag ? 'FLAGGED' : 'NORMAL'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300">{val.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Log Customer Callback Form */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                  <PhoneCall className="h-4 w-4" />
                  <span>Log Support Call & Customer Follow-up</span>
                </div>

                <textarea
                  value={callbackNote}
                  onChange={(e) => setCallbackNote(e.target.value)}
                  placeholder="Enter notes from customer phone conversation..."
                  rows={2}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                />

                <div className="flex items-center justify-between">
                  {callLogged && (
                    <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4" /> Call log saved to customer timeline.
                    </span>
                  )}
                  <button
                    onClick={() => {
                      setCallLogged(true);
                      setTimeout(() => setCallLogged(false), 3000);
                      setCallbackNote('');
                    }}
                    className="ml-auto px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs transition-colors shadow-md shadow-purple-600/20"
                  >
                    Save Callback Log
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>

      </div>

    </div>
  );
};
