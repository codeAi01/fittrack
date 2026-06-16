import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Search, DollarSign, Heart, Sparkles, Filter, Navigation } from 'lucide-react';

// Leaflet assets imports are bypassed using our beautiful custom inline L.divIcon loaders

interface MenuItem {
  id: number;
  venue_id: number;
  name: string;
  price: number;
  calories: number;
  is_healthy: boolean;
  category: string;
}

interface Venue {
  id: number;
  name: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  category: string;
  healthy_count: number;
  unhealthy_count: number;
  menu_items: MenuItem[];
}

interface MapExplorerProps {
  userLat: number;
  userLng: number;
  setUserCoords: (lat: number, lng: number) => void;
}

// Center map view helper component
const ChangeView: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

export const MapExplorer: React.FC<MapExplorerProps> = ({ userLat, userLng, setUserCoords }) => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);
  
  // Search & Filter State
  const [budget, setBudget] = useState<number>(25);
  const [healthPreference, setHealthPreference] = useState<'healthy' | 'unhealthy' | 'both'>('both');
  const [neighborhood, setNeighborhood] = useState<string>('All');
  const [nlpQuery, setNlpQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Simulated locations/neighborhood coordinates
  const neighborhoods = [
    { name: 'All', lat: 37.7749, lng: -122.4194 },
    { name: 'Downtown', lat: 37.7879, lng: -122.4074 },
    { name: 'Midtown', lat: 37.7749, lng: -122.4194 },
    { name: 'Westside', lat: 37.7699, lng: -122.4468 },
    { name: 'Eastside', lat: 37.7895, lng: -122.3942 },
  ];

  const handleNeighborhoodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setNeighborhood(value);
    const found = neighborhoods.find(n => n.name === value);
    if (found && value !== 'All') {
      setUserCoords(found.lat, found.lng);
    }
  };

  const fetchPlaces = async (isNlp: boolean = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let url = `/api/places/search?latitude=${userLat}&longitude=${userLng}&healthiness=${healthPreference}&budget=${budget}`;
      if (neighborhood !== 'All') {
        url += `&neighborhood=${neighborhood}`;
      }

      let response;
      if (isNlp && nlpQuery.trim()) {
        response = await fetch('/api/places/query', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: nlpQuery,
            latitude: userLat,
            longitude: userLng,
          }),
        });
      } else {
        response = await fetch(url);
      }

      if (response.ok) {
        const data = await response.json();
        setVenues(data);
        if (data.length > 0) {
          // If our current selected venue is not in the new results, reset selection
          const stillExists = data.find((v: Venue) => v.id === selectedVenue?.id);
          if (!stillExists) {
            setSelectedVenue(data[0]);
          } else {
            setSelectedVenue(stillExists);
          }
        } else {
          setSelectedVenue(null);
        }
      } else {
        setErrorMsg('Failed to load place suggestions.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while searching places.');
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch when coordinate or filter state updates
  useEffect(() => {
    fetchPlaces(false);
  }, [userLat, userLng, budget, healthPreference, neighborhood]);

  // Leaflet Icons creation
  const userIcon = L.divIcon({
    className: 'custom-pin custom-pin-user',
    html: `<div style="width: 14px; height: 14px; border-radius: 50%; background: #4f46e5; border: 2.5px solid #ffffff; box-shadow: 0 0 8px rgba(79, 70, 229, 0.8);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });

  const getVenueIcon = (venue: Venue) => {
    const menu = venue.menu_items;
    const hasHealthy = menu.some(item => item.is_healthy);
    const hasUnhealthy = menu.some(item => !item.is_healthy);
    
    let color = '#f59e0b'; // Gold
    let emoji = '🥗';
    let pinClass = 'custom-pin-both';
    
    if (hasHealthy && !hasUnhealthy) {
      color = '#10b981'; // Green
      emoji = '🥬';
      pinClass = 'custom-pin-healthy';
    } else if (!hasHealthy && hasUnhealthy) {
      color = '#ef4444'; // Red
      emoji = '🍔';
      pinClass = 'custom-pin-unhealthy';
    }

    return L.divIcon({
      className: `custom-pin ${pinClass}`,
      html: `<div style="width: 32px; height: 32px; border-radius: 50%; background-color: ${color}; display: flex; align-items: center; justify-content: center; font-size: 16px; border: 2px solid white; box-shadow: var(--shadow-md);">${emoji}</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', height: '100%', width: '100%' }}>
      {/* Map Side */}
      <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* NLP Search Bar */}
        <div style={{ position: 'absolute', top: '15px', left: '50px', right: '15px', zIndex: 1000, display: 'flex', gap: '0.5rem' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchPlaces(true);
            }}
            style={{ display: 'flex', flex: 1 }}
          >
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                className="form-input"
                placeholder="Ask NLP: 'find healthy lunch under $12 in Midtown'..."
                value={nlpQuery}
                onChange={(e) => setNlpQuery(e.target.value)}
                style={{
                  paddingLeft: '2.5rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(17, 24, 39, 0.9)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  boxShadow: 'var(--shadow-lg)',
                }}
              />
              <Sparkles size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }} />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              style={{
                marginLeft: '0.5rem',
                borderRadius: 'var(--radius-md)',
                padding: '0 1.25rem',
                boxShadow: 'var(--shadow-lg)'
              }}
            >
              Analyze
            </button>
          </form>
          
          {/* Relocate Pin Trigger */}
          <button
            onClick={() => setUserCoords(37.7749, -122.4194)} // Reset simulation center
            className="btn btn-secondary"
            style={{
              borderRadius: 'var(--radius-md)',
              background: 'rgba(17, 24, 39, 0.9)',
              border: '1px solid rgba(255,255,255,0.15)',
              padding: '0.5rem',
              boxShadow: 'var(--shadow-lg)'
            }}
            title="Reset Simulation Pin"
          >
            <Navigation size={18} />
          </button>
        </div>

        {/* Map Explorer Canvas */}
        <div style={{ flex: 1 }}>
          <MapContainer
            center={[userLat, userLng]}
            zoom={14}
            className="map-container"
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            <ChangeView center={[userLat, userLng]} />

            {/* User coordinate simulation pin */}
            <Marker position={[userLat, userLng]} icon={userIcon}>
              <Popup>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Your Simulation Location</div>
              </Popup>
            </Marker>

            {/* Places pins */}
            {venues.map((venue) => (
              <Marker
                key={venue.id}
                position={[venue.latitude, venue.longitude]}
                icon={getVenueIcon(venue)}
                eventHandlers={{
                  click: () => setSelectedVenue(venue),
                }}
              >
                <Popup>
                  <div style={{ padding: '2px' }}>
                    <h4 style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '2px' }}>{venue.name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{venue.category}</span>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Control / Results Sidebar */}
      <div
        className="glass-card"
        style={{
          borderLeft: '1px solid var(--border-color)',
          borderRight: 'none',
          borderRadius: 0,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          padding: '1.25rem',
          gap: '1.25rem',
          overflowY: 'auto',
          background: 'var(--bg-secondary)',
        }}
      >
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <Filter size={18} style={{ color: 'var(--color-primary)' }} /> Search Controls
          </h3>

          {/* Location neighborhood dropdown */}
          <div className="form-group">
            <label className="form-label">Simulation Zone</label>
            <select
              className="form-input"
              value={neighborhood}
              onChange={handleNeighborhoodChange}
            >
              {neighborhoods.map((n) => (
                <option key={n.name} value={n.name}>
                  {n.name === 'All' ? 'Whole City (SF)' : n.name}
                </option>
              ))}
            </select>
          </div>

          {/* Budget Limit Slider */}
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <label className="form-label" style={{ margin: 0 }}>Max Budget</label>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-secondary)' }}>${budget}</span>
            </div>
            <input
              type="range"
              min="5"
              max="35"
              step="1"
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--color-secondary)', cursor: 'pointer' }}
            />
          </div>

          {/* Healthiness Filters */}
          <div className="form-group">
            <label className="form-label">Product Type</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.25rem', padding: '2px', background: 'rgba(0,0,0,0.25)', borderRadius: 'var(--radius-sm)' }}>
              {(['both', 'healthy', 'unhealthy'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setHealthPreference(mode)}
                  style={{
                    padding: '0.4rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    borderRadius: '4px',
                    border: 'none',
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                    background: healthPreference === mode ? 'rgba(255,255,255,0.08)' : 'transparent',
                    color: healthPreference === mode ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {mode === 'both' ? 'All' : mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Restaurants & Menus Results */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem', minHeight: 0 }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>
            Suggested Venues ({venues.length})
          </h3>

          {errorMsg && (
            <div style={{ fontSize: '0.8rem', color: 'var(--color-danger)', padding: '0.5rem', background: 'var(--color-danger-glow)', borderRadius: 'var(--radius-sm)' }}>
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem' }}>Scanning places...</div>
          ) : venues.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem' }}>
              No matches found. Try increasing budget or switching filters.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto', flex: 1 }}>
              {venues.map((venue) => (
                <div
                  key={venue.id}
                  onClick={() => setSelectedVenue(venue)}
                  style={{
                    padding: '0.75rem',
                    border: `1px solid ${selectedVenue?.id === venue.id ? 'var(--color-primary)' : 'var(--border-color)'}`,
                    borderRadius: 'var(--radius-sm)',
                    background: selectedVenue?.id === venue.id ? 'rgba(79,70,229,0.05)' : 'rgba(0,0,0,0.1)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{venue.name}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{venue.neighborhood}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{venue.category}</div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '6px', fontSize: '0.7rem' }}>
                    <span style={{ color: 'var(--color-success)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                      🟢 {venue.healthy_count} healthy
                    </span>
                    <span style={{ color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                      🔴 {venue.unhealthy_count} junk
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Venue Menu Items Drawer */}
        {selectedVenue && (
          <div
            style={{
              borderTop: '1px solid var(--border-color)',
              paddingTop: '1rem',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '260px',
              minHeight: '180px',
            }}
          >
            <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
              Menu inside {selectedVenue.name}
            </h4>
            <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {selectedVenue.menu_items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.4rem 0.5rem',
                    background: 'rgba(255,255,255,0.01)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</span>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1px', fontSize: '0.65rem', color: 'var(--text-secondary)' }}>
                      <span>{item.calories} kcal</span>
                      <span>•</span>
                      <span>{item.category}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
                    <span style={{ fontWeight: 700, color: 'white' }}>${item.price.toFixed(2)}</span>
                    <span
                      style={{
                        padding: '1px 4px',
                        borderRadius: '3px',
                        fontSize: '0.6rem',
                        fontWeight: 700,
                        backgroundColor: item.is_healthy ? 'var(--color-success-glow)' : 'var(--color-danger-glow)',
                        color: item.is_healthy ? 'var(--color-success)' : 'var(--color-danger)',
                        border: `1px solid ${item.is_healthy ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                      }}
                    >
                      {item.is_healthy ? 'HEALTHY' : 'JUNK'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
