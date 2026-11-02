'use strict';

const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {promisify}=require('node:util');
const {GAMES,EVENTS}=require('./registry.cjs');
const {createVisitorEngines}=require('./visitors.cjs');
const {Players}=require('./players.cjs');
const {CustomGames,MAX_GAMES}=require('./custom-games.cjs');
const {rewriteOutgoing,rewriteIncoming,rewriteCookie,rewriteLocation}=require('./rewrite.cjs');

const scrypt=promisify(crypto.scrypt);
const ROOT=path.join(__dirname,'..');
const PUBLIC=path.join(__dirname,'public');
const VERSION=require('../package.json').version;
const TYPES={
 '.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8',
 '.json':'application/json; charset=utf-8','.map':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.csv':'text/csv; charset=utf-8',
 '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.ico':'image/x-icon','.bmp':'image/bmp',
 '.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.oga':'audio/ogg','.m4a':'audio/mp4','.aac':'audio/aac','.mp4':'video/mp4','.webm':'video/webm',
 '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.wasm':'application/wasm',
 '.data':'application/octet-stream','.bin':'application/octet-stream','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.atlas':'text/plain; charset=utf-8','.fnt':'text/plain; charset=utf-8','.unityweb':'application/octet-stream','.br':'application/octet-stream','.gz':'application/gzip'
};
const HUB_CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'";
/* Game tambahan hasil unggahan boleh memakai pola umum game HTML5 (inline
   script, eval, wasm, CDN https). Hanya pemegang ADMIN_PIN yang bisa unggah. */
const PLAY_CSP="default-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https: wss: data: blob:; font-src 'self' data: https:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'";
/* CDN Hostinger (hcdn) mengganti header Content-Security-Policy dengan
   "upgrade-insecure-requests", jadi kebijakan yang sama juga ditanam sebagai
   <meta http-equiv> di setiap halaman HTML. Direktif yang tidak berlaku di
   meta (frame-ancestors, sandbox, report-*) dibuang; X-Frame-Options tetap
   dikirim sebagai header. */
