# 🗑️ Smart Bin Tracker

Une application web full-stack React + Express pour le suivi en temps réel des poubelles intelligentes avec Google Maps API.

## 🚀 Fonctionnalités

- **Frontend React** avec Google Maps API
- **Backend Express** avec API REST
- **Carte interactive** avec Google Maps
- **Marqueurs colorés** selon l'état des poubelles :
  - 🔴 Rouge : Pleine (80-100%)
  - 🟠 Orange : À moitié (40-79%)
  - 🟢 Vert : Vide (0-39%)
- **InfoWindows** avec détails au clic
- **Actualisation en temps réel** via API Express
- **Légende interactive** avec statistiques
- **Design responsive** pour mobile et desktop
- **API REST complète** (GET, POST, PUT, DELETE)

## 📋 Prérequis

- Node.js (version 14 ou supérieure)
- npm ou yarn
- Clé API Google Maps

## 🛠️ Installation

1. **Cloner le projet**
   ```bash
   git clone <votre-repo>
   cd smart-bin-tracker
   ```

2. **Installer toutes les dépendances**
   ```bash
   npm run install:all
   ```

3. **Configurer les variables d'environnement**
   - Créer un fichier `.env.local` à la racine du projet :
   ```env
   REACT_APP_GOOGLE_MAPS_API_KEY=votre_cle_api_google_maps
   REACT_APP_API_URL=http://localhost:5000/api
   ```

## 🚀 Lancement

### Option 1 : Lancer tout en une fois (recommandé)
```bash
npm run dev
```
Cela lance simultanément le serveur Express (port 5000) et React (port 3000).

### Option 2 : Lancer séparément
```bash
# Terminal 1 - Serveur Express
npm run server:dev

# Terminal 2 - React
npm start
```

- **Frontend React** : [http://localhost:3000](http://localhost:3000)
- **Backend API** : [http://localhost:5000/api](http://localhost:5000/api)
- **Health Check** : [http://localhost:5000/api/health](http://localhost:5000/api/health)

## 📱 Utilisation

1. **Navigation** : Utilisez la souris ou les gestes tactiles pour naviguer sur la carte
2. **Zoom** : Molette de la souris ou pincement sur mobile
3. **Marqueurs** : Cliquez sur un marqueur pour voir les détails de la poubelle
4. **Légende** : Consultez la légende en haut à gauche pour comprendre les couleurs

## 🔧 API REST

### Endpoints disponibles

- `GET /api/bins` - Récupérer toutes les poubelles
- `GET /api/bins/:id` - Récupérer une poubelle par ID
- `POST /api/bins` - Créer une nouvelle poubelle
- `PUT /api/bins/:id` - Mettre à jour une poubelle
- `DELETE /api/bins/:id` - Supprimer une poubelle
- `GET /api/stats` - Statistiques des poubelles
- `GET /api/health` - Health check du serveur

### Structure des données

```json
{
  "id": "1",
  "name": "Poubelle Centre-ville",
  "lat": 48.8566,
  "lng": 2.3522,
  "status": "plein",
  "capacity": 85,
  "lastUpdate": "2024-01-15T10:30:00.000Z",
  "address": "Place de la Concorde, Paris",
  "type": "général"
}
```

### Statuts possibles
- `plein` : 80-100% de remplissage
- `moitie` : 40-79% de remplissage  
- `vide` : 0-39% de remplissage

### Types de poubelles
- `général` : Poubelle générale
- `recyclage` : Poubelle de recyclage

## 🎨 Personnalisation

### Modifier les couleurs des marqueurs
Éditez la fonction `getMarkerIcon()` dans `MapTracker.js`

### Ajouter de nouvelles poubelles
Modifiez le tableau `demoBins` dans `MapTracker.js` ou ajoutez des données dans Firebase

### Changer la zone par défaut
Modifiez la variable `center` dans `MapTracker.js`

## 📦 Scripts disponibles

### Frontend (React)
- `npm start` : Lance React en mode développement
- `npm run build` : Compile l'app pour la production
- `npm test` : Lance les tests

### Backend (Express)
- `npm run server` : Lance le serveur Express en production
- `npm run server:dev` : Lance le serveur Express en développement

### Full-stack
- `npm run dev` : Lance React + Express simultanément
- `npm run install:all` : Installe toutes les dépendances

## 🏗️ Structure du projet

```
smart-bin-tracker/
├── src/                    # Frontend React
│   ├── App.js             # Composant principal
│   ├── App.css            # Styles globaux
│   ├── MapTracker.js      # Composant carte avec marqueurs
│   ├── MapTracker.css     # Styles de la carte
│   ├── index.js           # Point d'entrée React
│   └── index.css          # Styles de base
├── server/                 # Backend Express
│   ├── server.js          # Serveur Express principal
│   ├── package.json       # Dépendances du serveur
│   └── env.example        # Variables d'environnement serveur
├── package.json           # Configuration React + scripts
├── .env.local.example     # Variables d'environnement React
└── README.md              # Documentation
```

## 🚨 Bonnes pratiques pour hackathon

### Performance
- ✅ Lazy loading des composants
- ✅ Mémorisation des callbacks avec `useCallback`
- ✅ Optimisation des re-renders

### Code
- ✅ Composants réutilisables
- ✅ Gestion d'erreurs robuste
- ✅ Fallback pour données manquantes

### UX/UI
- ✅ Design responsive
- ✅ Loading states
- ✅ Feedback visuel clair
- ✅ Légende intuitive

## 🔍 Dépannage

### Erreur "Google Maps API key not found"
- Vérifiez que votre clé API est dans le fichier `.env`
- Assurez-vous que l'API Maps JavaScript est activée

### Carte ne se charge pas
- Vérifiez votre connexion internet
- Vérifiez que la clé API est valide
- Consultez la console du navigateur pour les erreurs

### Données Firebase non chargées
- Vérifiez la configuration Firebase
- L'app utilisera automatiquement les données de démonstration

## 📄 Licence

MIT License - Libre d'utilisation pour vos projets

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à :
- Signaler des bugs
- Proposer des améliorations
- Ajouter de nouvelles fonctionnalités

---

**Développé avec ❤️ pour le hackathon Smart City**
# smart-bin-tracker
