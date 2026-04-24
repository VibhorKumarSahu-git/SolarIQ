import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Sun, Upload, ScanLine, CheckCircle2, ChevronDown, MapPin, User, ArrowRight } from 'lucide-react';

interface EnergyJourneyProps {
  onComplete: (data: { name: string; city: string; appliances: import('../types').Appliance[] | null; scanned: boolean }) => void;
}

const CITIES = [
  { value: '', label: 'Select your city...' },
  { value: 'Gurugram', label: 'Gurugram, Haryana' },
  { value: 'Jaipur', label: 'Jaipur, Rajasthan' },
  { value: 'Delhi', label: 'Delhi NCR' },
  { value: 'Bengaluru', label: 'Bengaluru, Karnataka' },
  { value: 'Mumbai', label: 'Mumbai, Maharashtra' },
];

// Mock OCR scan result
function mockOCR(): { units: number; load: number } {
  return { units: Math.round(400 + Math.random() * 600), load: Math.round((3 + Math.random() * 7) * 10) / 10 };
}

function generateFromScan(units: number, load: number): import('../types').Appliance[] {
  const id = () => `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const totalW = load * 1000;
  const profiles = [
    { name: 'LED Lights', share: 0.06, wattage: 12, qty: Math.max(1, Math.round(totalW * 0.06 / 12)) },
    { name: 'Ceiling Fans', share: 0.12, wattage: 75, qty: Math.max(1, Math.round(totalW * 0.12 / 75)) },
    { name: 'Refrigerator', share: 0.18, wattage: 200, qty: 1 },
    { name: 'Air Conditioner', share: 0.30, wattage: 1500, qty: Math.max(1, Math.round(totalW * 0.30 / 1500)) },
    { name: 'Television', share: 0.06, wattage: 100, qty: 1 },
    { name: 'Washing Machine', share: 0.05, wattage: 500, qty: 1 },
    { name: 'Water Heater', share: 0.08, wattage: 2000, qty: 1 },
    { name: 'Kitchen Appliances', share: 0.05, wattage: 800, qty: 1 },
    { name: 'Router & Chargers', share: 0.03, wattage: 30, qty: 3 },
    { name: 'Iron', share: 0.02, wattage: 1000, qty: 1 },
  ];
  return profiles.map(p => {
    let hrs = (units * p.share * 1000) / (p.wattage * p.qty * 30);
    hrs = Math.max(0.1, Math.min(24, Math.round(hrs * 10) / 10));
    return { id: id(), name: p.name, wattage: p.wattage, hoursPerDay: hrs, quantity: p.qty };
  });
}

export default function EnergyJourney({ onComplete }: EnergyJourneyProps) {
  const [mode, setMode] = useState<'idle' | 'scanning' | 'manual'>('idle');
  const [scanPhase, setScanPhase] = useState(0);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fileName, setFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const scanPhases = ['Reading document...', 'Extracting data via OCR...', 'Parsing bill values...', 'Mapping appliances...', 'Generating audit report...'];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setMode('scanning');
    setScanPhase(0);

    let phase = 0;
    const interval = setInterval(() => {
      phase++;
      setScanPhase(phase);
      if (phase >= scanPhases.length) {
        clearInterval(interval);
        const scan = mockOCR();
        const appliances = generateFromScan(scan.units, scan.load);
        setTimeout(() => {
          onComplete({ name: name || 'Solar Explorer', city: city || 'Gurugram', appliances, scanned: true });
        }, 500);
      }
    }, 600);
  };

  const handleManualProceed = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Required';
    if (!city) e.city = 'Required';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onComplete({ name: name.trim(), city, appliances: null, scanned: false });
  };

  // --- Scanning Screen ---
  if (mode === 'scanning') {
    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/80 backdrop-blur-2xl" />
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 flex flex-col items-center gap-6 sm:gap-8 w-full max-w-sm">
          {/* Spinner */}
          <div className="relative w-28 h-28 sm:w-36 sm:h-36">
            <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20 animate-spin" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-3 rounded-full border-2 border-t-cyan-400 border-r-transparent border-b-cyan-400/30 border-l-transparent animate-spin" style={{ animationDuration: '1.5s' }} />
            <div className="absolute inset-6 rounded-full border-2 border-t-transparent border-r-amber-400 border-b-transparent border-l-amber-400/30 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }} />
            <div className="absolute inset-0 flex items-center justify-center">
              <ScanLine className="w-8 h-8 sm:w-10 sm:h-10 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <p className="text-center text-white font-bold text-lg mb-1">Scanning Your Bill</p>
            <p className="text-center text-slate-400 text-xs truncate max-w-[200px] mx-auto">{fileName}</p>
          </div>
          <div className="w-full space-y-2.5">
            {scanPhases.map((msg, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: 15 }} animate={i <= scanPhase ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.1 }}
                className={`flex items-center gap-2.5 transition-all duration-300 ${i <= scanPhase ? '' : 'opacity-20'}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${i < scanPhase ? 'bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)]' : i === scanPhase ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
                <span className={`text-xs sm:text-sm font-medium ${i <= scanPhase ? 'text-slate-200' : 'text-slate-600'}`}>{msg}</span>
                {i < scanPhase && <CheckCircle2 className="w-3 h-3 text-cyan-400 flex-shrink-0 ml-auto" />}
              </motion.div>
            ))}
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <motion.div initial={{ width: '0%' }} animate={{ width: `${((scanPhase + 1) / scanPhases.length) * 100}%` }}
              transition={{ duration: 0.5 }}
              className="h-full bg-gradient-to-r from-cyan-500 to-amber-400 rounded-full shadow-[0_0_10px_rgba(34,211,238,0.5)]" />
          </div>
        </motion.div>
      </div>
    );
  }

  // --- Welcome / Data Intake ---
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-2xl" />

      {/* Background particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none hidden sm:block">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="absolute rounded-full animate-float-particle"
            style={{
              width: `${Math.random() * 4 + 2}px`, height: `${Math.random() * 4 + 2}px`,
              left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
              background: i % 3 === 0 ? 'rgba(251,191,36,0.25)' : 'rgba(34,211,238,0.25)',
              boxShadow: i % 3 === 0 ? '0 0 8px rgba(251,191,36,0.3)' : '0 0 8px rgba(34,211,238,0.3)',
              animationDelay: `${Math.random() * 5}s`, animationDuration: `${4 + Math.random() * 4}s`,
            }} />
        ))}
      </div>

      <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-lg">

        <div className="rounded-2xl border border-cyan-500/25 bg-black/70 backdrop-blur-2xl shadow-[0_0_80px_rgba(34,211,238,0.08)] overflow-hidden">
          {/* Top glow */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

          {/* Hero Header */}
          <div className="text-center px-6 sm:px-10 pt-10 pb-4">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500/15 to-amber-500/15 border border-cyan-400/20 mb-5 shadow-[0_0_40px_rgba(34,211,238,0.15)]">
              <Sun className="w-10 h-10 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold hero-text-shimmer mb-2">
              Your Energy Journey
            </h1>
            <p className="text-slate-400 text-sm sm:text-base font-medium">
              Scan your bill or enter details to begin your solar audit
            </p>
          </div>

          <div className="px-6 sm:px-10 pb-8 space-y-6">
            {/* PRIMARY — Bill Upload */}
            <div>
              <label className="block cursor-pointer group">
                <div className="relative border-2 border-dashed border-cyan-500/25 hover:border-cyan-400/50 rounded-2xl p-6 sm:p-8 text-center transition-all duration-300 bg-white/[0.02] hover:bg-cyan-500/[0.04]">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-cyan-500/10 group-hover:bg-cyan-500/20 mb-3 transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_0_25px_rgba(34,211,238,0.3)]">
                    <Upload className="w-7 h-7 text-cyan-400" />
                  </div>
                  <p className="text-white font-bold text-base sm:text-lg mb-1">Upload Electricity Bill to Begin Audit</p>
                  <p className="text-slate-400 text-xs sm:text-sm">PNG, JPG or PDF — we'll auto-extract your usage data</p>
                  <div className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-400 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(34,211,238,0.25)] group-hover:shadow-[0_0_30px_rgba(34,211,238,0.4)] transition-all duration-300">
                    <ScanLine className="w-4 h-4" />
                    Scan Bill with OCR
                  </div>
                </div>
                <input ref={fileRef} type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              <span className="text-slate-500 text-xs font-semibold tracking-wider">OR ENTER MANUALLY</span>
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            </div>

            {/* SECONDARY — Manual fields */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-1">
                    <User className="w-3.5 h-3.5 text-cyan-400" /> Name
                  </label>
                  <input type="text" value={name} onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: '' })); }}
                    placeholder="Your name"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border text-white placeholder-slate-500 text-sm outline-none focus:bg-white/[0.08] transition-all duration-300 ${errors.name ? 'border-red-500/50' : 'border-white/10 focus:border-cyan-400/50'}`} />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" /> City
                  </label>
                  <div className="relative">
                    <select value={city} onChange={e => { setCity(e.target.value); setErrors(p => ({ ...p, city: '' })); }}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-white/[0.05] border text-sm outline-none appearance-none cursor-pointer focus:bg-white/[0.08] transition-all duration-300 ${!city ? 'text-slate-500' : 'text-white'} ${errors.city ? 'border-red-500/50' : 'border-white/10 focus:border-cyan-400/50'}`}>
                      {CITIES.map(c => <option key={c.value} value={c.value} className="bg-slate-900 text-white">{c.label}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>
              <button onClick={handleManualProceed}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 hover:border-cyan-400/30 text-white font-semibold text-sm transition-all duration-300 btn-press">
                <ArrowRight className="w-4 h-4" />
                Proceed to Dashboard
              </button>
            </div>

            <p className="text-center text-[10px] sm:text-xs text-slate-500">
              Powered by 2026 PM Surya Ghar • Haryana Tariff Data • KUSUM Yojana
            </p>
          </div>

          {/* Bottom glow */}
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
        </div>
      </motion.div>
    </div>
  );
}
