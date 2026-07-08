import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin, Download, Navigation, Trash2, Plus, Info, Loader2,
  Search, Route, ChevronDown, ChevronUp, AlertTriangle,
  Clock, Compass, GraduationCap, X, ChevronRight, ChevronLeft,
  Footprints, BookOpen, Sparkles
} from 'lucide-react';
import { dbService, PlaceRecord } from '../services/db';
import { useGemma } from '../context/GemmaContext';
import { CampusAIGuide } from '../components/CampusAIGuide';
import {
  CAMPUS_LOCATIONS, CAMPUS_ROUTES, GUIDED_TOUR_STOPS,
  CAMPUS_CENTER, CAMPUS_ZOOM, CATEGORY_COLORS,
  searchCampusLocations, findNearestLocation,
  type CampusLocation, type CampusRoute, type CampusCategory
} from '../data/campusData';

// Fix default marker icon issues in Vite
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});

// Build a custom colored circle marker
function createCampusMarker(loc: CampusLocation, isHighlighted = false): L.CircleMarker {
  const color = CATEGORY_COLORS[loc.category] || '#3B82F6';
  const radius = isHighlighted ? 14 : 8;

  return L.circleMarker([loc.lat, loc.lng], {
    radius,
    fillColor: color,
    color: isHighlighted ? '#FFFFFF' : color,
    weight: isHighlighted ? 3 : 2,
    opacity: 1,
    fillOpacity: isHighlighted ? 0.9 : 0.7,
  });
}

function buildPopupHtml(loc: CampusLocation): string {
  const color = CATEGORY_COLORS[loc.category] || '#3B82F6';
  return `
    <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 180px; padding: 4px;">
      <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px;">
        <span style="font-size: 18px;">${loc.icon}</span>
        <h4 style="font-weight: 800; font-size: 12px; color: #1E293B; margin: 0;">${loc.name}</h4>
      </div>
      <span style="display: inline-block; font-size: 9px; background: ${color}20; color: ${color}; padding: 2px 8px; border-radius: 20px; font-weight: 700; margin-bottom: 6px;">${loc.category}</span>
      <p style="font-size: 10px; color: #64748B; margin: 4px 0; line-height: 1.4;">${loc.description.substring(0, 120)}${loc.description.length > 120 ? '...' : ''}</p>
      <div style="font-size: 9px; color: #94A3B8; margin-top: 4px;">
        🕐 ${loc.openingHours}
      </div>
    </div>
  `;
}

