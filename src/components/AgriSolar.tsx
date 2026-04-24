import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Tractor, Droplets, Sun, Leaf, IndianRupee, Zap, ChevronDown, Layers, Sprout, Fuel, CloudRain, Wheat, Calculator as CalcIcon, TrendingUp, Award, CheckCircle2 } from 'lucide-react';
import { AgriSolarResult, WeatherData } from '../types';
import { calculateAgriSolar, getCropOptions, getFarmerAdvice } from '../services/agriSolar';
import { getWeatherForCity } from '../services/weather';

interface AgriSolarProps {
  selectedCity: string;
}

export default function AgriSolar({ selectedCity }: AgriSolarProps) {
  const [landSize, setLandSize] = useState<string>('5');
  const [waterDepth, setWaterDepth] = useState<string>('80');
  const [cropType, setCropType] = useState<string>('wheat');
  const [result, setResult] = useState<AgriSolarResult | null>(null);
  const [weather, setWeather] = useState<WeatherData>(() => getWeatherForCity(selectedCity));
  const [calculated, setCalculated] = useState(false);

  const crops = getCropOptions();

  useEffect(() => {
    setWeather(getWeatherForCity(selectedCity));
  }, [selectedCity]);

  const handleCalculate = () => {
    const land = parseFloat(landSize) || 0;
    const depth = parseFloat(waterDepth) || 0;
    if (land <= 0 || depth <= 0) return;
    setResult(calculateAgriSolar({ landSizeAcres: land, waterDepthFeet: depth, cropType }));
    setCalculated(true);
  };

  const farmerAdvice = useMemo(() => {
    if (!weather || !result) return null;
    return getFarmerAdvice(weather, cropType, result.pumpHP);
  }, [weather, result, cropType]);

  const selectedCrop = crops.find(c => c.value === cropType);

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in relative z-10">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white drop-shadow-md flex items-center gap-2">
          <Tractor className="text-green-400 w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0 drop-shadow-[0_0_6px_rgba(74,222,128,0.6)]" />
          Agri-Solar Hub
        </h1>
        <p className="text-slate-400 mt-1 font-medium text-sm sm:text-base">
          KUSUM Yojana 2026 • Solar Pump Calculator • Agrivoltaic Farming
        </p>
      </div>

      {/* Sub-feature 1: Solar Pump Calculator */}
      <div className="glass-card rounded-xl p-4 sm:p-6 card-hover">
        <div className="flex items-center gap-2 mb-4">
          <div className="icon-glow-cyan p-1.5 rounded-lg"><CalcIcon className="w-5 h-5 text-cyan-400" /></div>
          <h2 className="text-base sm:text-lg font-bold text-white">Solar Pump Calculator</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
          {/* Land Size */}
          <div>
            <label className="block text-xs sm:text-sm text-slate-300 font-semibold mb-1">Land Size</label>
            <div className="relative">
              <input type="number" value={landSize} onChange={e => setLandSize(e.target.value)} min="0.5" step="0.5" placeholder="5"
                className="w-full bg-white/[0.05] border border-cyan-500/20 rounded-lg px-3 sm:px-4 py-2.5 pr-16 text-white placeholder-slate-500 text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 outline-none" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">Acres</span>
            </div>
          </div>

          {/* Water Depth */}
          <div>
            <label className="block text-xs sm:text-sm text-slate-300 font-semibold mb-1">Water Source Depth</label>
            <div className="relative">
              <input type="number" value={waterDepth} onChange={e => setWaterDepth(e.target.value)} min="10" step="10" placeholder="80"
                className="w-full bg-white/[0.05] border border-cyan-500/20 rounded-lg px-3 sm:px-4 py-2.5 pr-14 text-white placeholder-slate-500 text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 outline-none" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">Feet</span>
            </div>
          </div>

          {/* Crop Type */}
          <div>
            <label className="block text-xs sm:text-sm text-slate-300 font-semibold mb-1">Crop Type</label>
            <div className="relative">
              <select value={cropType} onChange={e => setCropType(e.target.value)}
                className="w-full bg-white/[0.05] border border-cyan-500/20 rounded-lg px-3 sm:px-4 py-2.5 text-white text-sm appearance-none cursor-pointer focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 outline-none">
                {crops.map(c => (
                  <option key={c.value} value={c.value} className="bg-slate-900 text-white">{c.label} — {c.season}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <button onClick={handleCalculate}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-cyan-500 text-slate-950 px-6 py-2.5 rounded-xl font-bold btn-press hover:shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-all text-sm">
          <Zap className="w-4 h-4" /> Calculate Solar Pump System
        </button>
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && calculated && (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 sm:space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
              {[
                { icon: Zap, label: 'Pump HP', value: `${result.pumpHP}`, unit: 'HP', color: 'cyan', glow: 'icon-glow-cyan' },
                { icon: Sun, label: 'Solar Capacity', value: `${result.solarCapacityKw}`, unit: 'kW', color: 'amber', glow: 'icon-glow-amber' },
                { icon: Droplets, label: 'Daily Water', value: `${(result.dailyWaterOutput / 1000).toFixed(1)}`, unit: 'KL/day', color: 'blue', glow: 'icon-glow-blue' },
                { icon: Fuel, label: 'Diesel Saved/yr', value: `${result.dieselSavedLiters.toLocaleString()}`, unit: 'Liters', color: 'red', glow: 'icon-glow-red' },
              ].map((m, i) => (
                <motion.div key={m.label} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 }}
                  className="glass-card rounded-xl p-3 sm:p-5 card-hover">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`p-1.5 ${m.glow} rounded-lg`}><m.icon className={`w-4 h-4 text-${m.color}-400`} /></div>
                    <span className="text-slate-300 text-xs font-semibold truncate">{m.label}</span>
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-white drop-shadow-[0_0_6px_rgba(34,211,238,0.5)]">
                    {m.value}<span className="text-xs sm:text-sm text-slate-400 ml-1 font-medium">{m.unit}</span>
                  </p>
                </motion.div>
              ))}
            </div>

            {/* KUSUM Subsidy Breakdown */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="glass-card bg-gradient-to-r from-green-500/10 to-cyan-500/10 border-green-400/20 rounded-xl p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="icon-glow-emerald p-1.5 rounded-lg"><Award className="w-5 h-5 text-green-400" /></div>
                <h2 className="text-base sm:text-lg font-bold text-white">KUSUM Yojana 2026 — 60% Subsidy</h2>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white/[0.03] rounded-lg border border-white/5">
                  <div>
                    <span className="text-slate-200 text-sm font-medium">Total System Cost</span>
                    <p className="text-xs text-slate-400">{result.solarCapacityKw} kW × ₹55,000/kW</p>
                  </div>
                  <span className="text-white font-bold drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]">₹{(result.totalCost / 1000).toFixed(0)}K</span>
                </div>

                <div className="flex justify-between items-center p-3 bg-green-400/10 rounded-lg border border-green-400/20">
                  <div>
                    <span className="text-green-300 text-sm font-semibold">KUSUM Subsidy (60%)</span>
                    <p className="text-xs text-slate-400">Central 30% + State 30%</p>
                  </div>
                  <span className="text-green-300 font-bold">− ₹{(result.kusumSubsidy / 1000).toFixed(0)}K</span>
                </div>

                <div className="flex justify-between items-center p-3 bg-cyan-400/15 rounded-lg border border-cyan-400/25 animate-pulse-glow">
                  <span className="text-white font-bold text-sm sm:text-base">Farmer's Effective Cost</span>
                  <span className="text-xl sm:text-2xl font-extrabold neon-cyan">₹{(result.farmerCost / 1000).toFixed(0)}K</span>
                </div>
              </div>
            </motion.div>

            {/* Sub-feature 2: Farmer's Daily Advice */}
            {farmerAdvice && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                className="glass-card bg-gradient-to-r from-amber-500/10 to-green-500/10 border-amber-400/15 rounded-xl p-4 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="text-3xl sm:text-4xl flex-shrink-0">{farmerAdvice.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <CloudRain className="w-4 h-4 text-amber-300" />
                      <h3 className="text-amber-200 font-bold text-sm sm:text-base">{farmerAdvice.title}</h3>
                    </div>
                    <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">{farmerAdvice.advice}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5 px-3 py-1 bg-white/[0.05] border border-white/10 rounded-lg">
                        <Droplets className="w-3 h-3 text-blue-400" />
                        <span className="text-xs text-slate-200 font-medium">Pump: {farmerAdvice.pumpHours} hrs today</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1 bg-white/[0.05] border border-white/10 rounded-lg">
                        <Wheat className="w-3 h-3 text-amber-300" />
                        <span className="text-xs text-slate-200 font-medium">Crop: {selectedCrop?.label}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Sub-feature 3: Agrivoltaic Impact */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
              className="glass-card rounded-xl p-4 sm:p-6 card-hover">
              <div className="flex items-center gap-2 mb-4">
                <div className="icon-glow-emerald p-1.5 rounded-lg"><Layers className="w-5 h-5 text-green-400" /></div>
                <h2 className="text-base sm:text-lg font-bold text-white">Agrivoltaic Impact — Dual Land Usage</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
                  <Sprout className="w-5 h-5 text-green-400 mx-auto mb-1" />
                  <p className="text-white font-bold text-sm">{result.agrivoltaicCrop}</p>
                  <p className="text-slate-400 text-[10px]">Shade Crop Under Panels</p>
                </div>
                <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
                  <Leaf className="w-5 h-5 text-green-400 mx-auto mb-1" />
                  <p className="text-white font-bold text-sm">{result.agrivoltaicYieldKg} kg</p>
                  <p className="text-slate-400 text-[10px]">Estimated Annual Yield</p>
                </div>
                <div className="bg-white/[0.03] border border-white/5 rounded-lg p-3 text-center">
                  <IndianRupee className="w-5 h-5 text-amber-300 mx-auto mb-1" />
                  <p className="text-amber-300 font-bold text-sm drop-shadow-[0_0_4px_rgba(252,211,77,0.4)]">₹{result.agrivoltaicRevenue.toLocaleString()}</p>
                  <p className="text-slate-400 text-[10px]">Extra Revenue/Year</p>
                </div>
              </div>

              <div className="bg-green-400/10 border border-green-400/15 rounded-lg p-3">
                <p className="text-slate-200 text-xs sm:text-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-400 inline mr-1" />
                  By growing <span className="text-green-300 font-semibold">{result.agrivoltaicCrop}</span> under your solar panels, 
                  you can earn an additional <span className="text-amber-300 font-bold">₹{result.agrivoltaicRevenue.toLocaleString()}/year</span> while 
                  generating <span className="text-cyan-300 font-semibold">{result.solarCapacityKw} kW</span> of solar power.
                </p>
              </div>
            </motion.div>

            {/* Annual Savings Summary */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="glass-card bg-gradient-to-r from-cyan-500/10 to-green-500/10 border-cyan-400/15 rounded-xl p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
                <h3 className="text-white font-bold text-sm sm:text-base">Annual Impact Summary</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: 'Diesel Saved', value: `${result.dieselSavedLiters.toLocaleString()} L`, sub: `₹${(result.dieselSavedLiters * 95 / 1000).toFixed(0)}K saved`, color: 'text-red-400' },
                  { label: 'CO₂ Avoided', value: `${(result.dieselSavedLiters * 2.68 / 1000).toFixed(1)} T`, sub: 'Tonnes/year', color: 'text-cyan-300' },
                  { label: 'Agri Revenue', value: `₹${(result.agrivoltaicRevenue / 1000).toFixed(0)}K`, sub: 'Extra income', color: 'text-amber-300' },
                  { label: 'Panels', value: `${result.panelsNeeded}`, sub: '400W each', color: 'text-white' },
                ].map((s, i) => (
                  <div key={i} className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5 sm:p-3 text-center">
                    <p className={`font-bold text-sm sm:text-base ${s.color}`}>{s.value}</p>
                    <p className="text-slate-400 text-[10px] sm:text-xs mt-0.5">{s.label}</p>
                    <p className="text-slate-500 text-[9px]">{s.sub}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
