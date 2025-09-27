# 🗑️ Smart Bin Tracker

Une application web React pour le suivi en temps réel des poubelles intelligentes avec Leaflet.js et Firebase Realtime Database.

## 🚀 Fonctionnalités

- **Frontend React** avec Leaflet.js (open-source)
- **Backend Firebase** Realtime Database
- **Carte interactive** avec OpenStreetMap
- **Marqueurs colorés** selon l'état des poubelles :
  - 🔴 Rouge : Pleine (80-100%)
  - 🟠 Orange : À moitié (40-79%)
  - 🟢 Vert : Vide (0-39%)
- **Popups** avec détails au clic
- **Actualisation en temps réel** via Firebase
- **Légende interactive** avec statistiques
- **Design responsive** pour mobile et desktop
- **Marqueurs personnalisés** avec animations

## 📋 Prérequis

- Node.js (version 14 ou supérieure)
- npm ou yarn
- Compte Firebase (optionnel pour les données de démonstration)

## 🛠️ Installation

1. **Cloner le projet**
   ```bash
   git clone <votre-repo>
   cd smart-bin-tracker
   ```

2. **Installer les dépendances**
   ```bash
   npm install
   ```

3. **Configurer Firebase (optionnel)**
   - Ouvrir `src/firebaseConfig.js`
   - Remplacer les valeurs par votre configuration Firebase
   - Si non configuré, l'app utilisera des données de démonstration

## 🚀 Lancement

```bash
npm start
```

L'application s'ouvrira sur [http://localhost:3000](http://localhost:3000)

## 📱 Utilisation

1. **Navigation** : Utilisez la souris ou les gestes tactiles pour naviguer sur la carte
2. **Zoom** : Molette de la souris ou pincement sur mobile
3. **Marqueurs** : Cliquez sur un marqueur pour voir les détails de la poubelle
4. **Légende** : Consultez la légende en haut à gauche pour comprendre les couleurs

## 🔧 Configuration Firebase

### Structure des données

```json
{
  "bins": {
    "1": {
      "name": "Poubelle Centre-ville",
      "lat": 48.8566,
      "lng": 2.3522,
      "status": "plein",
      "capacity": 85,
      "lastUpdate": "2024-01-15T10:30:00.000Z",
      "address": "Place de la Concorde, Paris",
      "type": "général"
    }
  }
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
Éditez la fonction `createCustomIcon()` dans `MapTracker.js`

### Ajouter de nouvelles poubelles
Modifiez le tableau `demoBins` dans `MapTracker.js` ou ajoutez des données dans Firebase

### Changer la zone par défaut
Modifiez la variable `center` dans `MapTracker.js`

### Changer le style de carte
Modifiez l'URL de la `TileLayer` dans `MapTracker.js`

## 📦 Scripts disponibles

- `npm start` : Lance React en mode développement
- `npm run build` : Compile l'app pour la production
- `npm test` : Lance les tests

## 🏗️ Structure du projet

```
smart-bin-tracker/
├── src/                    # Frontend React
│   ├── App.js             # Composant principal
│   ├── App.css            # Styles globaux
│   ├── MapTracker.js      # Composant carte avec Leaflet
│   ├── MapTracker.css     # Styles de la carte
│   ├── firebaseConfig.js  # Configuration Firebase
│   ├── index.js           # Point d'entrée React
│   └── index.css          # Styles de base
├── package.json           # Configuration React
└── README.md              # Documentation
```

## 🚨 Bonnes pratiques pour hackathon

### Performance
- ✅ Lazy loading des composants
- ✅ Mémorisation des callbacks avec `useCallback`
- ✅ Optimisation des re-renders
- ✅ Marqueurs personnalisés légers

### Code
- ✅ Composants réutilisables
- ✅ Gestion d'erreurs robuste
- ✅ Fallback pour données manquantes
- ✅ Configuration Firebase flexible

### UX/UI
- ✅ Design responsive
- ✅ Loading states
- ✅ Feedback visuel clair
- ✅ Légende intuitive
- ✅ Animations fluides

## 🔍 Dépannage

### Carte ne se charge pas
- Vérifiez votre connexion internet
- Consultez la console du navigateur pour les erreurs
- Vérifiez que les styles Leaflet sont chargés

### Données Firebase non chargées
- Vérifiez la configuration Firebase
- L'app utilisera automatiquement les données de démonstration

### Marqueurs ne s'affichent pas
- Vérifiez que les données sont bien chargées
- Consultez la console pour les erreurs de rendu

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
