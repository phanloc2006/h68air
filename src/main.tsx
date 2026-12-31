import React from 'react';
import ReactDOM from 'react-dom/client';
import { installTauriHero68Bridge } from './services/tauriBridge';
import App from './App';
import './index.css';

installTauriHero68Bridge();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
