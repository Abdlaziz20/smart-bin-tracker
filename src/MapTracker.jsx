import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ref, onValue } from 'firebase/database';
import { database } from './firebaseConfig';
import './MapTracker.css';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';

// Import Leaflet Routing Machine
import 'leaflet-routing-machine';


// Configuration de la carte Leaflet
const defaultCenter = [35.826, 10.637]; // Sousse, Tunisia

const zoom = 13;

// 🎨 Get status color - moved to top to prevent initialization errors
const getStatusColor = (status) => {
  switch (status) {
    case 'plein':
      return '#ff4444';
    case 'moitie':
      return '#ff8800';
    case 'vide':
      return '#44ff44';
    default:
      return '#888888';
  }
};

// Fonction utilitaire pour calculer la distance entre deux points (formule de Haversine)
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Rayon de la Terre en kilomètres
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance en kilomètres
};

// Fonction pour trouver la poubelle la plus proche
const findNearestBin = (userLat, userLng, binsList) => {
  if (!binsList || binsList.length === 0) return null;

  let nearestBin = null;
  let minDistance = Infinity;

  binsList.forEach(bin => {
    const distance = calculateDistance(userLat, userLng, bin.lat, bin.lng);
    if (distance < minDistance) {
      minDistance = distance;
      nearestBin = { ...bin, distance };
    }
  });

  return nearestBin;
};

// 🧭 Find nearest empty bin for regular users
const findNearestEmptyBin = (userLat, userLng, binsList) => {
  if (!binsList || binsList.length === 0) return null;

  const emptyBins = binsList.filter(bin => bin.status === 'vide');
  if (emptyBins.length === 0) return null;

  let nearestEmptyBin = null;
  let minDistance = Infinity;

  emptyBins.forEach(bin => {
    const distance = calculateDistance(userLat, userLng, bin.lat, bin.lng);
    if (distance < minDistance) {
      minDistance = distance;
      nearestEmptyBin = { ...bin, distance };
    }
  });

  return nearestEmptyBin;
};

// 🚛 Calculate optimal route for full bins (municipality workers)
const calculateFullBinsRoute = (startLat, startLng, binsList) => {
  const fullBins = binsList.filter(bin => bin.status === 'plein');
  if (fullBins.length === 0) return null;

  // Simple nearest-neighbor algorithm (greedy approach)
  const route = [];
  const unvisited = [...fullBins];
  let currentLat = startLat;
  let currentLng = startLng;
  let totalDistance = 0;

  while (unvisited.length > 0) {
    let nearestIndex = 0;
    let minDistance = Infinity;

    // Find nearest unvisited bin
    for (let index = 0; index < unvisited.length; index++) {
      const bin = unvisited[index];
      const distance = calculateDistance(currentLat, currentLng, bin.lat, bin.lng);
      if (distance < minDistance) {
        minDistance = distance;
        nearestIndex = index;
      }
    }

    const nearestBin = unvisited[nearestIndex];
    route.push({
      ...nearestBin,
      distance: minDistance,
      order: route.length + 1
    });

    totalDistance += minDistance;
    currentLat = nearestBin.lat;
    currentLng = nearestBin.lng;
    unvisited.splice(nearestIndex, 1);
  }

  return {
    bins: route,
    totalDistance,
    binCount: route.length
  };
};

// 🏢 Municipal center coordinates (Sousse, Tunisia)
const MUNICIPAL_CENTER = {
  lat: 35.8256,
  lng: 10.6411,
  name: 'Municipal Center'
};

