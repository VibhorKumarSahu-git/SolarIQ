import { WeatherData, SmartScheduleSlot } from '../types';

// Simulated weather data based on city — in production, replace with OpenWeatherMap API
const CITY_WEATHER_PROFILES: Record<string, { baseTemp: number; clearChance: number; lat: number }> = {
  Gurugram: { baseTemp: 38, clearChance: 0.7, lat: 28.46 },
  Jaipur: { baseTemp: 40, clearChance: 0.85, lat: 26.91 },
  Delhi: { baseTemp: 37, clearChance: 0.65, lat: 28.59 },
  Bengaluru: { baseTemp: 28, clearChance: 0.55, lat: 12.97 },
  Mumbai: { baseTemp: 32, clearChance: 0.45, lat: 19.08 },
};

/**
 * Get simulated weather for a city.
 * Solar efficiency is now calculated from:
 *   1. Weather condition (clear/cloudy/rainy)
 *   2. Current hour of day (sunrise/sunset curve)
 *   3. City latitude (sun angle factor)
 * This produces realistic, time-varying efficiency values.
 */
export function getWeatherForCity(city: string): WeatherData {
  const profile = CITY_WEATHER_PROFILES[city] || CITY_WEATHER_PROFILES.Gurugram;
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();
  const hourFraction = hour + minute / 60;

  // Deterministic condition based on date + hour so it stays stable per hour
  const seed = (now.getDate() * 7 + Math.floor(hour / 3)) % 100;
  const roll = seed / 100;

  let condition: WeatherData['condition'];
  let weatherFactor: number; // 0-1 how much weather reduces efficiency

  if (roll < profile.clearChance * 0.55) {
    condition = 'Clear';
    weatherFactor = 1.0;
  } else if (roll < profile.clearChance * 0.85) {
    condition = 'Partly Cloudy';
    weatherFactor = 0.72;
  } else if (roll < profile.clearChance + 0.12) {
    condition = 'Cloudy';
    weatherFactor = 0.38;
  } else if (roll < profile.clearChance + 0.22) {
    condition = 'Rainy';
    weatherFactor = 0.15;
  } else {
    condition = 'Stormy';
    weatherFactor = 0.05;
  }

  // ─── Solar curve based on time of day ───
  // Models a bell curve peaking at solar noon (~12:30 PM in India)
  // Sunrise ~6:00, Sunset ~18:30 (varies by season, simplified)
  const sunrise = 6.0;
  const sunset = 18.5;
  let solarCurve = 0;

  if (hourFraction >= sunrise && hourFraction <= sunset) {
    const solarNoon = (sunrise + sunset) / 2; // ~12.25
    const halfDay = (sunset - sunrise) / 2;   // ~6.25
    const distFromNoon = Math.abs(hourFraction - solarNoon);
    // Cosine curve: 1 at noon, 0 at sunrise/sunset
    solarCurve = Math.max(0, Math.cos((distFromNoon / halfDay) * (Math.PI / 2)));
  }

  // ─── Compute final solar efficiency ───
  // Base peak efficiency for the city (closer to equator = better angle)
  const latFactor = Math.max(0.75, 1.0 - Math.abs(profile.lat - 23.5) * 0.01); // Tropic of Cancer sweet spot
  const rawEfficiency = solarCurve * weatherFactor * latFactor * 100;
  const efficiency = Math.round(Math.max(0, Math.min(100, rawEfficiency)));

  const icons: Record<string, string> = {
    'Clear': '☀️', 'Partly Cloudy': '⛅', 'Cloudy': '☁️', 'Rainy': '🌧️', 'Stormy': '⛈️',
  };

  const descriptions: Record<string, string> = {
    'Clear': 'Clear skies — peak solar generation',
    'Partly Cloudy': 'Intermittent clouds — good solar output',
    'Cloudy': 'Overcast — reduced solar generation',
    'Rainy': 'Rain — minimal solar output',
    'Stormy': 'Storm warning — no solar generation',
  };

  // Temperature varies with time of day
  const tempCurve = Math.sin((hourFraction - 6) * Math.PI / 16); // peaks around 2 PM
  const temperature = Math.round(profile.baseTemp - 8 + tempCurve * 14);

  // Humidity inversely related to temperature
  const baseHumidity = condition === 'Clear' ? 32 : condition === 'Partly Cloudy' ? 48 : condition === 'Cloudy' ? 62 : condition === 'Rainy' ? 88 : 92;
  const humidity = Math.round(baseHumidity + (1 - tempCurve) * 10);

  return {
    condition,
    temperature,
    humidity,
    solarEfficiency: efficiency,
    icon: icons[condition],
    description: descriptions[condition],
    city,
    windSpeed: Math.round(4 + roll * 18 + (condition === 'Stormy' ? 15 : 0)),
    uvIndex: Math.round(Math.max(0, solarCurve * (condition === 'Clear' ? 10 : condition === 'Partly Cloudy' ? 7 : 3))),
  };
}

