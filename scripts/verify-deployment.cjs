'use strict';

// Read-only production probe. No login, game result, or inventory operation is sent.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {unzipSync}=require('fflate');
const {rewriteOutgoing}=require('../hub/rewrite.cjs');
const {GAMES,HEART_HOST_IDS,HEART_SERVICE_IDS}=require('../hub/registry.cjs');
const {verifyDomainRelease}=require('./domain-release.cjs');
const {readPublicBinary,fullRepresentationFetcher}=require('./read-public-binary.cjs');
const root=path.join(__dirname,'..');
const pkg=require('../package.json');
function parseVerificationArgs(args,env=process.env){const options={base:'https://gamysuf.fun',archive:env.GAMYSUF_DEPLOY_ARCHIVE,sha256:env.GAMYSUF_DEPLOY_SHA256};let positional=false;for(let i=0;i<args.length;i++){const key=args[i];if(key==='--archive'||key==='--sha256'){const value=args[++i];if(!value||value.startsWith('--'))throw new Error('Missing value for '+key);options[key==='--archive'?'archive':'sha256']=value;}else if(key.startsWith('--')||positional)throw new Error('Unexpected argument: '+key);else{options.base=key;positional=true;}}if(options.archive&&!/^[a-f0-9]{64}$/i.test(options.sha256||''))throw new Error('Archive verification requires explicit --sha256 (64 hex digits) or GAMYSUF_DEPLOY_SHA256');if(options.sha256&&!options.archive)throw new Error('--sha256 requires --archive');if(options.sha256)options.sha256=options.sha256.toLowerCase();return options;}
const options=require.main===module?parseVerificationArgs(process.argv.slice(2)):{base:'https://gamysuf.fun'};
const archivePath=options.archive,base=options.base;
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function slingVersionFromHtml(html){const query=[...html.matchAll(/(?:src|href)="\/js\/client\.js\?([^"#]+)"/g)].map(match=>new URLSearchParams(match[1]).get('v'));const versions=[...new Set(query)];if(versions.length!==1||!/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(versions[0]||''))throw new Error('Sling index must contain one unambiguous semantic client version');return versions[0].replace(/-r[0-9]+$/,'');}
const TEXT_FILE=/\.(?:html?|css|m?js|cjs|json|map|md|txt|svg|csv|xml|ndjson|webmanifest)$/i;
let archiveEntries=null,archiveReport=null,runChecks=[];
function gitBytes(file){return execFileSync('git',['show',`HEAD:${file}`],{cwd:root,maxBuffer:128*1024*1024});}
function referenceBytes(file){if(!archiveEntries)return gitBytes(file);const bytes=archiveEntries[file];if(!bytes)throw new Error(`Deployment archive missing reference: ${file}`);return Buffer.from(bytes);}
function compareArchiveText(file,expected,actual){if(expected.equals(actual))return 'exact';if(!TEXT_FILE.test(file))return null;const a=expected.toString('utf8'),b=actual.toString('utf8');if(!Buffer.from(a).equals(expected)||!Buffer.from(b).equals(actual))return null;return a.replace(/\r\n/g,'\n')===b.replace(/\r\n/g,'\n')?'LF/CRLF only':null;}
function loadDeployArchive(file){
 const absolute=path.resolve(root,file),zip=fs.readFileSync(absolute),sha256=hash(zip);if(sha256!==options.sha256)throw new Error('Deployment ZIP SHA256 does not match pinned release');
 archiveEntries=unzipSync(zip);const tracked=execFileSync('git',['ls-tree','-r','HEAD'],{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024}).trim().split('\n').map(line=>{const match=/^[0-9]+ blob ([a-f0-9]+)\t(.+)$/.exec(line);return match?{oid:match[1],file:match[2]}:null;}).filter(Boolean);const byPath=new Map(tracked.map(item=>[item.file,item]));
 const source=[];for(const [name,bytes] of Object.entries(archiveEntries)){if(!bytes.length&&name.endsWith('/'))continue;if(name.includes('\\')||name.startsWith('/')||name.split('/').includes('..'))throw new Error('Unsafe ZIP path');if(['README-HOSTINGER.md','hostinger.env.example'].includes(name))continue;if(name==='package.json')continue;if(!byPath.has(name))throw new Error(`ZIP contains unexpected untracked file: ${name}`);source.push(byPath.get(name));}
 const batch=execFileSync('git',['cat-file','--batch'],{cwd:root,input:source.map(item=>item.oid).join('\n')+'\n',maxBuffer:1024*1024*1024});let offset=0;const normalized=[];
 for(const item of source){const newline=batch.indexOf(10,offset),header=batch.toString('ascii',offset,newline),length=Number(header.split(' ')[2]);if(!Number.isSafeInteger(length))throw new Error('Invalid Git blob response');const expected=batch.subarray(newline+1,newline+1+length),actual=Buffer.from(archiveEntries[item.file]),mode=compareArchiveText(item.file,expected,actual);if(!mode)throw new Error(`ZIP differs from HEAD beyond line endings: ${item.file}`);if(mode!=='exact')normalized.push(item.file);offset=newline+1+length+1;}
 for(const item of tracked.filter(item=>/^(?:hub|games)\//.test(item.file)&&!/(?:^|\/)(?:desktop\.ini|\.DS_Store|Thumbs\.db)$|\.inspect\.ndjson$/i.test(item.file)))if(!archiveEntries[item.file])throw new Error(`ZIP omits tracked runtime file: ${item.file}`);
 const headPackage=JSON.parse(gitBytes('package.json').toString()),expectedPackage={...headPackage,engines:{node:'22.x'},scripts:{start:headPackage.scripts.start}},deployedPackage=JSON.parse(Buffer.from(archiveEntries['package.json']).toString());const packageComparison=compareArchiveText('package.json',gitBytes('package.json'),Buffer.from(archiveEntries['package.json']));if(!packageComparison&&JSON.stringify(expectedPackage)!==JSON.stringify(deployedPackage))throw new Error('ZIP package.json differs from deterministic Hostinger packaging');
 archiveReport={path:absolute,sha256,pinnedSha256:options.sha256,head:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),sourceFilesVerified:source.length,normalizedTextFiles:normalized,packageJsonVerification:packageComparison||'deterministic package-hostinger.cjs transformation',liveReference:'exact archive bytes; no live newline normalization'};
 console.log(`Pinned ZIP verified against HEAD: ${source.length} source files, ${normalized.length} LF/CRLF-only differences.`);
}
function persistReport(extra={}){const out=path.join(root,'artifacts',`deployment-${pkg.version}.json`);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify({verifiedAt:new Date().toISOString(),base,version:pkg.version,archive:archiveReport,checks:runChecks,...extra},null,2)+'\n');}
const releaseImageEvidence=path.join(root,'artifacts','live-image-verification',`report-${pkg.version}.json`);
const evidenceDir=path.dirname(releaseImageEvidence);
// Unchanged images may reuse older evidence only when BOTH byte hashes still match.
const previousEvidence=fs.existsSync(evidenceDir)?fs.readdirSync(evidenceDir).filter(file=>/^report-\d+\.\d+\.\d+\.json$/.test(file)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}))[0]:null;
const imageEvidencePath=fs.existsSync(releaseImageEvidence)?releaseImageEvidence:path.join(evidenceDir,previousEvidence||'report.json');
const imageEvidence=fs.existsSync(imageEvidencePath)?JSON.parse(fs.readFileSync(imageEvidencePath,'utf8')):null;

const MARKET_IN_RELEASE_FILES=Object.freeze([
 'market-in.html','css/event-hub.css','css/market-in.css','js/event-utils.js','js/market-in.js',
 'assets/audio/bpedia-jingle.mp3','assets/market-in/market-in-6.webp','assets/market-in/zoro.webp','assets/market-in/sanji.webp'
]);
const IMAGE_FILE=/\.(?:png|jpe?g|webp)$/i;

function collectMarketInReleaseAssets(files){
 const available=new Set(files.map(file=>file.replace(/^hub\/public\//,'')));
 for(const file of MARKET_IN_RELEASE_FILES)if(!available.has(file))throw new Error(`Required Market-In release file missing from commit: ${file}`);
 return [...available].filter(file=>MARKET_IN_RELEASE_FILES.includes(file)||/^assets\/audio\/.*\.(?:mp3|wav|ogg|oga|m4a|aac)$/i.test(file)||file.startsWith('assets/market-in/')&&IMAGE_FILE.test(file)).sort();
}

function committedHubHtml(html,serverSource){
 // Reproduce the committed hub's deterministic CSP insertion, with no code evaluation.
 const policy=serverSource.match(/^const HUB_CSP="([^"\r\n]+)";/m)?.[1];
 if(!policy)throw new Error('Committed hub CSP policy not found.');
 if(/http-equiv=["']Content-Security-Policy["']/i.test(html))return Buffer.from(html);
 const content=policy.split(';').map(part=>part.trim()).filter(part=>part&&!/^(?:frame-ancestors|sandbox|report-uri|report-to)\b/i.test(part)).join('; ');
 const tag=`<meta http-equiv="Content-Security-Policy" content="${content.replace(/"/g,'&quot;')}">`;
 return Buffer.from(/<head[^>]*>/i.test(html)?html.replace(/<head[^>]*>/i,match=>`${match}${tag}`):tag+html);
}

function collectHeartReleaseAssets(files){
 const required=[
  'assets/audio/results/manifest.json',...HEART_HOST_IDS.flatMap(host=>HEART_SERVICE_IDS.map(service=>`assets/audio/results/${host}-${service}.mp3`)),
  'assets/characters/zoro-hero-hd.webp','assets/characters/sanji-hero-hd.webp','assets/characters/hero-hd-manifest.json',
  ...HEART_HOST_IDS.flatMap(host=>HEART_SERVICE_IDS.map(service=>`assets/moments/${host}-${service}.webp`)),
  ...HEART_SERVICE_IDS.map(service=>`assets/bipy-variants/bipy-${service}.webp`),
  ...HEART_HOST_IDS.flatMap(host=>HEART_SERVICE_IDS.map(service=>`assets/stickers/${host}-${service}.webp`)),
  ...HEART_HOST_IDS.flatMap(host=>HEART_SERVICE_IDS.map(service=>`assets/video/moments/${host}-${service}-bipy.mp4`)),
  'assets/video/heart-parade-bipy-promo.mp4','assets/video/bipy-promo-poster.webp','assets/video/moments/zoro-hug-gemini.mp4','assets/video/moments/sanji-vow-gemini.mp4','assets/video/gemini-bipy-manifest.json','assets/video/moments/bipy-manifest.json',
  'assets/video/bipy-princess-rivalry-gemini.mp4','assets/video/bipy-princess-rivalry-poster.webp','assets/video/moments/zoro-twirl-gemini.mp4','assets/video/moments/sanji-cinderella-gemini.mp4','assets/video/moments/sanji-twirl-gemini.mp4',
  ...['pink','jade','gold'].map(variant=>`assets/brand/bipy-${variant}.webp`),
  'assets/video/grand-line-promo-poster.webp','assets/audio/bpedia-main-bgm.mp3','assets/audio/bpedia-home-suite.mp3',...HEART_HOST_IDS.flatMap(host=>HEART_SERVICE_IDS.map(service=>`assets/video/moments/${host}-${service}.mp4`)),...HEART_HOST_IDS.map(host=>`assets/dealers/${host}.webp`)
 ];
 const available=new Set(files.map(file=>file.replace(/^games\/heart\//,'')));
 for(const file of required)if(!available.has(file))throw new Error(`Required Heart Parade release asset missing from commit: ${file}`);
 return [...available].filter(file=>required.includes(file)||/^assets\/(?:moments|bipy-variants|dealers|pov|stickers)\//.test(file)||/^assets\/brand\/(?:bipy-|bpedia-tokens)/.test(file)||/^assets\/audio\/.*\.(?:mp3|wav|ogg)$/i.test(file)||/\.(?:mp4|webm)$/i.test(file)).sort();
}

function verifyDecodedImage(check,route,localHash,liveHash,report=imageEvidence){
 const evidence=report?.images?.find(item=>new URL(item.url).pathname===route);
 const similarity=evidence?.decoded_similarity;
 const resized=evidence?.normalized_comparison;
 const proportionalDownscale=Boolean(resized?.reason==='hcdn proportional downscale'&&evidence.headers?.server==='hcdn'&&evidence.live.dimensions[0]===1600&&evidence.local.dimensions[0]>1600&&Math.abs(evidence.local.dimensions[0]/evidence.local.dimensions[1]-evidence.live.dimensions[0]/evidence.live.dimensions[1])<0.003&&JSON.stringify(resized.dimensions)===JSON.stringify(evidence.live.dimensions));
 check.ok=Boolean(evidence&&evidence.local.sha256===localHash&&evidence.live.sha256===liveHash&&(evidence.same_dimensions||proportionalDownscale)&&similarity?.ssim_0_1>=0.98&&similarity.dhash_hamming_bits_64<=(proportionalDownscale?1:0));
 if(check.ok){check.verification=proportionalDownscale?'decoded image evidence after CDN proportional downscale':'decoded image evidence for CDN image';check.ssim=similarity.ssim_0_1;check.evidence=path.relative(root,imageEvidencePath).replaceAll('\\','/');}
}

function verifyMarketInBytes(check,file,expected,actual,report=imageEvidence){
 const route=file==='market-in.html'?'/market-in':`/hub/${file}`;
 check.localSha256=hash(expected);check.liveSha256=hash(actual);
 check.verification=file==='market-in.html'?'committed HTML after hub CSP insertion':'exact committed bytes';
 check.ok=check.localSha256===check.liveSha256;
 if(!check.ok&&IMAGE_FILE.test(file))verifyDecodedImage(check,route,check.localSha256,check.liveSha256,report);
 if(!check.ok)throw new Error(`${file}: live Market-In file mismatch; only images may use matching decoded-image evidence.`);
}

async function main(){
 if(archivePath)loadDeployArchive(archivePath);
 const checks=runChecks;
 async function read(route){
  let response,bytes,transport;
  const ranged=await readPublicBinary(new URL(route,base));
  if(ranged){({response,bytes,transport}=ranged);}else{
  for(let attempt=1;attempt<=3;attempt++){
   try{response=await fetch(new URL(route,base),{signal:AbortSignal.timeout(75000),headers:{'Cache-Control':'no-cache'}});bytes=Buffer.from(await response.arrayBuffer());break;}
   catch(error){console.error(`Transport attempt ${attempt}: ${route} (${error.cause?.code||error.name})`);if(attempt===3)throw error;await new Promise(resolve=>setTimeout(resolve,500*attempt));}
  }
  }
  checks.push({route,status:response.status,bytes:bytes.length,ok:response.ok,...(transport?{transport}:{})});
  if(!response.ok)throw new Error(`${route}: HTTP ${response.status}`);
  return bytes;
 }
 const catalog=JSON.parse((await read('/hub-api/catalog')).toString());
 if(catalog.version!==pkg.version)throw new Error(`Expected ${pkg.version}, received ${catalog.version}`);
 const page=(await read('/')).toString();
 if(!page.includes('Navigasi cepat')||!page.includes(`/hub/css/responsive.css?v=${pkg.version}`)||!page.includes('Pilih Bipy versimu.'))throw new Error('Dashboard release markup not present.');
 for(const route of ['/studio',...GAMES.flatMap(game=>[`/g/${game.slug}/`,`/g/${game.slug}/${game.admin.path}`])]){
  const html=(await read(route)).toString();
  if(!html.includes('Content-Security-Policy'))throw new Error(`${route}: CSP meta not present.`);
  if(route==='/studio'&&(html.includes('id="loginPanel"')||(html.match(/class="panel staff-game"/g)||[]).length!==GAMES.length))throw new Error('Staff portal release markup not present.');
 }
 const hubFiles=execFileSync('git',['ls-tree','-r','--name-only','HEAD','hub/public'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
 const committedServer=referenceBytes('hub/server.cjs').toString('utf8');
 for(const file of collectMarketInReleaseAssets(hubFiles)){
  const committed=referenceBytes(`hub/public/${file}`);
  const expected=file==='market-in.html'?committedHubHtml(committed.toString(),committedServer):committed;
  const route=file==='market-in.html'?'/market-in':`/hub/${file}`;
  const actual=await read(`${route}?v=${pkg.version}`);
  verifyMarketInBytes(checks[checks.length-1],file,expected,actual);
 }
 const assets=['css/responsive.css','css/avatars.css','css/theme.css','css/album-slider.css','css/game-theme.css','css/gamebar.css','js/hub.js','js/inject.js','js/theme.js','js/album-slider.js','vendor/html2canvas-1.4.1.min.js',...['gamysuf-3d-dark','gamysuf-3d-light','bpedia-pink','bpedia-white'].map(name=>`assets/brand/${name}.png`),...['wave','stand','explorer','star','collector','champion'].map(name=>`assets/avatars/character-${name}.png`),'assets/covers/spin.jpg','assets/covers/nyapit.jpg','assets/covers/drop.jpg','assets/covers/gacha.jpg','assets/covers/heart.jpg'];
 for(const file of assets){
  // Compare the committed bytes that Linux deploys, regardless of Windows checkout line endings.
  const expected=referenceBytes(`hub/public/${file}`);
  const actual=await read(`/hub/${file}?v=${pkg.version}`);
  const localHash=hash(expected),liveHash=hash(actual);
  checks[checks.length-1].localSha256=localHash;
  checks[checks.length-1].liveSha256=liveHash;
  const check=checks[checks.length-1];
  check.verification='exact committed bytes';
  check.ok=localHash===liveHash;
  if(!check.ok&&file.startsWith('assets/')){
   // CDN image optimization requires separate decoded-image evidence bound to both hashes.
   verifyDecodedImage(check,`/hub/${file}`,localHash,liveHash);
  }
  if(!check.ok)throw new Error(`${file}: deployed bytes differ; provide matching decoded-image evidence for CDN-transformed images.`);
 }
 for(const [slug,files] of Object.entries({spin:['js/app.js','js/audio.js','css/bipy.css'],nyapit:['js/app.js','js/audio.js','js/festival.js','css/stage.css'],drop:['js/game.js','css/game.css'],gacha:['js/game.js','js/machine.js','js/fx.js','js/audio.js','css/game.css'],heart:['js/journey.js','css/voyage.css','css/presentation.css','css/journey.css','js/game.js','js/audio.js','js/admin.js','js/cards.js','js/export.js','js/fx.js','css/game.css','css/admin.css']})){
  const committedIndex=referenceBytes(`games/${slug}/index.html`).toString('utf8');
  const cacheQueries=new Map([...committedIndex.matchAll(/(?:src|href)="\/([^"?#]+)\?([^"]+)"/g)].map(match=>[match[1],match[2]]));
  for(const file of files){
   const committed=referenceBytes(`games/${slug}/${file}`);
   const expected=Buffer.from(rewriteOutgoing(committed.toString(),`/g/${slug}`));
   const actual=await read(`/g/${slug}/${file}?${cacheQueries.get(file)||`v=${pkg.version}`}`);
   const check=checks[checks.length-1];check.localSha256=hash(expected);check.liveSha256=hash(actual);check.ok=check.localSha256===check.liveSha256;check.verification='committed bytes after gateway URL rewrite';
   if(!check.ok)throw new Error(`${slug}/${file}: live game code mismatch.`);
  }
 }
 const heartFiles=execFileSync('git',['ls-tree','-r','--name-only','HEAD','games/heart/assets'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
 const momentHashes=new Set();
 for(const file of collectHeartReleaseAssets(heartFiles)){
  const route=`/g/heart/${file}`;
  const committed=referenceBytes(`games/heart/${file}`);
  const isText=/\.(?:json|css|js|html)$/i.test(file),expected=isText?Buffer.from(rewriteOutgoing(committed.toString('utf8'),'/g/heart')):committed;
  const actual=await read(`${route}?v=${pkg.version}`);
  const check=checks[checks.length-1];check.localSha256=hash(expected);check.liveSha256=hash(actual);check.ok=check.localSha256===check.liveSha256;check.verification=isText?'exact committed Heart Parade text after gateway URL rewrite':'exact committed Heart Parade asset bytes';
  if(file.startsWith('assets/moments/')){
   if(momentHashes.has(check.localSha256))throw new Error(`${file}: duplicate Heart Parade moment artwork bytes.`);
   momentHashes.add(check.localSha256);
  }
  if(!check.ok&&/\.(?:png|jpe?g|webp)$/i.test(file))verifyDecodedImage(check,route,check.localSha256,check.liveSha256);
  if(!check.ok)throw new Error(`${file}: live Heart Parade asset mismatch.`);
 }
 if(GAMES.some(game=>game.slug==='domain')){
  const files=execFileSync('git',['ls-tree','-r','--name-only','HEAD','games/domain'],{cwd:root,encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
  const domainTransport=new Map(),domainFetcher=fullRepresentationFetcher({onTransport:evidence=>domainTransport.set(new URL(evidence.route,base).pathname,evidence)});
  await verifyDomainRelease({base,files,checks,version:pkg.version,fetcher:domainFetcher,readCommitted:file=>referenceBytes(`games/domain/${file}`)});
  for(const check of checks){if(!check.kind&&domainTransport.has(check.route))check.transport=domainTransport.get(check.route);}
 }
 if(GAMES.some(game=>game.slug==='sling')){
  const slingPages=['index.html','admin.html'].map(file=>referenceBytes(`games/sling/public/${file}`).toString('utf8')).join('\n');
  const slingQueries=new Map([...slingPages.matchAll(/(?:src|href)="\/([^"?#]+)\?([^"]+)"/g)].map(match=>[match[1],match[2]]));
  for(const file of new Set([...slingQueries.keys()].filter(file=>/\.(?:css|js)$/.test(file)).concat('js/aim-worker.js'))){
   const committed=referenceBytes(`games/sling/public/${file}`);
   const expected=Buffer.from(rewriteOutgoing(committed.toString(),'\/g/sling'));
   const actual=await read(`/g/sling/${file}?${slingQueries.get(file)||slingQueries.get('js/client.js')}`),check=checks.at(-1);
   Object.assign(check,{localSha256:hash(expected),liveSha256:hash(actual),verification:'committed Sling runtime after prefix rewrite'});check.ok=check.localSha256===check.liveSha256;
   if(!check.ok)throw new Error(`Sling ${file}: committed runtime mismatch`);
  }
  const qr=await read('/g/sling/assets/brand/bpedia-app-qr.png'),localQr=path.join(root,'games/sling/public/assets/brand/bpedia-app-qr.png');
  const pixelEvidence=JSON.parse(execFileSync('python',['-c','import cv2,numpy as np,sys,json,hashlib; a=cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(),dtype=np.uint8),0); b=cv2.imread(sys.argv[1],0); print(json.dumps({"samePixels":bool(np.array_equal(a,b)),"decoded":cv2.QRCodeDetector().detectAndDecode(a)[0],"pixelSha256":hashlib.sha256(a.tobytes()).hexdigest()}))',localQr],{input:qr,encoding:'utf8'}));
  Object.assign(checks.at(-1),{verification:'decoded QR pixels and exact payload',...pixelEvidence});
  if(!pixelEvidence.samePixels||pixelEvidence.decoded!=='https://beautypediaofc.onelink.me/hebt/9fer7r7y')throw new Error('Public Sling QR differs from app download artwork');
  const health=JSON.parse((await read('/g/sling/api/health')).toString());if(health.publicDemo||health.version!==slingVersionFromHtml(referenceBytes('games/sling/public/index.html').toString('utf8'))||!health.hostedBooth)throw new Error('Sling public mode/version mismatch');
  const blocked=await fetch(new URL('/g/sling/api/admin/state',base));checks.push({route:'/g/sling/api/admin/state',status:blocked.status,ok:blocked.status===401,verification:'anonymous client cannot read booth data'});if(blocked.status!==401)throw new Error('Sling admin unexpectedly public');
 }
 const report={verifiedAt:new Date().toISOString(),base,version:catalog.version,archive:archiveReport,passed:true,checks};
 const out=path.join(root,'artifacts',`deployment-${pkg.version}.json`);
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log(`Verified ${base}: v${catalog.version}, ${checks.length} successful public endpoints; code hashes and release images verified.`);
}
module.exports={parseVerificationArgs,slingVersionFromHtml,compareArchiveText,collectHeartReleaseAssets,collectMarketInReleaseAssets,committedHubHtml,verifyMarketInBytes,MARKET_IN_RELEASE_FILES};
if(require.main===module)main().catch(error=>{persistReport({passed:false,error:error.message});console.error(error.message);process.exitCode=1;});
