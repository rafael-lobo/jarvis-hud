Add a Vite dev-server proxy to fix a CORS issue in the Jarvis Hub project at /home/lobo/projects/jarvis-hud/

## The CORS problem
The React frontend runs on http://localhost:5173 (Vite dev server) and makes REST fetch calls directly to the Hermes backend at http://localhost:8000. The browser blocks these because the Hermes backend does NOT return the 'Access-Control-Allow-Origin' CORS header.

Errors seen in browser console:
- "Access to fetch at 'http://localhost:8000/api/audio/transcribe' from origin 'http://localhost:5173' has been blocked by CORS policy"
- "Access to fetch at 'http://localhost:8000/api/sessions/...' from origin 'http://localhost:5173' has been blocked by CORS policy"
- "Transcribe error: TypeError: Failed to fetch"

The WebSocket connection to ws://localhost:8000/api/ws DOES work (WebSockets are not CORS-restricted). Only the REST fetch calls are blocked.

## The fix: Vite server proxy
Configure vite.config.ts 'server.proxy' so that requests to the '/api' prefix on the 5173 origin are forwarded server-side to http://localhost:8000. The browser then only talks to the same origin (5173), so no CORS is involved, and Vite relays to Hermes.

This must NOT modify the Hermes backend and must NOT expose it to 0.0.0.0 (keep Hermes on 127.0.0.1).

## Implementation steps
1. Edit vite.config.ts — add to the existing defineConfig:
   ```
   server: {
     port: 5173,
     host: '0.0.0.0',
     proxy: {
       '/api': {
         target: 'http://localhost:8000',
         changeOrigin: true,
         secure: false,
       },
     },
   },
   ```
   (keep the existing port/host settings; just add the proxy)

2. Update src/services/hermesApi.ts so REST calls go through the proxied path. The simplest robust approach: keep defaultConfig but change how requests are made so that /api/* REST calls hit the relative '/api/...' on the 5173 origin (which Vite proxies to 8000). 

   CRITICAL: The dashboard of Hermes ALSO serves its own SPA at http://localhost:8000/ and its own /api. But our proxy target is the Hermes backend itself, so the paths line up (/api/audio/transcribe on 5173 -> /api/audio/transcribe on 8000). This is correct.

   However, the WebSocket auth token fetch (fetchAuthToken) fetches 'http://localhost:8000/' root HTML to read __HERMES_SESSION_TOKEN__. That fetch will ALSO be CORS-blocked from origin 5173! So fetchAuthToken must also go through the proxy: fetch('/') on the 5173 origin would hit the Vite app not Hermes. 

   So decide carefully how to handle fetchAuthToken. Options:
   (a) Proxy the root '/' too (add a second proxy entry '/' -> localhost:8000). But that would proxy the frontend's own HTML request... Actually Vite serves index.html at '/' from its own dist. A '/' proxy would break app loading. Do NOT proxy '/'.
   (b) For fetchAuthToken, proxy a specific path. You could configure the Hermes dashboard to serve the token, OR add a dedicated proxy path. The cleanest: add a proxy entry for a path that maps to the Hermes root. But Hermes root is '/'. 
   
   Simplest correct solution: proxy '/api/*' (works for transcribe + sessions since those are under /api). For fetchAuthToken, instead of reading the root HTML, note that the token is exposed elsewhere OR handle CORS for that one call differently.

   Investigate what the cleanest approach is. The key requirement: the REST API calls (/api/audio/transcribe, /api/sessions/{id}/messages) must work via proxy, and the token must still be obtainable.

   One clean option: keep config.baseUrl and wsUrl as-is for the WebSocket (ws://localhost:8000/api/ws works), but change REST fetch calls and fetchAuthToken to use a base URL that goes through the proxy. E.g. define baseUrl as '' (relative) so fetch('/api/audio/transcribe') hits 5173 which proxies to 8000. For fetchAuthToken, since it needs the token from Hermes, you could reconsider — maybe the token can be passed via the const defaultConfig rather than fetched, OR you proxy a dedicated path.

   Investigate and implement the cleanest working solution. Do NOT modify the Hermes backend. Do NOT enable permissive CORS on Hermes.

3. Verify: npm run build && npx tsc --noEmit both pass.
4. The dev server must restart for the vite proxy to take effect.

Do the fix properly. Read the current files first.
