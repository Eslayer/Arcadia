import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'

if (window.location.protocol === 'http:' && window.location.hostname.includes('.s3-website-')) {
  window.location.replace('https://arcadia-clientes-v2.s3.us-east-1.amazonaws.com/index.html');
} else {
// Capture the one-time session handoff before React mounts; do not send tokens to S3.
const session = new URLSearchParams(window.location.hash.slice(1));
if (session.has('arcadia_token') && session.has('arcadia_user')) {
  if (window.location.protocol === 'https:') {
    try {
      const user = JSON.parse(session.get('arcadia_user') || '');
      localStorage.setItem('token', session.get('arcadia_token') || '');
      localStorage.setItem('user', JSON.stringify(user));
    } catch { localStorage.removeItem('token'); localStorage.removeItem('user'); }
  }
  window.history.replaceState({}, document.title, window.location.pathname);
}
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)

}
