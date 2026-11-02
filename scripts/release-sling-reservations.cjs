'use strict';
// Authorized owner operation; default read-only. No PIN or cookie is saved.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const base='https://gamysuf.fun/g/sling/',out=path.resolve('artifacts/stock-release-1.21.0');
async function main(){
 fs.mkdirSync(out,{recursive:true});const jar=new Map();
 const call=async(route,body)=>{const response=await fetch(base+route,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',Origin:'https://gamysuf.fun'}:{}),...(jar.size?{Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(120000)});const cookies=response.headers.getSetCookie();for(const entry of cookies){const part=entry.split(';')[0],sep=part.indexOf('=');jar.set(part.slice(0,sep),part.slice(sep+1));}const result=await response.json();if(!response.ok)throw Error(response.status+' '+JSON.stringify(result));return result;};
 await call('api/catalog');const health=await call('api/health');assert.match(health.version,/^8\.4\./);
 await call('api/admin/login',{pin:process.env.GAME8_ADMIN_PIN||'0000'});
 const before=await call('api/admin/state');assert.equal(before.sync.ready,true);
 const preview={sessionIds:before.reservations.sessions.map(s=>s.id),ticketIds:before.reservations.tickets.map(t=>t.id)};
 const status={at:new Date().toISOString(),version:health.version,action:process.argv.includes('--release')?'release-authorized-snapshot':'read-only-preview',before:before.inventory.totals,sessions:preview.sessionIds.length,tickets:preview.ticketIds.length,auditCount:before.reservationReleases.length,lastReleaseAt:before.reservationReleases.at(-1)?.created,sync:before.sync};fs.writeFileSync(path.join(out,'latest-preview.json'),JSON.stringify(status,null,2));console.log(JSON.stringify(status));
 if(!process.argv.includes('--release'))return;
 const requestFile=path.join(out,'request.json');let request;
 if(fs.existsSync(requestFile)){request=JSON.parse(fs.readFileSync(requestFile));console.log('Reusing saved idempotency request.');}
 else {request={...preview,requestId:randomUUID(),reason:'Reset reservasi atas permintaan Yusuf, 2 November 2026'};fs.writeFileSync(requestFile,JSON.stringify(request,null,2));fs.writeFileSync(path.join(out,'before-private.json'),JSON.stringify(before,null,2));}
 if(!request.sessionIds.length&&!request.ticketIds.length){console.log('No reservations to release.');return;}
 const result=await call('api/admin/release-reservations',request);
 const after=await call('api/admin/state');
 assert.equal(after.inventory.totals.allocated,before.inventory.totals.allocated);
 assert.equal(after.inventory.totals.redeemed,before.inventory.totals.redeemed);
 assert.equal(after.reservationReleases.filter(r=>r.requestId===request.requestId).length,1);
 for(const id of request.sessionIds)assert.ok(!after.reservations.sessions.some(s=>s.id===id));
 for(const id of request.ticketIds)assert.equal(after.tickets.find(t=>t.id===id).status,'cancelled');
 for(const ticket of before.tickets.filter(t=>t.status==='redeemed'))assert.equal(after.tickets.find(t=>t.id===ticket.id).status,'redeemed');
 const report={at:new Date().toISOString(),version:'8.4.0',release:result.released,before:before.inventory.totals,atCommit:result.inventory.totals,after:after.inventory.totals,sync:after.sync,auditCount:after.reservationReleases.length,historyPreserved:true,redeemedPreserved:true,rows:after.inventory.rows};
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
