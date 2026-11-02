'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process'),{unzipSync}=require('fflate');
const root=path.join(__dirname,'..'),version=require('../package.json').version,digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const report=JSON.parse(fs.readFileSync(path.join(root,'artifacts/package',`compact-${version}.json`)));
const compact=fs.readFileSync(report.archive),fullBytes=fs.readFileSync(report.canonicalArchive);
if(digest(compact)!==report.sha256||digest(fullBytes)!==report.canonicalSha256)throw Error('Pinned release changed');
const zip=unzipSync(compact),full=unzipSync(fullBytes),manifest=JSON.parse(Buffer.from(zip['.deploy/asset-manifest.json']).toString());
if(digest(zip['.deploy/asset-manifest.json'])!==report.manifestSha256||digest(zip['.deploy/restore-public-assets.cjs'])!==report.bootstrapSha256)throw Error('Bootstrap pin mismatch');
const target=fs.mkdtempSync(path.join(os.tmpdir(),'gamysuf-final-compact-'));
for(const [name,bytes] of Object.entries(zip)){const file=path.resolve(target,name);if(!file.startsWith(target+path.sep))throw Error('Unsafe archive path');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);}
// Seed the already-network-verified bytes from the canonical package, so CI verifies the
// real lifecycle script without downloading 210 MB for a second time on this computer.
for(const asset of manifest.assets){const bytes=full[asset.path];if(!bytes||bytes.length!==asset.bytes||digest(bytes)!==asset.sha256)throw Error('Canonical asset pin mismatch');const file=path.resolve(target,asset.path);if(!file.startsWith(target+path.sep))throw Error('Unsafe asset path');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);}
const output=execFileSync(process.env.ComSpec||'cmd.exe',['/d','/c','npm ci --omit=dev --no-audit --no-fund'],{cwd:target,encoding:'utf8',maxBuffer:10*1024*1024});
if(!output.includes('Verified '+manifest.assets.length+' pinned public assets restored.'))throw Error('npm lifecycle did not verify assets');
let compared=0;for(const [name,bytes] of Object.entries(full)){if(['package.json','package-lock.json'].includes(name))continue;if(digest(fs.readFileSync(path.join(target,name)))!==digest(bytes))throw Error('Restored runtime mismatch '+name);compared++;}
const result={...report,checkedAt:new Date().toISOString(),scope:'Isolated compact package npm lifecycle and exact restoration',productionVerified:false,completeFilesCompared:compared,bootstrapAssetsVerified:manifest.assets.length,npmPostinstallPassed:true,allSlingBytesKept:true};
fs.writeFileSync(path.join(root,'artifacts/package',`compact-verified-${version}.json`),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
