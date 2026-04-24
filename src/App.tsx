import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Calculator from './components/Calculator';
import SolarPlanner from './components/SolarPlanner';
import EnvironmentalImpact from './components/EnvironmentalImpact';
import EnergyCommunity from './components/EnergyCommunity';
import SmartScheduler from './components/SmartScheduler';
import AgriSolar from './components/AgriSolar';
import AuthModal from './components/AuthModal';
import EnergyJourney from './components/EnergyJourney';
import ExpansionHub from './components/ExpansionHub';
import PowerSurge from './components/PowerSurge';
import WeatherSolarCard from './components/WeatherSolarCard';
import SmartSavingsEngine from './components/SmartSavingsEngine';
import { Appliance, TabType, StatsData } from './types';
import {
  calculateMonthlyUnits,
  calculateMonthlyBill,
  calculateSolarSystemSizeByCity,
  calculateCarbonSaved,
} from './utils/calculations';
import { getSession, logout, AuthUser } from './services/auth';
import * as dataStore from './services/dataStore';

// ─── Cursor Trail ───────────────────────────────────────
interface Particle { x: number; y: number; id: number; opacity: number; scale: number; }

function CursorTrail() {
  const [particles, setParticles] = useState<Particle[]>([]);
  const nextId = useRef(0);
  const lastPos = useRef({ x: 0, y: 0 });
  const throttle = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (throttle.current) return;
      throttle.current = true;
      setTimeout(() => { throttle.current = false; }, 40);
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      if (Math.sqrt(dx * dx + dy * dy) < 8) return;
      lastPos.current = { x: e.clientX, y: e.clientY };
      const id = nextId.current++;
      setParticles(prev => [...prev.slice(-12), { x: e.clientX, y: e.clientY, id, opacity: 0.7, scale: 1 }]);
      setTimeout(() => { setParticles(prev => prev.filter(p => p.id !== id)); }, 500);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] print:hidden">
      {particles.map((p, i) => {
        const age = (particles.length - i) / particles.length;
        return (
          <div key={p.id} className="absolute rounded-full" style={{
            left: p.x - 3, top: p.y - 3,
            width: 6 * (1 - age * 0.6), height: 6 * (1 - age * 0.6),
            background: `rgba(34, 211, 238, ${0.6 * (1 - age)})`,
            boxShadow: `0 0 ${8 * (1 - age)}px rgba(34, 211, 238, ${0.4 * (1 - age)})`,
            transition: 'opacity 0.4s ease-out, transform 0.4s ease-out',
            transform: `scale(${1 - age * 0.5})`,
          }} />
        );
      })}
    </div>
  );
}

// ─── Page Transition ────────────────────────────────────
const PageTransition = ({ children, tabKey }: { children: React.ReactNode; tabKey: string }) => (
  <AnimatePresence mode="wait">
    <motion.div key={tabKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}>
      {children}
    </motion.div>
  </AnimatePresence>
);

