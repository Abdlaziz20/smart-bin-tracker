import React from 'react';
import MapTracker from './MapTracker';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>🗑️ Smart Bin Tracker</h1>
        <p>Suivi en temps réel des poubelles intelligentes</p>
      </header>
      <main className="App-main">
        <MapTracker />
      </main>
    </div>
  );
}

export default App;