function withMetaCsp(html,policy){
 if(!policy||/http-equiv=["']Content-Security-Policy["']/i.test(html))return html;
 const content=String(policy).split(';').map(part=>part.trim()).filter(part=>part&&!/^(?:frame-ancestors|sandbox|report-uri|report-to)\b/i.test(part)).join('; ');
 const tag=`<meta http-equiv="Content-Security-Policy" content="${content.replace(/"/g,'&quot;')}">`;
 return /<head[^>]*>/i.test(html)?html.replace(/<head[^>]*>/i,match=>`${match}${tag}`):tag+html;
}

const HOP=new Set(['connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade']);
const VISITOR_COOKIE='gamysuf_vid';
const ADMIN_COOKIE='gamysuf_admin';
const ADMIN_TTL=8*60*60*1000;
const GAME_SESSION_TTL=12*60*60*1000;
const fail=(message,status=400)=>Object.assign(new Error(message),{status});

function cookieValue(req,name){
 for(const part of String(req.headers.cookie||'').split(';')){
  const index=part.indexOf('=');
  if(index>0&&part.slice(0,index).trim()===name)return part.slice(index+1).trim();
 }
 return null;
}

function readBody(req,limit){
 return new Promise((resolve,reject)=>{
  const chunks=[];let size=0;
  req.on('data',chunk=>{
   size+=chunk.length;
   if(size>limit){reject(fail('Berkas terlalu besar.',413));req.destroy();return;}
   chunks.push(chunk);
  });
  req.on('end',()=>resolve(Buffer.concat(chunks)));
  req.on('error',reject);
 });
}

/* auth.json setiap game ditulis ulang dari ADMIN_PIN pada setiap start, jadi
   password/PIN bawaan di kode game tidak pernah berlaku di cloud. Tanpa
   ADMIN_PIN, diisi rahasia acak (tidak ada yang bisa masuk). */
async function seedGameAuth(slug,dataDir,pin){
 const secret=pin||crypto.randomBytes(24).toString('hex');
 const salt=crypto.randomBytes(24).toString('hex');
 const hash=(await scrypt(secret,salt,64)).toString('hex');
 const record=slug==='spin'?{username:'johan123',salt,hash}:{salt,hash};
 fs.writeFileSync(path.join(dataDir,'auth.json'),JSON.stringify(record),{mode:0o600});
}

async function createHub({dataDir,port=0,host='127.0.0.1',adminPin=null,heartPin=null,slingOrigin=null,local=false,allowedHosts=null,now=()=>Date.now(),rng}={}){
 if(!dataDir)throw new Error('dataDir wajib diisi.');
 fs.mkdirSync(dataDir,{recursive:true});
 const pinValid=typeof adminPin==='string'&&/^\d{6,12}$/.test(adminPin);
 if(adminPin&&!pinValid)console.error('ADMIN_PIN harus 6-12 digit angka. Semua dashboard dikunci sampai diperbaiki.');
 const hostAllow=new Set(String(allowedHosts||'').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean));
 const players=new Players(path.join(dataDir,'hub','players.json'),{now});
 const custom=new CustomGames(path.join(dataDir,'hub'));
 const mounts=new Map();
 const hostingerListen=http.Server.prototype.listen;
 const nativeListen=require('node:net').Server.prototype.listen;
 try{
  http.Server.prototype.listen=nativeListen;
  for(const game of GAMES){
   const gameDir=path.join(ROOT,'games',game.slug);
   const gameData=path.join(dataDir,'games',game.slug);
   fs.mkdirSync(gameData,{recursive:true});
   // Public booth code is scoped to Game 5; Studio and other games keep their configured credential.
   const gamePin=game.slug==='heart'&&typeof heartPin==='string'&&/^\d{4,12}$/.test(heartPin)?heartPin:adminPin;
   await seedGameAuth(game.slug,gameData,pinValid?gamePin:null);
   const {createApp}=require(path.join(gameDir,'server.cjs'));
   const {Engine}=require(path.join(gameDir,'core','engine.cjs'));
   const visitors=createVisitorEngines({Engine,options:real=>game.engineOptions?.(real)||{},now});
   const boothOrigin=game.slug==='sling'?slingOrigin:null;
   const boothOptions=boothOrigin?{hostedBooth:true,publicOrigin:boothOrigin,host:'127.0.0.1'}:{};
   const app=await createApp({...boothOptions,dataDir:gameData,port:0,rng,cloud:{engineFor:(req,real)=>visitors.get(req.headers['x-gamysuf-visitor'],real),sessionTtlMs:GAME_SESSION_TTL}});
   const handler=app.server.listeners('request')[0];
    const validOrigin=(app.origin&&!app.origin.includes('undefined'))?app.origin:`http://127.0.0.1:${4300+mounts.size}`;
    mounts.set(game.slug,{game,app,visitors,handler,boothOrigin,origin:validOrigin,prefix:`/g/${game.slug}`});
  }
 }finally{
  http.Server.prototype.listen=hostingerListen;
 }
 const builtinSlugs=GAMES.map(game=>game.slug);

 function cardsOf(mount){
  const seen=new Set();
  return mount.game.cards(mount.app.engine.state).filter(card=>!seen.has(card.cardId)&&seen.add(card.cardId)).map(card=>({...card,key:`${mount.game.slug}:${card.cardId}`,image:card.image?mount.prefix+card.image:null}));
 }
 const totalCards=()=>[...mounts.values()].reduce((sum,mount)=>sum+cardsOf(mount).length,0);

 const adminSessions=new Map();
 let attempts=0,lockUntil=0;
 function adminToken(req){
  const token=cookieValue(req,ADMIN_COOKIE);
  const session=token&&adminSessions.get(token);
  if(!session||session.expires<now()){if(token)adminSessions.delete(token);return null;}
  session.expires=now()+ADMIN_TTL;
  return token;
 }
 function requireAdmin(req){if(!adminToken(req))throw fail('Sesi Studio berakhir. Masukkan PIN kembali.',401);}

 function publicGame(game){
  const event=game.eventGroup&&EVENTS[game.eventGroup]?{eventGroup:game.eventGroup,quickStart:game.quickStart||game.howTo.slice(0,3),staffUrl:`/g/${game.slug}/${game.admin.path}`}:{};
  return {slug:game.slug,title:game.title,brandTitle:game.brandTitle,event:game.event,mechanic:game.mechanic,accent:game.accent,cover:game.cover,tagline:game.tagline,description:game.description,howTo:game.howTo,tips:game.tips,controls:game.controls,url:`/g/${game.slug}/`,builtin:true,...event};
 }
 // Hanya event yang masih punya game tampil; game tersembunyi tidak membuat grup kosong.
 function publicEvents(games){
  return Object.fromEntries(Object.values(EVENTS).map(event=>[event.id,{...event,games:games.filter(game=>game.eventGroup===event.id).map(game=>game.slug)}]).filter(([,event])=>event.games.length));
 }
 function publicCustom(game){
  return {slug:game.id,title:game.title,brandTitle:game.title,event:game.subtitle,mechanic:game.tags.join(' · '),accent:game.color,cover:game.cover,tagline:game.subtitle,description:game.description,howTo:game.howTo,tips:[],controls:[],url:game.type==='link'?game.url:`/play/${game.id}/`,external:game.type==='link',builtin:false};
 }

 function send(ctx,status,body,headers={}){
  const payload=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body));
  const out={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers,'Content-Length':payload.length};
  const cookies=[...(out['Set-Cookie']?[].concat(out['Set-Cookie']):[]),...ctx.cookies];
  delete out['Set-Cookie'];
  if(cookies.length)out['Set-Cookie']=cookies;
  ctx.res.writeHead(status,out);
  ctx.res.end(ctx.req.method==='HEAD'?undefined:payload);
 }

 function serveFile(ctx,file,{csp=HUB_CSP,cache='public, max-age=86400',transform=null}={}){
  if(!file||!fs.existsSync(file)||!fs.statSync(file).isFile())return notFound(ctx);
  const type=TYPES[path.extname(file).toLowerCase()];
  if(!type)return notFound(ctx);
  const headers={'Content-Type':type,'Cache-Control':/text\/html/.test(type)?'no-cache':cache,'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
  if(/text\/html/.test(type)){
   const html=fs.readFileSync(file,'utf8');
   return send(ctx,200,Buffer.from(withMetaCsp(transform?transform(html):html,csp)),headers);
  }
  const size=fs.statSync(file).size;
  const cookies=ctx.cookies.length?{'Set-Cookie':ctx.cookies}:{};
  ctx.res.writeHead(200,{...headers,...cookies,'Content-Length':size});
  if(ctx.req.method==='HEAD')return ctx.res.end();
  fs.createReadStream(file).pipe(ctx.res);
 }

 function notFound(ctx){
  if(ctx.pathname.startsWith('/hub-api/'))return send(ctx,404,{error:'Rute tidak ditemukan.'});
  return send(ctx,404,Buffer.from('<!doctype html><meta charset="utf-8"><title>Tidak ditemukan · Gamysuf</title><body style="font-family:sans-serif;background:#14060d;color:#fff7f8;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h1>404</h1><p>Halaman ini tidak ada di arcade.</p><a style="color:#f9a2c1" href="/">Kembali ke Gamysuf</a></div>'),{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"});
 }

 function recordResult(ctx,mount,route,text){
  try{
   const json=JSON.parse(text);
   if((json.demo??json.ticket?.demo)===false)return;
   const outcome=mount.game.extract(route,json);
   if(!outcome)return;
   const key=json.bonusRequestId||json.requestId||json.id||json.ticket?.id;
   if(!key)return;
   players.record(ctx.vid,{slug:mount.game.slug,outcome:{...outcome,image:outcome.image?mount.prefix+outcome.image:null},requestKey:`${mount.game.slug}:${key}`,totalCards:totalCards(),builtinSlugs});
  }catch(error){console.error(`Gagal mencatat hasil ${mount.game.slug}: ${error.message}`);}
 }

 
  function dispatchInMemory(handler,{method='GET',url='/',headers={},body=null}){
   return new Promise((resolve,reject)=>{
    const {Readable,Writable}=require('node:stream');
    const streamReq=new Readable({
     read(){
      if(body)this.push(body);
      this.push(null);
     }
    });
    streamReq.method=method;
    streamReq.url=url;
    streamReq.headers=headers;

    let statusCode=200;
    const resHeaders={};
    const chunks=[];
    const streamRes=new Writable({
     write(chunk,enc,cb){
      chunks.push(Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk));
      cb();
     }
    });
    streamRes.headersSent=false;
    streamRes.setHeader=(k,v)=>{
     const lk=k.toLowerCase();
     if(lk==='set-cookie'){
      if(!resHeaders[lk])resHeaders[lk]=[];
      if(Array.isArray(v))resHeaders[lk].push(...v);
      else resHeaders[lk].push(v);
     }else{
      resHeaders[lk]=v;
     }
    };
    streamRes.getHeader=k=>resHeaders[k.toLowerCase()];
    streamRes.writeHead=(code,a,b)=>{
     statusCode=code;
     streamRes.headersSent=true;
     const hdrs=typeof a==='object'&&a!==null?a:typeof b==='object'&&b!==null?b:{};
     for(const [k,v] of Object.entries(hdrs))streamRes.setHeader(k,v);
    };
    streamRes.on('finish',()=>{
     resolve({
      statusCode,
      headers:resHeaders,
      body:Buffer.concat(chunks)
     });
    });
    streamRes.on('error',reject);
    try{
     handler(streamReq,streamRes);
    }catch(err){
     reject(err);
    }
   });
  }

  async function proxy(ctx,mount,rest){
  const {req,res}=ctx;
  const route=rest.split('?')[0]||'/';
  const origin=req.headers.origin;
  if(mount.boothOrigin&&ctx.host!==new URL(mount.boothOrigin).host){
   if(['GET','HEAD'].includes(req.method)&&ctx.host==='www.'+new URL(mount.boothOrigin).host){
    res.writeHead(308,{Location:mount.boothOrigin+mount.prefix+rest});return res.end();
   }
   throw fail('Host booth tidak cocok.',403);
  }
  if(mount.boothOrigin&&origin&&origin!==mount.boothOrigin)throw fail('Origin booth tidak cocok.',403);
  const sameOrigin=origin===`https://${ctx.host}`||origin===`http://${ctx.host}`;
  if(!['GET','HEAD'].includes(req.method)&&!sameOrigin)throw fail('Permintaan harus berasal dari situs ini.',403);
  if(!pinValid&&mount.game.loginRoutes.includes(route))throw fail('Dashboard terkunci: isi ADMIN_PIN (6-12 digit angka) di Environment variables hosting, lalu redeploy.',503);
  const headers={};
  for(const [key,value] of Object.entries(req.headers)){
   if(HOP.has(key)||key.startsWith('x-gamysuf-')||['host','origin','referer','accept-encoding','cookie'].includes(key))continue;
   headers[key]=value;
  }
  const cookies=String(req.headers.cookie||'').split(';').map(part=>part.trim()).filter(part=>part&&!part.startsWith(`${ADMIN_COOKIE}=`)&&!part.startsWith(`${VISITOR_COOKIE}=`));
  if(cookies.length)headers.cookie=cookies.join('; ');
  const targetOrigin=mount.boothOrigin||mount.origin;
   headers.host=new URL(targetOrigin).host;
   if(origin&&sameOrigin)headers.origin=targetOrigin;
   headers['x-gamysuf-visitor']=ctx.vid;
   let body=null;
   if(!['GET','HEAD'].includes(req.method)){
    const limit=route.endsWith('/restore')?320*1024*1024:/upload|prize/.test(route)?16*1024*1024:2*1024*1024;
    body=await readBody(req,limit);
    if(/json/i.test(req.headers['content-type']||''))body=Buffer.from(rewriteIncoming(body.toString('utf8'),mount.prefix));
    headers['content-length']=String(body.length);
   }

   const upstreamResult=await dispatchInMemory(mount.handler,{
    method:req.method,
    url:rest,
    headers,
    body
   });

   const type=String(upstreamResult.headers['content-type']||'');
   const out={};
   for(const [key,value] of Object.entries(upstreamResult.headers))if(!HOP.has(key)&&key!=='content-length'&&key!=='set-cookie')out[key]=value;
   const setCookies=[...(upstreamResult.headers['set-cookie']?[].concat(upstreamResult.headers['set-cookie']):[]).map(cookie=>rewriteCookie(cookie,mount.prefix,ctx.secure)),...ctx.cookies];
   if(setCookies.length)out['set-cookie']=setCookies;
   if(out.location)out.location=rewriteLocation(out.location,mount.prefix);

   if(!/text\/html|text\/css|javascript|application\/json/i.test(type)||req.method==='HEAD'){
    if(upstreamResult.headers['content-length'])out['content-length']=upstreamResult.headers['content-length'];
    res.writeHead(upstreamResult.statusCode,out);
    if(req.method!=='HEAD')res.end(upstreamResult.body);
    else res.end();
    return;
   }

   let text=upstreamResult.body.toString('utf8');
   if(upstreamResult.statusCode===200&&req.method==='POST'&&mount.game.resultRoutes.includes(route))recordResult(ctx,mount,route,text);
   text=rewriteOutgoing(text,mount.prefix);
   if(/text\/html/i.test(type)){
    text=withMetaCsp(text,upstreamResult.headers['content-security-policy']);
    if(route==='/'||route==='/index.html')text=text.replace(/<\/head>/i,`<script src="/hub/js/theme.js?v=${VERSION}" data-game="${mount.game.slug}"></script><link rel="stylesheet" href="/hub/css/game-theme.css?v=${VERSION}"><link rel="stylesheet" href="/hub/css/gamebar.css?v=${VERSION}"><script defer src="/hub/js/inject.js?v=${VERSION}" data-game="${mount.game.slug}"></script></head>`);
   }
   const buffer=Buffer.from(text,'utf8');
   out['content-length']=String(buffer.length);
   res.writeHead(upstreamResult.statusCode,out);
   res.end(buffer);
 }

 function checkPost(ctx){
  const {req}=ctx;
  const origin=req.headers.origin;
  if(origin!==`https://${ctx.host}`&&origin!==`http://${ctx.host}`)throw fail('Permintaan harus berasal dari situs ini.',403);
  if(req.headers['x-gamysuf-client']!=='hub'||!String(req.headers['content-type']||'').startsWith('application/json'))throw fail('Permintaan harus berasal dari aplikasi.',403);
 }

 async function hubApi(ctx){
  const {req,url}=ctx;
  const route=ctx.pathname;
  let body={};
  if(req.method==='POST'){
   checkPost(ctx);
   const limit=route==='/hub-api/admin/game/zip'?120*1024*1024:route==='/hub-api/admin/game/cover'?8*1024*1024:256*1024;
   const raw=await readBody(req,limit);
   try{body=JSON.parse(raw.toString('utf8')||'{}');}catch{throw fail('JSON tidak valid.');}
  }else if(req.method!=='GET')throw fail('Metode tidak diizinkan.',405);
  const post=()=>{if(req.method!=='POST')throw fail('Gunakan POST.',405);};
  const settings=custom.settings();

  if(route==='/hub-api/catalog'){
   const games=GAMES.filter(game=>!settings.hidden.includes(game.slug)).map(game=>({...publicGame(game),cards:cardsOf(mounts.get(game.slug)).length}));
   return send(ctx,200,{version:VERSION,games,events:publicEvents(games),custom:custom.list().map(publicCustom),slots:Math.max(0,MAX_GAMES-custom.list({includeDrafts:true}).length),settings:{announcement:settings.announcement,announcementLink:settings.announcementLink,featured:settings.featured},totals:{cards:totalCards(),players:players.stats().players}});
  }
  if(route==='/hub-api/me'&&req.method==='GET'){
   const since=Number(url.searchParams.get('since'))||0;
   return send(ctx,200,{...players.view(ctx.vid,{since}),recoveryCode:ctx.vid});
  }
  if(route==='/hub-api/me'){post();players.setProfile(ctx.vid,body);return send(ctx,200,{...players.view(ctx.vid),recoveryCode:ctx.vid});}
  if(route==='/hub-api/me/restore'){
   post();
   const code=String(body.code||'').toLowerCase().replace(/[^a-f0-9]/g,'');
   if(!/^[a-f0-9]{32}$/.test(code)||!players.has(code))throw fail('Kode pemulihan tidak ditemukan.',404);
   ctx.vid=code;
   ctx.cookies=[`${VISITOR_COOKIE}=${code}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${ctx.secure?'; Secure':''}`];
   return send(ctx,200,{...players.view(code),recoveryCode:code});
  }
  if(route==='/hub-api/leaderboard'){
   const range=url.searchParams.get('range')==='all'?'all':'week';
   return send(ctx,200,players.leaderboard(range,ctx.vid));
  }
  if(route==='/hub-api/album'){
   const owned=new Map(players.view(ctx.vid).cards.map(card=>[card.key,card]));
   const games=GAMES.filter(game=>!settings.hidden.includes(game.slug)).map(game=>({slug:game.slug,title:game.title,accent:game.accent,cards:cardsOf(mounts.get(game.slug)).map(card=>({key:card.key,name:card.name,rarity:card.rarity,image:card.image,owned:owned.has(card.key),count:owned.get(card.key)?.count||0}))}));
   return send(ctx,200,{games,total:totalCards(),owned:owned.size});
  }
  if(route==='/hub-api/login'){
   post();
   if(!pinValid)throw fail('Studio terkunci: isi ADMIN_PIN (6-12 digit angka) di Environment variables hosting.',503);
   if(now()<lockUntil)throw fail('Terlalu banyak percobaan. Tunggu 60 detik.',429);
   const pin=String(body.pin??'');
   const ok=pin.length===adminPin.length&&crypto.timingSafeEqual(Buffer.from(pin),Buffer.from(adminPin));
   if(!ok){attempts++;if(attempts>=5){attempts=0;lockUntil=now()+60000;throw fail('Lima PIN salah. Studio dikunci 60 detik.',429);}throw fail(`PIN salah. Sisa percobaan: ${5-attempts}.`,401);}
   attempts=0;
   const token=crypto.randomBytes(32).toString('hex');
   adminSessions.set(token,{expires:now()+ADMIN_TTL});
   return send(ctx,200,{ok:true},{'Set-Cookie':`${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict${ctx.secure?'; Secure':''}`});
  }
  if(route==='/hub-api/logout'){post();const token=cookieValue(req,ADMIN_COOKIE);adminSessions.delete(token);return send(ctx,200,{ok:true},{'Set-Cookie':`${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`});}

  if(route.startsWith('/hub-api/admin/')){
   requireAdmin(req);
   const known=GAMES.map(game=>game.slug);
   if(route==='/hub-api/admin/state'){
    return send(ctx,200,{
     version:VERSION,
     settings:custom.settings(),
     custom:custom.list({includeDrafts:true}),
     maxCustom:MAX_GAMES,
     stats:players.stats(),
     leaderboard:players.leaderboard('week',null,10),
     games:GAMES.map(game=>{const mount=mounts.get(game.slug);const view=mount.app.engine.view();return {slug:game.slug,title:game.title,event:game.event,mode:view.settings?.mode,paused:Boolean(view.settings?.paused),adminUrl:`/g/${game.slug}/${game.admin.path}`,login:game.admin.login,demoVisitors:mount.visitors.size(),cards:cardsOf(mount).length};})
    });
   }
   if(route==='/hub-api/admin/settings'){post();return send(ctx,200,{settings:custom.updateSettings(body,[...known,...custom.list({includeDrafts:true}).map(game=>game.id)])});}
   if(route==='/hub-api/admin/game'){post();return send(ctx,200,{game:custom.upsert(body,[...known,'hub','hub-api','hub-media','g','play','studio','admin','api'])});}
   if(route==='/hub-api/admin/game/delete'){post();custom.remove(body.id);return send(ctx,200,{ok:true});}
   if(route==='/hub-api/admin/game/cover'){post();return send(ctx,200,{game:custom.setCover(body.id,body.data)});}
   if(route==='/hub-api/admin/game/zip'){post();return send(ctx,200,{game:custom.installZip(body.id,body.data)});}
  }
  throw fail('Rute tidak ditemukan.',404);
 }

 function serveCustom(ctx,id,rest){
  const game=custom.get(id);
  if(!game||(!game.published&&!adminToken(ctx.req)))return notFound(ctx);
  if(game.type==='link'){ctx.res.writeHead(302,{Location:game.url,'Cache-Control':'no-store'});return ctx.res.end();}
  if(rest===undefined){ctx.res.writeHead(301,{Location:`/play/${id}/${ctx.url.search}`});return ctx.res.end();}
  let relative;
  try{relative=decodeURIComponent(rest);}catch{return notFound(ctx);}
  if(relative.endsWith('/'))relative+='index.html';
  const file=custom.sitePath(id,relative);
  const inject=html=>html.replace(/<\/head>/i,`<link rel="stylesheet" href="/hub/css/gamebar.css?v=${VERSION}"><script defer src="/hub/js/inject.js?v=${VERSION}" data-game="custom:${id}"></script></head>`);
  return serveFile(ctx,file,{csp:PLAY_CSP,cache:'public, max-age=3600',transform:relative.endsWith('index.html')?inject:null});
 }

 function serveStatic(ctx){
  let relative;
  try{relative=decodeURIComponent(ctx.pathname);}catch{return notFound(ctx);}
  if(relative.includes('..')||relative.includes('\\')||relative.includes('\0'))return notFound(ctx);
  const pages={'/':'index.html','/index.html':'index.html','/studio':'studio.html','/studio.html':'studio.html','/manifest.webmanifest':'manifest.webmanifest','/favicon.ico':'assets/brand/favicon.ico','/robots.txt':'robots.txt','/market-in':'market-in.html','/market-in/':'market-in.html'};
  if(pages[relative])return serveFile(ctx,path.join(PUBLIC,pages[relative]));
  if(relative.startsWith('/hub/')&&/^\/hub\/[a-zA-Z0-9_./-]+$/.test(relative))return serveFile(ctx,path.join(PUBLIC,relative.slice(5)));
  return notFound(ctx);
 }

 const server=http.createServer(async(req,res)=>{
  const ctx={req,res,cookies:[],vid:null,host:'',secure:false,pathname:'/',url:null};
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  try{
   ctx.host=String(req.headers.host||'').toLowerCase();
   if(!/^[a-z0-9.-]+(?::\d+)?$/.test(ctx.host))throw fail('Host tidak valid.',400);
   const bareHost=ctx.host.replace(/:\d+$/,'');
   if(local&&!['127.0.0.1','localhost'].includes(bareHost))throw fail('Host tidak diizinkan.',403);
   if(hostAllow.size&&!hostAllow.has(bareHost))throw fail('Host tidak diizinkan.',403);
   ctx.secure=String(req.headers['x-forwarded-proto']||'').split(',')[0].trim()==='https'||String(req.headers.origin||'').startsWith('https://');
   ctx.url=new URL(req.url,`http://${ctx.host}`);
   ctx.pathname=ctx.url.pathname;
   ctx.vid=cookieValue(req,VISITOR_COOKIE);
   if(!/^[a-f0-9]{32}$/.test(ctx.vid||'')){
    ctx.vid=crypto.randomBytes(16).toString('hex');
    ctx.cookies.push(`${VISITOR_COOKIE}=${ctx.vid}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${ctx.secure?'; Secure':''}`);
   }
   const gameMatch=ctx.pathname.match(/^\/g\/([a-z0-9-]+)(\/.*)?$/);
   if(gameMatch){
    const mount=mounts.get(gameMatch[1]);
    if(!mount||custom.settings().hidden.includes(gameMatch[1])&&!adminToken(req))return notFound(ctx);
    if(!gameMatch[2]){res.writeHead(301,{Location:`/g/${gameMatch[1]}/${ctx.url.search}`,...(ctx.cookies.length?{'Set-Cookie':ctx.cookies}:{})});return res.end();}
    return await proxy(ctx,mount,gameMatch[2]+ctx.url.search);
   }
   if(ctx.pathname.startsWith('/hub-api/'))return await hubApi(ctx);
   const playMatch=ctx.pathname.match(/^\/play\/([a-z0-9-]+)(\/.*)?$/);
   if(playMatch)return serveCustom(ctx,playMatch[1],playMatch[2]);
   if(ctx.pathname.startsWith('/hub-media/'))return serveFile(ctx,custom.mediaPath(ctx.pathname.slice(11)));
   return serveStatic(ctx);
  }catch(error){
   if(res.headersSent){res.end();return;}
   const status=error.status||500;
   if(status>=500&&!error.status)console.error(error);
   send(ctx,status,{error:error.status?error.message:'Kesalahan server.'});
  }
 });

 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,resolve);});
 const address=server.address();
 const boundPort=typeof address==='object'&&address?address.port:null;
 return {
  server,players,custom,mounts,dataDir,pinConfigured:pinValid,
  origin:boundPort?`http://127.0.0.1:${boundPort}`:null,
  async close(){
   players.flush();
   await new Promise(resolve=>server.close(resolve));
   for(const mount of mounts.values())await mount.app.close();
  }
 };
}

