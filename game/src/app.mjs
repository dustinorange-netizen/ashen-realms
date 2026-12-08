// Web-standard Request/Response boundary; can later be adapted to Workers.
const headers = {
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};
const json = (value, status = 200, extra = {}) => new Response(JSON.stringify(value), {status, headers: {...headers, 'Content-Type': 'application/json; charset=utf-8', ...extra}});
export async function handle(request, { health, assets, origin, auth, characters, combat, equipment }) {
  try {
    const url = new URL(request.url);
    if (url.origin !== origin) return json({error:'invalid_origin'}, 403);
    if (request.headers.has('origin') && request.headers.get('origin') !== origin) return json({error:'invalid_origin'}, 403);
    if (auth && url.pathname.startsWith('/api/auth/')) return await auth(request,url.pathname,json);
    if (characters && url.pathname.startsWith('/api/characters')) return await characters(request,url.pathname,json);
    if (combat && url.pathname.startsWith('/api/combat')) return await combat(request,url.pathname,json);
    if (equipment && url.pathname.startsWith('/api/equipment')) return await equipment(request,url.pathname,json);
    if (request.method !== 'GET') return json({error:'method_not_allowed'}, 405, {Allow:'GET'});
    if (url.pathname === '/api/health') {
      const ready = await health();
      return ready === true ? json({status:'ok', stage:9.2, database:'ready'}) : json({status:'unavailable'}, 503);
    }
    if (Object.hasOwn(assets, url.pathname)) {
      const asset = assets[url.pathname];
      return new Response(asset.body, {headers:{...headers, 'Content-Type':asset.type}});
    }
    return json({error:'not_found'}, 404);
  } catch (error) {
    console.error('LOCAL_API_ERROR',request.method,new URL(request.url).pathname,error?.code??error?.name??'Error');
    return json({error:'service_unavailable'}, 503);
  }
}
