'use strict';
// Complete new Sling source/assets remain in the upload. Only byte-identical public assets
// from six unchanged games may be fetched at build time, with pinned paths and SHA-256.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {unzipSync,zipSync}=require('fflate');
const root=path.join(__dirname,'..'),version=require('../package.json').version;
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const seed=require('./hostinger-compact/pinned-assets.json');
const source=path.join(root,'release',`Gamysuf-Arcade-${version}-Hostinger.zip`),full=fs.readFileSync(source),entries=unzipSync(full);
const assets=seed.assets.filter(a=>entries[a.path]&&entries[a.path].length===a.bytes&&digest(entries[a.path])===a.sha256);
for(const a of assets)delete entries[a.path];
const manifest={...seed,assets};
entries['.deploy/asset-manifest.json']=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
entries['.deploy/restore-public-assets.cjs']=fs.readFileSync(path.join(__dirname,'hostinger-compact/restore-public-assets.cjs'));
const pkg=JSON.parse(Buffer.from(entries['package.json']).toString());pkg.scripts.postinstall='node .deploy/restore-public-assets.cjs';
entries['package.json']=Buffer.from(JSON.stringify(pkg,null,2)+'\n');
const lock=JSON.parse(Buffer.from(entries['package-lock.json']).toString());lock.packages[''].hasInstallScript=true;
entries['package-lock.json']=Buffer.from(JSON.stringify(lock,null,2)+'\n');
const packed={};for(const [file,bytes] of Object.entries(entries))packed[file]=[bytes,{level:/\.(?:png|jpe?g|webp|mp3|mp4|webm|woff2?)$/i.test(file)?0:6,mtime:new Date('2026-11-02T00:00:00Z')}];
const zip=Buffer.from(zipSync(packed)),output=path.join(root,'release',`Gamysuf-Arcade-${version}-Compact-Hostinger.zip`);fs.writeFileSync(output,zip);
const report={version,archive:output,bytes:zip.length,sha256:digest(zip),canonicalArchive:source,canonicalSha256:digest(full),repository:seed.repository,commit:seed.commit,omittedFiles:assets.length,omittedBytes:assets.reduce((n,a)=>n+a.bytes,0),manifestSha256:digest(entries['.deploy/asset-manifest.json']),bootstrapSha256:digest(entries['.deploy/restore-public-assets.cjs']),slingFilesRetained:Object.keys(entries).filter(p=>p.startsWith('games/sling/')).length};
fs.mkdirSync(path.join(root,'artifacts/package'),{recursive:true});fs.writeFileSync(path.join(root,'artifacts/package',`compact-${version}.json`),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
