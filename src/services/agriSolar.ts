import { AgriSolarInput, AgriSolarResult, WeatherData } from '../types';

/**
 * KUSUM Yojana 2026 Constants
 * Component-A: Decentralized Solar Power Plants (up to 2 MW)
 * Component-B: Standalone Solar Pumps (up to 7.5 HP)
 * Component-C: Solarization of Grid-Connected Agriculture Pumps
 * Subsidy: 60% (30% Central + 30% State)
 */
const KUSUM_SUBSIDY_RATE = 0.60;
const SOLAR_PUMP_COST_PER_KW = 55000; // ₹ per kW for agricultural solar systems
const DIESEL_PRICE_PER_LITER = 95; // ₹ per liter (2026 estimate)
const DIESEL_PER_HP_HOUR = 0.35; // liters of diesel per HP per hour of pump operation

// Crop water requirements (liters per acre per day during peak season)
const CROP_WATER_NEEDS: Record<string, { water: number; label: string; season: string }> = {
  wheat: { water: 4500, label: 'Wheat', season: 'Rabi (Oct-Mar)' },
  rice: { water: 12000, label: 'Rice (Paddy)', season: 'Kharif (Jun-Oct)' },
  sugarcane: { water: 8000, label: 'Sugarcane', season: 'Year-round' },
  cotton: { water: 5500, label: 'Cotton', season: 'Kharif (Jun-Oct)' },
  mustard: { water: 3000, label: 'Mustard', season: 'Rabi (Oct-Mar)' },
  maize: { water: 5000, label: 'Maize', season: 'Kharif/Rabi' },
  vegetables: { water: 6000, label: 'Vegetables (Mixed)', season: 'Year-round' },
  pulses: { water: 3500, label: 'Pulses (Dal)', season: 'Rabi/Kharif' },
  soybean: { water: 4000, label: 'Soybean', season: 'Kharif (Jun-Oct)' },
  groundnut: { water: 4500, label: 'Groundnut', season: 'Kharif/Rabi' },
};

// Shade-tolerant crops for agrivoltaic farming
const AGRIVOLTAIC_CROPS: Record<string, { name: string; yieldPerAcre: number; pricePerKg: number }> = {
  wheat: { name: 'Spinach (shade-tolerant)', yieldPerAcre: 800, pricePerKg: 30 },
  rice: { name: 'Turmeric (shade-loving)', yieldPerAcre: 600, pricePerKg: 80 },
  sugarcane: { name: 'Ginger (partial shade)', yieldPerAcre: 700, pricePerKg: 60 },
  cotton: { name: 'Lettuce (shade-tolerant)', yieldPerAcre: 500, pricePerKg: 50 },
  mustard: { name: 'Mushrooms (shade-grown)', yieldPerAcre: 300, pricePerKg: 150 },
  maize: { name: 'Herbs (Basil/Mint)', yieldPerAcre: 400, pricePerKg: 100 },
  vegetables: { name: 'Coriander (partial shade)', yieldPerAcre: 450, pricePerKg: 60 },
  pulses: { name: 'Fenugreek (shade-tolerant)', yieldPerAcre: 350, pricePerKg: 70 },
  soybean: { name: 'Leafy Greens', yieldPerAcre: 600, pricePerKg: 40 },
  groundnut: { name: 'Radish (fast-grow shade)', yieldPerAcre: 500, pricePerKg: 25 },
};

export function getCropOptions() {
  return Object.entries(CROP_WATER_NEEDS).map(([key, val]) => ({
    value: key,
    label: val.label,
    season: val.season,
  }));
}

/**
 * Calculate Solar Pump requirements
 * 
 * HP Calculation:
 *   Total water needed = Land (acres) × Crop water (L/acre/day)
 *   Flow rate (LPM) = Total water / (Pump hours per day × 60)
 *   Head = Water depth + friction losses (15%)
 *   HP = (Flow rate × Head) / (4500 × pump efficiency)
 * 
 * Solar kW = HP × 0.746 / solar panel efficiency (0.80)
 */
