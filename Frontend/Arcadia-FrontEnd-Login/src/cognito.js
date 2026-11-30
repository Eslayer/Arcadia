const domain = import.meta.env.VITE_COGNITO_DOMAIN;
const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
const callback = import.meta.env.VITE_COGNITO_REDIRECT_URI;
const storageKey = 'arcadia.pkce';
let callbackPromise;
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
export async function startGoogleLogin() {
  if (location.origin !== new URL(callback).origin) { location.replace(callback); return; }
  const verifier = random(), state = random();
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  sessionStorage.setItem(storageKey, JSON.stringify({verifier,state}));
  const params = new URLSearchParams({client_id:clientId, response_type:'code', redirect_uri:callback, scope:'openid email profile', identity_provider:'Google', state, code_challenge:challenge, code_challenge_method:'S256', prompt:'select_account'});
  location.assign(domain + '/oauth2/authorize?' + params);
}
function claims(token) {
  const value = token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value), c=>c.charCodeAt(0))));
}
export function redirectSession(token, user, admin) {
  const target = new URL(admin ? import.meta.env.VITE_ADMIN_URL : import.meta.env.VITE_CLIENTES_URL);
  if (target.protocol !== 'https:') throw new Error('La sesion requiere HTTPS.');
  target.hash = new URLSearchParams({arcadia_token:token, arcadia_user:JSON.stringify(user)}).toString();
  location.replace(target.href);
}
export function finishGoogleLogin() {
  if (callbackPromise) return callbackPromise;
  const p = new URLSearchParams(location.search);
  if (!p.has('code') && !p.has('error')) return Promise.resolve(false);
  callbackPromise = (async () => {
    const pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    sessionStorage.removeItem(storageKey);
    history.replaceState({}, document.title, location.pathname);
    if (!pending || p.get('state') !== pending.state) throw new Error('Sesion OAuth no valida. Inicia sesion nuevamente desde el Login HTTPS.');
    if (p.has('error')) throw new Error(p.get('error_description') || p.get('error'));
    const res = await fetch(domain + '/oauth2/token', {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams({grant_type:'authorization_code',client_id:clientId,redirect_uri:callback,code:p.get('code'),code_verifier:pending.verifier})});
    const data = await res.json();
    if (!res.ok || !data.access_token || !data.id_token) throw new Error(data.error_description || data.error || 'No se pudieron obtener los tokens');
    const id = claims(data.id_token), access = claims(data.access_token);
    // Claims for UI navigation only. The API must verify the token and permissions.
    const admin = Array.isArray(access['cognito:groups']) && access['cognito:groups'].includes('ADMIN');
    const user = {id:id.sub,nombre:id.name || id.email?.split('@')[0] || 'Usuario Google',email:id.email,rol:admin?'Admin':'Cliente'};
    redirectSession(data.access_token,user,admin);
    return true;
  })();
  return callbackPromise;
}