// ─── Main App ───────────────────────────────────────────
function App() {
  // Auth
  const [user, setUser] = useState<AuthUser | null>(() => getSession()?.user || null);
  const [showAuth, setShowAuth] = useState(!getSession());

  // Journey step: 1=Welcome (only via explicit action), 2=Dashboard, 3=Sub-page
  const [journeyStep, setJourneyStep] = useState<1 | 2 | 3>(() => {
    // If user is logged in, always go to dashboard
    const session = getSession();
    if (session) return 2;
    return 2; // default to 2 — auth gate handles unauthenticated users
  });
  const [surgeTrigger, setSurgeTrigger] = useState(0);

  // Data
  const userId = user?.id || '';
  const [applianceList, setApplianceList] = useState<Appliance[]>(() =>
    userId ? dataStore.loadAppliances(userId) : []
  );
  const [currentTab, setCurrentTab] = useState<TabType>('Dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState(() =>
    userId ? (dataStore.loadCity(userId) || user?.city || 'Gurugram') : 'Gurugram'
  );
  const [netMeteringEnabled, setNetMeteringEnabled] = useState(() =>
    userId ? dataStore.loadNetMetering(userId) : false
  );

  // Persist
  useEffect(() => { if (userId) dataStore.saveAppliances(userId, applianceList); }, [applianceList, userId]);
  useEffect(() => { if (userId) dataStore.saveCity(userId, selectedCity); }, [selectedCity, userId]);
  useEffect(() => { if (userId) dataStore.saveNetMetering(userId, netMeteringEnabled); }, [netMeteringEnabled, userId]);

  // Auth handlers
  const handleAuthenticated = useCallback(() => {
    const session = getSession();
    if (session) {
      setUser(session.user);
      setShowAuth(false);
      const uid = session.user.id;
      const apps = dataStore.loadAppliances(uid);
      setApplianceList(apps);
      setSelectedCity(dataStore.loadCity(uid) || session.user.city || 'Gurugram');
      setNetMeteringEnabled(dataStore.loadNetMetering(uid));
      // Always go to dashboard after login — dashboard has Get Started + Bill Scanner
      setJourneyStep(2);
    }
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setUser(null);
    setApplianceList([]);
    setSelectedCity('Gurugram');
    setNetMeteringEnabled(false);
    setCurrentTab('Dashboard');
    setShowAuth(true);
    setJourneyStep(1);
  }, []);

  // Journey Step 1 complete
  const handleJourneyComplete = useCallback((data: { name: string; city: string; appliances: Appliance[] | null; scanned: boolean }) => {
    setSelectedCity(data.city);
    if (userId) dataStore.saveCity(userId, data.city);
    if (data.appliances) {
      setApplianceList(data.appliances);
    }
    setSurgeTrigger(prev => prev + 1); // Power surge!
    setTimeout(() => setJourneyStep(2), 300);
  }, [userId]);

  // Expansion Hub path selection
  const handleExpansionPath = useCallback((tab: TabType) => {
    setCurrentTab(tab);
    setSurgeTrigger(prev => prev + 1);
    setJourneyStep(3);
  }, []);

  // Stats
  const stats: StatsData = useMemo(() => {
    const totalConsumption = calculateMonthlyUnits(applianceList);
    const monthlyBill = calculateMonthlyBill(totalConsumption);
    const solarCapacityNeeded = calculateSolarSystemSizeByCity(totalConsumption, selectedCity);
    const carbonSaved = calculateCarbonSaved(totalConsumption);
    return { totalConsumption, monthlyBill, solarCapacityNeeded, carbonSaved };
  }, [applianceList, selectedCity]);

  // Appliance handlers
  const handleAddAppliance = useCallback((a: Appliance) => setApplianceList(prev => [...prev, a]), []);
  const handleUpdateAppliance = useCallback((u: Appliance) => setApplianceList(prev => prev.map(a => a.id === u.id ? u : a)), []);
  const handleDeleteAppliance = useCallback((id: string) => setApplianceList(prev => prev.filter(a => a.id !== id)), []);
  const handleOCRAppliances = useCallback((a: Appliance[]) => setApplianceList(a), []);
  const handlePrint = useCallback(() => window.print(), []);

  // Tab navigation — also updates journey step
  const handleTabChange = useCallback((tab: TabType) => {
    setCurrentTab(tab);
    if (tab === 'Dashboard') {
      setJourneyStep(2);
    } else {
      setJourneyStep(3);
    }
    setIsMobileOpen(false);
  }, []);

  // ─── Render tab content ───
  const renderTabContent = () => {
    switch (currentTab) {
      case 'Calculator':
        return <Calculator appliances={applianceList} onAddAppliance={handleAddAppliance} onUpdateAppliance={handleUpdateAppliance} onDeleteAppliance={handleDeleteAppliance} totalUnits={stats.totalConsumption} monthlyBill={stats.monthlyBill} />;
      case 'Solar Planner':
        return <SolarPlanner stats={stats} applianceList={applianceList} selectedCity={selectedCity} setSelectedCity={setSelectedCity} netMeteringEnabled={netMeteringEnabled} setNetMeteringEnabled={setNetMeteringEnabled} />;
      case 'Environmental Impact':
        return <EnvironmentalImpact stats={stats} applianceList={applianceList} selectedCity={selectedCity} netMeteringEnabled={netMeteringEnabled} onPrint={handlePrint} />;
      case 'Energy Community':
        return <EnergyCommunity selectedCity={selectedCity} />;
      case 'Smart Scheduler':
        return <SmartScheduler city={selectedCity} monthlyBill={stats.monthlyBill} />;
      case 'Agri-Solar':
        return <AgriSolar selectedCity={selectedCity} />;
      default:
        return null;
    }
  };

  // ─── Step 2 Dashboard Layout ───
  const renderDashboardJourney = () => (
    <div className="space-y-6 sm:space-y-8 relative z-10">
      {/* TOP ROW — Live Weather & Solar Potential */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <WeatherSolarCard city={selectedCity} monthlyBill={stats.monthlyBill} />
      </motion.div>

      {/* MIDDLE ROW — Energy Dashboard */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Dashboard stats={stats} applianceList={applianceList} userName={user?.name} userCity={user?.city} selectedCity={selectedCity} onOCRAppliances={handleOCRAppliances} />
      </motion.div>

      {/* BOTTOM ROW — Smart Scheduler action card */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <SmartScheduler city={selectedCity} monthlyBill={stats.monthlyBill} />
      </motion.div>

      {/* Smart Savings Engine */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
        <SmartSavingsEngine monthlyBill={stats.monthlyBill} appliances={applianceList} selectedCity={selectedCity} />
      </motion.div>

      {/* STEP 3 — Expansion Hub */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <ExpansionHub onSelectPath={handleExpansionPath} stats={stats} selectedCity={selectedCity} />
      </motion.div>
    </div>
  );

  // Determine what's showing
  const isOnDashboard = currentTab === 'Dashboard' && journeyStep >= 2;
  const isOnSubPage = currentTab !== 'Dashboard' && journeyStep >= 2;

  return (
    <div className="min-h-screen bg-animated flex relative overflow-hidden text-slate-100">
      {/* Cursor trail — always active across all steps */}
      <CursorTrail />

      {/* Power Surge overlay */}
      <PowerSurge trigger={surgeTrigger} />

      {/* Background particles */}
      <div className="particles print:hidden">
        {[...Array(20)].map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 10}s`, animationDuration: `${10 + Math.random() * 20}s`,
            opacity: 0.08 + Math.random() * 0.15,
          }} />
        ))}
      </div>
      <div className="fixed inset-0 bg-gradient-to-br from-cyan-500/[0.03] via-transparent to-blue-500/[0.03] pointer-events-none print:hidden z-0" />

      {/* ─── Auth Gate ─── */}
      {showAuth && <AuthModal onAuthenticated={handleAuthenticated} />}

      {/* ─── Step 1: Welcome / Data Intake ─── */}
      <AnimatePresence>
        {!showAuth && journeyStep === 1 && (
          <motion.div key="journey-welcome" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
            <EnergyJourney onComplete={handleJourneyComplete} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Steps 2 & 3: Dashboard + Sidebar ─── */}
      {!showAuth && journeyStep >= 2 && (
        <>
          {/* Sidebar */}
          <Sidebar
            currentTab={currentTab}
            setCurrentTab={handleTabChange}
            isMobileOpen={isMobileOpen}
            setIsMobileOpen={setIsMobileOpen}
            onResetData={handleLogout}
            userName={user?.name}
          />

          {/* Main Content */}
          <main className="flex-1 lg:ml-0 min-h-[100dvh] relative z-10 w-full overflow-x-hidden">
            <div className="p-3 sm:p-4 lg:p-8 pt-14 sm:pt-16 lg:pt-8 pb-6 max-w-[100vw]">
              <AnimatePresence mode="wait">
                {isOnDashboard && (
                  <motion.div key="dashboard-journey"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}>
                    {renderDashboardJourney()}
                  </motion.div>
                )}

                {isOnSubPage && (
                  <PageTransition tabKey={currentTab}>
                    {renderTabContent()}
                  </PageTransition>
                )}
              </AnimatePresence>
            </div>
          </main>
        </>
      )}
    </div>
  );
}

export default App;
