import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, ScanLine, CheckCircle2, FileText, Zap, X } from 'lucide-react';
import { Appliance } from '../types';

interface BillScannerProps {
  onAppliancesExtracted: (appliances: Appliance[]) => void;
}

// High-fidelity OCR mock — simulates Tesseract.js extraction
function mockOCRExtract(): { monthlyUnits: number; connectedLoad: number; billAmount: number } {
  // Simulate realistic extraction from a Haryana UHBVNL bill
  const monthlyUnits = Math.round(350 + Math.random() * 600);
  const connectedLoad = Math.round((2 + Math.random() * 8) * 10) / 10;
  const billAmount = Math.round(monthlyUnits * 5.5);
  return { monthlyUnits, connectedLoad, billAmount };
}

function generateAppliancesFromScan(units: number, load: number): Appliance[] {
  const id = () => `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const totalWatts = load * 1000;
  
  const profiles = [
    { name: 'Lighting (LED)', share: 0.06, wattage: 12, qty: Math.max(1, Math.round(totalWatts * 0.06 / 12)) },
    { name: 'Ceiling Fans', share: 0.12, wattage: 75, qty: Math.max(1, Math.round(totalWatts * 0.12 / 75)) },
    { name: 'Refrigerator', share: 0.18, wattage: 200, qty: 1 },
    { name: 'Air Conditioner', share: 0.35, wattage: 1500, qty: Math.max(1, Math.round(totalWatts * 0.35 / 1500)) },
    { name: 'Television', share: 0.06, wattage: 100, qty: 1 },
    { name: 'Washing Machine', share: 0.05, wattage: 500, qty: 1 },
    { name: 'Water Heater', share: 0.08, wattage: 2000, qty: 1 },
    { name: 'Kitchen Appliances', share: 0.05, wattage: 800, qty: 1 },
    { name: 'Router & Chargers', share: 0.03, wattage: 30, qty: 3 },
    { name: 'Iron', share: 0.02, wattage: 1000, qty: 1 },
  ];

  return profiles.map(p => {
    const targetKwh = units * p.share;
    let hours = (targetKwh * 1000) / (p.wattage * p.qty * 30);
    hours = Math.max(0.1, Math.min(24, Math.round(hours * 10) / 10));
    return { id: id(), name: p.name, wattage: p.wattage, hoursPerDay: hours, quantity: p.qty };
  });
}

export default function BillScanner({ onAppliancesExtracted }: BillScannerProps) {
  const [scanning, setScanning] = useState(false);
  const [scanPhase, setScanPhase] = useState(0);
  const [result, setResult] = useState<{ monthlyUnits: number; connectedLoad: number; billAmount: number } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [fileName, setFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const scanPhases = ['Reading document...', 'Extracting text via OCR...', 'Parsing bill data...', 'Mapping appliances...'];

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setScanning(true);
    setScanPhase(0);
    setResult(null);

    // Simulate OCR scanning phases
    let phase = 0;
    const interval = setInterval(() => {
      phase++;
      setScanPhase(phase);
      if (phase >= scanPhases.length) {
        clearInterval(interval);
        const extracted = mockOCRExtract();
        setResult(extracted);
        setScanning(false);
      }
    }, 700);
  };

  const handlePopulate = () => {
    if (!result) return;
    const appliances = generateAppliancesFromScan(result.monthlyUnits, result.connectedLoad);
    onAppliancesExtracted(appliances);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const handleReset = () => {
    setResult(null);
    setFileName('');
    setScanPhase(0);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="glass-card rounded-xl p-4 sm:p-6 relative z-10 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
          <div className="icon-glow-cyan p-1 rounded-full"><ScanLine className="w-5 h-5 text-cyan-400" /></div>
          OCR Bill Scanner
        </h3>
        {result && (
          <button onClick={handleReset} className="text-slate-400 hover:text-white p-1"><X size={18} /></button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!scanning && !result && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <label className="flex flex-col items-center gap-3 p-6 sm:p-8 border-2 border-dashed border-cyan-500/25 hover:border-cyan-400/50 rounded-xl cursor-pointer transition-all duration-300 bg-white/[0.02] hover:bg-cyan-500/5 group">
              <div className="p-4 rounded-full bg-cyan-500/10 group-hover:bg-cyan-500/20 transition-all duration-300 group-hover:scale-110">
                <Upload className="w-8 h-8 text-cyan-400" />
              </div>
              <div className="text-center">
                <p className="text-white font-semibold text-sm sm:text-base">Upload Electricity Bill</p>
                <p className="text-slate-400 text-xs sm:text-sm mt-1">PNG, JPG, or PDF — we'll extract units automatically</p>
              </div>
              <input ref={fileRef} type="file" accept="image/*,.pdf" onChange={handleFile} className="hidden" />
            </label>
          </motion.div>
        )}

        {scanning && (
          <motion.div
            key="scanning"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="p-6 text-center"
          >
            <div className="relative w-16 h-16 mx-auto mb-4">
              <div className="absolute inset-0 rounded-full border-2 border-cyan-500/30 animate-spin" style={{ animationDuration: '2s' }} />
              <div className="absolute inset-2 rounded-full border-2 border-t-cyan-400 border-r-transparent border-b-transparent border-l-transparent animate-spin" style={{ animationDuration: '1s' }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <FileText className="w-6 h-6 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <p className="text-slate-400 text-xs mb-3 truncate">{fileName}</p>
            <div className="space-y-2 max-w-xs mx-auto">
              {scanPhases.map((phase, i) => (
                <div key={i} className={`flex items-center gap-2 text-sm transition-all duration-500 ${i <= scanPhase ? 'opacity-100' : 'opacity-30'}`}>
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${i < scanPhase ? 'bg-cyan-400' : i === scanPhase ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
                  <span className={i <= scanPhase ? 'text-slate-200' : 'text-slate-500'}>{phase}</span>
                  {i < scanPhase && <CheckCircle2 className="w-3 h-3 text-cyan-400 flex-shrink-0" />}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {result && !scanning && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
              {[
                { label: 'Units', value: result.monthlyUnits, unit: 'kWh', color: 'cyan' },
                { label: 'Load', value: result.connectedLoad, unit: 'kW', color: 'amber' },
                { label: 'Bill', value: `₹${result.billAmount}`, unit: '', color: 'cyan' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/[0.03] border border-white/10 rounded-lg p-3 text-center"
                >
                  <p className="text-slate-400 text-xs font-medium">{item.label}</p>
                  <p className={`text-lg sm:text-xl font-bold mt-1 ${item.color === 'cyan' ? 'text-white drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]' : 'text-amber-300 drop-shadow-[0_0_5px_rgba(252,211,77,0.5)]'}`}>
                    {item.value}<span className="text-xs text-slate-400 ml-0.5">{item.unit}</span>
                  </p>
                </motion.div>
              ))}
            </div>
            <button onClick={handlePopulate}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-cyan-400 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 btn-press hover:shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all duration-300">
              <Zap className="w-4 h-4" />
              Auto-Populate Calculator
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Notification */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute bottom-4 left-4 right-4 bg-cyan-500/20 border border-cyan-400/40 rounded-xl p-3 flex items-center gap-2 shadow-[0_0_25px_rgba(34,211,238,0.3)]"
          >
            <CheckCircle2 className="w-5 h-5 text-cyan-400 flex-shrink-0 animate-pulse" />
            <div>
              <p className="text-cyan-300 font-bold text-sm">Scan Success!</p>
              <p className="text-slate-300 text-xs">Appliances populated. Check the Calculator tab.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
