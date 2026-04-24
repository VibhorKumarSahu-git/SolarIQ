import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Tractor, Home, ArrowRight, ArrowLeft, Users, Leaf, Sun, Zap, MapPin, Shield, Star, CheckCircle2, ChevronDown, IndianRupee, Droplets, TreeDeciduous, Award, Calendar, X } from 'lucide-react';
import { TabType, StatsData, RoofListing } from '../types';
import { getRoofListings } from '../services/weather';
import { calculateAgriSolar, getCropOptions } from '../services/agriSolar';
import {
  calculateSolarSystemSizeByCity,
  calculateInstallationCost,
  calculateSubsidy,
  calculatePaybackYears,
  CO2_PER_KWH,
  CO2_PER_TREE_YEARLY,
  COST_PER_KW,
  formatIndianCurrency,
} from '../utils/calculations';

interface ExpansionHubProps {
  onSelectPath?: (tab: TabType) => void;
  stats: StatsData;
  selectedCity: string;
}

// ─── Environmental Impact Badge ──────────────────────────
function ImpactBadge({ co2Kg }: { co2Kg: number }) {
  const trees = Math.round(co2Kg / CO2_PER_TREE_YEARLY);
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}
      className="glass-card bg-gradient-to-r from-green-500/10 to-cyan-500/10 border border-green-400/20 rounded-2xl p-4 sm:p-5 mt-4">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="icon-glow-emerald p-2 sm:p-3 rounded-xl flex-shrink-0 animate-pulse">
          <TreeDeciduous className="w-6 h-6 sm:w-7 sm:h-7 text-green-400" />
        </div>
        <div className="min-w-0">
          <p className="text-white font-bold text-sm sm:text-base">🎉 Projected Annual CO₂ Offset</p>
          <p className="text-slate-200 text-xs sm:text-sm mt-0.5">
            <span className="text-cyan-300 font-extrabold drop-shadow-[0_0_6px_rgba(34,211,238,0.5)]">{co2Kg.toLocaleString()} kg</span> CO₂
            <span className="text-slate-400 mx-1.5">—</span>
            Equal to planting <span className="text-green-300 font-bold">{trees.toLocaleString()} trees</span>
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Back Button ─────────────────────────────────────────
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <motion.button initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
      onClick={onClick}
      className="fixed bottom-6 left-4 sm:left-6 z-50 flex items-center gap-2 px-4 py-2.5 glass-card rounded-xl border border-cyan-400/30 text-cyan-300 font-semibold text-sm btn-press hover:shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-all print:hidden">
      <ArrowLeft className="w-4 h-4" />
      <span className="hidden sm:inline">Back to Dashboard</span>
      <span className="sm:hidden">Back</span>
    </motion.button>
  );
}

