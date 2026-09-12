import React from 'react';
import { Signal, Shield, Activity, Wrench, Headset, Settings, User } from 'lucide-react';

export type Role = 'customer' | 'noc' | 'field' | 'support' | 'admin';

interface Customer {
  id: string;
  name: string;
  phone: string;
  site: { name: string };
  package: { name: string };
}

interface HeaderProps {
  currentRole: Role;
  setCurrentRole: (role: Role) => void;
  customers: Customer[];
  selectedCustomerId: string;
  setSelectedCustomerId: (id: string) => void;
  onSimulateFeed: () => void;
  isSimulating: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  setCurrentRole,
  customers,
  selectedCustomerId,
  setSelectedCustomerId,
  onSimulateFeed,
  isSimulating
}) => {
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-0.5 shadow-lg shadow-cyan-500/20">
            <div className="h-full w-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Shield className="h-5 w-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
                TeleGuard <span className="text-cyan-400 font-extrabold">AI</span>
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-950 text-cyan-400 border border-cyan-800/60 rounded-full">
                Autonomous Self-Care
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Multi-Agent Telecom Diagnostics & Network Telemetry Engine
            </p>
          </div>
        </div>

        {/* Role Navigation Bar */}
        <nav className="flex items-center p-1 bg-slate-950/80 rounded-xl border border-slate-800 text-xs font-medium overflow-x-auto max-w-full">
          <button
            onClick={() => setCurrentRole('customer')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              currentRole === 'customer'
                ? 'bg-cyan-500 text-slate-950 font-semibold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Customer View</span>
          </button>

          <button
            onClick={() => setCurrentRole('noc')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              currentRole === 'noc'
                ? 'bg-cyan-500 text-slate-950 font-semibold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>NOC Dashboard</span>
          </button>

          <button
            onClick={() => setCurrentRole('field')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              currentRole === 'field'
                ? 'bg-cyan-500 text-slate-950 font-semibold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Field Engineer</span>
          </button>

          <button
            onClick={() => setCurrentRole('support')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              currentRole === 'support'
                ? 'bg-cyan-500 text-slate-950 font-semibold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Headset className="h-3.5 w-3.5" />
            <span>Support Queue</span>
          </button>

          <button
            onClick={() => setCurrentRole('admin')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              currentRole === 'admin'
                ? 'bg-cyan-500 text-slate-950 font-semibold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Admin Control</span>
          </button>
        </nav>

        {/* Customer Switcher & Live Feed Trigger Button */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {currentRole === 'customer' && customers.length > 0 && (
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1 text-xs">
              <span className="text-slate-400 hidden sm:inline">Active User:</span>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="bg-transparent text-cyan-300 font-medium focus:outline-none cursor-pointer"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-slate-100">
                    {c.name} ({c.site.name})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={onSimulateFeed}
            disabled={isSimulating}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-semibold text-xs shadow-md shadow-orange-500/20 hover:from-amber-400 hover:to-orange-500 transition-all disabled:opacity-50 whitespace-nowrap"
            title="Simulates a live cell tower failure and alarm replay feed"
          >
            <Signal className={`h-3.5 w-3.5 ${isSimulating ? 'animate-spin' : 'animate-pulse'}`} />
            <span>Simulate Live Anomaly</span>
          </button>
        </div>

      </div>
    </header>
  );
};
