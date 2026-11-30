import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

if (window.location.protocol === 'http:' && window.location.hostname.includes('.s3-website-')) {
  window.location.replace('https://arcadia-login-v2.s3.us-east-1.amazonaws.com/index.html');
} else {
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

}
