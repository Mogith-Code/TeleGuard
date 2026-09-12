import React, { useState, useEffect } from 'react';
import { Header, Role } from './components/Header';
import { CustomerPortal } from './components/CustomerPortal';
import { NocDashboard } from './components/NocDashboard';
import { FieldEngineerPortal } from './components/FieldEngineerPortal';
import { SupportAgentPortal } from './components/SupportAgentPortal';
import { AdminPortal } from './components/AdminPortal';

export function App() {
  const [currentRole, setCurrentRole] = useState<Role>('customer');
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [isSimulatingFeed, setIsSimulatingFeed] = useState(false);
  const [feedNotification, setFeedNotification] = useState<string | null>(null);

  // Fetch list of seeded customers for role switcher selector
  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/customers');
      if (res.ok) {
        const data = await res.json();
        setCustomers(data);
        if (data.length > 0 && !selectedCustomerId) {
          setSelectedCustomerId(data[0].id);
        }
      }
    } catch (err) {
      console.error("Error fetching customers:", err);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Trigger Live Network Anomaly Simulator
  const handleSimulateFeed = async () => {
    setIsSimulatingFeed(true);
    try {
      const res = await fetch('/api/admin/simulate-feed', {
        method: 'POST'
      });

      if (res.ok) {
        const data = await res.json();
        setFeedNotification(`⚡ Live Feed Simulator: Alarm raised on ${data.site.name} (${data.alarm.type}). Site status changed to ${data.site.status.toUpperCase()}.`);
        setTimeout(() => setFeedNotification(null), 6000);
      }
    } catch (err) {
      console.error("Error simulating live feed:", err);
    } finally {
      setIsSimulatingFeed(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      
      {/* Top Navigation & Role Switcher */}
      <Header
        currentRole={currentRole}
        setCurrentRole={setCurrentRole}
        customers={customers}
        selectedCustomerId={selectedCustomerId}
        setSelectedCustomerId={setSelectedCustomerId}
        onSimulateFeed={handleSimulateFeed}
        isSimulating={isSimulatingFeed}
      />

      {/* Live Feed Event Toast Notification */}
      {feedNotification && (
        <div className="bg-amber-950 border-b border-amber-700/80 px-4 py-2 text-center text-xs font-semibold text-amber-200 animate-bounce">
          {feedNotification}
        </div>
      )}

      {/* Main Body Content based on Active Role */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        {currentRole === 'customer' && (
          <CustomerPortal customerId={selectedCustomerId} />
        )}

        {currentRole === 'noc' && (
          <NocDashboard onSimulateFeed={handleSimulateFeed} isSimulating={isSimulatingFeed} />
        )}

        {currentRole === 'field' && (
          <FieldEngineerPortal />
        )}

        {currentRole === 'support' && (
          <SupportAgentPortal />
        )}

        {currentRole === 'admin' && (
          <AdminPortal />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500 font-mono">
        TeleGuard AI — Autonomous Telecom Self-Care & Network Telemetry Engine | Powered by Gemini 2.5 Flash
      </footer>

    </div>
  );
}

export default App;
