'use strict';

/* Menyalin berkas runtime game dari folder proyek aslinya ke games/<slug>.
   Sumber kebenaran kode game tetap di folder masing-masing (01, 02, 03, 04, 05);
   folder games/ di sini hanya salinan agar repo hub bisa di-deploy sendirian.
   Jalankan ulang setiap kali game asli diperbarui: npm run sync */
const fs=require('node:fs');
const path=require('node:path');

const root=path.join(__dirname,'..');
const parent=path.join(root,'..');
const SOURCES={
 spin:'01 spenweels',
 nyapit:'02 nyapit',
 drop:'03 bipy-beauty-drop',
 gacha:'04 bipy-gacha-pop',
 heart:'05 bipy-heart-parade',
 domain:'07 bipy-domain-festival',
 sling:'08 bipy-angrybird'
};
const ENTRIES=['server.cjs','index.html','admin.html','core','js','css','assets','maskot.png','logo.png','rancangan maskot.png'];
const SKIP=[
 /(?:^|\/)desktop\.ini$/i,
 /(?:^|\/)\.DS_Store$/,
 /^assets\/brand\/08 /,
 /^assets\/brand\/bipy-(?:full|ngintip|tas|wajah)[^/]*\.png$/,
 /^assets\/images\/cosplayer-brickhall-hero\.png$/,
 /^assets\/products\/src\//,
 /\.(?:psd|ai|xcf|mov)$/i
];

function copy(src,dest,relative,stats){
 const stat=fs.statSync(src);
 if(stat.isDirectory()){
  fs.mkdirSync(dest,{recursive:true});
  for(const name of fs.readdirSync(src))copy(path.join(src,name),path.join(dest,name),relative?`${relative}/${name}`:name,stats);
  return;
 }
 if(SKIP.some(pattern=>pattern.test(relative)))return;
 fs.copyFileSync(src,dest);
 stats.files++;stats.bytes+=stat.size;
}

function syncGames(onlySlugs=Object.keys(SOURCES)){
for(const [slug,folder] of Object.entries(SOURCES)){
 if(!onlySlugs.includes(slug))continue;
 const source=path.join(parent,folder);
 const serverEntry=slug==='sling'?'dist/server.cjs':'server.cjs';
 if(!fs.existsSync(path.join(source,serverEntry)))throw new Error(`Game sumber tidak ditemukan atau belum dibuild: ${source}`);
 const target=path.join(root,'games',slug);
 if(path.dirname(path.resolve(target))!==path.resolve(root,'games')||!Object.hasOwn(SOURCES,slug))throw new Error('Target sync berada di luar folder games.');
 fs.rmSync(target,{recursive:true,force:true});
 fs.mkdirSync(target,{recursive:true});
 const stats={files:0,bytes:0};
 if(slug==='sling'){
  fs.mkdirSync(path.join(target,'dist'),{recursive:true});
  fs.mkdirSync(path.join(target,'core'),{recursive:true});
  for(const name of ['server','simulation','auto','crew','moments'])copy(path.join(source,`dist/${name}.cjs`),path.join(target,`dist/${name}.cjs`),`dist/${name}.cjs`,stats);
  copy(path.join(source,'dist/arcade-engine.cjs'),path.join(target,'core/engine.cjs'),'core/engine.cjs',stats);
  copy(path.join(source,'defaults.json'),path.join(target,'defaults.json'),'defaults.json',stats);
  const runtimeOnly=(src,dest,relative)=>{if(['public/assets/event/bpedia-event-v82.mp4','public/assets/event/bpedia-event-v83.mp4'].includes(relative)||/\.map$/.test(relative)||['export-models.html','film.html','export-models.js','film.js','hero-duel.mp4'].includes(path.basename(relative)))return;const item=fs.statSync(src);if(item.isDirectory()){fs.mkdirSync(dest,{recursive:true});for(const name of fs.readdirSync(src))runtimeOnly(path.join(src,name),path.join(dest,name),relative+'/'+name);}else{fs.copyFileSync(src,dest);stats.files++;stats.bytes+=item.size;}};
  runtimeOnly(path.join(source,'public'),path.join(target,'public'),'public');
  fs.writeFileSync(path.join(target,'server.cjs'),"'use strict';\nmodule.exports=require('./dist/server.cjs');\n");
 }else{
 for(const entry of ENTRIES){
  const src=path.join(source,entry);
  if(fs.existsSync(src))copy(src,path.join(target,entry),entry,stats);
 }
 }
 fs.writeFileSync(path.join(target,'SOURCE.txt'),`Disalin dari "${folder}" oleh scripts/sync-games.cjs. Ubah game di folder aslinya, lalu jalankan npm run sync.\n`);
 console.log(`${slug.padEnd(7)} ← ${folder}: ${stats.files} berkas, ${(stats.bytes/1048576).toFixed(1)} MB`);
}
}

module.exports={copy,syncGames,SOURCES};
if(require.main===module){const requested=process.argv.slice(2);if(requested.some(slug=>!Object.hasOwn(SOURCES,slug)))throw new Error('Slug game tidak dikenal');syncGames(requested.length?requested:undefined);}
