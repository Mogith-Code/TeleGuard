import React, { useState, useEffect } from 'react';
import { Wrench, CheckCircle2, AlertTriangle, ShieldCheck, RefreshCw, FileText } from 'lucide-react';

interface FieldTicket {
  id: string;
  siteId: string;
  title: string;
  description: string;
  status: 'assigned' | 'in_progress' | 'repaired';
  assignedTo: string;
  resolutionReport: string | null;
  createdAt: string;
  resolvedAt: string | null;
  site: {
    name: string;
    region: string;
    status: string;
    signalQuality: number;
  };
}

export const FieldEngineerPortal: React.FC = () => {
  const [tickets, setTickets] = useState<FieldTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [resolutionReport, setResolutionReport] = useState('');
  const [resolving, setResolving] = useState(false);

  const fetchTickets = async () => {
    try {
      const res = await fetch('/api/field-tickets');
      if (res.ok) setTickets(await res.json());
    } catch (err) {
      console.error("Error fetching field tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    const interval = setInterval(fetchTickets, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicketId) return;
    setResolving(true);

    try {
      const res = await fetch(`/api/field-tickets/${activeTicketId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolutionReport })
      });

      if (res.ok) {
        setActiveTicketId(null);
        setResolutionReport('');
        fetchTickets();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setResolving(false);
    }
  };

  const assignedTickets = tickets.filter((t) => t.status !== 'repaired');
  const repairedTickets = tickets.filter((t) => t.status === 'repaired');

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Portal Header */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-indigo-950 border border-indigo-800 text-indigo-400">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Field Engineer Repair Portal</h2>
            <p className="text-xs text-slate-400">On-Site Dispatch Queue, Hardware Fault Repair & Customer Auto-Resolution</p>
          </div>
        </div>

        <button
          onClick={fetchTickets}
          className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200"
          title="Refresh Queue"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Active Work Orders */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          <span>Active Site Work Orders ({assignedTickets.length})</span>
        </h3>

        {assignedTickets.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
            <ShieldCheck className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm text-slate-200 font-medium">All field repair dispatch orders are clear.</p>
            <p className="text-xs text-slate-500 mt-1">No cell towers currently require on-site hardware dispatch.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assignedTickets.map((ticket) => (
              <div key={ticket.id} className="bg-slate-900 border border-indigo-900/60 rounded-2xl p-5 space-y-4 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 text-[10px] font-mono font-bold bg-indigo-950 text-indigo-300 border border-indigo-800 rounded-full">
                    DISPATCH ORDER #{ticket.id.substring(0, 8)}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {new Date(ticket.createdAt).toLocaleTimeString()}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-slate-100">{ticket.title}</h4>
                  <p className="text-xs text-indigo-300 font-medium">{ticket.site.name} ({ticket.site.region})</p>
                  <p className="text-xs text-slate-400 mt-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
                    "{ticket.description}"
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                  <span className="text-slate-400">Assigned Team: <strong className="text-slate-200">{ticket.assignedTo}</strong></span>
                  <button
                    onClick={() => {
                      setActiveTicketId(ticket.id);
                      setResolutionReport(`Replaced damaged sector RF transceiver on ${ticket.site.name}, cleared line fault alarms, and recalibrated 5G NR power output.`);
                    }}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Execute Fix & Close Ticket</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resolved Repairs Log History */}
      <div className="space-y-4 pt-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>Completed Site Fix History</span>
        </h3>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          {repairedTickets.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">No completed repairs logged today.</p>
          ) : (
            <div className="space-y-3">
              {repairedTickets.map((ticket) => (
                <div key={ticket.id} className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-400">{ticket.site.name}</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Resolved at {ticket.resolvedAt ? new Date(ticket.resolvedAt).toLocaleTimeString() : ''}
                    </span>
                  </div>
                  <p className="text-slate-300">{ticket.resolutionReport}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Close Ticket Modal */}
      {activeTicketId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-950 border border-emerald-800 text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Submit On-Site Fix Report</h3>
                <p className="text-xs text-slate-400">Restores tower & auto-notifies affected customers</p>
              </div>
            </div>

            <form onSubmit={handleResolveTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Field Engineer Fix Report</label>
                <textarea
                  value={resolutionReport}
                  onChange={(e) => setResolutionReport(e.target.value)}
                  rows={4}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTicketId(null)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resolving}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-lg shadow-emerald-500/20"
                >
                  {resolving ? 'Restoring Site...' : 'Complete & Notify Customers'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