/* Kapan server dinyalakan otomatis:
   - dijalankan langsung (`node hub/server.cjs`, `npm start`);
   - dimuat loader hosting yang berada di luar folder proyek (Hostinger tidak
     selalu menjalankan berkas ini sebagai modul utama).
   Tidak menyala hanya saat di-require dari folder alat proyek sendiri
   (tests/, scripts/, artifacts/), supaya QA/Electron tidak membuka port
   3000 di 0.0.0.0. Pembungkus lain, termasuk milik hosting, tetap menyala.
   GAMYSUF_AUTOSTART=1/0 memaksa perilaku tersebut. */
function shouldAutostart(){
 if(process.env.GAMYSUF_AUTOSTART==='1')return true;
 if(process.env.GAMYSUF_AUTOSTART==='0'||process.env.NODE_ENV==='test'||process.execArgv.includes('--test'))return false;
 /* Hub tidak pernah berjalan di dalam Electron di produksi; di sana ia hanya
    di-require oleh alat QA (require.main kosong di proses utama Electron). */
 if(process.versions.electron)return false;
 if(require.main===module||!require.main?.filename)return true;
 const [top]=path.relative(ROOT,path.resolve(require.main.filename)).split(/[\\/]/);
 return !['tests','scripts','artifacts'].includes(top);
}
if(shouldAutostart()){
 const local=process.argv.includes('--local');
 const adminPin=process.env.ADMIN_PIN||(local?'123456':null);
 createHub({
  local,
  port:Number(process.env.PORT)||(local?4400:3000),
  host:local?'127.0.0.1':(process.env.HOST||'0.0.0.0'),
  dataDir:process.env.GAMYSUF_DATA_DIR||(local?path.join(ROOT,'.local-data'):path.join(os.homedir(),'gamysuf-data')),
  adminPin,
  slingOrigin:local?null:'https://gamysuf.fun',
  heartPin:process.env.HEART_BOOTH_PIN||'1234',
  allowedHosts:process.env.ALLOWED_HOSTS||null
 }).then(hub=>{
  const address=hub.server.address();
  const where=typeof address==='object'&&address?`port ${address.port}`:`socket ${address||'loader hosting'}`;
  console.log(`Gamysuf Arcade v${VERSION} (${local?'lokal':'cloud'}) siap di ${where} · data: ${hub.dataDir}${hub.pinConfigured?'':' · PERINGATAN: ADMIN_PIN belum diisi/valid, Studio dan dashboard game terkunci'}${local?` · PIN lokal: ${adminPin}`:''}`);
  const stop=()=>{try{hub.players.flush();}catch{}process.exit(0);};
  process.on('SIGTERM',stop);
  process.on('SIGINT',stop);
 }).catch(error=>{console.error(error);process.exitCode=1;});
}

module.exports={createHub};
