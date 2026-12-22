import React from 'react';
import ReactDOM from 'react-dom/client';

import '@/src/bubbles/styles/ecb-base.css';
import { installShapeStyles } from '@/src/engine/shapeStyles';

import App from './App.tsx';

import './style.css';

installShapeStyles();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