// Configuration des icônes Leaflet personnalisées
const createCustomIcon = (status, isNearest = false) => {
  const colors = {
    plein: '#ff4444',
    moitie: '#ff8800',
    vide: '#44ff44'
  };

  const size = isNearest ? 30 : 20;
  const borderWidth = isNearest ? 4 : 3;
  const borderColor = isNearest ? '#ffd700' : 'white';
  const shadow = isNearest ? '0 4px 8px rgba(0,0,0,0.4)' : '0 2px 4px rgba(0,0,0,0.3)';

  return L.divIcon({
    className: isNearest ? 'custom-marker nearest-marker' : 'custom-marker',
    html: `<div style="
      background-color: ${colors[status] || '#888888'};
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      border: ${borderWidth}px solid ${borderColor};
      box-shadow: ${shadow};
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: ${isNearest ? '14px' : '12px'};
      color: white;
      font-weight: bold;
      animation: ${isNearest ? 'pulse 2s infinite' : 'none'};
    ">${getStatusEmoji(status)}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
};

// Fonction pour obtenir l'emoji du statut
const getStatusEmoji = (status) => {
  switch (status) {
    case 'plein':
      return '🔴';
    case 'moitie':
      return '🟠';
    case 'vide':
      return '🟢';
    default:
      return '⚪';
  }
};

// Component to handle map instance and user location updates
// This component must be a direct child of MapContainer to use useMap()
const MapController = ({ userPosition, setNearestBin, bins, showUserRoute, showMunicipalRoute, nearestEmptyBin, fullBinsRoute }) => {
  const map = useMap();
  const routingControlRef = useRef(null);

  // Effect to handle user position changes and map flying
  useEffect(() => {
    if (userPosition) {
      // Fly to user position smoothly without resetting the map
      map.flyTo([userPosition.lat, userPosition.lng], 16, {
        animate: true,
        duration: 1.5
      });
    }
  }, [userPosition, map]); // Only depends on userPosition and map

  // Separate effect for nearest bin calculation - memoized to prevent unnecessary calls
  const calculateNearestBin = useCallback(() => {
    if (userPosition && bins.length > 0) {
      const nearest = findNearestBin(userPosition.lat, userPosition.lng, bins);
      setNearestBin(nearest);
    }
  }, [userPosition, bins, setNearestBin]);

  useEffect(() => {
    calculateNearestBin();
  }, [calculateNearestBin]);

  // Effect to handle routing with Leaflet Routing Machine
  useEffect(() => {
    // Remove existing routing control
    if (routingControlRef.current) {
      map.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }

    if (showUserRoute && nearestEmptyBin) {
      // Determine starting point - user location if available, otherwise map center
      const startLat = userPosition ? userPosition.lat : defaultCenter[0];
      const startLng = userPosition ? userPosition.lng : defaultCenter[1];
      
      // Create routing control for user to nearest empty bin
      const routingControl = L.Routing.control({
        waypoints: [
          L.latLng(startLat, startLng),
          L.latLng(nearestEmptyBin.lat, nearestEmptyBin.lng)
        ],
        routeWhileDragging: false,
        addWaypoints: false,
        createMarker: () => null, // Disable default markers
        lineOptions: {
          styles: [{ color: '#0066ff', weight: 6, opacity: 0.9 }]
        },
        show: false // Hide the routing control panel
      }).addTo(map);

      routingControlRef.current = routingControl;

      // Fit map to route
      routingControl.on('routesfound', (e) => {
        const routes = e.routes;
        if (routes && routes.length > 0) {
          const route = routes[0];
          map.fitBounds(route.coordinates, { padding: [20, 20] });
        }
      });

    } else if (showMunicipalRoute && fullBinsRoute && fullBinsRoute.bins.length > 0) {
      // Create routing control for municipal route
      const waypoints = [
        L.latLng(MUNICIPAL_CENTER.lat, MUNICIPAL_CENTER.lng),
        ...fullBinsRoute.bins.map(bin => L.latLng(bin.lat, bin.lng)),
        L.latLng(MUNICIPAL_CENTER.lat, MUNICIPAL_CENTER.lng) // Return to depot
      ];

      const routingControl = L.Routing.control({
        waypoints: waypoints,
        routeWhileDragging: false,
        addWaypoints: false,
        createMarker: () => null, // Disable default markers
        lineOptions: {
          styles: [{ color: '#e74c3c', weight: 6, opacity: 0.8 }]
        },
        show: false // Hide the routing control panel
      }).addTo(map);

      routingControlRef.current = routingControl;

      // Fit map to route
      routingControl.on('routesfound', (e) => {
        const routes = e.routes;
        if (routes && routes.length > 0) {
          const route = routes[0];
          map.fitBounds(route.coordinates, { padding: [20, 20] });
        }
      });
    }

    // Cleanup function
    return () => {
      if (routingControlRef.current) {
        map.removeControl(routingControlRef.current);
        routingControlRef.current = null;
      }
    };
  }, [showUserRoute, showMunicipalRoute, nearestEmptyBin, fullBinsRoute, userPosition, map]);

  return null; // This component doesn't render anything
};

// Demo data - moved outside component to avoid dependency issues
const demoBins = [
  {
    id: '1',
    name: 'Poubelle Centre-ville',
    lat: 48.8566,
    lng: 2.3522,
    status: 'plein',
    lastUpdate: new Date().toISOString(),
    capacity: 85,
    address: 'Place de la Concorde, Paris',
    type: 'général'
  },
  {
    id: '2',
    name: 'Poubelle Parc',
    lat: 48.8606,
    lng: 2.3376,
    status: 'moitie',
    lastUpdate: new Date().toISOString(),
    capacity: 45,
    address: 'Jardin des Tuileries, Paris',
    type: 'recyclage'
  },
  {
    id: '3',
    name: 'Poubelle Gare',
    lat: 48.8449,
    lng: 2.3730,
    status: 'vide',
    lastUpdate: new Date().toISOString(),
    capacity: 15,
    address: 'Gare de Lyon, Paris',
    type: 'général'
  },
  {
    id: '4',
    name: 'Poubelle Université',
    lat: 48.8462,
    lng: 2.3452,
    status: 'plein',
    lastUpdate: new Date().toISOString(),
    capacity: 92,
    address: 'Sorbonne, Paris',
    type: 'recyclage'
  }
];
const MapTracker = () => {
  // State for bins data - loaded once and kept stable
  const [bins, setBins] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for user location - separate from bins to prevent re-renders
  const [userPosition, setUserPosition] = useState(null);
  const [nearestBin, setNearestBin] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  // 🧭 Routing states
  const [nearestEmptyBin, setNearestEmptyBin] = useState(null);
  const [fullBinsRoute, setFullBinsRoute] = useState(null);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showUserRoute, setShowUserRoute] = useState(false);
  const [showMunicipalRoute, setShowMunicipalRoute] = useState(false);

  // Function to get user's geolocation using navigator.geolocation
  // This function only updates userPosition state, keeping bins stable
  const getUserLocation = useCallback(() => {
    // Check if geolocation is supported by the browser
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    // Use navigator.geolocation.getCurrentPosition to get user's coordinates
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Extract latitude and longitude from position object
        const { latitude, longitude, accuracy } = position.coords;
        
        // Only update if accuracy is reasonable (less than 50 meters for better precision)
        if (accuracy > 50) {
          console.warn('Location accuracy is low:', accuracy, 'meters');
        }
        
        const location = { lat: latitude, lng: longitude };

        // Update only userPosition state - this won't affect bins
        setUserPosition(location);
        setIsLocating(false);

        console.log('User location updated:', location, 'Accuracy:', accuracy, 'meters');
      },
      (error) => {
        // Handle different geolocation errors with clear messages
        let errorMessage = 'Error getting location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied by user. Please enable location permissions.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable. Please check your GPS/network connection.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out. Please try again.';
            break;
          default:
            errorMessage = 'Unknown location error occurred';
            break;
        }
        console.error('Geolocation error:', error);
        setLocationError(errorMessage);
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true, // Use GPS if available for better accuracy
        timeout: 20000, // 20 second timeout for better reliability
        maximumAge: 60000 // Cache location for 1 minute for better accuracy
      }
    );
  }, []); // Empty dependency array - function doesn't depend on bins

  // 🧭 Find nearest empty bin for regular users (optional - works with or without user location)
  const findNearestEmptyBinRoute = useCallback(() => {
    let searchLat, searchLng, searchName;
    
    if (userPosition) {
      // Use user's location if available
      searchLat = userPosition.lat;
      searchLng = userPosition.lng;
      searchName = 'your location';
    } else {
      // Use map center as fallback
      searchLat = defaultCenter[0];
      searchLng = defaultCenter[1];
      searchName = 'map center (Sousse)';
    }

    const emptyBin = findNearestEmptyBin(searchLat, searchLng, bins);
    if (emptyBin) {
      setNearestEmptyBin(emptyBin);
      setShowUserRoute(true);
      setShowMunicipalRoute(false); // Hide municipal route
      console.log(`Found nearest empty bin from ${searchName}:`, emptyBin);
    } else {
      alert('No empty bins found in the area. Try refreshing the data or check if there are any empty bins nearby.');
    }
  }, [userPosition, bins]);

  // 🎯 New function: Find nearest empty bin with precise geolocation
  const findNearestEmptyBinWithLocation = useCallback(() => {
    // First, get precise user location
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        
        // Only proceed if accuracy is reasonable (less than 50 meters)
        if (accuracy > 50) {
          console.warn('Location accuracy is low:', accuracy, 'meters');
        }
        
        const location = { lat: latitude, lng: longitude };
        setUserPosition(location);
        setIsLocating(false);

        // Now find the nearest empty bin
        const emptyBin = findNearestEmptyBin(location.lat, location.lng, bins);
        if (emptyBin) {
          setNearestEmptyBin(emptyBin);
          setShowUserRoute(true);
          setShowMunicipalRoute(false);
          console.log('Found nearest empty bin from your precise location:', emptyBin);
        } else {
          alert('Aucune poubelle vide trouvée dans la zone. Essayez de rafraîchir les données ou vérifiez s\'il y a des poubelles vides à proximité.');
        }
      },
      (error) => {
        let errorMessage = 'Erreur lors de la localisation';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Permission de localisation refusée. Veuillez activer les permissions de localisation.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Informations de localisation indisponibles. Vérifiez votre connexion GPS/réseau.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Demande de localisation expirée. Veuillez réessayer.';
            break;
          default:
            errorMessage = 'Erreur de localisation inconnue';
            break;
        }
        console.error('Geolocation error:', error);
        setLocationError(errorMessage);
        setIsLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 60000
      }
    );
  }, [bins]);

  // 🚛 Calculate and show route for full bins (admin mode)
  const calculateMunicipalRoute = useCallback(() => {
    const route = calculateFullBinsRoute(MUNICIPAL_CENTER.lat, MUNICIPAL_CENTER.lng, bins);
    if (route) {
      setFullBinsRoute(route);
      setShowMunicipalRoute(true);
      setShowUserRoute(false); // Hide user route
      console.log('Municipal route calculated:', route);
    } else {
      alert('No full bins found to create a route. All bins are empty or half-full.');
    }
  }, [bins]);

  // 🏢 Toggle admin mode
  const toggleAdminMode = useCallback(() => {
    setIsAdminMode(!isAdminMode);
    // Clear routes when switching modes
    setShowUserRoute(false);
    setShowMunicipalRoute(false);
    setNearestEmptyBin(null);
    setFullBinsRoute(null);
  }, [isAdminMode]);

  // Clear all routes
  const clearRoutes = useCallback(() => {
    setShowUserRoute(false);
    setShowMunicipalRoute(false);
    setNearestEmptyBin(null);
    setFullBinsRoute(null);
  }, []);

  // Load bins data from Firebase - this runs only once on component mount
  // Bins data remains stable and doesn't cause re-renders when user location changes
  useEffect(() => {
    const binsRef = ref(database, 'bins');

    // Try to load from Firebase Realtime Database
    onValue(binsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        // Convert Firebase object to array format
        const binsArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setBins(binsArray);
      } else {
        // Use demo data if Firebase is empty
        setBins(demoBins);
      }
      setLoading(false);
    }, (error) => {
      console.log('Firebase not configured, using demo data');
      setBins(demoBins);
      setLoading(false);
    });
  }, []); // Empty dependency array - runs only once

  // Note: nearestBin calculation is now handled in MapController component
  // This prevents unnecessary re-renders when user position changes

  // Memoize bin markers to prevent them from disappearing on re-renders
  // This only depends on bins data, NOT on nearestBin to keep markers stable
  const binMarkers = useMemo(() => {
    console.log('Rendering bin markers, count:', bins.length);
    return bins.map((bin) => {
      return (
        <Marker
          key={bin.id}
          position={[bin.lat, bin.lng]}
          icon={createCustomIcon(bin.status, false)} // Always use normal icon
        >
          <Popup>
            <div className="popup-content">
              <h3>
                {bin.name}
                {nearestBin && nearestBin.id === bin.id && <span className="nearest-badge"> 🏆 Closest</span>}
              </h3>
              <div className="popup-status">
                <span className="status-emoji">
                  {getStatusEmoji(bin.status)}
                </span>
                <span
                  className="status-text"
                  style={{ backgroundColor: getStatusColor(bin.status) }}
                >
                  {(bin.status || "unknown").toUpperCase()}
                </span>
              </div>
              <p>Capacity: {bin.capacity}%</p>
              {bin.address && <p>📍 {bin.address}</p>}
              {bin.type && <p>Type: {bin.type}</p>}
              {nearestBin && nearestBin.id === bin.id && (
                <p className="distance-info">Distance: {nearestBin.distance.toFixed(2)} km</p>
              )}
              <p className="last-update">
                Last update: {new Date(bin.lastUpdate).toLocaleString('en-US')}
              </p>
            </div>
          </Popup>
        </Marker>
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bins]); // Only re-render when bins change, NOT when nearestBin changes

  // Separate component for nearest bin highlighting
  const nearestBinMarker = useMemo(() => {
    if (!nearestBin) return null;
    
    return (
      <Marker
        key={`nearest-${nearestBin.id}`}
        position={[nearestBin.lat, nearestBin.lng]}
        icon={createCustomIcon(nearestBin.status, true)} // Highlighted icon
      >
        <Popup>
          <div className="popup-content">
            <h3>
              {nearestBin.name}
              <span className="nearest-badge"> 🏆 Closest</span>
            </h3>
            <div className="popup-status">
              <span className="status-emoji">
                {getStatusEmoji(nearestBin.status)}
              </span>
              <span
                className="status-text"
                style={{ backgroundColor: getStatusColor(nearestBin.status) }}
              >
                {nearestBin.status.toUpperCase()}
              </span>
            </div>
            <p>Capacity: {nearestBin.capacity}%</p>
            {nearestBin.address && <p>📍 {nearestBin.address}</p>}
            {nearestBin.type && <p>Type: {nearestBin.type}</p>}
            <p className="distance-info">Distance: {nearestBin.distance.toFixed(2)} km</p>
            <p className="last-update">
              Last update: {new Date(nearestBin.lastUpdate).toLocaleString('en-US')}
            </p>
          </div>
        </Popup>
      </Marker>
    );
  }, [nearestBin]); // Only re-render when nearestBin changes

 

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Chargement de la carte...</p>
      </div>
    );
  }

  return (
    <div className="map-container">
      {/* Legend - shows bin status information */}
      <div className="legend">
        <h3>État des poubelles</h3>
        <div className="legend-item">
          <span className="legend-emoji">🔴</span>
          <span>Pleine (80-100%)</span>
        </div>
        <div className="legend-item">
          <span className="legend-emoji">🟠</span>
          <span>À moitié (40-79%)</span>
        </div>
        <div className="legend-item">
          <span className="legend-emoji">🟢</span>
          <span>Vide (0-39%)</span>
        </div>
        <div className="legend-stats">
          <p>Total: {bins.length} poubelles</p>
          <p>Pleines: {bins.filter(bin => bin.status === 'plein').length}</p>
          <p>À moitié: {bins.filter(bin => bin.status === 'moitie').length}</p>
          <p>Vides: {bins.filter(bin => bin.status === 'vide').length}</p>
        </div>
      </div>

      {/* Geolocation controls - separate from map to prevent re-renders */}
      <div className="location-controls">
        <button
          className="location-button"
          onClick={getUserLocation}
          disabled={isLocating}
        >
          {isLocating ? '📍 Locating...' : '📍 Add My Location'}
        </button>

        {locationError && (
          <div className="location-error">
            ⚠️ {locationError}
          </div>
        )}

        {userPosition && (
          <div className="location-info">
            <p>📍 Position: {userPosition.lat.toFixed(4)}, {userPosition.lng.toFixed(4)}</p>
          </div>
        )}
      </div>

      {/* 🧭 Routing controls */}
      <div className="routing-controls">
        {/* Admin mode toggle */}
        <button
          className={`admin-toggle-button ${isAdminMode ? 'active' : ''}`}
          onClick={toggleAdminMode}
        >
          {isAdminMode ? '👤 User Mode' : '🏢 Admin Mode'}
        </button>

        {/* User routing button */}
        {!isAdminMode && (
          <>
            <button
              className="routing-button user-route"
              onClick={findNearestEmptyBinWithLocation}
              disabled={isLocating}
            >
              {isLocating ? '📍 Locating...' : '📍 Afficher le chemin vers la poubelle vide la plus proche'}
            </button>
            <button
              className="routing-button user-route-secondary"
              onClick={findNearestEmptyBinRoute}
            >
              🧭 Find Nearest Empty Bin
              {userPosition ? ' (from your location)' : ' (from map center)'}
            </button>
          </>
        )}

        {/* Municipal routing button */}
        {isAdminMode && (
          <button
            className="routing-button municipal-route"
            onClick={calculateMunicipalRoute}
          >
            🚛 Show Optimal Route
          </button>
        )}

        {/* Clear routes button */}
        {(showUserRoute || showMunicipalRoute) && (
          <button
            className="routing-button clear-route"
            onClick={clearRoutes}
          >
            ❌ Clear Routes
          </button>
        )}
      </div>

      {/* Nearest bin card - shows closest bin information */}
      {nearestBin && !showUserRoute && !showMunicipalRoute && (
        <div className="nearest-bin-card">
          <h4>🗑️ Poubelle la plus proche</h4>
          <div className="nearest-bin-info">
            <p><strong>{nearestBin.name}</strong></p>
            <p>📍 {nearestBin.address}</p>
            <p>Distance: {nearestBin.distance.toFixed(2)} km</p>
            <div className="nearest-bin-status">
              <span className="status-emoji">
                {getStatusEmoji(nearestBin.status)}
              </span>
              <span
                className="status-text"
                style={{ backgroundColor: getStatusColor(nearestBin.status) }}
              >
                {nearestBin.status.toUpperCase()}
              </span>
            </div>
            <p>Capacité: {nearestBin.capacity}%</p>
          </div>
        </div>
      )}

      {/* 🧭 User route information */}
      {showUserRoute && nearestEmptyBin && (
        <div className="route-info-card user-route-info">
          <h4>🧭 Chemin vers la poubelle vide la plus proche</h4>
          <div className="route-info">
            <p><strong>{nearestEmptyBin.name}</strong></p>
            <p>📍 {nearestEmptyBin.address}</p>
            <p className="route-distance">Distance: {nearestEmptyBin.distance.toFixed(2)} km</p>
            <p className="route-time">Temps de marche estimé: {Math.round(nearestEmptyBin.distance * 12)} minutes</p>
            <p className="route-start">
              🚀 Départ: {userPosition ? 'Votre position' : 'Centre de la carte (Sousse)'}
            </p>
            <div className="route-status">
              <span className="status-emoji">🟢</span>
              <span className="status-text">VIDE</span>
            </div>
            <div className="route-instructions">
              <p>💡 <strong>Instructions:</strong> Suivez la ligne bleue sur la carte pour atteindre la poubelle vide la plus proche.</p>
            </div>
          </div>
        </div>
      )}

      {/* 🚛 Municipal route information */}
      {showMunicipalRoute && fullBinsRoute && (
        <div className="route-info-card municipal-route-info">
          <h4>🚛 Municipal Collection Route</h4>
          <div className="route-info">
            <p><strong>Route covers {fullBinsRoute.binCount} full bins</strong></p>
            <p className="route-distance">Total distance: {fullBinsRoute.totalDistance.toFixed(2)} km</p>
            <p className="route-time">Estimated collection time: {Math.round(fullBinsRoute.totalDistance * 3)} minutes</p>
            <div className="route-bins-list">
              <p><strong>Collection order:</strong></p>
              <ol>
                {fullBinsRoute.bins.map((bin, index) => (
                  <li key={bin.id}>
                    {bin.name} ({bin.distance.toFixed(2)} km)
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Map container - fixed size and centered */}
      <div className="map-wrapper">
        <MapContainer
          key="main-map" // Stable key to prevent re-renders
          center={defaultCenter} // Always start with default center
          zoom={zoom}
          style={{ width: '100%', height: '80vh' }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

            {/* MapController component handles user position updates and map flying */}
            <MapController
              userPosition={userPosition}
              setNearestBin={setNearestBin}
              bins={bins}
              showUserRoute={showUserRoute}
              showMunicipalRoute={showMunicipalRoute}
              nearestEmptyBin={nearestEmptyBin}
              fullBinsRoute={fullBinsRoute}
            />

          {/* User location marker - only rendered when userPosition exists */}
          {userPosition && (
            <Marker
              position={[userPosition.lat, userPosition.lng]}
              icon={L.divIcon({
                className: 'user-location-marker',
                html: `<div style="
                  background-color: #4285f4;
                  width: 25px;
                  height: 25px;
                  border-radius: 50%;
                  border: 4px solid white;
                  box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  font-size: 14px;
                  color: white;
                  font-weight: bold;
                ">📍</div>`,
                iconSize: [25, 25],
                iconAnchor: [12, 12]
              })}
            >
              <Popup>
                <div className="popup-content">
                  <h3>📍 Your Location</h3>
                  <p>Lat: {userPosition.lat.toFixed(6)}</p>
                  <p>Lng: {userPosition.lng.toFixed(6)}</p>
                </div>
              </Popup>
            </Marker>
          )}

            {/* Bin markers - stable and never disappear */}
            {binMarkers}
            
            {/* Nearest bin marker - separate for highlighting */}
            {nearestBinMarker}

            {/* Routes are now handled by Leaflet Routing Machine in MapController */}

            {/* 🚀 Starting point marker for user route (when using map center) */}
            {showUserRoute && !userPosition && nearestEmptyBin && (
              <Marker
                position={[defaultCenter[0], defaultCenter[1]]}
                icon={L.divIcon({
                  className: 'starting-point-marker',
                  html: `<div style="
                    background-color: #4285f4;
                    width: 25px;
                    height: 25px;
                    border-radius: 50%;
                    border: 4px solid white;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 14px;
                    color: white;
                    font-weight: bold;
                  ">🚀</div>`,
                  iconSize: [25, 25],
                  iconAnchor: [12, 12]
                })}
              >
                <Popup>
                  <div className="popup-content">
                    <h3>🚀 Starting Point</h3>
                    <p>Route starts from map center (Sousse)</p>
                    <p>Click "Add My Location" for personal routing</p>
                  </div>
                </Popup>
              </Marker>
            )}

            {/* 🏢 Municipal center marker (admin mode) */}
            {isAdminMode && (
              <Marker
                position={[MUNICIPAL_CENTER.lat, MUNICIPAL_CENTER.lng]}
                icon={L.divIcon({
                  className: 'municipal-center-marker',
                  html: `<div style="
                    background-color: #8B4513;
                    width: 25px;
                    height: 25px;
                    border-radius: 50%;
                    border: 4px solid white;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 14px;
                    color: white;
                    font-weight: bold;
                  ">🏢</div>`,
                  iconSize: [25, 25],
                  iconAnchor: [12, 12]
                })}
              >
                <Popup>
                  <div className="popup-content">
                    <h3>🏢 {MUNICIPAL_CENTER.name}</h3>
                    <p>Starting point for municipal routes</p>
                  </div>
                </Popup>
              </Marker>
            )}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapTracker;
