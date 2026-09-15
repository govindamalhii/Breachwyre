import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

window.onerror = function(message, source, lineno, colno, error) {
  document.body.innerHTML = '<div style="color:red; padding:20px; font-family:monospace; background:black;"><h1>React Crash</h1><p>' + message + '</p><pre>' + (error ? error.stack : '') + '</pre></div>';
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
