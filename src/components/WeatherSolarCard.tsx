import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Wind, Thermometer, RefreshCw, TrendingUp, Gauge, Sun, Zap, Clock } from 'lucide-react';
import { WeatherData } from '../types';
import { getWeatherForCity } from '../services/weather';

interface WeatherSolarCardProps {
  city: string;
  monthlyBill: number;
}

export default function WeatherSolarCard({ city, monthlyBill }: WeatherSolarCardProps) {
  const [weather, setWeather] = useState<WeatherData>(() => getWeatherForCity(city));
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setWeather(getWeatherForCity(city));
  }, [city]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setWeather(getWeatherForCity(city));
      setRefreshing(false);
    }, 400);
  };

  const peakEfficiency = useMemo(() => {
    const weatherFactors: Record<string, number> = {
      'Clear': 1.0, 'Partly Cloudy': 0.72, 'Cloudy': 0.38, 'Rainy': 0.15, 'Stormy': 0.05,
    };
    const wf = weatherFactors[weather.condition] || 0.5;
    const lf = Math.max(0.75, 1.0 - Math.abs(28.46 - 23.5) * 0.01);
    return Math.round(wf * lf * 100);
  }, [weather.condition]);

  const currentEfficiency = weather.solarEfficiency;
  const isNighttime = currentEfficiency === 0;
  const displayEfficiency = isNighttime ? peakEfficiency : currentEfficiency;
  const effLabel = isNighttime ? "Today's Peak Efficiency" : 'Live Solar Efficiency';

  const dailyBill = monthlyBill / 30;
  const dailySavings = Math.round(dailyBill * (peakEfficiency / 100) * 0.6 * 100) / 100;
  const monthlySavings = Math.round(dailySavings * 30);
  const annualSavings = monthlySavings * 12;

  const now = new Date();
  const hour = now.getHours();
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const isSolarHours = hour >= 6 && hour <= 18;

  const effColor = displayEfficiency >= 70 ? 'text-cyan-300' : displayEfficiency >= 40 ? 'text-amber-300' : 'text-red-400';
  const barColor = displayEfficiency >= 70 ? 'from-cyan-500 to-cyan-400' : displayEfficiency >= 40 ? 'from-amber-500 to-amber-400' : 'from-red-500 to-red-400';
  const barShadow = displayEfficiency >= 70 ? 'rgba(34,211,238,0.4)' : displayEfficiency >= 40 ? 'rgba(252,211,77,0.4)' : 'rgba(248,113,113,0.4)';
  const effBg = displayEfficiency >= 70 ? 'from-cyan-500/15 to-cyan-500/5' : displayEfficiency >= 40 ? 'from-amber-500/15 to-amber-500/5' : 'from-red-500/15 to-red-500/5';

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-xl overflow-hidden savings-card-glow"
    >
      <div className={`bg-gradient-to-r ${effBg} p-4 sm:p-5 border-b border-white/5`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl sm:text-4xl">{weather.icon}</span>
            <div>
              <h3 className="text-white font-bold text-base sm:text-lg">{effLabel}</h3>
              <p className="text-slate-300 text-xs sm:text-sm">{weather.city} • {weather.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-[10px] sm:text-xs font-medium flex items-center gap-1">
              <Clock className="w-3 h-3" />{timeStr}
            </span>
            <button onClick={handleRefresh} className={`p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all ${refreshing ? 'animate-spin' : ''}`}>
              <RefreshCw className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400 font-medium flex items-center gap-1">
                {isNighttime && <span className="text-amber-300">🌙</span>}
                {isNighttime ? 'Peak Solar (daytime)' : 'Current Solar Output'}
              </span>
              <span className={`${effColor} font-bold`}>{displayEfficiency}%</span>
            </div>
            <div className="h-2.5 bg-black/30 rounded-full overflow-hidden">
              <motion.div
                key={`${displayEfficiency}-${weather.condition}`}
                initial={{ width: 0 }}
                animate={{ width: `${displayEfficiency}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                style={{ boxShadow: `0 0 10px ${barShadow}` }}
              />
            </div>
            {isNighttime && (
              <p className="text-amber-300/70 text-[10px] mt-1 font-medium">
                ☀️ Solar generation resumes at sunrise (~6:00 AM)
              </p>
            )}
          </div>
        </div>

        {isSolarHours && currentEfficiency > 0 && currentEfficiency !== peakEfficiency && (
          <div className="flex items-center gap-3 mt-2 text-[10px] sm:text-xs">
            <span className="text-slate-400">Now: <span className="text-cyan-300 font-bold">{currentEfficiency}%</span></span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">Today's Peak: <span className="text-amber-300 font-bold">{peakEfficiency}%</span></span>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          {[
            { icon: Thermometer, label: 'Temp', value: `${weather.temperature}°C`, color: 'text-red-400' },
            { icon: Droplets, label: 'Humidity', value: `${weather.humidity}%`, color: 'text-blue-400' },
            { icon: Wind, label: 'Wind', value: `${weather.windSpeed} km/h`, color: 'text-slate-300' },
            { icon: Gauge, label: 'UV Index', value: `${weather.uvIndex}/10`, color: 'text-amber-300' },
          ].map((stat, i) => (
            <motion.div key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              className="bg-white/[0.03] border border-white/5 rounded-lg p-2.5 sm:p-3 text-center">
              <stat.icon className={`w-4 h-4 mx-auto mb-1 ${stat.color}`} />
              <p className="text-white font-bold text-sm">{stat.value}</p>
              <p className="text-slate-400 text-[10px] sm:text-xs">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-r from-cyan-500/10 to-amber-500/10 border border-cyan-400/15 rounded-xl p-4"
        >
          {monthlyBill > 0 ? (
            <div className="flex items-center gap-3">
              <div className="icon-glow-cyan p-2 rounded-lg flex-shrink-0">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-300 text-xs sm:text-sm">Solar Savings Potential (from your bill)</p>
                <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                  <p className="text-white font-extrabold text-lg sm:text-xl drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]">
                    ₹{dailySavings.toFixed(0)}<span className="text-sm text-slate-400 font-medium">/day</span>
                  </p>
                  <span className="text-slate-500 text-xs">•</span>
                  <p className="text-cyan-300 font-bold text-sm">₹{monthlySavings}<span className="text-slate-400 font-medium">/mo</span></p>
                  <span className="text-slate-500 text-xs">•</span>
                  <p className="text-amber-300 font-bold text-sm">₹{(annualSavings / 1000).toFixed(1)}K<span className="text-slate-400 font-medium">/yr</span></p>
                </div>
                <p className="text-slate-400 text-[10px] sm:text-xs mt-1">
                  Based on {displayEfficiency}% solar efficiency × your ₹{monthlyBill.toFixed(0)}/month bill
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="icon-glow-amber p-2 rounded-lg flex-shrink-0">
                <Zap className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm">Add appliances to see savings</p>
                <p className="text-slate-400 text-xs mt-0.5">
                  Go to <span className="text-cyan-300 font-medium">Calculator</span> tab and add your devices — savings will update here instantly.
                </p>
              </div>
            </div>
          )}
        </motion.div>

        <div className="flex items-center gap-2 text-[10px] sm:text-xs text-slate-400">
          <Sun className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
          <span>
            Solar window: <span className="text-white font-medium">6:00 AM – 6:30 PM</span> •
            Peak hours: <span className="text-cyan-300 font-medium">10 AM – 3 PM</span> •
            Best today: <span className="text-emerald-300 font-medium">{peakEfficiency}%</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}
