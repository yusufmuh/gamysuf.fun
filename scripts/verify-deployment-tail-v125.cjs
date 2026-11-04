'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{unzipSync}=require('fflate');
const {verifyDomainRelease,collectDomainReleaseAssets}=require('./domain-release.cjs'),{rewriteOutgoing}=require('../hub/rewrite.cjs'),{slingVersionFromHtml}=require('./verify-deployment.cjs'),{readPublicBinary,BINARY_MEDIA}=require('./read-public-binary.cjs');
const root=path.resolve(__dirname,'..'),base='https://gamysuf.fun',version='1.25.0',pinned='6530922df6035ffe1adc517e8c154eb33972d8cad14ffa3c889253b0e229385c',out=path.join(root,'artifacts/deployment-1.25.0.json');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function retry(operation,label){for(let attempt=1;attempt<=3;attempt++){try{return await operation();}catch(error){if(error.code==='ERR_ASSERTION'||error.code==='BINARY_RANGE_INVALID'||attempt===3)throw error;console.error(`Tail transport attempt ${attempt}: ${label} (${error.cause?.code||error.name})`);await new Promise(resolve=>setTimeout(resolve,300*attempt));}}}
(async()=>{
 const partial=JSON.parse(fs.readFileSync(out,'utf8'));assert.equal(partial.base,base);assert.equal(partial.version,version);assert.equal(partial.archive.sha256,pinned);assert.equal(partial.checks.length,242);assert.ok(partial.checks.every(check=>check.ok));
 const zip=fs.readFileSync(path.join(root,'release/Gamysuf-Arcade-1.25.0-Hostinger.zip'));assert.equal(hash(zip),pinned);const entries=unzipSync(zip),ref=file=>{assert.ok(entries[file],'Archive reference missing '+file);return Buffer.from(entries[file]);};
 assert.equal(JSON.parse(ref('package.json')).version,version);
 const backup=path.join(root,'artifacts/deployment-1.25.0.partial-242.json');if(!fs.existsSync(backup))fs.writeFileSync(backup,JSON.stringify(partial,null,2)+'\n');else assert.equal(hash(fs.readFileSync(backup)),hash(Buffer.from(JSON.stringify(partial,null,2)+'\n')));
 const transportEvidence=[],domainChecks=[],slingChecks=[],startedAt=new Date().toISOString();
 async function fetcher(url,options={}){
  if(options.headers?.Range)return retry(async()=>{const response=await fetch(url,{...options,signal:AbortSignal.timeout(45000)});const bytes=Buffer.from(await response.arrayBuffer());return new Response(bytes,{status:response.status,headers:response.headers});},url.pathname+' actual range');
  return retry(async()=>{
   const response=await fetch(url,{...options,signal:AbortSignal.timeout(45000)});
   if(BINARY_MEDIA.test(url.pathname+url.search)&&response.status===200){
    const observed={route:url.pathname+url.search,status:response.status,headers:Object.fromEntries(response.headers),observedAt:new Date().toISOString()};await response.body?.cancel();
    const ranged=await readPublicBinary(url);
    if(ranged){assert.equal(ranged.bytes.length,Number(response.headers.get('content-length')),'Reconstructed total must match observed HTTP200 length');transportEvidence.push({...observed,...ranged.transport});console.log('Reconstructed '+url.pathname+' '+ranged.bytes.length+' bytes');return new Response(ranged.bytes,{status:observed.status,headers:observed.headers});}
    const fallback=await fetch(url,{...options,signal:AbortSignal.timeout(75000)});const bytes=Buffer.from(await fallback.arrayBuffer());return new Response(bytes,{status:fallback.status,headers:fallback.headers});
   }
   const bytes=Buffer.from(await response.arrayBuffer());return new Response(bytes,{status:response.status,headers:response.headers});
  },url.pathname);
 }
 const files=Object.keys(entries).filter(file=>file.startsWith('games/domain/')&&!file.endsWith('/'));
 const persist=(passed,error)=>{const prior=partial.checks.filter(check=>!check.route.startsWith('/g/domain/assets/')),all=[...prior,...domainChecks,...slingChecks];fs.writeFileSync(out,JSON.stringify({...partial,verifiedAt:new Date().toISOString(),passed,error,checks:all,resumed:{startedAt,finishedAt:new Date().toISOString(),checkpoint:backup,checkpointTimestamp:partial.verifiedAt,checkpointChecks:242,unchangedChecksRetained:prior.length,revalidatedDomainChecks:domainChecks.length,newSlingChecks:slingChecks.length,transportEvidence,scope:'Resumed Domain and Sling checks; original HTTP/MIME/GLB/hash/range/QR/admin assertions preserved'}},null,2)+'\n');};
 try{
  await verifyDomainRelease({base,files,checks:domainChecks,version,fetcher,readCommitted:file=>ref('games/domain/'+file)});
  assert.equal(domainChecks.length,collectDomainReleaseAssets(files).length+domainChecks.filter(check=>check.kind==='range').length);
  const pages=['index.html','admin.html'].map(file=>ref('games/sling/public/'+file).toString()).join('\n'),queries=new Map([...pages.matchAll(/(?:src|href)="\/([^"?#]+)\?([^"]+)"/g)].map(match=>[match[1],match[2]]));
  async function read(route){const response=await fetcher(new URL(route,base));assert.ok(response.ok,route+' HTTP '+response.status);const bytes=Buffer.from(await response.arrayBuffer());slingChecks.push({route,status:response.status,bytes:bytes.length,ok:true});return bytes;}
  for(const file of new Set([...queries.keys()].filter(file=>/\.(?:css|js)$/.test(file)).concat('js/aim-worker.js'))){const expected=Buffer.from(rewriteOutgoing(ref('games/sling/public/'+file).toString(),'/g/sling')),actual=await read(`/g/sling/${file}?${queries.get(file)||queries.get('js/client.js')}`),check=slingChecks.at(-1);Object.assign(check,{localSha256:hash(expected),liveSha256:hash(actual),verification:'committed Sling runtime after prefix rewrite'});check.ok=check.localSha256===check.liveSha256;assert.ok(check.ok,'Sling runtime mismatch '+file);}
  const qr=await read('/g/sling/assets/brand/bpedia-app-qr.png'),local=path.join(root,'games/sling/public/assets/brand/bpedia-app-qr.png');
  assert.equal(hash(fs.readFileSync(local)),hash(ref('games/sling/public/assets/brand/bpedia-app-qr.png')),'Local QR must match pinned archive');
  const pixel=JSON.parse(execFileSync('python',['-c','import cv2,numpy as np,sys,json,hashlib; a=cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(),dtype=np.uint8),0); b=cv2.imread(sys.argv[1],0); print(json.dumps({"samePixels":bool(np.array_equal(a,b)),"decoded":cv2.QRCodeDetector().detectAndDecode(a)[0],"pixelSha256":hashlib.sha256(a.tobytes()).hexdigest()}))',local],{input:qr,encoding:'utf8'}));Object.assign(slingChecks.at(-1),{verification:'decoded QR pixels and exact payload',...pixel});assert.ok(pixel.samePixels);assert.equal(pixel.decoded,'https://beautypediaofc.onelink.me/hebt/9fer7r7y');
  const health=JSON.parse((await read('/g/sling/api/health')).toString());assert.equal(health.version,slingVersionFromHtml(ref('games/sling/public/index.html').toString()));assert.equal(health.publicDemo,false);assert.equal(health.hostedBooth,true);
  const blocked=await fetcher(new URL('/g/sling/api/admin/state',base));slingChecks.push({route:'/g/sling/api/admin/state',status:blocked.status,ok:blocked.status===401,verification:'anonymous client cannot read booth data'});assert.equal(blocked.status,401);
  const total=partial.checks.filter(check=>!check.route.startsWith('/g/domain/assets/')).length+domainChecks.length+slingChecks.length;assert.equal(total,364,'All original expected endpoint checks must be covered');persist(true);console.log('PASS all '+total+' checks from pinned checkpoint and resumed tail');
 }catch(error){persist(false,error.message);throw error;}
})().catch(error=>{console.error(error);process.exitCode=1;});