// ═══════════════════════════════════════════════════════════
// PATH A — P2P Marketplace
// ═══════════════════════════════════════════════════════════
function MarketplacePath({ city, onBack, onComplete }: { city: string; onBack: () => void; onComplete: (co2: number) => void }) {
  const listings = useMemo(() => getRoofListings(city), [city]);
  const [requested, setRequested] = useState<Set<string>>(new Set());
  const [activeTrade, setActiveTrade] = useState<string | null>(null);
  const [contractId, setContractId] = useState<string | null>(null);

  const handleRequest = (listing: RoofListing) => {
    setActiveTrade(listing.id);
    // Power flow animation duration
    setTimeout(() => {
      const cid = `SC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      setContractId(cid);
      setRequested(prev => new Set(prev).add(listing.id));
      setActiveTrade(null);
      // Report CO2 for the first completed trade
      if (requested.size === 0) {
        onComplete(Math.round(listing.estimatedYieldKw * 12 * 30 * CO2_PER_KWH * 4.5));
      }
    }, 2200);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 sm:space-y-6 relative z-10">
      <BackButton onClick={onBack} />

      {/* Contract Success Modal */}
      <AnimatePresence>
        {contractId && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4" onClick={() => setContractId(null)}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.85 }} animate={{ scale: 1 }} exit={{ scale: 0.85 }}
              className="relative glass-card rounded-2xl p-6 sm:p-8 max-w-sm w-full border border-cyan-400/30 text-center shadow-[0_0_40px_rgba(34,211,238,0.15)]" onClick={e => e.stopPropagation()}>
              <button onClick={() => setContractId(null)} className="absolute top-3 right-3 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              <CheckCircle2 className="w-14 h-14 text-cyan-400 mx-auto mb-4 drop-shadow-[0_0_12px_rgba(34,211,238,0.6)]" />
              <h3 className="text-white font-extrabold text-xl mb-2">P2P Contract Created!</h3>
              <p className="text-slate-300 text-sm mb-4">Your smart contract has been generated on the solar ledger.</p>
              <div className="bg-white/[0.04] border border-cyan-500/20 rounded-xl p-4 mb-4">
                <p className="text-slate-400 text-xs mb-1">Smart Contract ID</p>
                <p className="text-cyan-300 font-mono font-bold text-lg tracking-wider drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]">{contractId}</p>
              </div>
              <button onClick={() => setContractId(null)}
                className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl btn-press text-sm">
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <Building2 className="text-cyan-400 w-6 h-6 flex-shrink-0" />P2P Roof-Sharing Marketplace
        </h2>
        <p className="text-slate-400 text-sm mt-1">Hosts within ~2km of your location in {city}</p>
      </div>

      {/* Mock Map */}
      <div className="glass-card rounded-xl p-4 relative overflow-hidden" style={{ minHeight: 180 }}>
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: 'linear-gradient(rgba(34,211,238,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.5) 1px, transparent 1px)',
          backgroundSize: '50px 50px',
        }} />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
          <div className="w-10 h-10 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center shadow-[0_0_25px_rgba(34,211,238,0.4)]">
            <Home className="w-4 h-4 text-cyan-300" />
          </div>
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] text-cyan-300 font-bold bg-black/60 px-1.5 py-0.5 rounded whitespace-nowrap">You</span>
        </div>
        {listings.slice(0, 6).map((l, i) => {
          const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const r = 30 + (l.distanceKm / 2) * 20;
          const active = activeTrade === l.id;
          return (
            <div key={l.id} className="absolute z-10" style={{ left: `${50 + Math.cos(angle) * r}%`, top: `${50 + Math.sin(angle) * r}%`, transform: 'translate(-50%,-50%)' }}>
              <div className="absolute inset-0 w-6 h-6 -m-0.5 rounded-full bg-green-400/20 map-pulse-ring" />
              <motion.div animate={active ? { scale: [1, 1.4, 1] } : {}} transition={{ repeat: Infinity, duration: 0.8 }}
                className="w-5 h-5 rounded-full bg-green-500/30 border border-green-400 flex items-center justify-center shadow-[0_0_10px_rgba(74,222,128,0.5)]">
                <span className="text-[8px] font-bold text-white">{l.hostName.charAt(0)}</span>
              </motion.div>
              {active && (
                <div className="power-flow-track absolute h-[2px] bg-gradient-to-r from-green-500/20 to-cyan-500/20" style={{ width: `${r}%`, top: '50%', left: '100%' }}>
                  <div className="power-dot" /><div className="power-dot" /><div className="power-dot" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Listings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {listings.map((l, i) => (
          <motion.div key={l.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass-card rounded-xl p-4 card-hover">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${l.tradeType === 'direct' ? 'bg-green-500/15 border-green-400/30 text-green-300' : 'bg-amber-500/15 border-amber-400/30 text-amber-300'}`}>
                {l.tradeType === 'direct' ? '⚡ Direct Trade' : '📊 Virtual Invest'}
              </span>
              {l.isVerified && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex items-center gap-0.5"><Shield className="w-2.5 h-2.5" />Verified</span>}
              <span className="text-[10px] text-slate-400 ml-auto">{l.distanceKm < 1 ? `${(l.distanceKm * 1000).toFixed(0)}m` : `${l.distanceKm.toFixed(1)}km`}</span>
            </div>
            <p className="text-white font-bold text-sm">{l.hostName}</p>
            <p className="text-slate-400 text-xs flex items-center gap-1 mb-2"><MapPin className="w-3 h-3" />{l.location}, {l.city}</p>
            <div className="grid grid-cols-3 gap-1.5 mb-3 text-center">
              <div className="bg-white/[0.03] rounded-lg p-1.5 border border-white/5"><p className="text-white font-bold text-xs">{l.availableSqFt}</p><p className="text-slate-400 text-[9px]">sq.ft</p></div>
              <div className="bg-white/[0.03] rounded-lg p-1.5 border border-white/5"><p className="text-amber-300 font-bold text-xs">{l.estimatedYieldKw}kW</p><p className="text-slate-400 text-[9px]">Yield</p></div>
              <div className="bg-white/[0.03] rounded-lg p-1.5 border border-white/5"><p className="text-white font-bold text-xs flex items-center justify-center gap-0.5"><Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />{l.rating}</p><p className="text-slate-400 text-[9px]">Rating</p></div>
            </div>
            {requested.has(l.id) ? (
              <div className="py-2 bg-cyan-500/10 border border-cyan-400/30 rounded-xl text-cyan-300 font-semibold text-xs text-center flex items-center justify-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />Request Sent</div>
            ) : activeTrade === l.id ? (
              <div className="py-2 bg-green-500/10 border border-green-400/30 rounded-xl text-green-300 font-semibold text-xs text-center flex items-center justify-center gap-1.5"><div className="w-3.5 h-3.5 border-2 border-green-400/30 border-t-green-400 rounded-full animate-spin" />Power Flowing...</div>
            ) : (
              <button onClick={() => handleRequest(l)}
                className="w-full py-2 bg-gradient-to-r from-cyan-500/15 to-cyan-500/10 border border-cyan-400/25 hover:border-cyan-400/50 rounded-xl text-cyan-300 font-semibold text-xs btn-press flex items-center justify-center gap-1.5">
                <ArrowRight className="w-3.5 h-3.5" />Request to Share
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════
// PATH B — KUSUM Agri-Solar
// ═══════════════════════════════════════════════════════════
function AgriPath({ onBack, onComplete }: { onBack: () => void; onComplete: (co2: number) => void }) {
  const [land, setLand] = useState('5');
  const [depth, setDepth] = useState('80');
  const [crop, setCrop] = useState('wheat');
  const [result, setResult] = useState<ReturnType<typeof calculateAgriSolar> | null>(null);
  const crops = getCropOptions();

  const handleCalc = () => {
    const r = calculateAgriSolar({ landSizeAcres: parseFloat(land) || 5, waterDepthFeet: parseFloat(depth) || 80, cropType: crop });
    setResult(r);
    onComplete(Math.round(r.dieselSavedLiters * 2.68)); // diesel CO2 savings
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 sm:space-y-6 relative z-10">
      <BackButton onClick={onBack} />
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <Tractor className="text-green-400 w-6 h-6 flex-shrink-0 drop-shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
          KUSUM Agri-Solar Calculator
        </h2>
        <p className="text-slate-400 text-sm mt-1">60% Govt subsidy on solar water pumps for farmers</p>
      </div>
      <div className="glass-card rounded-xl p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1 block">Land Size (Acres)</label>
            <input type="number" value={land} onChange={e => setLand(e.target.value)} min="0.5" step="0.5"
              className="w-full bg-white/[0.05] border border-green-500/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-green-400 outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1 block">Water Depth (Feet)</label>
            <input type="number" value={depth} onChange={e => setDepth(e.target.value)} min="10" step="10"
              className="w-full bg-white/[0.05] border border-green-500/20 rounded-lg px-3 py-2.5 text-white text-sm focus:border-green-400 outline-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 mb-1 block">Crop Type</label>
            <div className="relative">
              <select value={crop} onChange={e => setCrop(e.target.value)}
                className="w-full bg-white/[0.05] border border-green-500/20 rounded-lg px-3 py-2.5 text-white text-sm appearance-none cursor-pointer focus:border-green-400 outline-none">
                {crops.map(c => <option key={c.value} value={c.value} className="bg-slate-900">{c.label}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>
        <button onClick={handleCalc} className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-cyan-500 text-slate-950 px-6 py-2.5 rounded-xl font-bold text-sm btn-press">
          <Zap className="w-4 h-4" />Calculate Pump System
        </button>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              {[
                { label: 'Pump HP', value: result.pumpHP, unit: 'HP', color: 'text-cyan-300', glow: 'icon-glow-cyan', icon: Zap },
                { label: 'Solar Capacity', value: result.solarCapacityKw, unit: 'kW', color: 'text-amber-300', glow: 'icon-glow-amber', icon: Sun },
                { label: 'Daily Water', value: `${(result.dailyWaterOutput / 1000).toFixed(1)}`, unit: 'KL', color: 'text-blue-400', glow: 'icon-glow-blue', icon: Droplets },
                { label: 'Diesel Saved/yr', value: result.dieselSavedLiters.toLocaleString(), unit: 'L', color: 'text-red-400', glow: 'icon-glow-red', icon: Leaf },
              ].map((m, i) => (
                <motion.div key={m.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 }}
                  className="glass-card rounded-xl p-3 sm:p-4">
                  <div className="flex items-center gap-1.5 mb-1.5"><div className={`p-1 ${m.glow} rounded`}><m.icon className={`w-3.5 h-3.5 ${m.color}`} /></div><span className="text-slate-300 text-[10px] font-semibold">{m.label}</span></div>
                  <p className={`text-lg sm:text-xl font-extrabold ${m.color} drop-shadow-[0_0_5px_rgba(34,211,238,0.4)]`}>{m.value}<span className="text-xs text-slate-400 ml-1">{m.unit}</span></p>
                </motion.div>
              ))}
            </div>

            {/* KUSUM Subsidy */}
            <div className="glass-card bg-gradient-to-r from-green-500/10 to-cyan-500/10 border-green-400/20 rounded-xl p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3"><Award className="w-5 h-5 text-green-400" /><h3 className="text-white font-bold text-sm sm:text-base">KUSUM Yojana 2026 — 60% Subsidy</h3></div>
              <div className="space-y-2.5">
                <div className="flex justify-between items-center p-3 bg-white/[0.03] rounded-lg border border-white/5">
                  <div><p className="text-slate-200 text-sm font-medium">Total System Cost</p><p className="text-xs text-slate-400">{result.solarCapacityKw} kW × ₹55,000</p></div>
                  <span className="text-white font-bold">₹{(result.totalCost / 1000).toFixed(0)}K</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-400/10 rounded-lg border border-green-400/20">
                  <div><p className="text-green-300 text-sm font-semibold">KUSUM Subsidy (60%)</p><p className="text-xs text-slate-400">Central 30% + State 30%</p></div>
                  <span className="text-green-300 font-bold">−₹{(result.kusumSubsidy / 1000).toFixed(0)}K</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-cyan-400/15 rounded-lg border border-cyan-400/25 animate-pulse-glow">
                  <span className="text-white font-bold">Farmer's Effective Cost</span>
                  <span className="text-xl font-extrabold neon-cyan">₹{(result.farmerCost / 1000).toFixed(0)}K</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════
// PATH C — PM Surya Ghar Homeowner Report
// ═══════════════════════════════════════════════════════════
function HomeownerPath({ stats, city, onBack, onComplete }: { stats: StatsData; city: string; onBack: () => void; onComplete: (co2: number) => void }) {
  const [showReport, setShowReport] = useState(false);

  const systemSize = useMemo(() => calculateSolarSystemSizeByCity(stats.totalConsumption, city), [stats.totalConsumption, city]);
  const installCost = calculateInstallationCost(systemSize);
  const subsidy = calculateSubsidy(systemSize);
  const netCost = installCost - subsidy;
  const payback = calculatePaybackYears(installCost, subsidy, stats.monthlyBill);
  const annualCO2 = Math.round(stats.totalConsumption * 12 * CO2_PER_KWH);

  const handleGetReport = () => {
    setShowReport(true);
    onComplete(annualCO2);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 sm:space-y-6 relative z-10">
      <BackButton onClick={onBack} />
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <Home className="text-amber-300 w-6 h-6 flex-shrink-0 drop-shadow-[0_0_6px_rgba(252,211,77,0.6)]" />
          PM Surya Ghar 2026 — Solar Report
        </h2>
        <p className="text-slate-400 text-sm mt-1">Complete ROI, subsidy & payback analysis from your OCR data</p>
      </div>

      {!showReport ? (
        <div className="glass-card rounded-xl p-6 sm:p-8 text-center max-w-md mx-auto">
          <Sun className="w-16 h-16 text-amber-400 mx-auto mb-4 drop-shadow-[0_0_20px_rgba(251,191,36,0.4)]" />
          <h3 className="text-white font-bold text-lg mb-2">Your Solar Feasibility Report</h3>
          <p className="text-slate-300 text-sm mb-1">Based on your scanned bill data:</p>
          <p className="text-slate-200 text-sm mb-4">
            Monthly consumption: <span className="text-cyan-300 font-bold">{stats.totalConsumption.toFixed(0)} kWh</span> |
            Bill: <span className="text-cyan-300 font-bold">₹{stats.monthlyBill.toFixed(0)}</span>
          </p>
          <button onClick={handleGetReport}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-bold rounded-xl btn-press text-sm shadow-[0_0_20px_rgba(251,191,36,0.25)] hover:shadow-[0_0_30px_rgba(251,191,36,0.4)]">
            <Sun className="w-4 h-4" />Get My Report
          </button>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {/* Report Card */}
          <div className="glass-card bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-400/20 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-amber-300" />
              <h3 className="text-white font-bold text-base sm:text-lg">Solar Feasibility Report Card</h3>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Recommended System', value: `${systemSize.toFixed(2)} kW`, sub: `${Math.ceil(systemSize * 1000 / 400)} panels × 400W`, icon: Sun, color: 'text-amber-300' },
                { label: 'Total System Cost', value: formatIndianCurrency(installCost), sub: `₹${COST_PER_KW.toLocaleString()}/kW`, icon: IndianRupee, color: 'text-white' },
                { label: 'PM Surya Ghar Subsidy', value: `−${formatIndianCurrency(subsidy)}`, sub: systemSize <= 2 ? `₹30,000/kW (up to 2kW)` : 'Fixed ₹78,000 (3kW+)', icon: Award, color: 'text-green-300' },
                { label: 'Net Investment (You Pay)', value: formatIndianCurrency(netCost), sub: 'After all subsidies', icon: Zap, color: 'text-cyan-300', highlight: true },
                { label: 'Payback Period', value: `${payback === Infinity ? '—' : payback.toFixed(1)} Years`, sub: `Savings: ₹${(stats.monthlyBill * 12).toFixed(0)}/year`, icon: Calendar, color: 'text-purple-300' },
              ].map((row, i) => (
                <motion.div key={row.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }}
                  className={`flex items-center justify-between p-3 sm:p-4 rounded-xl border ${row.highlight ? 'bg-cyan-400/15 border-cyan-400/25 animate-pulse-glow' : 'bg-white/[0.03] border-white/5'}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <row.icon className={`w-4 h-4 ${row.color} flex-shrink-0`} />
                    <div className="min-w-0">
                      <p className="text-slate-200 text-sm font-medium truncate">{row.label}</p>
                      <p className="text-slate-400 text-[10px] sm:text-xs">{row.sub}</p>
                    </div>
                  </div>
                  <span className={`${row.color} font-bold text-sm sm:text-base flex-shrink-0 ml-2 ${row.highlight ? 'drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] text-lg' : ''}`}>{row.value}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* 25-year projection */}
          <div className="glass-card rounded-xl p-4 sm:p-5">
            <h4 className="text-white font-bold text-sm mb-3 flex items-center gap-2"><Leaf className="w-4 h-4 text-green-400" />25-Year Financial Impact</h4>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3">
                <p className="text-cyan-300 font-extrabold text-base sm:text-lg drop-shadow-[0_0_5px_rgba(34,211,238,0.4)]">₹{((stats.monthlyBill * 12 * 25) / 100000).toFixed(1)}L</p>
                <p className="text-slate-400 text-[10px]">Lifetime Savings</p>
              </div>
              <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3">
                <p className="text-green-300 font-extrabold text-base sm:text-lg">{(annualCO2 * 25 / 1000).toFixed(1)}T</p>
                <p className="text-slate-400 text-[10px]">CO₂ Avoided</p>
              </div>
              <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3">
                <p className="text-amber-300 font-extrabold text-base sm:text-lg">{Math.round(annualCO2 * 25 / CO2_PER_TREE_YEARLY)}</p>
                <p className="text-slate-400 text-[10px]">Trees Equivalent</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN EXPANSION HUB
// ═══════════════════════════════════════════════════════════
export default function ExpansionHub({ stats, selectedCity }: ExpansionHubProps) {
  const [activePath, setActivePath] = useState<'none' | 'apartment' | 'farmer' | 'homeowner'>('none');
  const [completedCO2, setCompletedCO2] = useState<number | null>(null);

  const handleBack = () => { setActivePath('none'); };
  const handleComplete = (co2: number) => { setCompletedCO2(co2); };

  // ─── Inline path content ───
  if (activePath === 'apartment') return (
    <div className="relative z-10 mt-6"><MarketplacePath city={selectedCity} onBack={handleBack} onComplete={handleComplete} />{completedCO2 && <ImpactBadge co2Kg={completedCO2} />}</div>
  );
  if (activePath === 'farmer') return (
    <div className="relative z-10 mt-6"><AgriPath onBack={handleBack} onComplete={handleComplete} />{completedCO2 && <ImpactBadge co2Kg={completedCO2} />}</div>
  );
  if (activePath === 'homeowner') return (
    <div className="relative z-10 mt-6"><HomeownerPath stats={stats} city={selectedCity} onBack={handleBack} onComplete={handleComplete} />{completedCO2 && <ImpactBadge co2Kg={completedCO2} />}</div>
  );

  // ─── Hub Cards ───
  const pathConfigs = [
    {
      id: 'apartment' as const,
      icon: Building2, accentIcon: Users,
      title: 'P2P Roof-Sharing', subtitle: 'Connect with nearby hosts and buy solar credits.',
      description: 'Find verified hosts with surplus rooftop space within your neighborhood. Earn energy credits without owning a roof.',
      btnLabel: 'Enter Marketplace',
      gradient: 'from-cyan-500/15 to-blue-500/10', border: 'border-cyan-400/20 hover:border-cyan-400/50',
      iconBg: 'icon-glow-cyan', btnText: 'text-cyan-300', shadowHover: 'hover:shadow-[0_0_30px_rgba(34,211,238,0.15)]',
    },
    {
      id: 'farmer' as const,
      icon: Tractor, accentIcon: Leaf,
      title: 'Agri-Solar & KUSUM Yojana', subtitle: 'Calculate solar pump needs and claim 60% Govt. subsidy.',
      description: 'Get your solar pump HP, KUSUM subsidy estimates, and discover agrivoltaic farming for dual income.',
      btnLabel: 'Calculate Pump',
      gradient: 'from-green-500/15 to-emerald-500/10', border: 'border-green-400/20 hover:border-green-400/50',
      iconBg: 'icon-glow-emerald', btnText: 'text-green-300', shadowHover: 'hover:shadow-[0_0_30px_rgba(74,222,128,0.15)]',
    },
    {
      id: 'homeowner' as const,
      icon: Home, accentIcon: Sun,
      title: 'Rooftop Solar & ROI', subtitle: 'Get a full ROI, payback period, and subsidy report for your own roof.',
      description: 'Complete PM Surya Ghar 2026 analysis using your OCR-extracted bill data. Instant solar feasibility report.',
      btnLabel: 'Get My Report',
      gradient: 'from-amber-500/15 to-orange-500/10', border: 'border-amber-400/20 hover:border-amber-400/50',
      iconBg: 'icon-glow-amber', btnText: 'text-amber-300', shadowHover: 'hover:shadow-[0_0_30px_rgba(251,191,36,0.15)]',
    },
  ];

  return (
    <div className="relative z-10 mt-6 sm:mt-10">
      {/* Section Header */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-cyan-500/10 border border-cyan-400/20 rounded-full mb-3">
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-cyan-300 text-xs font-bold tracking-wide uppercase">Step 3 — Choose Your Path</span>
        </div>
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white drop-shadow-md">
          Unlock Your <span className="hero-text-shimmer">Solar Future</span>
        </h2>
        <p className="text-slate-400 text-sm mt-2 max-w-md mx-auto">
          Your energy audit is complete. Choose the path that matches your situation.
        </p>
      </div>

      {/* Path Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {pathConfigs.map((path, index) => {
          const Icon = path.icon;
          const AccentIcon = path.accentIcon;
          return (
            <motion.div key={path.id}
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + index * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={`glass-card bg-gradient-to-br ${path.gradient} rounded-2xl border ${path.border} p-5 sm:p-6 card-hover ${path.shadowHover} transition-all duration-300 group cursor-pointer relative overflow-hidden`}
              onClick={() => setActivePath(path.id)}>
              <AccentIcon className="absolute -top-3 -right-3 w-20 h-20 text-white/[0.02] group-hover:text-white/[0.05] transition-all duration-500 rotate-12" />
              <div className="relative z-10">
                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl ${path.iconBg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className={`w-6 h-6 sm:w-7 sm:h-7 ${path.btnText}`} />
                </div>
                <h3 className="text-white font-bold text-base sm:text-lg mb-1">{path.title}</h3>
                <p className={`${path.btnText} text-xs font-semibold mb-2`}>{path.subtitle}</p>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-4">{path.description}</p>
                <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-white/[0.04] to-white/[0.02] border ${path.border} ${path.btnText} font-semibold text-sm w-fit group-hover:gap-3 transition-all duration-300`}>
                  <span>{path.btnLabel}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
