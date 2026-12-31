import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

// Last-resort error screen. Shows a generic message only: no stack traces or
// internals are exposed to visitors. Details go to the console for developers.
window.addEventListener('error', (event) => {
  console.error('Unhandled error:', event.error || event.message);
  const root = document.getElementById('root');
  if (root && !root.hasChildNodes()) {
    const box = document.createElement('div');
    box.style.cssText = 'padding:24px;font-family:sans-serif;color:#111315;background:#F6F6F4;min-height:100vh;';
    box.textContent = 'Something went wrong while loading BreachWyre. Please refresh the page.';
    root.appendChild(box);
  }
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