export function calculateAgriSolar(input: AgriSolarInput): AgriSolarResult {
  const crop = CROP_WATER_NEEDS[input.cropType] || CROP_WATER_NEEDS.wheat;
  const agriCrop = AGRIVOLTAIC_CROPS[input.cropType] || AGRIVOLTAIC_CROPS.wheat;
  
  // Water calculations
  const totalWaterPerDay = input.landSizeAcres * crop.water; // liters/day
  const pumpHoursPerDay = 6; // average solar pump operation hours
  const flowRateLPM = totalWaterPerDay / (pumpHoursPerDay * 60);
  
  // Head calculation (depth + 15% friction losses + 5m delivery head)
  const totalHead = input.waterDepthFeet * 0.3048 + (input.waterDepthFeet * 0.3048 * 0.15) + 5;
  
  // HP = (Q × H) / (4500 × η), where Q=LPM, H=meters, η=0.65 (pump efficiency)
  const pumpEfficiency = 0.65;
  let pumpHP = (flowRateLPM * totalHead) / (4500 * pumpEfficiency);
  pumpHP = Math.max(1, Math.ceil(pumpHP * 2) / 2); // Round up to nearest 0.5 HP
  
  // Solar capacity: HP × 0.746 kW/HP / 0.80 system efficiency
  let solarKW = (pumpHP * 0.746) / 0.80;
  solarKW = Math.ceil(solarKW * 10) / 10; // Round up to 0.1 kW
  
  // Cost calculations
  const totalCost = solarKW * SOLAR_PUMP_COST_PER_KW;
  const kusumSubsidy = totalCost * KUSUM_SUBSIDY_RATE;
  const farmerCost = totalCost - kusumSubsidy;
  
  // Panels needed (400W panels)
  const panelsNeeded = Math.ceil((solarKW * 1000) / 400);
  
  // Diesel savings (annual)
  // A diesel pump of same HP running same hours would consume:
  const dieselPerDay = pumpHP * DIESEL_PER_HP_HOUR * pumpHoursPerDay;
  const dieselPerYear = dieselPerDay * 250; // ~250 pump operation days/year
  
  // Agrivoltaic calculations
  // ~40% of solar panel area can be used for shade crops
  const panelAreaSqM = panelsNeeded * 2; // ~2 sq.m per panel
  const usableAgriAreaAcres = (panelAreaSqM * 0.4) / 4047; // convert sq.m to acres
  const agrivoltaicYield = usableAgriAreaAcres * agriCrop.yieldPerAcre;
  const agrivoltaicRevenue = agrivoltaicYield * agriCrop.pricePerKg;
  
  return {
    pumpHP,
    solarCapacityKw: solarKW,
    totalCost,
    kusumSubsidy,
    farmerCost,
    panelsNeeded,
    dailyWaterOutput: totalWaterPerDay,
    dieselSavedLiters: Math.round(dieselPerYear),
    agrivoltaicRevenue: Math.round(agrivoltaicRevenue),
    agrivoltaicCrop: agriCrop.name,
    agrivoltaicYieldKg: Math.round(agrivoltaicYield),
  };
}

/**
 * Generate farmer's daily advice based on weather
 */
export function getFarmerAdvice(weather: WeatherData, cropType: string, pumpHP: number): {
  title: string;
  advice: string;
  pumpHours: number;
  icon: string;
} {
  const crop = CROP_WATER_NEEDS[cropType] || CROP_WATER_NEEDS.wheat;
  const eff = weather.solarEfficiency / 100;
  
  // Adjust pump hours based on solar efficiency
  const basePumpHours = 6;
  const adjustedHours = Math.round(basePumpHours * Math.max(eff, 0.2) * 10) / 10;
  
  if (weather.condition === 'Clear') {
    return {
      title: 'Excellent Solar Day',
      advice: `Forecast: ${weather.condition}. Solar pump efficiency: ${weather.solarEfficiency}%. Run pump for ${adjustedHours} hours today for optimal ${crop.label} irrigation. Peak window: 10 AM – 4 PM.`,
      pumpHours: adjustedHours,
      icon: '☀️',
    };
  } else if (weather.condition === 'Partly Cloudy') {
    return {
      title: 'Good Solar Conditions',
      advice: `Forecast: Partly Cloudy. Solar pump efficiency: ${weather.solarEfficiency}%. Irrigation suggestion: Run pump for ${adjustedHours} hours today to meet ${crop.label} water requirements before cloud cover increases.`,
      pumpHours: adjustedHours,
      icon: '⛅',
    };
  } else if (weather.condition === 'Cloudy') {
    return {
      title: 'Reduced Solar Output',
      advice: `Forecast: Cloudy. Pump efficiency reduced to ${weather.solarEfficiency}%. Run pump during brief sunny breaks (est. ${adjustedHours} hrs). Consider supplemental irrigation if ${crop.label} is in critical growth stage.`,
      pumpHours: adjustedHours,
      icon: '☁️',
    };
  } else {
    return {
      title: 'Rain Expected — Natural Irrigation',
      advice: `Forecast: ${weather.condition}. Rainfall will provide natural irrigation for ${crop.label}. Solar pump may run only ${adjustedHours} hrs. Save diesel equivalent: ₹${Math.round(pumpHP * DIESEL_PER_HP_HOUR * (basePumpHours - adjustedHours) * DIESEL_PRICE_PER_LITER)} today.`,
      pumpHours: adjustedHours,
      icon: weather.condition === 'Rainy' ? '🌧️' : '⛈️',
    };
  }
}

export function getDieselSavingsFromCarbon(carbonSavedKg: number): number {
  // 1 liter diesel ≈ 2.68 kg CO2
  return Math.round(carbonSavedKg / 2.68);
}
