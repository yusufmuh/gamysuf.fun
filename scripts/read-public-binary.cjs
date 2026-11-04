'use strict';
const CHUNK_BYTES=512*1024;
const BINARY_MEDIA=/\.(?:mp3|wav|ogg|oga|m4a|aac|mp4|webm|glb)(?:\?|$)/i;
function invalid(message){const error=new Error(message);error.code='BINARY_RANGE_INVALID';throw error;}
async function retryTransport(operation,label){
 for(let attempt=1;attempt<=3;attempt++){
  try{return await operation();}
  catch(error){if(error.code==='BINARY_RANGE_INVALID'||attempt===3)throw error;console.error(`Binary transport attempt ${attempt}: ${label} (${error.cause?.code||error.name})`);await new Promise(resolve=>setTimeout(resolve,attempt*300));}
 }
}
function validate(response,start,end,total,bytes){
 if(response.status!==206)invalid(`Range ${start}-${end}: expected HTTP 206, received ${response.status}`);
 const expected=`bytes ${start}-${end}/${total}`;
 if(response.headers.get('content-range')!==expected)invalid(`Range Content-Range mismatch: expected ${expected}`);
 if(Number(response.headers.get('content-length'))!==end-start+1)invalid(`Range Content-Length mismatch: ${expected}`);
 if(bytes.length!==end-start+1)invalid(`Range body length mismatch: ${expected}`);
}
async function readPublicBinary(url,{fetcher=fetch}={}){
 if(!BINARY_MEDIA.test(url.pathname+url.search))return null;
 const probe=await retryTransport(async()=>{
  const response=await fetcher(url,{headers:{Range:'bytes=0-0','Cache-Control':'no-cache','Accept-Encoding':'identity'},signal:AbortSignal.timeout(45000)});
  if(response.status===200){await response.body?.cancel();return null;}
  if(response.status!==206)invalid(`Binary range probe: HTTP ${response.status}`);
  const match=/^bytes 0-0\/(\d+)$/.exec(response.headers.get('content-range')||'');
  if(!match)invalid('Binary range probe Content-Range invalid');
  const total=Number(match[1]);if(!Number.isSafeInteger(total)||total<1||total>256*1024*1024)invalid('Binary range total outside bounded capacity');
  const bytes=Buffer.from(await response.arrayBuffer());validate(response,0,0,total,bytes);return {response,total};
 },url.pathname+' probe');
 if(!probe)return null;
 const count=Math.ceil(probe.total/CHUNK_BYTES),parts=new Array(count);let cursor=0;
 await Promise.all(Array.from({length:Math.min(3,count)},async()=>{
  while(cursor<count){const index=cursor++,start=index*CHUNK_BYTES,end=Math.min(probe.total-1,start+CHUNK_BYTES-1);
   parts[index]=await retryTransport(async()=>{const response=await fetcher(url,{headers:{Range:`bytes=${start}-${end}`,'Cache-Control':'no-cache','Accept-Encoding':'identity'},signal:AbortSignal.timeout(45000)});if(response.status!==206)invalid(`Binary chunk ${index}: HTTP ${response.status}`);const bytes=Buffer.from(await response.arrayBuffer());validate(response,start,end,probe.total,bytes);return bytes;},url.pathname+` chunk ${index+1}/${count}`);
  }
 }));
 const bytes=Buffer.concat(parts);if(bytes.length!==probe.total)invalid('Reconstructed binary length mismatch');
 return {response:probe.response,bytes,transport:{method:'validated 206 chunk reconstruction',chunkBytes:CHUNK_BYTES,parallel:3,chunks:count,totalBytes:probe.total}};
}
/** Preserve the observed full GET status/MIME while reconstructing only its body. */
function fullRepresentationFetcher({fetcher=fetch,onTransport=()=>{}}={}){
 return async(url,options={})=>retryTransport(async()=>{
  const response=await fetcher(url,{...options,signal:AbortSignal.timeout(45000)});
  if(options.headers?.Range||!BINARY_MEDIA.test(url.pathname+url.search)||response.status!==200){const bytes=Buffer.from(await response.arrayBuffer());return new Response(bytes,{status:response.status,headers:response.headers});}
  const observed={route:url.pathname+url.search,status:response.status,headers:Object.fromEntries(response.headers),observedAt:new Date().toISOString()};await response.body?.cancel();
  const ranged=await readPublicBinary(url,{fetcher});
  if(!ranged){const fallback=await fetcher(url,{...options,signal:AbortSignal.timeout(75000)});const bytes=Buffer.from(await fallback.arrayBuffer());return new Response(bytes,{status:fallback.status,headers:fallback.headers});}
  if(ranged.bytes.length!==Number(response.headers.get('content-length')))invalid('Reconstructed bytes differ from observed HTTP200 representation length');
  onTransport({...observed,...ranged.transport,representation:'actual initial GET200 headers + validated 206 full byte reconstruction'});
  return new Response(ranged.bytes,{status:observed.status,headers:observed.headers});
 },url.pathname+(options.headers?.Range?' actual range':' full representation'));
}
module.exports={readPublicBinary,fullRepresentationFetcher,validate,BINARY_MEDIA};
