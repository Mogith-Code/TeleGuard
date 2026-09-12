import React, { useState, useEffect } from 'react';
import { Settings, Sliders, DollarSign, Cpu, CheckCircle2, ShieldCheck, RefreshCw } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  phone: string;
  site: { name: string };
}

export const AdminPortal: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.75);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [creditAmount, setCreditAmount] = useState('15.00');
  const [creditReason, setCreditReason] = useState('Goodwill credit issued by System Admin');
  const [issuingCredit, setIssuingCredit] = useState(false);
  const [creditSuccess, setCreditSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/customers')
      .then((res) => res.json())
      .then((data) => {
        setCustomers(data);
        if (data.length > 0) setSelectedCustomerId(data[0].id);
      })
      .catch(console.error);
  }, []);

  const handleIssueCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) return;
    setIssuingCredit(true);

    try {
      const res = await fetch(`/api/customers/${selectedCustomerId}/credits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: creditAmount, reason: creditReason })
      });

      if (res.ok) {
        setCreditSuccess(true);
        setTimeout(() => setCreditSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIssuingCredit(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
            <Settings className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">System Admin & AI Retuning Console</h2>
            <p className="text-xs text-slate-400">Tune AI Confidence Thresholds, Issue Goodwill Credits & Monitor Learning Loops</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. AI Threshold & Rule Tuner */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">AI Confidence & Decision Rules</h3>
              <p className="text-xs text-slate-400">Control when AI automatically resolves customer cases</p>
            </div>
          </div>

          <div className="space-y-4 bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-200">Auto-Resolution Confidence Threshold</label>
              <span className="font-mono text-sm font-black text-cyan-400">
                {Math.round(confidenceThreshold * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0.50"
              max="0.95"
              step="0.05"
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />

            <p className="text-[11px] text-slate-400">
              Cases with AI Root-Cause Aggregator confidence score ≥ <strong className="text-slate-200">{Math.round(confidenceThreshold * 100)}%</strong> will be automatically resolved without human agent triage.
            </p>
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Active AI Models & Engine Modes</span>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-200 block">Usage Anomaly Analyzer</span>
                  <span className="text-[10px] text-slate-500 font-mono">Model: Gemini 2.5 Flash (Structured JSON)</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 rounded-md">
                  Active
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-200 block">Billing Deductions Checker</span>
                  <span className="text-[10px] text-slate-500 font-mono">Model: Gemini 2.5 Flash (Structured JSON)</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 rounded-md">
                  Active
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-200 block">Root-Cause Aggregator AI</span>
                  <span className="text-[10px] text-slate-500 font-mono">Model: Gemini 2.5 Flash (Multi-Agent Synthesis)</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 rounded-md">
                  Active
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* 2. Goodwill Credit Dispenser */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-950 border border-emerald-800 text-emerald-400">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100">Issue Goodwill Account Credits</h3>
              <p className="text-xs text-slate-400">Manually issue refunds for billing anomalies or service outage goodwill</p>
            </div>
          </div>

          <form onSubmit={handleIssueCredit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Select Customer</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-slate-100">
                    {c.name} ({c.phone} — {c.site.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Credit Amount ($)</label>
              <input
                type="number"
                step="0.01"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Reason / Description</label>
              <input
                type="text"
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {creditSuccess && (
              <div className="p-3 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-xl flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Goodwill credit of ${parseFloat(creditAmount).toFixed(2)} issued successfully!</span>
              </div>
            )}

            <button
              type="submit"
              disabled={issuingCredit}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-lg shadow-emerald-500/20"
            >
              {issuingCredit ? 'Processing Credit...' : 'Issue Credit to Customer Account'}
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
