// Snow Shovel — Done by CorbinPlayz (github.com/ViktorDas1/SnowGame)
// Deployment config for Snow Shovel.
//
// `server` is the WebSocket URL of the Cloudflare Worker room backend, e.g.
//   export const CONFIG = { server: "wss://snowgame.<subdomain>.workers.dev/ws" };
//
// Leave it as "" for auto-detect:
//   - served by the Worker itself (workers.dev / wrangler dev / custom domain)
//     -> connects to the same origin at /ws
//   - served as static files (GitHub Pages) -> runs solo
//
// URL overrides: ?server=wss://... forces a backend, ?solo=1 forces solo.
export const CONFIG = {
  server: '',
};