export function calculateTodaysSavings(monthlyBill: number, weather: WeatherData): number {
  const dailyBill = monthlyBill / 30;
  return Math.round(dailyBill * (weather.solarEfficiency / 100) * 100) / 100;
}

// Smart Schedule Slots based on weather
export function generateSmartSchedule(weather: WeatherData, monthlyBill: number): SmartScheduleSlot[] {
  const hourlyRate = monthlyBill / 30 / 24;
  const slots: SmartScheduleSlot[] = [];

  // Peak solar hours depend on current efficiency
  const peakStart = 10;
  const peakEnd = 16;
  const bestStart = 11;
  const bestEnd = 14;

  slots.push({
    startTime: '06:00',
    endTime: `${peakStart}:00`,
    solarIntensity: Math.round(weather.solarEfficiency * 0.35),
    recommendation: 'Early solar. Light appliances only — charge phones, run router.',
    savings: Math.round(hourlyRate * 4 * 0.35 * (weather.solarEfficiency / 100) * 100) / 100,
    applianceSuggestion: 'Phone Charger, Router, LED Lights',
    priority: 'low',
  });

  slots.push({
    startTime: `${bestStart}:00`,
    endTime: `${bestEnd}:00`,
    solarIntensity: weather.solarEfficiency,
    recommendation: `Peak solar window! Run your heaviest loads now. Efficiency: ${weather.solarEfficiency}%.`,
    savings: Math.round(hourlyRate * 3 * (weather.solarEfficiency / 100) * 100) / 100,
    applianceSuggestion: 'Washing Machine, Iron, Water Heater, EV Charger',
    priority: 'high',
  });

  slots.push({
    startTime: `${peakStart}:00`,
    endTime: `${bestStart}:00`,
    solarIntensity: Math.round(weather.solarEfficiency * 0.78),
    recommendation: 'Good solar. Ideal for moderate loads.',
    savings: Math.round(hourlyRate * (bestStart - peakStart) * 0.78 * (weather.solarEfficiency / 100) * 100) / 100,
    applianceSuggestion: 'Dishwasher, Vacuum Cleaner',
    priority: 'medium',
  });

  slots.push({
    startTime: `${bestEnd}:00`,
    endTime: `${peakEnd + 1}:00`,
    solarIntensity: Math.round(weather.solarEfficiency * 0.65),
    recommendation: 'Declining solar. Light appliances only.',
    savings: Math.round(hourlyRate * (peakEnd + 1 - bestEnd) * 0.65 * (weather.solarEfficiency / 100) * 100) / 100,
    applianceSuggestion: 'Laptop, Phone Charging, Fans',
    priority: 'low',
  });

  slots.push({
    startTime: '19:00',
    endTime: '23:00',
    solarIntensity: 0,
    recommendation: 'No solar. Use grid power or battery storage. Defer heavy loads.',
    savings: 0,
    applianceSuggestion: 'Defer Washing Machine, Iron to tomorrow',
    priority: 'low',
  });

  return slots;
}

// ─── Geo-enhanced Roof Listings ───

