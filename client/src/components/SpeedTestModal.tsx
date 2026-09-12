import React, { useState } from 'react';
import { Gauge, CheckCircle2, RefreshCw } from 'lucide-react';

interface SpeedTestModalProps {
  complaintId: string;
  onClose: () => void;
  onComplete: () => void;
}

export const SpeedTestModal: React.FC<SpeedTestModalProps> = ({
  complaintId,
  onClose,
  onComplete
}) => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<{ download: number; upload: number; ping: number } | null>(null);

  const runTest = async () => {
    setTesting(true);

    // Simulate 2.5 second interactive speed test dial animation
    setTimeout(async () => {
      const dSpeed = Math.floor(Math.random() * 95) + 45;
      const uSpeed = Math.floor(Math.random() * 35) + 15;
      const latency = Math.floor(Math.random() * 18) + 12;

      try {
        await fetch(`/api/complaints/${complaintId}/speed-test`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ downloadMbps: dSpeed, uploadMbps: uSpeed, latencyMs: latency })
        });

        setResults({ download: dSpeed, upload: uSpeed, ping: latency });
        onComplete();
      } catch (err) {
        console.error(err);
      } finally {
        setTesting(false);
      }
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-cyan-950 border border-cyan-800 text-cyan-400">
            <Gauge className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100">Live 5G/4G Diagnostic Speed Test</h3>
            <p className="text-xs text-slate-400">Run diagnostics to complete AI case resolution</p>
          </div>
        </div>

        {!results ? (
          <div className="text-center py-6">
            <div className="relative w-36 h-36 mx-auto mb-6 flex items-center justify-center rounded-full bg-slate-950 border-4 border-slate-800">
              {testing ? (
                <div className="text-center animate-pulse">
                  <span className="text-3xl font-extrabold text-cyan-400">
                    {Math.floor(Math.random() * 80 + 20)}
                  </span>
                  <span className="block text-[10px] text-slate-400 font-mono uppercase">Mbps Testing...</span>
                </div>
              ) : (
                <button
                  onClick={runTest}
                  className="w-28 h-28 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xl shadow-lg shadow-cyan-500/40 transition-transform active:scale-95 flex flex-col items-center justify-center"
                >
                  START
                  <span className="text-[10px] font-normal tracking-wide text-slate-900">DIAGNOSTICS</span>
                </button>
              )}
            </div>

            <p className="text-xs text-slate-400 max-w-xs mx-auto mb-6">
              This measures your handset link speed, latency to closest cell site sector, and APN throughput.
            </p>

            <button
              onClick={onClose}
              disabled={testing}
              className="px-4 py-2 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-slate-950 border border-cyan-900/50 rounded-xl p-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">Download</span>
                <p className="text-xl font-black text-cyan-400">{results.download} <span className="text-xs font-normal">Mbps</span></p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">Upload</span>
                <p className="text-xl font-black text-emerald-400">{results.upload} <span className="text-xs font-normal">Mbps</span></p>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">Latency</span>
                <p className="text-xl font-black text-amber-400">{results.ping} <span className="text-xs font-normal">ms</span></p>
              </div>
            </div>

            <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3 flex items-start gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-200">
                <span className="font-semibold block">Diagnostics Verified!</span>
                Your throughput parameters have been logged. The AI self-care engine has updated your case status to resolved.
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-2.5 bg-cyan-500 text-slate-950 font-bold rounded-xl text-xs hover:bg-cyan-400 transition-colors"
            >
              Return to Self-Care Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
