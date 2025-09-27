import React, { useState, useEffect, useCallback } from 'react';
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import './MapTracker.css';

// Configuration de la carte
const mapContainerStyle = {
  width: '100%',
  height: '100vh'
};

const center = {
  lat: 48.8566, // Paris par défaut
  lng: 2.3522
};

const options = {
  disableDefaultUI: false,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: true
};

const MapTracker = () => {
  const [bins, setBins] = useState([]);
  const [selectedBin, setSelectedBin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  // URL de l'API Express
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

  // Charger les données des poubelles depuis l'API Express
  const fetchBins = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE_URL}/bins`);
      const result = await response.json();
      
      if (result.success) {
        setBins(result.data);
      } else {
        throw new Error(result.message || 'Erreur lors du chargement des données');
      }
    } catch (err) {
      console.error('Erreur API:', err);
      setError(err.message);
      // En cas d'erreur, utiliser des données de démonstration
      setBins([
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
        }
      ]);
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  // Charger les statistiques
  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stats`);
      const result = await response.json();
      
      if (result.success) {
        setStats(result.data);
      }
    } catch (err) {
      console.error('Erreur lors du chargement des statistiques:', err);
    }
  }, [API_BASE_URL]);

  // Charger les données au montage du composant
  useEffect(() => {
    fetchBins();
    fetchStats();
  }, [fetchBins, fetchStats]);

  // Actualisation automatique toutes les 30 secondes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchBins();
      fetchStats();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchBins, fetchStats]);

  // Obtenir l'icône du marqueur selon le statut
  const getMarkerIcon = (status) => {
    const baseUrl = 'https://maps.google.com/mapfiles/ms/icons/';
    switch (status) {
      case 'plein':
        return `${baseUrl}red-dot.png`;
      case 'moitie':
        return `${baseUrl}orange-dot.png`;
      case 'vide':
        return `${baseUrl}green-dot.png`;
      default:
        return `${baseUrl}blue-dot.png`;
    }
  };

  // Obtenir l'emoji du statut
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

  // Obtenir la couleur de fond selon le statut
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

  // Gérer le clic sur un marqueur
  const handleMarkerClick = useCallback((bin) => {
    setSelectedBin(bin);
  }, []);

  // Fermer l'InfoWindow
  const handleInfoWindowClose = useCallback(() => {
    setSelectedBin(null);
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Chargement de la carte...</p>
        {error && <p className="error-message">⚠️ {error}</p>}
      </div>
    );
  }

  return (
    <div className="map-container">
      {/* Légende */}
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
          {stats ? (
            <>
              <p>Total: {stats.total} poubelles</p>
              <p>Pleines: {stats.plein}</p>
              <p>À moitié: {stats.moitie}</p>
              <p>Vides: {stats.vide}</p>
              <p>Capacité moy: {Math.round(stats.averageCapacity)}%</p>
            </>
          ) : (
            <>
              <p>Total: {bins.length} poubelles</p>
              <p>Pleines: {bins.filter(bin => bin.status === 'plein').length}</p>
              <p>À moitié: {bins.filter(bin => bin.status === 'moitie').length}</p>
              <p>Vides: {bins.filter(bin => bin.status === 'vide').length}</p>
            </>
          )}
          {error && <p className="error-indicator">⚠️ Mode hors ligne</p>}
        </div>
      </div>

      {/* Carte Google Maps */}
      <LoadScript
        googleMapsApiKey={process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "YOUR_API_KEY"}
        libraries={['places']}
      >
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={center}
          zoom={13}
          options={options}
        >
          {bins.map((bin) => (
            <Marker
              key={bin.id}
              position={{ lat: bin.lat, lng: bin.lng }}
              icon={{
                url: getMarkerIcon(bin.status),
                scaledSize: new window.google.maps.Size(40, 40)
              }}
              onClick={() => handleMarkerClick(bin)}
            />
          ))}

          {selectedBin && (
            <InfoWindow
              position={{ lat: selectedBin.lat, lng: selectedBin.lng }}
              onCloseClick={handleInfoWindowClose}
            >
              <div className="info-window">
                <h3>{selectedBin.name}</h3>
                <div className="info-status">
                  <span className="status-emoji">
                    {getStatusEmoji(selectedBin.status)}
                  </span>
                  <span 
                    className="status-text"
                    style={{ backgroundColor: getStatusColor(selectedBin.status) }}
                  >
                    {selectedBin.status.toUpperCase()}
                  </span>
                </div>
                <p>Capacité: {selectedBin.capacity}%</p>
                {selectedBin.address && <p>📍 {selectedBin.address}</p>}
                {selectedBin.type && <p>Type: {selectedBin.type}</p>}
                <p className="last-update">
                  Dernière mise à jour: {new Date(selectedBin.lastUpdate).toLocaleString('fr-FR')}
                </p>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </LoadScript>
    </div>
  );
};

export default MapTracker;
