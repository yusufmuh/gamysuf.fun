"use strict";
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const out=path.resolve('artifacts/partner-logo-1.21.1');fs.mkdirSync(out,{recursive:true});
const url='https://gamysuf.fun/g/sling/assets/brand/trademark-market-2026.jpg?v=8.4.1',response=await fetch(url,{signal:AbortSignal.timeout(30000)});assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/^image\//);const bytes=Buffer.from(await response.arrayBuffer()),local=path.resolve('games/sling/public/assets/brand/trademark-market-2026.jpg'),live=path.join(out,'live.jpg');fs.writeFileSync(live,bytes);
const result=JSON.parse(execFileSync('python',['-c',`import cv2,numpy as np,sys,json
from skimage.metrics import structural_similarity as ssim
a=cv2.imread(sys.argv[1]);b=cv2.imread(sys.argv[2]);assert a is not None and b is not None
assert a.shape==b.shape,(a.shape,b.shape)
def dhash(x):
 x=cv2.resize(cv2.cvtColor(x,cv2.COLOR_BGR2GRAY),(9,8));return x[:,1:]>x[:,:-1]
print(json.dumps({'dimensions':[a.shape[1],a.shape[0]],'ssim':float(ssim(a,b,channel_axis=2,data_range=255)),'dhashHamming':int(np.count_nonzero(dhash(a)!=dhash(b))),'samePixels':bool(np.array_equal(a,b))}))`,local,live],{encoding:'utf8'}));assert.ok(result.ssim>=.98);assert.ok(result.dhashHamming<=1);
const health=await(await fetch('https://gamysuf.fun/g/sling/api/health')).json();assert.equal(health.version,'8.4.1');
const catalog=await(await fetch('https://gamysuf.fun/hub-api/catalog')).json();assert.equal(catalog.version,'1.21.1');
const report={pass:true,verifiedAt:new Date().toISOString(),url,contentType:response.headers.get('content-type'),sourceSha256:sha(fs.readFileSync(local)),liveSha256:sha(bytes),...result,gameVersion:health.version,portalVersion:catalog.version};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
