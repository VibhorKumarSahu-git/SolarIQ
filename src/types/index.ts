export interface Appliance {
  id: string;
  name: string;
  wattage: number;
  hoursPerDay: number;
  quantity: number;
}

export type TabType = 'Dashboard' | 'Calculator' | 'Solar Planner' | 'Environmental Impact' | 'Energy Community' | 'Smart Scheduler' | 'Agri-Solar';

export interface StatsData {
  totalConsumption: number;
  monthlyBill: number;
  solarCapacityNeeded: number;
  carbonSaved: number;
}

export interface WeatherData {
  condition: 'Clear' | 'Partly Cloudy' | 'Cloudy' | 'Rainy' | 'Stormy';
  temperature: number;
  humidity: number;
  solarEfficiency: number;
  icon: string;
  description: string;
  city: string;
  windSpeed: number;
  uvIndex: number;
}

export interface RoofListing {
  id: string;
  hostName: string;
  location: string;
  city: string;
  availableSqFt: number;
  estimatedYieldKw: number;
  pricePerSqFt: number;
  rating: number;
  isVerified: boolean;
  orientation: string;
  availableFrom: string;
  // Geo / Location Intelligence
  lat: number;
  lng: number;
  sector: string;
  transformerBlock: string;
  distanceKm: number; // computed relative to user
  tradeType: 'direct' | 'virtual'; // direct = same sector/2km, virtual = farther
}

export interface SmartScheduleSlot {
  startTime: string;
  endTime: string;
  solarIntensity: number;
  recommendation: string;
  savings: number;
  applianceSuggestion: string;
  priority: 'high' | 'medium' | 'low';
}

// Agri-Solar types
export interface AgriSolarInput {
  landSizeAcres: number;
  waterDepthFeet: number;
  cropType: string;
}

export interface AgriSolarResult {
  pumpHP: number;
  solarCapacityKw: number;
  totalCost: number;
  kusumSubsidy: number;
  farmerCost: number;
  panelsNeeded: number;
  dailyWaterOutput: number;
  dieselSavedLiters: number;
  agrivoltaicRevenue: number;
  agrivoltaicCrop: string;
  agrivoltaicYieldKg: number;
}
