import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lightbulb, Sun, Thermometer, Plug, ArrowRightLeft, Zap, CheckCircle2,
  TrendingDown, Sparkles, Clock, Activity, AlertTriangle,
  Car, Flame, ShowerHead, Fan, Tv, Monitor, Calendar,
} from 'lucide-react';
import { Appliance, WeatherData } from '../types';
import { getWeatherForCity } from '../services/weather';

// ═══════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════
type ImpactLevel = 'High' | 'Medium' | 'Innovative';

interface SavingsTip {
  id: string;
  title: string;
  content: string;
  logic: string;
  impact: ImpactLevel;
  icon: React.ElementType;
  savingsPerDay: number;
  accentColor: string;
  glowClass: string;
  deviceTag?: string;
  alwaysShow?: boolean;
}

const IMPACT_STYLES: Record<ImpactLevel, { bg: string; text: string; border: string; label: string }> = {
  High:       { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-400/30', label: '🔥 High Impact' },
  Medium:     { bg: 'bg-amber-500/15',   text: 'text-amber-300',   border: 'border-amber-400/30',   label: '⚡ Medium Impact' },
  Innovative: { bg: 'bg-purple-500/15',  text: 'text-purple-300',  border: 'border-purple-400/30',  label: '💡 Innovative' },
};

// ═══════════════════════════════════════════════════════════
// TASK 1 — System Health / Life Efficiency
// Formula: CurrentEfficiency = (100 - (YearsOwned × 0.5)) × WeatherMultiplier
// ═══════════════════════════════════════════════════════════

function getWeatherMultiplier(condition: WeatherData['condition']): number {
  // Clear = 1.0, Cloudy/Dusty = 0.8, Rain/Heavy Clouds = 0.4
  switch (condition) {
    case 'Clear':        return 1.0;
    case 'Partly Cloudy': return 0.8;  // Dusty/light cloud
    case 'Cloudy':       return 0.8;   // Cloudy/Dusty
    case 'Rainy':        return 0.4;   // Rain/Heavy Clouds
    case 'Stormy':       return 0.4;   // Heavy clouds
    default:             return 0.8;
  }
}

function getWeatherLabel(condition: WeatherData['condition']): string {
  switch (condition) {
    case 'Clear':        return 'Clear (×1.0)';
    case 'Partly Cloudy': return 'Dusty/Light Cloud (×0.8)';
    case 'Cloudy':       return 'Cloudy/Dusty (×0.8)';
    case 'Rainy':        return 'Rain/Heavy Clouds (×0.4)';
    case 'Stormy':       return 'Heavy Clouds (×0.4)';
    default:             return 'Unknown';
  }
}

function calculateSystemHealth(yearsOwned: number, weatherMultiplier: number): number {
  const base = Math.max(0, 100 - yearsOwned * 0.5);
  return Math.round(base * weatherMultiplier * 100) / 100;
}

function HealthGauge({ efficiency, weather, yearsOwned, onYearChange }: {
  efficiency: number;
  weather: WeatherData;
  yearsOwned: number;
  onYearChange: (year: number) => void;
}) {
  const isHealthy = efficiency >= 70;
  const isLow = efficiency < 70;

  const arcColor = isHealthy ? '#34d399' : efficiency >= 50 ? '#fbbf24' : '#f87171';
  const pulseClass = isHealthy ? 'gauge-healthy' : efficiency >= 50 ? 'gauge-warning' : 'gauge-danger';
  const percent = Math.min(100, Math.max(0, efficiency));
  const circumference = Math.PI * 70;
  const offset = circumference - (percent / 100) * circumference;
  const degradation = (yearsOwned * 0.5).toFixed(1);
  const wm = getWeatherMultiplier(weather.condition);

  return (
    <div className="glass-card rounded-xl p-4 sm:p-5 border border-cyan-500/15 savings-card-glow">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400" />
        <h3 className="text-white font-bold text-sm sm:text-base">System Health</h3>
        <span className="text-[10px] text-slate-400 ml-auto flex items-center gap-1">
          {weather.icon} {weather.condition}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        {/* Gauge */}
        <div className={`relative flex-shrink-0 ${pulseClass}`}>
          <svg width="110" height="64" viewBox="0 0 160 90" className="block">
            <path d="M 10 80 A 70 70 0 0 1 150 80" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round" />
            <path d="M 10 80 A 70 70 0 0 1 150 80" fill="none" stroke={arcColor} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={circumference} strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease' }} />
          </svg>
          <div className="absolute inset-0 flex items-end justify-center pb-0.5">
            <span className="font-extrabold text-2xl" style={{ color: arcColor, textShadow: `0 0 10px ${arcColor}80` }}>
              {Math.round(efficiency)}%
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0 w-full">
          <p className="text-white font-semibold text-sm mb-2">
            {isHealthy ? '✅ System Healthy' : efficiency >= 50 ? '⚠️ Below Optimal' : '🔴 Needs Attention'}
          </p>

          {/* Installation Year Input */}
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
            <label className="text-slate-400 text-xs font-medium flex-shrink-0">Installation Year:</label>
            <select
              value={2026 - yearsOwned}
              onChange={(e) => onYearChange(2026 - parseInt(e.target.value))}
              className="bg-white/[0.05] border border-cyan-500/20 rounded-lg px-2 py-1 text-white text-xs outline-none focus:border-cyan-400/50 cursor-pointer appearance-none"
            >
              {Array.from({ length: 20 }, (_, i) => 2026 - i).map(y => (
                <option key={y} value={y} className="bg-slate-900 text-white">{y}</option>
              ))}
            </select>
          </div>

          {/* Formula breakdown */}
          <div className="bg-white/[0.02] border border-white/5 rounded-lg p-2 space-y-1 text-[10px] sm:text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Base efficiency:</span>
              <span className="text-white font-semibold">100%</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Age degradation ({yearsOwned} yr × 0.5%):</span>
              <span className="text-red-400 font-semibold">−{degradation}%</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Weather: {getWeatherLabel(weather.condition)}</span>
              <span className="text-cyan-300 font-semibold">×{wm}</span>
            </div>
            <div className="flex justify-between text-white font-bold border-t border-white/5 pt-1 mt-1">
              <span>Current Efficiency:</span>
              <span style={{ color: arcColor }}>{Math.round(efficiency)}%</span>
            </div>
          </div>

          {/* Warning at <70% */}
          {isLow && (
            <div className="mt-2 flex items-start gap-1.5 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-300 text-xs font-bold mb-0.5">Efficiency Drop Detected</p>
                <p className="text-amber-200/80 text-[10px] sm:text-xs leading-relaxed">
                  Cleaning your panels is recommended due to local dust/weather conditions. This can recover up to 15% efficiency.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// TASK 2 — Device-Based Smart Tips
// ═══════════════════════════════════════════════════════════

// Always-visible general tip
const GENERAL_TIP: SavingsTip = {
  id: 'vampire-loads',
  title: '💡 Vampire Loads',
  content: 'Unplug idle chargers and microwaves to cut 5-10% off your base bill. Standby power is invisible but expensive.',
  logic: 'Always relevant — even without solar, reducing phantom load saves money every day.',
  impact: 'Medium',
  icon: Plug,
  savingsPerDay: 12,
  accentColor: 'amber',
  glowClass: 'icon-glow-amber',
  alwaysShow: true,
};

// Device-specific tips with exact content from requirements
const DEVICE_TIPS: SavingsTip[] = [
  {
    id: 'ac-insight',
    title: '💡 AC Insight',
    content: 'Setting your AC to 24°C instead of 18°C can save ~₹15/hour based on 2026 Haryana tariffs.',
    logic: 'Your Air Conditioner detected — each degree = 6% energy saved. This is your biggest lever.',
    impact: 'High', icon: Thermometer, savingsPerDay: 30, accentColor: 'cyan', glowClass: 'icon-glow-cyan',
    deviceTag: 'AC',
  },
  {
    id: 'ev-optimizer',
    title: '💡 EV Optimizer',
    content: 'Charge between 11:00 AM - 2:00 PM today to utilize 100% free solar energy.',
    logic: 'Your EV/Charger detected — aligning with solar peak eliminates grid dependency entirely.',
    impact: 'High', icon: Car, savingsPerDay: 35, accentColor: 'emerald', glowClass: 'icon-glow-emerald',
    deviceTag: 'EV',
  },
  {
    id: 'geyser-alert',
    title: '💡 Geyser Alert',
    content: 'Heating water accounts for 15% of your bill. Use a timer to run it during off-peak morning hours.',
    logic: 'Your Water Geyser detected — timer-based heating for 15 min before use eliminates standby waste.',
    impact: 'High', icon: ShowerHead, savingsPerDay: 22, accentColor: 'cyan', glowClass: 'icon-glow-cyan',
    deviceTag: 'Geyser',
  },
  {
    id: 'fan-bldc',
    title: '💡 Fan Upgrade',
    content: 'Switching to BLDC fans saves 65% power at the same speeds. Payback in under 1 year.',
    logic: 'Your ceiling fans detected — BLDC is the highest-ROI appliance swap in Indian homes.',
    impact: 'Medium', icon: Fan, savingsPerDay: 10, accentColor: 'amber', glowClass: 'icon-glow-amber',
    deviceTag: 'Fan',
  },
  {
    id: 'tv-brightness',
    title: '💡 TV Brightness',
    content: 'Reduce TV brightness by 30% and enable auto-off after inactivity. Saves ~₹8/day.',
    logic: 'Your TV detected — brightness is the single biggest hidden drain on modern TVs.',
    impact: 'Medium', icon: Tv, savingsPerDay: 8, accentColor: 'amber', glowClass: 'icon-glow-amber',
    deviceTag: 'TV',
  },
  {
    id: 'laptop-charge',
    title: '💡 Laptop Charging',
    content: 'Unplug once fully charged. Trickle charging wastes ₹3-5/day and degrades your battery.',
    logic: 'Your laptop detected — most people leave it plugged in 24/7, wasting silent energy.',
    impact: 'Medium', icon: Monitor, savingsPerDay: 5, accentColor: 'amber', glowClass: 'icon-glow-amber',
    deviceTag: 'Laptop',
  },
  {
    id: 'heater-insulate',
    title: '💡 Water Heater Insulation',
    content: 'Insulate hot water pipes to reduce heat loss by 30%. A one-time fix with permanent savings.',
    logic: 'Your water heater detected — uninsulated pipes lose heat constantly, forcing longer run times.',
    impact: 'High', icon: Flame, savingsPerDay: 15, accentColor: 'emerald', glowClass: 'icon-glow-emerald',
    deviceTag: 'Heater',
  },
  {
    id: 'led-upgrade',
    title: '💡 LED Revolution',
    content: 'Replace incandescent bulbs with LEDs. They use 75% less energy and last 25× longer.',
    logic: 'Your lights detected — LEDs are the cheapest energy upgrade with instant payback.',
    impact: 'Medium', icon: Lightbulb, savingsPerDay: 8, accentColor: 'amber', glowClass: 'icon-glow-amber',
    deviceTag: 'Light',
  },
  {
    id: 'golden-hour',
    title: "💡 The 'Golden Hour' Shift",
    content: 'Run Washing Machine & Dishwasher between 10 AM – 3 PM to use peak solar power.',
    logic: 'Your washing machine detected — shifting to solar hours avoids expensive evening tariffs.',
    impact: 'High', icon: Sun, savingsPerDay: 20, accentColor: 'emerald', glowClass: 'icon-glow-emerald',
    deviceTag: 'Washing',
  },
  {
    id: 'p2p-swap',
    title: '💡 P2P Energy Swap',
    content: 'A neighbor in Sector 45 is selling surplus solar units 20% cheaper than grid retail rate.',
    logic: 'Check the P2P Marketplace — peer trading is the smartest way to get clean power cheap.',
    impact: 'Innovative', icon: ArrowRightLeft, savingsPerDay: 18, accentColor: 'purple', glowClass: 'icon-glow-purple',
    alwaysShow: true,
  },
];

// Fuzzy device name matching
function deviceMatchesTag(applianceName: string, tag: string): boolean {
  const name = applianceName.toLowerCase();
  const t = tag.toLowerCase();
  if (name.includes(t)) return true;
  const aliases: Record<string, string[]> = {
    ac:      ['air conditioner', 'a/c', 'a.c', 'split ac', 'window ac', 'inverter ac', 'ac '],
    ev:      ['electric vehicle', 'ev charger', 'car charger', 'tesla', 'ev '],
    geyser:  ['water heater', 'geysers', 'instant geyser', 'storage geyser', 'geyser'],
    fan:     ['ceiling fan', 'table fan', 'exhaust fan', 'pedestal fan', 'bldc'],
    tv:      ['television', 'smart tv', 'led tv', 'oled', 'tv '],
    laptop:  ['notebook', 'macbook', 'chromebook', 'laptop'],
    heater:  ['room heater', 'water heater', 'immersion', 'radiator', 'geyser'],
    light:   ['led bulb', 'led light', 'tube light', 'cfl', 'bulb', 'light'],
    washing: ['washing machine', 'washer', 'laundry', 'dishwasher'],
  };
  return (aliases[t] || []).some(alias => name.includes(alias));
}

function buildTipsList(appliances: Appliance[]): SavingsTip[] {
  const deviceNames = appliances.map(a => a.name);

  // Filter device tips by what user actually has
  const matchedDeviceTips = DEVICE_TIPS.filter(tip => {
    if (tip.alwaysShow) return true;
    if (!tip.deviceTag) return false;
    return deviceNames.some(name => deviceMatchesTag(name, tip.deviceTag!));
  });

  // Sort: device-linked first by savings, then always-show tips
  const deviceLinked = matchedDeviceTips.filter(t => t.deviceTag && !t.alwaysShow).sort((a, b) => b.savingsPerDay - a.savingsPerDay);
  const alwaysShow = matchedDeviceTips.filter(t => t.alwaysShow);

  // Final: General tip first → device tips → always-show extras
  return [GENERAL_TIP, ...deviceLinked, ...alwaysShow];
}

// ═══════════════════════════════════════════════════════════
// SPARK EXPLOSION
// ═══════════════════════════════════════════════════════════
function SparkExplosion({ x, y, savings, onDone }: { x: number; y: number; savings: number; onDone: () => void }) {
  const particles = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2;
    const distance = 18 + Math.random() * 35;
    return { tx: Math.cos(angle) * distance, ty: Math.sin(angle) * distance, delay: Math.random() * 0.12, size: 2 + Math.random() * 4 };
  }), []);

  useEffect(() => { const t = setTimeout(onDone, 800); return () => clearTimeout(t); }, [onDone]);

  return (
    <div className="fixed pointer-events-none z-[200]" style={{ left: x, top: y }}>
      <div className="spark-burst absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16" />
      {particles.map((p, i) => (
        <div key={i} className="spark-particle" style={{
          width: p.size, height: p.size, left: -p.size / 2, top: -p.size / 2,
          animationDelay: `${p.delay}s`, transform: `translate(${p.tx}px, ${p.ty}px)`,
        }} />
      ))}
      <div className="savings-pop-anim absolute -translate-x-1/2 text-emerald-300 font-extrabold text-base drop-shadow-[0_0_8px_rgba(52,211,153,0.7)]" style={{ top: -24 }}>
        +₹{savings}/day
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════
interface SmartSavingsEngineProps {
  monthlyBill: number;
  appliances: Appliance[];
  selectedCity: string;
}

export default function SmartSavingsEngine({ monthlyBill, appliances, selectedCity }: SmartSavingsEngineProps) {
  // Weather
  const weather = useMemo(() => getWeatherForCity(selectedCity), [selectedCity]);
  const weatherMultiplier = getWeatherMultiplier(weather.condition);
  const dailyBill = monthlyBill / 30;

  // Installation year state (persisted)
  const [yearsOwned, setYearsOwned] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('cleantech_panel_age');
      return saved ? Number(saved) : 3;
    } catch { return 3; }
  });

  useEffect(() => {
    localStorage.setItem('cleantech_panel_age', String(yearsOwned));
  }, [yearsOwned]);

  // System Health
  const systemHealth = calculateSystemHealth(yearsOwned, weatherMultiplier);

  // Build dynamic tips
  const tips = useMemo(() => buildTipsList(appliances), [appliances]);
  const deviceTipCount = tips.filter(t => t.deviceTag && !t.alwaysShow).length;

  // Completed tips state
  const [completedTips, setCompletedTips] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('cleantech_savings_v3');
      return saved ? new Set(JSON.parse(saved)) : new Set<string>();
    } catch { return new Set<string>(); }
  });
  const [sparkInfo, setSparkInfo] = useState<{ x: number; y: number; savings: number } | null>(null);
  const [virtualSavings, setVirtualSavings] = useState(() => {
    try { return Number(localStorage.getItem('cleantech_vsavings') || '0'); } catch { return 0; }
  });

  useEffect(() => { localStorage.setItem('cleantech_savings_v3', JSON.stringify([...completedTips])); }, [completedTips]);
  useEffect(() => { localStorage.setItem('cleantech_vsavings', String(virtualSavings)); }, [virtualSavings]);

  // Progress
  const progress = tips.length > 0 ? (completedTips.size / tips.length) * 100 : 0;
  const dailySaved = tips.filter(t => completedTips.has(t.id)).reduce((s, t) => s + t.savingsPerDay, 0);
  const goalTarget = tips.reduce((s, t) => s + t.savingsPerDay, 0);

  const handleApply = useCallback((tip: SavingsTip, event: React.MouseEvent) => {
    if (completedTips.has(tip.id)) {
      setCompletedTips(prev => { const n = new Set(prev); n.delete(tip.id); return n; });
      setVirtualSavings(prev => Math.max(0, prev - tip.savingsPerDay));
      return;
    }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    setSparkInfo({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, savings: tip.savingsPerDay });
    setCompletedTips(prev => new Set(prev).add(tip.id));
    setVirtualSavings(prev => prev + tip.savingsPerDay);
  }, [completedTips]);

  const clearSpark = useCallback(() => setSparkInfo(null), []);

  return (
    <div className="relative z-10">
      {/* Spark */}
      <AnimatePresence>
        {sparkInfo && <SparkExplosion x={sparkInfo.x} y={sparkInfo.y} savings={sparkInfo.savings} onDone={clearSpark} />}
      </AnimatePresence>

      {/* Section Header */}
      <div className="flex items-center gap-2 sm:gap-3 mb-4">
        <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-400/20 shadow-[0_0_15px_rgba(52,211,153,0.15)]">
          <TrendingDown className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.6)]" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base sm:text-lg lg:text-xl font-extrabold text-white drop-shadow-md flex items-center gap-2">
            Smart Savings Engine
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm font-medium">
            {deviceTipCount > 0
              ? `${deviceTipCount} personalized tip${deviceTipCount > 1 ? 's' : ''} based on your devices`
              : 'Add appliances in Calculator to unlock device-specific tips'}
          </p>
        </div>
      </div>

      {/* TASK 1 — System Health Gauge */}
      <div className="mb-4">
        <HealthGauge efficiency={systemHealth} weather={weather} yearsOwned={yearsOwned} onYearChange={setYearsOwned} />
      </div>

      {/* Daily Savings Goal Progress */}
      <div className="glass-card rounded-xl p-3 sm:p-4 mb-4 border border-emerald-500/15 savings-card-glow">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span className="text-white font-bold text-xs sm:text-sm">Daily Savings Goal</span>
          </div>
          <span className="text-emerald-300 font-extrabold text-sm sm:text-base drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]">
            ₹{dailySaved} / ₹{goalTarget}
          </span>
        </div>
        <div className="h-2.5 sm:h-3 bg-white/[0.05] rounded-full overflow-hidden border border-white/5 mb-2">
          <motion.div className="h-full rounded-full savings-progress-fill"
            style={{ background: 'linear-gradient(90deg, #10b981, #34d399, #6ee7b7)' }}
            initial={{ width: '0%' }} animate={{ width: `${progress}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }} />
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">{completedTips.size} of {tips.length} tips applied</span>
          <span className="text-emerald-300 font-bold">
            ~₹{dailySaved * 30}/month saved
            {dailyBill > 0 && <span className="text-slate-500 ml-1">({Math.round((dailySaved / dailyBill) * 100)}% of bill)</span>}
          </span>
        </div>
        {completedTips.size === tips.length && tips.length > 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="text-emerald-300 text-xs font-semibold mt-2 text-center flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> 🎉 All tips applied! Maximum savings unlocked!
          </motion.p>
        )}
      </div>

      {/* TASK 2 + 3 — Personalized Tips Feed */}
      <div className="space-y-3">
        {tips.map((tip, index) => {
          const isDone = completedTips.has(tip.id);
          const impactStyle = IMPACT_STYLES[tip.impact];
          const Icon = tip.icon;
          const isDeviceLinked = !!tip.deviceTag && !tip.alwaysShow;

          return (
            <motion.div key={tip.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * index, duration: 0.35 }}
              className={`glass-card rounded-xl border transition-all duration-300 savings-card-glow overflow-hidden ${
                isDone ? 'border-emerald-500/30 bg-emerald-500/[0.04]'
                  : isDeviceLinked ? 'border-cyan-500/25'
                  : 'border-emerald-500/10'
              }`}>
              <div className="p-3.5 sm:p-4">
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className={`flex-shrink-0 p-2 sm:p-2.5 rounded-xl transition-all duration-300 ${isDone ? 'opacity-40' : ''} ${tip.glowClass}`}>
                    <Icon className={`w-5 h-5 sm:w-6 sm:h-6 text-${tip.accentColor}-400`} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
                      <h3 className={`text-sm sm:text-base font-bold transition-colors duration-300 relative ${isDone ? 'text-slate-400' : 'text-white'}`}>
                        {tip.title}
                        {isDone && <span className="strike-anim absolute inset-0" />}
                      </h3>
                      <span className={`text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border flex-shrink-0 ${impactStyle.bg} ${impactStyle.text} ${impactStyle.border}`}>
                        {impactStyle.label}
                      </span>
                      {isDeviceLinked && (
                        <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 flex-shrink-0">
                          📱 Your Device
                        </span>
                      )}
                    </div>

                    <p className={`text-xs sm:text-sm leading-relaxed transition-colors duration-300 ${isDone ? 'text-slate-500' : 'text-slate-200'}`}>
                      {tip.content}
                    </p>

                    <div className={`flex items-start gap-1.5 mt-1.5 transition-colors ${isDone ? 'text-slate-600' : 'text-slate-400'}`}>
                      <Clock className="w-3 h-3 flex-shrink-0 mt-0.5" />
                      <p className="text-[10px] sm:text-xs italic">{tip.logic}</p>
                    </div>

                    {/* Potential Savings Badge */}
                    <div className={`mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
                      isDone ? 'bg-emerald-500/10 border-emerald-400/25' : 'bg-white/[0.03] border-emerald-500/15'
                    }`}>
                      <span className="text-[10px] sm:text-xs text-slate-400">Potential Savings:</span>
                      <span className={`text-xs sm:text-sm font-extrabold ${isDone ? 'text-emerald-400' : 'text-emerald-300'} drop-shadow-[0_0_4px_rgba(52,211,153,0.4)]`}>
                        ₹{tip.savingsPerDay}/day
                      </span>
                    </div>
                  </div>

                  {/* Mark as Applied Button */}
                  <button onClick={(e) => handleApply(tip, e)}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-semibold text-[10px] sm:text-xs transition-all duration-300 btn-press ${
                      isDone
                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.25)]'
                        : 'bg-white/[0.04] border border-cyan-500/20 text-white hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:shadow-[0_0_20px_rgba(52,211,153,0.2)] hover:text-emerald-300'
                    }`}
                    title={isDone ? 'Undo' : 'Mark as Applied'}>
                    {isDone ? (
                      <><CheckCircle2 className="w-4 h-4 check-pop" /> Applied</>
                    ) : (
                      <><Zap className="w-3.5 h-3.5" /> Apply</>
                    )}
                  </button>
                </div>
              </div>

              {isDone && <div className="h-[2px] bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" />}
            </motion.div>
          );
        })}
      </div>

      {/* Empty state */}
      {appliances.length === 0 && (
        <div className="glass-card rounded-xl p-6 text-center mt-4 border border-cyan-500/10">
          <Plug className="w-10 h-10 text-slate-500 mx-auto mb-2" />
          <p className="text-slate-300 font-medium text-sm">Add appliances in the Calculator</p>
          <p className="text-slate-400 text-xs mt-1">Device-specific tips will appear here automatically</p>
        </div>
      )}
    </div>
  );
}
