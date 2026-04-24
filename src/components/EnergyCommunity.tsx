import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, MapPin, Sun, Star, Shield, CheckCircle2, Search, Filter, Home, Zap, Radio, Globe2, ArrowRightLeft, Navigation, Building2 } from 'lucide-react';
import { RoofListing } from '../types';
import { getRoofListings } from '../services/weather';

interface EnergyCommunityProps {
  selectedCity: string;
}

// Geofencing filter modes
type ProximityFilter = 'all' | 'nearby' | 'same-sector' | 'same-transformer';

// Simple visual map component
function NeighborhoodMap({ listings, userSector, activeTrade }: {
  listings: RoofListing[];
  userSector: string;
  activeTrade: string | null;
}) {
  const directListings = listings.filter(l => l.tradeType === 'direct').slice(0, 8);
  
  return (
    <div className="glass-card rounded-xl p-4 sm:p-5 relative overflow-hidden" style={{ minHeight: 220 }}>
      <div className="flex items-center gap-2 mb-3">
        <div className="icon-glow-cyan p-1 rounded-full"><Globe2 className="w-4 h-4 text-cyan-400" /></div>
        <h3 className="text-sm sm:text-base font-bold text-white">Neighborhood Energy Map</h3>
        <span className="text-[10px] text-slate-400 ml-auto">~2km radius</span>
      </div>
      
      {/* Map Grid */}
      <div className="relative bg-gradient-to-br from-slate-900/80 to-black/60 rounded-xl border border-white/5 p-3 sm:p-4" style={{ minHeight: 160 }}>
        {/* Grid lines */}
        <div className="absolute inset-0 opacity-[0.06]" style={{
          backgroundImage: 'linear-gradient(rgba(34,211,238,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />

        {/* User's home - center */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <Home className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="text-[9px] text-cyan-300 font-bold bg-black/60 px-1.5 py-0.5 rounded">{userSector}</span>
            </div>
          </div>
        </div>
        
        {/* Prosumer dots */}
        {directListings.map((listing, i) => {
          const angle = (i / directListings.length) * Math.PI * 2 - Math.PI / 2;
          const radius = 28 + (listing.distanceKm / 2) * 35; // scale distance to visual radius
          const x = 50 + Math.cos(angle) * radius;
          const y = 50 + Math.sin(angle) * radius;
          const isActive = activeTrade === listing.id;

          return (
            <div key={listing.id} className="absolute z-10" style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%,-50%)' }}>
              {/* Pulse ring */}
              <div className="absolute inset-0 w-7 h-7 -m-1 rounded-full bg-green-400/20 map-pulse-ring" />
              {/* Dot */}
              <motion.div
                animate={isActive ? { scale: [1, 1.3, 1] } : {}}
                transition={{ repeat: Infinity, duration: 1 }}
                className={`w-5 h-5 rounded-full flex items-center justify-center map-pin-animate border ${
                  listing.tradeType === 'direct'
                    ? 'bg-green-500/30 border-green-400 shadow-[0_0_12px_rgba(74,222,128,0.5)]'
                    : 'bg-amber-500/30 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                }`}
                style={{ animationDelay: `${i * 0.2}s` }}
              >
                <span className="text-[8px] font-bold text-white">{listing.hostName.charAt(0)}</span>
              </motion.div>
              
              {/* Power flow line when trading */}
              {isActive && (
                <div className="power-flow-track absolute h-[2px] bg-gradient-to-r from-green-500/20 to-cyan-500/20"
                  style={{
                    width: `${radius * 1.5}%`,
                    top: '50%',
                    right: x > 50 ? 'auto' : '100%',
                    left: x > 50 ? '100%' : 'auto',
                    transformOrigin: x > 50 ? 'left' : 'right',
                    transform: `translateY(-50%) rotate(${Math.atan2(50 - y, 50 - x) * 180 / Math.PI}deg)`,
                  }}>
                  <div className="power-dot" />
                  <div className="power-dot" />
                  <div className="power-dot" />
                </div>
              )}
            </div>
          );
        })}

        {/* Legend */}
        <div className="absolute bottom-1 right-2 flex items-center gap-3 z-30">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_4px_rgba(74,222,128,0.6)]" />
            <span className="text-[8px] text-slate-400">Direct</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_4px_rgba(34,211,238,0.6)]" />
            <span className="text-[8px] text-slate-400">You</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Power Flow Animation overlay
function PowerFlowOverlay({ hostName, onDone }: { hostName: string; onDone: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onDone}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="glass-card rounded-2xl p-6 sm:p-8 max-w-sm w-full mx-4 text-center border border-cyan-400/30 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Power Flow Visual */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6">
          {/* Neighbor */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full bg-green-500/20 border-2 border-green-400 flex items-center justify-center shadow-[0_0_20px_rgba(74,222,128,0.4)]">
              <Building2 className="w-6 h-6 text-green-400" />
            </div>
            <span className="text-xs text-green-300 font-semibold">{hostName}</span>
          </div>

          {/* Flow animation */}
          <div className="power-flow-track w-16 sm:w-24 h-[3px] bg-gradient-to-r from-green-500/30 via-cyan-500/20 to-cyan-500/30 rounded-full relative">
            <div className="power-dot" />
            <div className="power-dot" />
            <div className="power-dot" />
          </div>

          {/* User */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-14 h-14 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.4)]">
              <Home className="w-6 h-6 text-cyan-300" />
            </div>
            <span className="text-xs text-cyan-300 font-semibold">Your Home</span>
          </div>
        </div>

        <h3 className="text-white font-bold text-lg mb-1">⚡ Power Flow Initiated</h3>
        <p className="text-slate-300 text-sm mb-4">Establishing P2P energy trade contract...</p>

        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 2, ease: 'easeInOut' }}
            className="h-full bg-gradient-to-r from-green-500 to-cyan-400 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.5)]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

// Distance badge component
function DistanceBadge({ listing }: { listing: RoofListing }) {
  const isSameTransformer = listing.distanceKm <= 0.3;
  const isVeryClose = listing.distanceKm <= 0.5;

  if (isSameTransformer) {
    return (
      <div className="flex items-center gap-1 px-2 py-0.5 bg-green-500/15 border border-green-400/30 rounded-full">
        <Building2 className="w-2.5 h-2.5 text-green-400" />
        <span className="text-[9px] sm:text-[10px] text-green-300 font-bold">Same Transformer</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${
      isVeryClose
        ? 'bg-cyan-500/15 border border-cyan-400/30'
        : listing.tradeType === 'direct'
          ? 'bg-cyan-500/10 border border-cyan-400/20'
          : 'bg-amber-500/10 border border-amber-400/20'
    }`}>
      <Navigation className={`w-2.5 h-2.5 ${listing.tradeType === 'direct' ? 'text-cyan-400' : 'text-amber-400'}`} />
      <span className={`text-[9px] sm:text-[10px] font-bold ${listing.tradeType === 'direct' ? 'text-cyan-300' : 'text-amber-300'}`}>
        {listing.distanceKm < 1 ? `${(listing.distanceKm * 1000).toFixed(0)}m away` : `${listing.distanceKm.toFixed(1)}km away`}
      </span>
    </div>
  );
}

// Trade type badge
function TradeTypeBadge({ tradeType }: { tradeType: 'direct' | 'virtual' }) {
  if (tradeType === 'direct') {
    return (
      <div className="flex items-center gap-1 px-2 py-0.5 bg-green-500/15 border border-green-400/25 rounded-full">
        <Zap className="w-2.5 h-2.5 text-green-400" />
        <span className="text-[9px] sm:text-[10px] text-green-300 font-bold">Direct Trade</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 px-2 py-0.5 bg-amber-500/15 border border-amber-400/25 rounded-full">
      <ArrowRightLeft className="w-2.5 h-2.5 text-amber-400" />
      <span className="text-[9px] sm:text-[10px] text-amber-300 font-bold">Virtual Investment</span>
    </div>
  );
}

// Main Component
export default function EnergyCommunity({ selectedCity }: EnergyCommunityProps) {
  const [cityFilter, setCityFilter] = useState(selectedCity || 'all');
  const [proximityFilter, setProximityFilter] = useState<ProximityFilter>('all');
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set());
  const [activeTrade, setActiveTrade] = useState<string | null>(null);
  const [powerFlowHost, setPowerFlowHost] = useState<string | null>(null);

  const allListings = useMemo(() => getRoofListings(cityFilter), [cityFilter]);

  // Apply geofencing filter
  const listings = useMemo(() => {
    switch (proximityFilter) {
      case 'nearby': return allListings.filter(l => l.distanceKm <= 2);
      case 'same-sector': return allListings.filter(l => l.tradeType === 'direct');
      case 'same-transformer': return allListings.filter(l => l.distanceKm <= 0.3);
      default: return allListings;
    }
  }, [allListings, proximityFilter]);

  const directCount = allListings.filter(l => l.tradeType === 'direct').length;
  const virtualCount = allListings.filter(l => l.tradeType === 'virtual').length;
  const userSector = allListings[0]?.sector || 'Your Sector';

  const handleRequest = (listing: RoofListing) => {
    setActiveTrade(listing.id);
    setPowerFlowHost(listing.hostName);
  };

  const handlePowerFlowDone = () => {
    if (activeTrade) {
      setRequestedIds(prev => new Set(prev).add(activeTrade));
    }
    setActiveTrade(null);
    setPowerFlowHost(null);
  };

  const cities = ['all', 'Gurugram', 'Jaipur', 'Delhi', 'Bengaluru', 'Mumbai'];

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in relative z-10">
      {/* Power Flow Overlay */}
      <AnimatePresence>
        {powerFlowHost && (
          <PowerFlowOverlay hostName={powerFlowHost} onDone={handlePowerFlowDone} />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white drop-shadow-md flex items-center gap-2">
            <Users className="text-cyan-400 w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0" />
            Energy Community
          </h1>
          <p className="text-slate-400 mt-1 font-medium text-sm sm:text-base">P2P Roof-Sharing with Location Intelligence</p>
        </div>
        <div className="flex items-center gap-3 text-xs flex-wrap">
          <span className="flex items-center gap-1 text-green-300"><Radio className="w-3 h-3" />Direct: {directCount}</span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-amber-300"><ArrowRightLeft className="w-3 h-3" />Virtual: {virtualCount}</span>
        </div>
      </div>

      {/* City + Proximity Filters */}
      <div className="glass-card rounded-xl p-3 sm:p-4 space-y-3">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <div className="flex gap-1.5 sm:gap-2 overflow-x-auto scrollbar-hide pb-1">
            {cities.map(c => (
              <button key={c} onClick={() => setCityFilter(c)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 btn-press ${
                  cityFilter === c ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30' : 'bg-white/[0.03] text-slate-400 hover:text-white border border-transparent hover:border-white/10'
                }`}>{c === 'all' ? 'All Cities' : c}</button>
            ))}
          </div>
        </div>

        {/* Geofencing proximity filter */}
        <div className="flex items-center gap-2">
          <Navigation className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
          <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
            {([
              { key: 'all', label: 'All Listings' },
              { key: 'nearby', label: '≤2km Radius' },
              { key: 'same-sector', label: 'Same Sector' },
              { key: 'same-transformer', label: 'Same Transformer' },
            ] as { key: ProximityFilter; label: string }[]).map(f => (
              <button key={f.key} onClick={() => setProximityFilter(f.key)}
                className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-medium whitespace-nowrap transition-all duration-200 btn-press ${
                  proximityFilter === f.key ? 'bg-green-500/20 text-green-300 border border-green-400/30' : 'bg-white/[0.03] text-slate-400 hover:text-white border border-transparent hover:border-white/10'
                }`}>{f.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Map + Stats row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <NeighborhoodMap listings={allListings} userSector={userSector} activeTrade={activeTrade} />
        </div>
        <div className="glass-card rounded-xl p-4 sm:p-5 flex flex-col justify-center gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2"><Radio className="w-4 h-4 text-green-400" />Trade Summary</h3>
          {[
            { label: 'Direct Trades Available', value: directCount, color: 'text-green-300' },
            { label: 'Virtual Investments', value: virtualCount, color: 'text-amber-300' },
            { label: 'Total Available kW', value: `${allListings.reduce((s, l) => s + l.estimatedYieldKw, 0).toFixed(1)}`, color: 'text-cyan-300' },
            { label: 'Avg. Price/sq.ft', value: `₹${Math.round(allListings.reduce((s, l) => s + l.pricePerSqFt, 0) / (allListings.length || 1))}`, color: 'text-white' },
          ].map((s, i) => (
            <div key={i} className="flex justify-between items-center text-sm">
              <span className="text-slate-400 text-xs">{s.label}</span>
              <span className={`font-bold ${s.color}`}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <AnimatePresence mode="popLayout">
          {listings.map((listing, index) => (
            <motion.div
              key={listing.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.04 }}
              className={`glass-card rounded-xl p-4 sm:p-5 card-hover relative overflow-hidden ${
                listing.tradeType === 'direct' ? 'border-green-500/10' : 'border-amber-500/10'
              }`}
            >
              {/* Top row: badges */}
              <div className="flex items-center gap-1.5 flex-wrap mb-3">
                <DistanceBadge listing={listing} />
                <TradeTypeBadge tradeType={listing.tradeType} />
                {listing.isVerified && (
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-cyan-500/15 border border-cyan-400/30 rounded-full">
                    <Shield className="w-2.5 h-2.5 text-cyan-400" />
                    <span className="text-cyan-300 text-[9px] font-bold">Verified</span>
                  </div>
                )}
              </div>

              {/* Host Info */}
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-10 h-10 rounded-full border flex items-center justify-center flex-shrink-0 ${
                  listing.tradeType === 'direct'
                    ? 'bg-gradient-to-br from-green-500/20 to-cyan-500/20 border-green-400/30'
                    : 'bg-gradient-to-br from-amber-500/20 to-orange-500/20 border-amber-400/30'
                }`}>
                  <span className="text-white font-bold text-sm">{listing.hostName.charAt(0)}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-white font-bold text-sm truncate">{listing.hostName}</p>
                  <p className="text-slate-400 text-xs flex items-center gap-1">
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{listing.location}, {listing.city}</span>
                  </p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="bg-white/[0.03] rounded-lg p-2 text-center border border-white/5">
                  <p className="text-white font-bold text-sm">{listing.availableSqFt}</p>
                  <p className="text-slate-400 text-[10px]">sq.ft</p>
                </div>
                <div className="bg-white/[0.03] rounded-lg p-2 text-center border border-white/5">
                  <p className="text-amber-300 font-bold text-sm drop-shadow-[0_0_4px_rgba(252,211,77,0.4)]">{listing.estimatedYieldKw} kW</p>
                  <p className="text-slate-400 text-[10px]">Est. Yield</p>
                </div>
                <div className="bg-white/[0.03] rounded-lg p-2 text-center border border-white/5">
                  <p className="text-white font-bold text-sm">₹{listing.pricePerSqFt}</p>
                  <p className="text-slate-400 text-[10px]">per sq.ft</p>
                </div>
              </div>

              {/* Meta */}
              <div className="flex items-center justify-between mb-3 text-xs">
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span className="text-amber-300 font-semibold">{listing.rating}</span>
                </div>
                <div className="flex items-center gap-1 text-slate-400">
                  <Sun className="w-3 h-3" />
                  <span>{listing.orientation}</span>
                </div>
              </div>

              {/* Action */}
              {requestedIds.has(listing.id) ? (
                <div className="flex items-center justify-center gap-2 py-2.5 bg-cyan-500/10 border border-cyan-400/30 rounded-xl text-cyan-300 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  {listing.tradeType === 'direct' ? 'Trade Active' : 'Investment Confirmed'}
                </div>
              ) : activeTrade === listing.id ? (
                <div className="flex items-center justify-center gap-2 py-2.5 bg-green-500/15 border border-green-400/30 rounded-xl">
                  <div className="w-4 h-4 border-2 border-green-400/30 border-t-green-400 rounded-full animate-spin" />
                  <span className="text-green-300 font-semibold text-sm">Initiating Power Flow...</span>
                </div>
              ) : (
                <button onClick={() => handleRequest(listing)}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm btn-press transition-all duration-300 ${
                    listing.tradeType === 'direct'
                      ? 'bg-gradient-to-r from-green-500/15 to-cyan-500/10 border border-green-400/25 hover:border-green-400/50 text-green-300 hover:shadow-[0_0_15px_rgba(74,222,128,0.15)]'
                      : 'bg-gradient-to-r from-amber-500/15 to-orange-500/10 border border-amber-400/25 hover:border-amber-400/50 text-amber-300 hover:shadow-[0_0_15px_rgba(251,191,36,0.15)]'
                  }`}>
                  {listing.tradeType === 'direct' ? (
                    <><Zap className="w-4 h-4" />Request Direct Trade</>
                  ) : (
                    <><ArrowRightLeft className="w-4 h-4" />Virtual Investment</>
                  )}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {listings.length === 0 && (
        <div className="glass-card rounded-xl p-8 text-center">
          <Search className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No listings match your filters</p>
          <p className="text-slate-400 text-sm mt-1">Try expanding the radius or selecting a different city</p>
        </div>
      )}
    </div>
  );
}
