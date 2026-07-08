import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  MapPin, Bookmark, Download, Navigation, 
  Trash2, Plus, Info, Check, CloudLightning, Loader2 
} from 'lucide-react';
import { dbService, PlaceRecord } from '../services/db';
import { useGemma } from '../context/GemmaContext';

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

// Preloaded Places for the Paris Scenario
const PARIS_PRELOADS = [
  { name: 'Charles de Gaulle Airport (CDG)', lat: 49.0097, lng: 2.5479, category: 'Transit', notes: 'Arrival point. Need to find RER B train to center.' },
  { name: 'Hotel de Ville (Accommodation)', lat: 48.8566, lng: 2.3522, category: 'Hotel', notes: 'My hotel in central Paris.' },
  { name: 'Eiffel Tower', lat: 48.8584, lng: 2.2945, category: 'Sightseeing', notes: 'Iconic tourist destination.' }
];

export const Maps: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { isOnline } = useGemma();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);

  // States
  const [savedPlaces, setSavedPlaces] = useState<PlaceRecord[]>([]);
  const [placeName, setPlaceName] = useState('');
  const [placeCategory, setPlaceCategory] = useState('Transit');
  const [placeNotes, setPlaceNotes] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number, lng: number }>({ lat: 48.8566, lng: 2.3522 }); // Paris Center default
  
  // Downloader State
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadTotal, setDownloadTotal] = useState(0);
  const [tileCount, setTileCount] = useState(0);

  // Directions
  const [directionsActive, setDirectionsActive] = useState(false);
  const [routePolyline, setRoutePolyline] = useState<L.Polyline | null>(null);

  // Load Saved places
  const loadPlaces = async () => {
    try {
      const places = await dbService.getPlaces();
      if (places.length === 0) {
        // Pre-fill with Paris Demo places on first load
        for (const p of PARIS_PRELOADS) {
          await dbService.savePlace({
            id: p.name.replace(/\s+/g, '-').toLowerCase(),
            name: p.name,
            lat: p.lat,
            lng: p.lng,
            category: p.category,
            notes: p.notes,
            isFavorite: true,
            timestamp: Date.now()
          });
        }
        const updated = await dbService.getPlaces();
        setSavedPlaces(updated);
      } else {
        setSavedPlaces(places);
      }
      const count = await dbService.getMapTileCount();
      setTileCount(count);
    } catch (e) {
      console.error(e);
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Read initial coords from search params if present
    const paramLat = searchParams.get('lat');
    const paramLng = searchParams.get('lng');
    const startLat = paramLat ? parseFloat(paramLat) : 48.8566;
    const startLng = paramLng ? parseFloat(paramLng) : 2.3522;
    setCurrentCoords({ lat: startLat, lng: startLng });

    // Initialize Leaflet map
    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: 13,
      zoomControl: true,
      attributionControl: false
    });

    mapRef.current = map;
    markersGroupRef.current = L.layerGroup().addTo(map);

    // CUSTOM OFFLINE TILE LAYER WRAPPER
    const OfflineTileLayer = L.TileLayer.extend({
      createTile: function(coords: any, done: any) {
        const tile = document.createElement('img');
        const z = coords.z;
        const x = coords.x;
        const y = coords.y;
        const tileKey = `${z}/${x}/${y}`;
        const url = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

        // Attempt to load from IndexedDB first
        dbService.getMapTile(tileKey).then((cachedBlob) => {
          if (cachedBlob) {
            // Found cached offline tile!
            const objectUrl = URL.createObjectURL(cachedBlob);
            tile.src = objectUrl;
            tile.onload = () => {
              URL.revokeObjectURL(objectUrl);
              done(null, tile);
            };
          } else {
            // Fetch online and cache it
            if (navigator.onLine) {
              fetch(url)
                .then(res => res.blob())
                .then(blob => {
                  // Save tile to database offline store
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
                  // Offline fallback placeholder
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

    // Map Click Listener to drop marker for saving places
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setCurrentCoords({ lat, lng });
      setShowAddForm(true);
    });

    loadPlaces();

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
      mapRef.current.setView([lat, lng], 14);
      setCurrentCoords({ lat, lng });
    }
  }, [searchParams]);

  // Refresh Markers on Map
  useEffect(() => {
    if (!mapRef.current || !markersGroupRef.current) return;
    
    // Clear old markers
    markersGroupRef.current.clearLayers();

    savedPlaces.forEach((place) => {
      const marker = L.marker([place.lat, place.lng], { icon: DefaultIcon })
        .bindPopup(`
          <div class="text-slate-900 p-1 font-sans">
            <h4 class="font-bold text-xs">${place.name}</h4>
            <span class="text-[9px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full">${place.category}</span>
            <p class="text-[10px] mt-1 text-slate-600">${place.notes}</p>
          </div>
        `);
      markersGroupRef.current?.addLayer(marker);
    });
  }, [savedPlaces]);

  // Handle Add Place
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
    loadPlaces();
  };

  // Handle Delete Place
  const handleDeletePlace = async (id: string) => {
    await dbService.deletePlace(id);
    loadPlaces();
  };

  // Fly to Saved Place
  const handleFlyTo = (place: PlaceRecord) => {
    if (mapRef.current) {
      mapRef.current.setView([place.lat, place.lng], 14);
      setCurrentCoords({ lat: place.lat, lng: place.lng });
    }
  };

  // Trigger Mock Route Directions
  const handleShowDirections = () => {
    if (!mapRef.current || savedPlaces.length < 2) return;
    
    // Clear old polyline
    if (routePolyline) {
      routePolyline.remove();
    }

    // Connect CDG Airport and Hotel de Ville (Demo route)
    const cdg = savedPlaces.find(p => p.name.includes('Charles de Gaulle'));
    const hotel = savedPlaces.find(p => p.name.includes('Hotel de Ville'));

    if (cdg && hotel) {
      const points: L.LatLngExpression[] = [
        [cdg.lat, cdg.lng],
        [48.9500, 2.4500], // waypoint 1
        [48.9000, 2.4000], // waypoint 2
        [hotel.lat, hotel.lng]
      ];

      const poly = L.polyline(points, { color: '#2563EB', weight: 4, dashArray: '5, 10' }).addTo(mapRef.current);
      setRoutePolyline(poly);
      mapRef.current.fitBounds(poly.getBounds());
      setDirectionsActive(true);
    }
  };

  const handleClearDirections = () => {
    if (routePolyline) {
      routePolyline.remove();
      setRoutePolyline(null);
    }
    setDirectionsActive(false);
  };

  // MAP VIEWPORT TILE DOWNLOAD MANAGER (Staff-level feature)
  const downloadViewportTiles = async () => {
    if (!mapRef.current || downloading) return;
    setDownloading(true);
    setDownloadProgress(0);

    const bounds = mapRef.current.getBounds();
    const minZoom = 11;
    const maxZoom = 13; // Restrict zoom levels for demonstration size limits

    // Calculate coordinate limits
    const tilesToDownload: { z: number, x: number, y: number }[] = [];

    // Helper functions for tile calculations
    const latLngToTile = (lat: number, lng: number, zoom: number) => {
      const radLat = lat * Math.PI / 180;
      const n = Math.pow(2, zoom);
      const xtile = Math.floor((lng + 180) / 360 * n);
      const ytile = Math.floor((1 - Math.log(Math.tan(radLat) + 1 / Math.cos(radLat)) / Math.PI) / 2 * n);
      return { x: xtile, y: ytile };
    };

    for (let z = minZoom; z <= maxZoom; z++) {
      const northWest = latLngToTile(bounds.getNorth(), bounds.getWest(), z);
      const southEast = latLngToTile(bounds.getSouth(), bounds.getEast(), z);

      const minX = Math.min(northWest.x, southEast.x);
      const maxX = Math.max(northWest.x, southEast.x);
      const minY = Math.min(northWest.y, southEast.y);
      const maxY = Math.max(northWest.y, southEast.y);

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          tilesToDownload.push({ z, x, y });
        }
      }
    }

    // Limit download count to prevent browser freezing
    const totalTiles = Math.min(tilesToDownload.length, 120);
    setDownloadTotal(totalTiles);
    
    // Download and Cache Sequentially
    let downloadedCount = 0;
    for (let i = 0; i < totalTiles; i++) {
      const { z, x, y } = tilesToDownload[i];
      const tileKey = `${z}/${x}/${y}`;
      const url = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

      try {
        // Only fetch if not already cached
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
      
      // Yield to prevent thread block
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    setDownloading(false);
    const updatedCount = await dbService.getMapTileCount();
    setTileCount(updatedCount);
  };

  const handleClearMapCache = async () => {
    if (window.confirm("Are you sure you want to clear the downloaded offline maps cache?")) {
      await dbService.clearMapTiles();
      const updatedCount = await dbService.getMapTileCount();
      setTileCount(updatedCount);
    }
  };

  return (
    <div className="space-y-4">
      {/* Map Header details */}
      <div className="rounded-2xl p-3.5 glass-panel flex flex-col xs:flex-row xs:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-bold text-slate-200 block">Offline Explorer Maps</span>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Offline cache: <span className="font-mono text-sky-400 font-bold">{tileCount} tiles saved</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={downloadViewportTiles}
            disabled={downloading}
            className="flex-1 py-1.5 px-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-bold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
          >
            {downloading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Save Viewport</span>
              </>
            )}
          </button>
          <button
            onClick={handleClearMapCache}
            className="py-1.5 px-2 bg-slate-900 border border-slate-800 hover:text-red-400 rounded-lg text-slate-500 cursor-pointer"
            title="Clear cache"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Map Downloader Progress meter */}
      {downloading && (
        <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-xl space-y-1.5">
          <div className="flex justify-between text-[10px] font-bold text-blue-400">
            <span>Downloading map tiles for offline use...</span>
            <span>{downloadProgress} / {downloadTotal} ({Math.round(downloadProgress / downloadTotal * 100)}%)</span>
          </div>
          <div className="h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${(downloadProgress / downloadTotal) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Interactive Map View */}
      <div className="relative rounded-3xl overflow-hidden border border-slate-850 h-[320px] bg-slate-950 glow-secondary">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Map Guidelines Info Button */}
        <div className="absolute bottom-3 left-3 z-20 p-2 bg-slate-900/90 border border-slate-800 rounded-lg text-[10px] text-slate-400 flex items-center gap-1 pointer-events-none">
          <Info className="w-3 h-3 text-sky-400" />
          <span>Tap anywhere on the map to add a bookmark.</span>
        </div>
      </div>

      {/* Add Place Popover Form */}
      {showAddForm && (
        <form onSubmit={handleAddPlace} className="rounded-2xl p-4 glass-panel border-blue-500/20 space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-slate-850">
            <span className="font-bold text-xs text-slate-200">Save Selected Coordinate</span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[10px] text-slate-500 hover:text-slate-300 font-bold"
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
                placeholder="e.g. My Hotel"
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
                <option value="Transit">Transit</option>
                <option value="Hotel">Hotel</option>
                <option value="Dining">Dining</option>
                <option value="Sightseeing">Sightseeing</option>
                <option value="Medical">Medical</option>
              </select>
            </div>
          </div>
          <div className="space-y-1 text-xs">
            <label className="text-[9px] text-slate-500 font-bold uppercase">Notes</label>
            <textarea
              value={placeNotes}
              onChange={(e) => setPlaceNotes(e.target.value)}
              placeholder="Directions, Wi-Fi password or emergency note..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none min-h-[50px] resize-none"
            ></textarea>
          </div>
          <button
            type="submit"
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Bookmark
          </button>
        </form>
      )}

      {/* Directions panel */}
      {directionsActive ? (
        <div className="p-3.5 bg-blue-600/10 border border-blue-500/20 rounded-2xl flex items-center justify-between text-xs text-blue-400">
          <div className="flex items-center gap-2">
            <Navigation className="w-4.5 h-4.5 animate-pulse" />
            <div>
              <span className="font-bold block">Offline Route Active</span>
              <p className="text-[10px] text-slate-400">Directions from CDG Airport to Hotel de Ville (Transit Route)</p>
            </div>
          </div>
          <button
            onClick={handleClearDirections}
            className="px-2.5 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-[10px] font-bold rounded-lg border border-blue-500/30 cursor-pointer"
          >
            Stop
          </button>
        </div>
      ) : (
        savedPlaces.length >= 2 && (
          <button
            onClick={handleShowDirections}
            className="w-full py-2 bg-slate-900 border border-slate-800 hover:bg-slate-850 hover:text-slate-200 text-slate-400 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Generate Offline Route Directions (CDG → Hotel)
          </button>
        )
      )}

      {/* Bookmarked Places List */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-slate-300 font-bold px-1 text-sm">
          <Bookmark className="w-4 h-4 text-sky-400" />
          <h3>Travel Notebook & Bookmarks</h3>
        </div>
        {savedPlaces.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6 glass-card rounded-2xl">No bookmarks added yet.</p>
        ) : (
          <div className="space-y-2">
            {savedPlaces.map((place) => (
              <div 
                key={place.id} 
                className="p-3 rounded-2xl glass-card flex justify-between items-start gap-4 text-xs"
              >
                <div className="space-y-1 cursor-pointer flex-1" onClick={() => handleFlyTo(place)}>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-400" />
                    <h4 className="font-bold text-slate-200">{place.name}</h4>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-[9px] bg-slate-900/60 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded-full font-bold">
                      {place.category}
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">
                      {place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                    </span>
                  </div>
                  {place.notes && (
                    <p className="text-[10px] text-slate-400 leading-relaxed bg-slate-900/20 border border-slate-900 p-2 rounded-xl mt-1.5 font-medium">
                      {place.notes}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleDeletePlace(place.id!)}
                  className="p-1.5 text-slate-600 hover:text-red-400 cursor-pointer"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default Maps;