export const Maps: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { isOnline } = useGemma();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);

  // States
  const [savedPlaces, setSavedPlaces] = useState<PlaceRecord[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [placeName, setPlaceName] = useState('');
  const [placeCategory, setPlaceCategory] = useState('Academic');
  const [placeNotes, setPlaceNotes] = useState('');
  const [currentCoords, setCurrentCoords] = useState<{ lat: number, lng: number }>({ lat: CAMPUS_CENTER[0], lng: CAMPUS_CENTER[1] });

  // Downloader State
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadTotal, setDownloadTotal] = useState(0);
  const [tileCount, setTileCount] = useState(0);

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CampusLocation[]>([]);
  const [showSearch, setShowSearch] = useState(false);

  // Routes
  const [activeRoute, setActiveRoute] = useState<CampusRoute | null>(null);
  const [showRoutes, setShowRoutes] = useState(false);

  // Guided Tour (New Student Mode)
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  // I Am Lost Mode
  const [lostMode, setLostMode] = useState(false);
  const [nearestLocation, setNearestLocation] = useState<CampusLocation | null>(null);

  // Location Cards
  const [showLocations, setShowLocations] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<CampusLocation | null>(null);

  // ---------------------------------------------------------------------------
  // Seed campus locations into IndexedDB
  // ---------------------------------------------------------------------------
  const seedCampusLocations = async () => {
    const existing = await dbService.getPlaces();
    const hasCampusData = existing.some(p => p.id === 'main-gate' || p.id === 'faculty-science');

    if (!hasCampusData) {
      // Clear old Paris data
      for (const place of existing) {
        if (place.id) await dbService.deletePlace(place.id);
      }

      // Seed campus locations
      for (const loc of CAMPUS_LOCATIONS) {
        await dbService.savePlace({
          id: loc.id,
          name: loc.name,
          lat: loc.lat,
          lng: loc.lng,
          category: loc.category,
          description: loc.description,
          openingHours: loc.openingHours,
          notes: loc.notes,
          icon: loc.icon,
          landmarks: loc.landmarks,
          isFavorite: true,
          timestamp: Date.now()
        });
      }
    }

    const places = await dbService.getPlaces();
    setSavedPlaces(places);
    const count = await dbService.getMapTileCount();
    setTileCount(count);
  };

  // ---------------------------------------------------------------------------
  // Initialize Map
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const paramLat = searchParams.get('lat');
    const paramLng = searchParams.get('lng');
    const startLat = paramLat ? parseFloat(paramLat) : CAMPUS_CENTER[0];
    const startLng = paramLng ? parseFloat(paramLng) : CAMPUS_CENTER[1];
    setCurrentCoords({ lat: startLat, lng: startLng });

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: paramLat ? 16 : CAMPUS_ZOOM,
      zoomControl: true,
      attributionControl: false
    });

    mapRef.current = map;
    markersGroupRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);

    // CUSTOM OFFLINE TILE LAYER
    const OfflineTileLayer = L.TileLayer.extend({
      createTile: function (coords: any, done: any) {
        const tile = document.createElement('img');
        const z = coords.z;
        const x = coords.x;
        const y = coords.y;
        const tileKey = `${z}/${x}/${y}`;
        const url = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

        dbService.getMapTile(tileKey).then((cachedBlob) => {
          if (cachedBlob) {
            const objectUrl = URL.createObjectURL(cachedBlob);
            tile.src = objectUrl;
            tile.onload = () => {
              URL.revokeObjectURL(objectUrl);
              done(null, tile);
            };
          } else {
            if (navigator.onLine) {
              fetch(url)
                .then(res => res.blob())
                .then(blob => {
                  dbService.saveMapTile(tileKey, blob).then(() => {
                    dbService.getMapTileCount().then(c => setTileCount(c));
                  });

                  const objectUrl = URL.createObjectURL(blob);
                  tile.src = objectUrl;
                  tile.onload = () => {
                    URL.revokeObjectURL(objectUrl);
                    done(null, tile);
                  };
                })
                .catch(err => {
                  tile.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="%230F172A"/><text x="50%" y="50%" fill="%23334155" font-family="sans-serif" font-size="12" text-anchor="middle" dominant-baseline="middle">Tile Offline</text></svg>';
                  done(err, tile);
                });
            } else {
              tile.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="%230F172A"/><text x="50%" y="50%" fill="%23334155" font-family="sans-serif" font-size="12" text-anchor="middle" dominant-baseline="middle">Offline Map Area</text></svg>';
              done(new Error("Offline"), tile);
            }
          }
        });

        return tile;
      }
    });

    const customTileLayer = new (OfflineTileLayer as any)();
    customTileLayer.addTo(map);

    // Map click to add custom bookmark
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setCurrentCoords({ lat, lng });
      setShowAddForm(true);
    });

    seedCampusLocations();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update map center from query parameters
  useEffect(() => {
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');
    if (latStr && lngStr && mapRef.current) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      mapRef.current.setView([lat, lng], 16);
      setCurrentCoords({ lat, lng });
    }
  }, [searchParams]);

  // ---------------------------------------------------------------------------
  // Refresh Campus Markers on Map
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!mapRef.current || !markersGroupRef.current) return;
    markersGroupRef.current.clearLayers();

    const locations = lostMode ? CAMPUS_LOCATIONS : CAMPUS_LOCATIONS;

    locations.forEach((loc) => {
      const marker = createCampusMarker(loc, lostMode);
      marker.bindPopup(buildPopupHtml(loc), {
        className: 'campus-popup',
        maxWidth: 260
      });

      // Add emoji label
      const labelIcon = L.divIcon({
        html: `<div class="campus-marker-label">${loc.icon}</div>`,
        className: 'campus-marker-icon',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const labelMarker = L.marker([loc.lat, loc.lng], { icon: labelIcon });
      labelMarker.bindPopup(buildPopupHtml(loc), {
        className: 'campus-popup',
        maxWidth: 260
      });

      markersGroupRef.current?.addLayer(marker);
      markersGroupRef.current?.addLayer(labelMarker);
    });
  }, [savedPlaces, lostMode]);

  // ---------------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (searchQuery.trim()) {
      const results = searchCampusLocations(searchQuery);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const handleSearchSelect = (loc: CampusLocation) => {
    if (mapRef.current) {
      mapRef.current.setView([loc.lat, loc.lng], 17);
    }
    setSelectedLocation(loc);
    setShowSearch(false);
    setSearchQuery('');
  };

  // ---------------------------------------------------------------------------
  // Fly to Location
  // ---------------------------------------------------------------------------
  const flyToLocation = (loc: CampusLocation) => {
    if (mapRef.current) {
      mapRef.current.setView([loc.lat, loc.lng], 17);
    }
    setSelectedLocation(loc);
  };

  // ---------------------------------------------------------------------------
  // Route Display
  // ---------------------------------------------------------------------------
  const showRoute = (route: CampusRoute) => {
    if (!mapRef.current || !routeLayerRef.current) return;

    routeLayerRef.current.clearLayers();
    setActiveRoute(route);

    const points: L.LatLngExpression[] = route.waypoints.map(wp => [wp[0], wp[1]]);

    // Animated route polyline
    const polyline = L.polyline(points, {
      color: '#3B82F6',
      weight: 4,
      dashArray: '8, 12',
      opacity: 0.9,
      lineCap: 'round',
      lineJoin: 'round'
    });

    routeLayerRef.current.addLayer(polyline);

    // Start marker
    const startIcon = L.divIcon({
      html: '<div class="route-endpoint route-start">A</div>',
      className: 'route-marker-icon',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const startMarker = L.marker(points[0], { icon: startIcon });
    routeLayerRef.current.addLayer(startMarker);

    // End marker
    const endIcon = L.divIcon({
      html: '<div class="route-endpoint route-end">B</div>',
      className: 'route-marker-icon',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    const endMarker = L.marker(points[points.length - 1], { icon: endIcon });
    routeLayerRef.current.addLayer(endMarker);

    mapRef.current.fitBounds(polyline.getBounds(), { padding: [40, 40] });
  };

  const clearRoute = () => {
    if (routeLayerRef.current) {
      routeLayerRef.current.clearLayers();
    }
    setActiveRoute(null);
  };

  // ---------------------------------------------------------------------------
  // New Student Guided Tour
  // ---------------------------------------------------------------------------
  const startGuidedTour = () => {
    setTourActive(true);
    setTourStep(0);
    const stop = GUIDED_TOUR_STOPS[0];
    const loc = CAMPUS_LOCATIONS.find(l => l.id === stop.locationId);
    if (loc && mapRef.current) {
      mapRef.current.setView([loc.lat, loc.lng], 17);
    }
  };

  const nextTourStop = () => {
    if (tourStep < GUIDED_TOUR_STOPS.length - 1) {
      const next = tourStep + 1;
      setTourStep(next);
      const stop = GUIDED_TOUR_STOPS[next];
      const loc = CAMPUS_LOCATIONS.find(l => l.id === stop.locationId);
      if (loc && mapRef.current) {
        mapRef.current.setView([loc.lat, loc.lng], 17);
      }
    } else {
      setTourActive(false);
      setTourStep(0);
    }
  };

  const prevTourStop = () => {
    if (tourStep > 0) {
      const prev = tourStep - 1;
      setTourStep(prev);
      const stop = GUIDED_TOUR_STOPS[prev];
      const loc = CAMPUS_LOCATIONS.find(l => l.id === stop.locationId);
      if (loc && mapRef.current) {
        mapRef.current.setView([loc.lat, loc.lng], 17);
      }
    }
  };

  // ---------------------------------------------------------------------------
  // I Am Lost Mode
  // ---------------------------------------------------------------------------
  const activateLostMode = () => {
    setLostMode(true);
    const center = mapRef.current?.getCenter();
    const nearest = findNearestLocation(
      center?.lat || CAMPUS_CENTER[0],
      center?.lng || CAMPUS_CENTER[1]
    );
    setNearestLocation(nearest);

    if (mapRef.current) {
      // Zoom out to show entire campus
      mapRef.current.setView(CAMPUS_CENTER, 15);
    }
  };

  const deactivateLostMode = () => {
    setLostMode(false);
    setNearestLocation(null);
  };

  // ---------------------------------------------------------------------------
  // Add Custom Place
  // ---------------------------------------------------------------------------
  const handleAddPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim()) return;

    const newPlace: PlaceRecord = {
      id: Date.now().toString(),
      name: placeName,
      lat: currentCoords.lat,
      lng: currentCoords.lng,
      category: placeCategory,
      notes: placeNotes,
      isFavorite: false,
      timestamp: Date.now()
    };

    await dbService.savePlace(newPlace);
    setPlaceName('');
    setPlaceNotes('');
    setShowAddForm(false);
    const places = await dbService.getPlaces();
    setSavedPlaces(places);
  };

  // ---------------------------------------------------------------------------
  // Tile Download Manager
  // ---------------------------------------------------------------------------
  const downloadCampusTiles = async () => {
    if (!mapRef.current || downloading) return;
    setDownloading(true);
    setDownloadProgress(0);

    // Download tiles around COOU Uli campus area
    const campusBounds = L.latLngBounds(
      [5.785, 6.825], // SW corner
      [5.800, 6.845]  // NE corner
    );

    const minZoom = 13;
    const maxZoom = 17;

    const tilesToDownload: { z: number, x: number, y: number }[] = [];

    const latLngToTile = (lat: number, lng: number, zoom: number) => {
      const radLat = lat * Math.PI / 180;
      const n = Math.pow(2, zoom);
      const xtile = Math.floor((lng + 180) / 360 * n);
      const ytile = Math.floor((1 - Math.log(Math.tan(radLat) + 1 / Math.cos(radLat)) / Math.PI) / 2 * n);
      return { x: xtile, y: ytile };
    };

    for (let z = minZoom; z <= maxZoom; z++) {
      const nw = latLngToTile(campusBounds.getNorth(), campusBounds.getWest(), z);
      const se = latLngToTile(campusBounds.getSouth(), campusBounds.getEast(), z);

      const minX = Math.min(nw.x, se.x);
      const maxX = Math.max(nw.x, se.x);
      const minY = Math.min(nw.y, se.y);
      const maxY = Math.max(nw.y, se.y);

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          tilesToDownload.push({ z, x, y });
        }
      }
    }

    const totalTiles = Math.min(tilesToDownload.length, 500);
    setDownloadTotal(totalTiles);

    let downloadedCount = 0;
    for (let i = 0; i < totalTiles; i++) {
      const { z, x, y } = tilesToDownload[i];
      const tileKey = `${z}/${x}/${y}`;
      const url = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

      try {
        const cached = await dbService.getMapTile(tileKey);
        if (!cached) {
          const res = await fetch(url);
          const blob = await res.blob();
          await dbService.saveMapTile(tileKey, blob);
        }
      } catch (err) {
        console.warn('Failed to cache tile: ', tileKey, err);
      }

      downloadedCount++;
      setDownloadProgress(downloadedCount);
      await new Promise(resolve => setTimeout(resolve, 40));
    }

    setDownloading(false);
    const updatedCount = await dbService.getMapTileCount();
    setTileCount(updatedCount);
  };

  const handleClearMapCache = async () => {
    if (window.confirm("Clear all downloaded offline map tiles?")) {
      await dbService.clearMapTiles();
      const updatedCount = await dbService.getMapTileCount();
      setTileCount(updatedCount);
    }
  };

  // Get current tour stop data
  const currentTourStop = tourActive ? GUIDED_TOUR_STOPS[tourStep] : null;
  const currentTourLocation = currentTourStop
    ? CAMPUS_LOCATIONS.find(l => l.id === currentTourStop.locationId)
    : null;

  return (
    <div className="space-y-4 pb-2">
      {/* ================================================================== */}
      {/* CAMPUS HEADER */}
      {/* ================================================================== */}
      <div className="rounded-2xl p-4 glass-panel glow-secondary space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <GraduationCap className="w-5 h-5 text-blue-400" />
              <span className="font-extrabold text-sm text-slate-200">COOU Uli Campus Navigator</span>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed max-w-[240px]">
              Navigate Chukwuemeka Odumegwu Ojukwu University completely offline
            </p>
          </div>
          <div className="text-right space-y-1">
            <span className="text-[10px] text-slate-500 block">Offline cache</span>
            <span className="font-mono text-sky-400 font-bold text-xs">{tileCount} tiles</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={downloadCampusTiles}
            disabled={downloading}
            className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {downloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Downloading...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download Campus Map</span>
              </>
            )}
          </button>
          <button
            onClick={handleClearMapCache}
            className="py-2 px-2.5 bg-slate-900 border border-slate-800 hover:text-red-400 rounded-xl text-slate-500 cursor-pointer"
            title="Clear cache"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Download Progress */}
      {downloading && (
        <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-xl space-y-1.5">
          <div className="flex justify-between text-[10px] font-bold text-blue-400">
            <span>Downloading campus map tiles...</span>
            <span>{downloadProgress} / {downloadTotal} ({Math.round(downloadProgress / downloadTotal * 100)}%)</span>
          </div>
          <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300 rounded-full"
              style={{ width: `${(downloadProgress / downloadTotal) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* DEMO STORY BANNER */}
      {/* ================================================================== */}
      {!tourActive && !lostMode && (
        <div className="rounded-2xl p-4 bg-gradient-to-r from-blue-950/40 to-emerald-950/30 border border-blue-500/15 space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl flex-shrink-0">
              <Sparkles className="w-5 h-5 text-blue-400" />
            </div>
            <div className="space-y-1">
              <h3 className="font-extrabold text-sm text-slate-200">First Day at COOU Uli</h3>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Two newly admitted students arrive at COOU Uli for the first time. Internet is poor.
                PocketWorld guides them from Onitsha to campus and helps them find everything — offline.
              </p>
            </div>
          </div>
          <button
            onClick={startGuidedTour}
            className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-500/20"
          >
            <Footprints className="w-4 h-4" />
            Guide Me Around Campus
          </button>
        </div>
      )}

      {/* ================================================================== */}
      {/* OFFLINE SEARCH BAR */}
      {/* ================================================================== */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setShowSearch(true); }}
              onFocus={() => setShowSearch(true)}
              placeholder="Search campus locations..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 placeholder:text-slate-600"
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setShowSearch(false); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Search Results Dropdown */}
        {showSearch && searchQuery.trim() && searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden z-20 shadow-2xl max-h-[200px] overflow-y-auto">
            {searchResults.map((loc) => (
              <button
                key={loc.id}
                onClick={() => handleSearchSelect(loc)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 hover:bg-slate-800 text-left cursor-pointer border-b border-slate-800/50 last:border-b-0"
              >
                <span className="text-base flex-shrink-0">{loc.icon}</span>
                <div>
                  <p className="text-xs font-bold text-slate-200">{loc.name}</p>
                  <p className="text-[10px] text-slate-500">{loc.category} • {loc.openingHours}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {showSearch && searchQuery.trim() && searchResults.length === 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-800 rounded-xl p-4 z-20 text-center">
            <p className="text-xs text-slate-500">No locations found for "{searchQuery}"</p>
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* MAP VIEW */}
      {/* ================================================================== */}
      <div className={`relative rounded-3xl overflow-hidden border h-[340px] bg-slate-950 ${lostMode ? 'border-red-500/50 glow-danger' : 'border-slate-800 glow-secondary'}`}>
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Map guide overlay */}
        <div className="absolute bottom-3 left-3 z-20 p-2 bg-slate-900/90 border border-slate-800 rounded-lg text-[10px] text-slate-400 flex items-center gap-1 pointer-events-none">
          <Info className="w-3 h-3 text-sky-400" />
          <span>Tap map to add bookmark</span>
        </div>

        {/* Category legend */}
        <div className="absolute top-3 right-3 z-20 p-2 bg-slate-900/90 border border-slate-800 rounded-lg space-y-1">
          {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
            <div key={cat} className="flex items-center gap-1.5 text-[8px] text-slate-400">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></span>
              <span>{cat}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ================================================================== */}
      {/* I AM LOST BUTTON / MODE */}
      {/* ================================================================== */}
      {!lostMode ? (
        <button
          onClick={activateLostMode}
          className="w-full py-3 bg-red-600/10 hover:bg-red-600/20 border-2 border-dashed border-red-500/30 hover:border-red-500/50 text-red-400 font-bold text-xs rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <AlertTriangle className="w-4 h-4 animate-pulse" />
          I Am Lost — Help Me Navigate
        </button>
      ) : (
        <div className="rounded-2xl p-4 bg-red-950/30 border border-red-500/30 glow-danger space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />
              <span className="font-extrabold text-sm text-red-400">LOST MODE ACTIVE</span>
            </div>
            <button
              onClick={deactivateLostMode}
              className="px-3 py-1 bg-red-500/20 border border-red-500/30 rounded-lg text-[10px] font-bold text-red-400 cursor-pointer"
            >
              Exit
            </button>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            All campus landmarks are highlighted on the map with enlarged markers. Here's your nearest location:
          </p>

          {nearestLocation && (
            <div className="p-3 bg-slate-900/60 border border-red-500/20 rounded-xl space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">{nearestLocation.icon}</span>
                <div>
                  <h4 className="font-bold text-xs text-slate-200">{nearestLocation.name}</h4>
                  <span className="text-[10px] text-red-400 font-bold">{nearestLocation.category}</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">{nearestLocation.description}</p>
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <span className="text-[9px] font-bold text-slate-500 uppercase">How to get there:</span>
                <ul className="space-y-1 text-[10px] text-slate-300">
                  <li className="flex gap-1.5">
                    <span className="text-red-400 font-bold">1.</span>
                    Look for landmarks: {nearestLocation.landmarks.join(', ')}
                  </li>
                  <li className="flex gap-1.5">
                    <span className="text-red-400 font-bold">2.</span>
                    Ask any student or security guard for "{nearestLocation.name}"
                  </li>
                  <li className="flex gap-1.5">
                    <span className="text-red-400 font-bold">3.</span>
                    Okada riders know every campus building — they can take you there
                  </li>
                </ul>
              </div>
              <button
                onClick={() => nearestLocation && flyToLocation(nearestLocation)}
                className="w-full py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Show on Map
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* ACTIVE ROUTE DISPLAY */}
      {/* ================================================================== */}
      {activeRoute && (
        <div className="rounded-2xl p-4 bg-blue-950/20 border border-blue-500/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-blue-400 campus-pulse" />
              <span className="font-bold text-xs text-blue-400">Route Active</span>
            </div>
            <button
              onClick={clearRoute}
              className="px-3 py-1 bg-blue-500/20 border border-blue-500/30 rounded-lg text-[10px] font-bold text-blue-400 cursor-pointer"
            >
              Stop
            </button>
          </div>

          <div>
            <h4 className="font-bold text-sm text-slate-200">{activeRoute.name}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5">{activeRoute.description}</p>
          </div>

          <div className="flex gap-3 text-[10px]">
            <span className="px-2 py-1 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 font-bold">
              📏 {activeRoute.distance}
            </span>
            <span className="px-2 py-1 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 font-bold">
              🕐 {activeRoute.duration}
            </span>
          </div>

          {/* Step-by-step directions */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Turn-by-turn Directions</span>
            <ul className="space-y-1.5">
              {activeRoute.directions.map((dir, idx) => (
                <li key={idx} className="flex gap-2 items-start text-[11px] text-slate-300">
                  <span className="w-5 h-5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-extrabold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{dir}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SAVED ROUTES */}
      {/* ================================================================== */}
      <div className="space-y-2">
        <button
          onClick={() => setShowRoutes(!showRoutes)}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl glass-card cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Route className="w-4 h-4 text-blue-400" />
            <span className="font-bold text-xs text-slate-200">Saved Routes</span>
            <span className="text-[10px] text-slate-500">({CAMPUS_ROUTES.length})</span>
          </div>
          {showRoutes ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </button>

        {showRoutes && (
          <div className="space-y-2">
            {CAMPUS_ROUTES.map((route) => (
              <button
                key={route.id}
                onClick={() => showRoute(route)}
                className={`w-full p-3.5 rounded-2xl glass-card text-left cursor-pointer transition-all ${activeRoute?.id === route.id ? 'border-blue-500/30 bg-blue-950/20' : 'hover:border-slate-700'}`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <h4 className="font-bold text-xs text-slate-200">{route.name}</h4>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-1 mb-2">{route.description}</p>
                <div className="flex gap-2 text-[9px]">
                  <span className="px-1.5 py-0.5 bg-slate-900/60 border border-slate-800 rounded text-slate-400 font-bold">
                    {route.distance}
                  </span>
                  <span className="px-1.5 py-0.5 bg-slate-900/60 border border-slate-800 rounded text-slate-400 font-bold">
                    {route.duration}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* CAMPUS LOCATIONS */}
      {/* ================================================================== */}
      <div className="space-y-2">
        <button
          onClick={() => setShowLocations(!showLocations)}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl glass-card cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-xs text-slate-200">Campus Locations</span>
            <span className="text-[10px] text-slate-500">({CAMPUS_LOCATIONS.length})</span>
          </div>
          {showLocations ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
        </button>

        {showLocations && (
          <div className="space-y-2">
            {CAMPUS_LOCATIONS.map((loc) => {
              const color = CATEGORY_COLORS[loc.category];
              return (
                <div
                  key={loc.id}
                  onClick={() => flyToLocation(loc)}
                  className="p-3.5 rounded-2xl glass-card cursor-pointer hover:border-slate-700 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl flex-shrink-0">{loc.icon}</span>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-xs text-slate-200">{loc.name}</h4>
                        <span
                          className="text-[8px] font-bold px-1.5 py-0.5 rounded-full"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          {loc.category}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed line-clamp-2">{loc.description}</p>
                      <div className="flex items-center gap-1.5 text-[9px] text-slate-500">
                        <Clock className="w-3 h-3" />
                        <span>{loc.openingHours}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* SELECTED LOCATION DETAIL CARD */}
      {/* ================================================================== */}
      {selectedLocation && (
        <div className="rounded-2xl p-4 glass-panel border-blue-500/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{selectedLocation.icon}</span>
              <div>
                <h4 className="font-bold text-sm text-slate-200">{selectedLocation.name}</h4>
                <span className="text-[10px] font-bold" style={{ color: CATEGORY_COLORS[selectedLocation.category] }}>
                  {selectedLocation.category}
                </span>
              </div>
            </div>
            <button
              onClick={() => setSelectedLocation(null)}
              className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">{selectedLocation.description}</p>

          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="p-2.5 bg-slate-900/40 border border-slate-800 rounded-xl">
              <span className="text-[8px] font-bold text-slate-500 uppercase block mb-0.5">Opening Hours</span>
              <span className="text-slate-300 font-medium">{selectedLocation.openingHours}</span>
            </div>
            <div className="p-2.5 bg-slate-900/40 border border-slate-800 rounded-xl">
              <span className="text-[8px] font-bold text-slate-500 uppercase block mb-0.5">Coordinates</span>
              <span className="text-slate-300 font-mono text-[9px]">{selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}</span>
            </div>
          </div>

          {selectedLocation.notes && (
            <div className="p-2.5 bg-blue-500/5 border border-blue-500/10 rounded-xl">
              <span className="text-[8px] font-bold text-blue-400 uppercase block mb-0.5">Tips</span>
              <p className="text-[10px] text-slate-300 leading-relaxed">{selectedLocation.notes}</p>
            </div>
          )}

          {selectedLocation.landmarks.length > 0 && (
            <div className="flex gap-1.5 flex-wrap">
              <span className="text-[8px] font-bold text-slate-500 uppercase w-full">Nearby Landmarks:</span>
              {selectedLocation.landmarks.map((lm, i) => (
                <span key={i} className="text-[9px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full text-slate-400 font-medium">
                  {lm}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* ADD PLACE FORM */}
      {/* ================================================================== */}
      {showAddForm && (
        <form onSubmit={handleAddPlace} className="rounded-2xl p-4 glass-panel border-blue-500/20 space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <span className="font-bold text-xs text-slate-200">Save Custom Location</span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[10px] text-slate-500 hover:text-slate-300 font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="text-[9px] text-slate-500 font-bold uppercase">Name</label>
              <input
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="e.g. My Lecture Room"
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-blue-500"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9px] text-slate-500 font-bold uppercase">Category</label>
              <select
                value={placeCategory}
                onChange={(e) => setPlaceCategory(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="Academic">Academic</option>
                <option value="Administration">Administration</option>
                <option value="Services">Services</option>
                <option value="Social">Social</option>
                <option value="Transit">Transit</option>
                <option value="Security">Security</option>
              </select>
            </div>
          </div>
          <div className="space-y-1 text-xs">
            <label className="text-[9px] text-slate-500 font-bold uppercase">Notes</label>
            <textarea
              value={placeNotes}
              onChange={(e) => setPlaceNotes(e.target.value)}
              placeholder="Any helpful notes about this location..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none min-h-[50px] resize-none"
            ></textarea>
          </div>
          <div className="text-[10px] text-slate-500 font-mono">
            📍 {currentCoords.lat.toFixed(4)}, {currentCoords.lng.toFixed(4)}
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Location
          </button>
        </form>
      )}

      {/* ================================================================== */}
      {/* GUIDED TOUR OVERLAY (New Student Mode) */}
      {/* ================================================================== */}
      {tourActive && currentTourStop && currentTourLocation && (
        <div className="fixed bottom-20 left-3 right-3 z-50 md:max-w-md md:mx-auto rounded-3xl p-5 border border-emerald-500/30 glass-panel glow-accent text-xs shadow-2xl space-y-3.5">
          {/* Header */}
          <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Footprints className="w-4 h-4 text-emerald-400 campus-pulse" />
              <span className="font-extrabold text-[11px] text-emerald-400 uppercase tracking-wider">Campus Tour</span>
            </div>
            <button
              onClick={() => setTourActive(false)}
              className="p-1 hover:bg-slate-900 rounded-lg text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="flex gap-3 items-start">
            <span className="text-3xl flex-shrink-0">{currentTourLocation.icon}</span>
            <div className="space-y-1.5">
              <h4 className="font-extrabold text-slate-200 text-sm">{currentTourStop.title}</h4>
              <p className="text-slate-400 text-[11px] leading-relaxed">{currentTourStop.narrative}</p>
              <div className="p-2 bg-emerald-500/5 border border-emerald-500/10 rounded-lg">
                <p className="text-[10px] text-emerald-400 font-bold">
                  💡 Tip: {currentTourStop.tip}
                </p>
              </div>
            </div>
          </div>

          {/* Progress & Nav */}
          <div className="flex justify-between items-center pt-2.5 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <span className="font-mono text-slate-500 font-bold text-[10px]">
                Stop {tourStep + 1} of {GUIDED_TOUR_STOPS.length}
              </span>
              {/* Progress dots */}
              <div className="flex gap-1">
                {GUIDED_TOUR_STOPS.map((_, i) => (
                  <span
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${i === tourStep ? 'bg-emerald-400 scale-125' : i < tourStep ? 'bg-emerald-400/40' : 'bg-slate-700'}`}
                  ></span>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={prevTourStop}
                disabled={tourStep === 0}
                className="py-1.5 px-3 bg-slate-900 border border-slate-800 disabled:opacity-30 rounded-xl text-slate-300 font-bold flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3 h-3" />
                Prev
              </button>
              <button
                onClick={nextTourStop}
                className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-white font-bold flex items-center gap-1 cursor-pointer shadow"
              >
                {tourStep === GUIDED_TOUR_STOPS.length - 1 ? 'Finish' : 'Next'}
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* AI TOUR GUIDE */}
      {/* ================================================================== */}
      <CampusAIGuide />
    </div>
  );
};

export default Maps;
