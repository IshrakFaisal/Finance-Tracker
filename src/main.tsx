import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { initializeDatabase } from './db';
import './index.css';
import { App } from './App';

initializeDatabase().catch((error) => {
  console.error('Failed to initialize local database', error);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
);
