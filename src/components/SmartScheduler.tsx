import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Brain, Clock, Zap, Sun, TrendingUp, Calendar, Lightbulb } from 'lucide-react';
import { WeatherData } from '../types';
import { getWeatherForCity, generateSmartSchedule } from '../services/weather';

interface SmartSchedulerProps {
  city: string;
  monthlyBill: number;
}

export default function SmartScheduler({ city, monthlyBill }: SmartSchedulerProps) {
  const [weather, setWeather] = useState<WeatherData>(() => getWeatherForCity(city));
  const [selectedSlot, setSelectedSlot] = useState<number>(0);

  useEffect(() => {
    setWeather(getWeatherForCity(city));
  }, [city]);

  const schedule = useMemo(() => {
    return generateSmartSchedule(weather, monthlyBill);
  }, [weather, monthlyBill]);

  const totalSavings = schedule.reduce((s, slot) => s + slot.savings, 0);

  const priorityColors = {
    high: { bg: 'bg-cyan-500/15', border: 'border-cyan-400/30', text: 'text-cyan-300', glow: 'shadow-[0_0_15px_rgba(34,211,238,0.15)]', dot: 'bg-cyan-400' },
    medium: { bg: 'bg-amber-500/15', border: 'border-amber-400/30', text: 'text-amber-300', glow: 'shadow-[0_0_15px_rgba(252,211,77,0.15)]', dot: 'bg-amber-400' },
    low: { bg: 'bg-slate-500/15', border: 'border-slate-400/20', text: 'text-slate-300', glow: '', dot: 'bg-slate-400' },
  };

  // Appliance icons could be mapped here for richer UI
  // Currently using generic Zap icon for all suggestions

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in relative z-10">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white drop-shadow-md flex items-center gap-2">
          <Brain className="text-cyan-400 w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0 drop-shadow-[0_0_6px_rgba(34,211,238,0.5)]" />
          Smart Scheduler
        </h1>
        <p className="text-slate-400 mt-1 font-medium text-sm sm:text-base">AI-optimized energy plan based on {city}'s weather</p>
      </div>

      {/* Weather Context Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card bg-gradient-to-r from-cyan-500/10 to-amber-500/10 border border-cyan-400/15 rounded-xl p-4 sm:p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl sm:text-4xl">{weather.icon}</span>
            <div>
              <p className="text-white font-bold text-sm sm:text-base">Tomorrow's Forecast: {weather.condition}</p>
              <p className="text-slate-300 text-xs sm:text-sm">{weather.temperature}°C • {weather.solarEfficiency}% solar efficiency</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-cyan-500/15 border border-cyan-400/25 rounded-lg">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <span className="text-cyan-300 font-bold text-sm">Save up to ₹{totalSavings.toFixed(0)}/day</span>
          </div>
        </div>
      </motion.div>

      {/* Schedule Timeline */}
      <div className="glass-card rounded-xl p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="w-5 h-5 text-cyan-400" />
          <h2 className="text-base sm:text-lg font-bold text-white">Daily Energy Plan</h2>
        </div>

        <div className="space-y-3">
          {schedule.map((slot, index) => {
            const colors = priorityColors[slot.priority];
            const isSelected = selectedSlot === index;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => setSelectedSlot(index)}
                className={`relative rounded-xl border cursor-pointer transition-all duration-300 overflow-hidden ${
                  isSelected ? `${colors.bg} ${colors.border} ${colors.glow}` : 'bg-white/[0.02] border-white/5 hover:border-white/15'
                }`}
              >
                {/* Timeline dot and line */}
                <div className="absolute left-4 top-0 bottom-0 flex flex-col items-center">
                  <div className={`w-3 h-3 rounded-full mt-5 ${colors.dot} ${isSelected ? 'ring-4 ring-white/10' : ''}`} />
                  {index < schedule.length - 1 && <div className="w-0.5 flex-1 bg-white/10 mt-1" />}
                </div>

                <div className="pl-10 pr-4 py-4">
                  {/* Time & Priority */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Clock className={`w-4 h-4 ${colors.text}`} />
                      <span className="text-white font-bold text-sm sm:text-base">{slot.startTime} – {slot.endTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold uppercase ${colors.bg} ${colors.text} border ${colors.border}`}>
                        {slot.priority}
                      </div>
                      {slot.savings > 0 && (
                        <span className="text-cyan-300 font-bold text-sm drop-shadow-[0_0_4px_rgba(34,211,238,0.4)]">+₹{slot.savings.toFixed(0)}</span>
                      )}
                    </div>
                  </div>

                  {/* Recommendation */}
                  <p className="text-slate-200 text-sm mb-2">{slot.recommendation}</p>

                  {/* Appliance Suggestions */}
                  {isSelected && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-3 pt-3 border-t border-white/5"
                    >
                      <p className="text-slate-400 text-xs font-semibold mb-2">SUGGESTED APPLIANCES</p>
                      <div className="flex flex-wrap gap-1.5">
                        {slot.applianceSuggestion.split(', ').map(app => (
                          <span key={app} className="flex items-center gap-1 px-2.5 py-1 bg-white/[0.05] border border-white/10 rounded-lg text-xs text-slate-200">
                            <Zap className="w-3 h-3 text-cyan-400" />
                            {app}
                          </span>
                        ))}
                      </div>
                      {slot.solarIntensity > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <Sun className="w-4 h-4 text-amber-300" />
                          <div className="flex-1 h-1.5 bg-black/30 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full" style={{ width: `${slot.solarIntensity}%` }} />
                          </div>
                          <span className="text-amber-300 text-xs font-bold">{slot.solarIntensity}%</span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Smart Insight */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-card bg-gradient-to-r from-amber-500/10 to-cyan-500/10 border border-amber-400/15 rounded-xl p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="p-2 icon-glow-amber rounded-lg flex-shrink-0">
            <Lightbulb className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <p className="text-amber-200 font-bold text-sm sm:text-base">Smart Insight</p>
            <p className="text-slate-200 text-xs sm:text-sm mt-1">
              Tomorrow's forecast is <span className="text-amber-300 font-semibold">{weather.condition}</span>.
              {weather.solarEfficiency >= 70 
                ? ` Best window: ${schedule[0]?.startTime || '11:00'} – ${schedule[0]?.endTime || '13:00'}. Moving laundry to this window saves you an extra ₹${schedule[0]?.savings.toFixed(0) || '22'}.`
                : ` Solar output will be reduced. Consider deferring heavy appliance use or running them during the ${schedule[0]?.startTime || '12:00'} – ${schedule[0]?.endTime || '14:00'} window for maximum savings.`
              }
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
