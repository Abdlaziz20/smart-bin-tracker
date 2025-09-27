const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Données de démonstration des poubelles
let bins = [
  {
    id: '1',
    name: 'Poubelle Centre-ville',
    lat: 48.8566,
    lng: 2.3522,
    status: 'plein',
    capacity: 85,
    lastUpdate: new Date().toISOString(),
    address: 'Place de la Concorde, Paris',
    type: 'général'
  },
  {
    id: '2',
    name: 'Poubelle Parc',
    lat: 48.8606,
    lng: 2.3376,
    status: 'moitie',
    capacity: 45,
    lastUpdate: new Date().toISOString(),
    address: 'Jardin des Tuileries, Paris',
    type: 'recyclage'
  },
  {
    id: '3',
    name: 'Poubelle Gare',
    lat: 48.8449,
    lng: 2.3730,
    status: 'vide',
    capacity: 15,
    lastUpdate: new Date().toISOString(),
    address: 'Gare de Lyon, Paris',
    type: 'général'
  },
  {
    id: '4',
    name: 'Poubelle Université',
    lat: 48.8462,
    lng: 2.3452,
    status: 'plein',
    capacity: 92,
    lastUpdate: new Date().toISOString(),
    address: 'Sorbonne, Paris',
    type: 'recyclage'
  },
  {
    id: '5',
    name: 'Poubelle Métro',
    lat: 48.8584,
    lng: 2.2945,
    status: 'moitie',
    capacity: 60,
    lastUpdate: new Date().toISOString(),
    address: 'Station Châtelet, Paris',
    type: 'général'
  }
];

// Routes API

// GET /api/bins - Récupérer toutes les poubelles
app.get('/api/bins', (req, res) => {
  try {
    res.json({
      success: true,
      data: bins,
      count: bins.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des poubelles',
      error: error.message
    });
  }
});

// GET /api/bins/:id - Récupérer une poubelle par ID
app.get('/api/bins/:id', (req, res) => {
  try {
    const bin = bins.find(b => b.id === req.params.id);
    if (!bin) {
      return res.status(404).json({
        success: false,
        message: 'Poubelle non trouvée'
      });
    }
    res.json({
      success: true,
      data: bin
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la poubelle',
      error: error.message
    });
  }
});

// POST /api/bins - Créer une nouvelle poubelle
app.post('/api/bins', (req, res) => {
  try {
    const { name, lat, lng, status, capacity, address, type } = req.body;
    
    // Validation des données
    if (!name || !lat || !lng || !status) {
      return res.status(400).json({
        success: false,
        message: 'Données manquantes: name, lat, lng, status sont requis'
      });
    }

    const newBin = {
      id: uuidv4(),
      name,
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      status,
      capacity: capacity || 0,
      lastUpdate: new Date().toISOString(),
      address: address || '',
      type: type || 'général'
    };

    bins.push(newBin);
    
    res.status(201).json({
      success: true,
      data: newBin,
      message: 'Poubelle créée avec succès'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la poubelle',
      error: error.message
    });
  }
});

// PUT /api/bins/:id - Mettre à jour une poubelle
app.put('/api/bins/:id', (req, res) => {
  try {
    const binIndex = bins.findIndex(b => b.id === req.params.id);
    if (binIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Poubelle non trouvée'
      });
    }

    const updatedBin = {
      ...bins[binIndex],
      ...req.body,
      id: req.params.id, // Garder l'ID original
      lastUpdate: new Date().toISOString()
    };

    bins[binIndex] = updatedBin;
    
    res.json({
      success: true,
      data: updatedBin,
      message: 'Poubelle mise à jour avec succès'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la poubelle',
      error: error.message
    });
  }
});

// DELETE /api/bins/:id - Supprimer une poubelle
app.delete('/api/bins/:id', (req, res) => {
  try {
    const binIndex = bins.findIndex(b => b.id === req.params.id);
    if (binIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Poubelle non trouvée'
      });
    }

    const deletedBin = bins.splice(binIndex, 1)[0];
    
    res.json({
      success: true,
      data: deletedBin,
      message: 'Poubelle supprimée avec succès'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la poubelle',
      error: error.message
    });
  }
});

// GET /api/stats - Statistiques des poubelles
app.get('/api/stats', (req, res) => {
  try {
    const stats = {
      total: bins.length,
      plein: bins.filter(bin => bin.status === 'plein').length,
      moitie: bins.filter(bin => bin.status === 'moitie').length,
      vide: bins.filter(bin => bin.status === 'vide').length,
      averageCapacity: bins.reduce((sum, bin) => sum + bin.capacity, 0) / bins.length
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du calcul des statistiques',
      error: error.message
    });
  }
});

// Route de test
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Serveur Smart Bin Tracker opérationnel',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Gestion des erreurs 404
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée'
  });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur Smart Bin Tracker démarré sur le port ${PORT}`);
  console.log(`📊 API disponible sur http://localhost:${PORT}/api`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
});

module.exports = app;