const USER_HOME: Record<string, { lat: number; lng: number; sector: string; transformer: string }> = {
  Gurugram: { lat: 28.4595, lng: 77.0266, sector: 'Sector 56', transformer: 'TB-GGN-56A' },
  Jaipur: { lat: 26.9124, lng: 75.7873, sector: 'C-Scheme', transformer: 'TB-JPR-CS1' },
  Delhi: { lat: 28.5921, lng: 77.0460, sector: 'Dwarka Sec-7', transformer: 'TB-DLI-DW7' },
  Bengaluru: { lat: 12.9352, lng: 77.6245, sector: 'Koramangala', transformer: 'TB-BLR-KR4' },
  Mumbai: { lat: 19.1136, lng: 72.8697, sector: 'Andheri West', transformer: 'TB-MUM-AW2' },
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getRoofListings(city: string, userSector?: string): import('../types').RoofListing[] {
  const home = USER_HOME[city] || USER_HOME.Gurugram;
  const effSector = userSector || home.sector;

  const rawListings = [
    { id: 'rf1',  hostName: 'Rajesh M.',  location: 'Sector 56',      city: 'Gurugram',   availableSqFt: 500, estimatedYieldKw: 5.0, pricePerSqFt: 45, rating: 4.8, isVerified: true,  orientation: 'South-facing', availableFrom: '2026-02-01', lat: 28.4601, lng: 77.0278, sector: 'Sector 56', transformerBlock: 'TB-GGN-56A' },
    { id: 'rf2',  hostName: 'Priya S.',   location: 'Sector 56',      city: 'Gurugram',   availableSqFt: 350, estimatedYieldKw: 3.5, pricePerSqFt: 40, rating: 4.5, isVerified: true,  orientation: 'South-West',   availableFrom: '2026-01-15', lat: 28.4588, lng: 77.0255, sector: 'Sector 56', transformerBlock: 'TB-GGN-56A' },
    { id: 'rf3',  hostName: 'Amit K.',    location: 'C-Scheme',       city: 'Jaipur',     availableSqFt: 800, estimatedYieldKw: 8.0, pricePerSqFt: 35, rating: 4.9, isVerified: true,  orientation: 'South-facing', availableFrom: '2026-03-01', lat: 26.9130, lng: 75.7880, sector: 'C-Scheme',  transformerBlock: 'TB-JPR-CS1' },
    { id: 'rf4',  hostName: 'Sunita D.',  location: 'Malviya Nagar',  city: 'Jaipur',     availableSqFt: 450, estimatedYieldKw: 4.5, pricePerSqFt: 38, rating: 4.3, isVerified: false, orientation: 'East-facing',  availableFrom: '2026-02-15', lat: 26.8656, lng: 75.8127, sector: 'Malviya Nagar', transformerBlock: 'TB-JPR-MN3' },
    { id: 'rf5',  hostName: 'Vikram R.',  location: 'Dwarka Sec-7',   city: 'Delhi',      availableSqFt: 600, estimatedYieldKw: 6.0, pricePerSqFt: 50, rating: 4.7, isVerified: true,  orientation: 'South-facing', availableFrom: '2026-01-20', lat: 28.5930, lng: 77.0475, sector: 'Dwarka Sec-7', transformerBlock: 'TB-DLI-DW7' },
    { id: 'rf6',  hostName: 'Neha P.',    location: 'Koramangala',    city: 'Bengaluru',  availableSqFt: 400, estimatedYieldKw: 3.8, pricePerSqFt: 42, rating: 4.6, isVerified: true,  orientation: 'South-East',   availableFrom: '2026-04-01', lat: 12.9355, lng: 77.6250, sector: 'Koramangala', transformerBlock: 'TB-BLR-KR4' },
    { id: 'rf7',  hostName: 'Arjun T.',   location: 'HSR Layout',     city: 'Bengaluru',  availableSqFt: 700, estimatedYieldKw: 6.5, pricePerSqFt: 44, rating: 4.4, isVerified: false, orientation: 'South-facing', availableFrom: '2026-03-15', lat: 12.9116, lng: 77.6474, sector: 'HSR Layout', transformerBlock: 'TB-BLR-HS2' },
    { id: 'rf8',  hostName: 'Meera J.',   location: 'Andheri West',   city: 'Mumbai',     availableSqFt: 300, estimatedYieldKw: 2.8, pricePerSqFt: 55, rating: 4.2, isVerified: true,  orientation: 'West-facing',  availableFrom: '2026-05-01', lat: 19.1140, lng: 72.8700, sector: 'Andheri West', transformerBlock: 'TB-MUM-AW2' },
    { id: 'rf9',  hostName: 'Karan B.',   location: 'Bandra',         city: 'Mumbai',     availableSqFt: 550, estimatedYieldKw: 5.2, pricePerSqFt: 60, rating: 4.8, isVerified: true,  orientation: 'South-facing', availableFrom: '2026-02-28', lat: 19.0596, lng: 72.8295, sector: 'Bandra', transformerBlock: 'TB-MUM-BD1' },
    { id: 'rf10', hostName: 'Deepa N.',   location: 'Sector 14',      city: 'Gurugram',   availableSqFt: 420, estimatedYieldKw: 4.2, pricePerSqFt: 43, rating: 4.1, isVerified: false, orientation: 'South-West',   availableFrom: '2026-06-01', lat: 28.4721, lng: 77.0380, sector: 'Sector 14', transformerBlock: 'TB-GGN-14B' },
    { id: 'rf11', hostName: 'Suresh V.',  location: 'Sector 57',      city: 'Gurugram',   availableSqFt: 480, estimatedYieldKw: 4.8, pricePerSqFt: 46, rating: 4.6, isVerified: true,  orientation: 'South-facing', availableFrom: '2026-01-10', lat: 28.4570, lng: 77.0300, sector: 'Sector 57', transformerBlock: 'TB-GGN-56A' },
    { id: 'rf12', hostName: 'Kavita R.',  location: 'Sector 56',      city: 'Gurugram',   availableSqFt: 310, estimatedYieldKw: 3.1, pricePerSqFt: 41, rating: 4.7, isVerified: true,  orientation: 'South-East',   availableFrom: '2026-03-20', lat: 28.4598, lng: 77.0260, sector: 'Sector 56', transformerBlock: 'TB-GGN-56A' },
  ];

  const cityFiltered = city === 'all' ? rawListings : rawListings.filter(l => l.city === city);

  return cityFiltered.map(l => {
    const dist = Math.round(haversineKm(home.lat, home.lng, l.lat, l.lng) * 100) / 100;
    const sameSector = l.sector === effSector;
    const sameTransformer = l.transformerBlock === home.transformer;
    const isNearby = dist <= 2 || sameSector;
    return {
      ...l,
      distanceKm: sameTransformer ? Math.min(dist, 0.3) : dist,
      tradeType: (isNearby ? 'direct' : 'virtual') as 'direct' | 'virtual',
    };
  }).sort((a, b) => a.distanceKm - b.distanceKm);
}
