'use strict';

// Verify the archived front end through the real public URL, including the HTML served by the gateway.
// Usage: node scripts/verify-sling-patch.cjs path/to/release.zip expected-sha256 path/to/result.json
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {unzipSync} = require('fflate');
const {slingVersionFromHtml}=require('./verify-deployment.cjs');
const {rewriteOutgoing} = require('../hub/rewrite.cjs');
const digest = data => createHash('sha256').update(data).digest('hex');

async function main() {
  const [archive, expectedDigest, output] = process.argv.slice(2);
  assert.ok(archive && /^[a-f0-9]{64}$/i.test(expectedDigest) && output, 'Supply archive, pinned SHA-256 and evidence path');
  const bytes = fs.readFileSync(archive);
  assert.equal(digest(bytes), expectedDigest.toLowerCase(), 'Archive hash mismatch');
  const prefix = 'games/sling/public/';
  const files = unzipSync(bytes, {filter: f => f.name.startsWith(prefix) && /\.(html|css|js)$/.test(f.name)});
  const source = f => Buffer.from(files[prefix + f]).toString('utf8');
  const queries = new Map([...['index.html','admin.html'].map(source).join('\n').matchAll(/(?:src|href)="\/([^"?#]+)\?([^"]+)"/g)].map(m=>[m[1],m[2]]));
  const base = 'https://gamysuf.fun';
  const checks = [];
  for (const name of ['index.html','admin.html',...queries.keys(),'js/aim-worker.js',...Object.keys(files).filter(name=>/\/js\/chunks\/[^/]+\.js$/.test(name)).map(name=>name.slice(prefix.length))]) {
    const q = queries.get(name) || queries.get('js/client.js');
    const route = '/g/sling/' + (name === 'index.html'?'':name) + '?' + q;
    const res = await fetch(base+route, {headers:{'Cache-Control':'no-cache'}, signal:AbortSignal.timeout(30000)});
    assert.equal(res.status, 200, route);
    const wire = await res.text();
    let text = wire;
    if (name.endsWith('.html')) {
      assert.ok(wire.includes('http-equiv="Content-Security-Policy"'), 'Missing gateway CSP: '+name);
      text = text.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/i,'');
      if (name === 'index.html') {
        const tools = /<script src="\/hub\/js\/theme\.js\?v=[^"]+" data-game="sling"><\/script><link rel="stylesheet" href="\/hub\/css\/game-theme\.css\?v=[^"]+"><link rel="stylesheet" href="\/hub\/css\/gamebar\.css\?v=[^"]+"><script defer src="\/hub\/js\/inject\.js\?v=[^"]+" data-game="sling"><\/script>/;
        assert.ok(tools.test(text), 'Missing gamebar injection'); text = text.replace(tools,'');
      }
    }
    const expected = rewriteOutgoing(source(name),'/g/sling');
    assert.equal(digest(text),digest(expected), 'Archive/live mismatch: '+name);
    checks.push({name,route,wireSha256:digest(wire),releaseSha256:digest(expected),htmlGatewayTagsChecked:name.endsWith('.html')});
  }
  const status=await (await fetch(base+'/g/sling/api/health')).json();
  assert.equal(status.version,slingVersionFromHtml(source('index.html')));assert.equal(status.hostedBooth,true);
  const report={checkedAt:new Date().toISOString(),base,archive:path.basename(archive),sha256:expectedDigest,version:status.version,hostedSheetsReady:status.sync?.ready,checks};
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(checks.length+' exact public Sling pages and assets matched '+path.basename(archive));
}
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
