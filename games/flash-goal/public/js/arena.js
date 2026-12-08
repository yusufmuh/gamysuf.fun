/* Arena 3D BIPY FLASH GOAL! (Three.js). Ukuran mengikuti lapangan futsal:
   gawang 3 × 2 meter, titik penalti 6 meter. Hasil setiap tendangan datang
   dari server; berkas ini hanya menggambar bola, kiper dan suasana arena.
   Pola performa dari Three.js Skills: InstancedMesh untuk penonton,
   tekstur canvas dibuat sekali, tidak ada alokasi objek di loop animasi. */
import {
 WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,InstancedMesh,Points,Sprite,
 BoxGeometry,PlaneGeometry,SphereGeometry,CylinderGeometry,CapsuleGeometry,BufferGeometry,BufferAttribute,
 MeshStandardMaterial,MeshLambertMaterial,MeshBasicMaterial,PointsMaterial,SpriteMaterial,
 HemisphereLight,DirectionalLight,PointLight,Fog,CanvasTexture,SRGBColorSpace,AdditiveBlending,DoubleSide,RepeatWrapping,DynamicDrawUsage,
 Vector3,Vector2,Color,Object3D,Raycaster,Plane,MathUtils
} from './vendor/three.min.js';

/* Gawang 3 × 2 m. Titik tendang digambar 4,6 m (lebih dekat dari titik
   penalti 6 m) supaya gawang cukup besar di layar HP; hasil tetap dari server. */
export const GOAL={W:3,H:2,SPOT:4.6,DEPTH:0.9};
const BALL_R=0.1; // bola futsal ukuran 4, keliling ±62 cm
const ease=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

function canvasTexture(width,height,draw){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 draw(canvas.getContext('2d'),width,height);
 const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
 return texture;
}

/* Lapangan futsal: lantai biru, garis putih, area penalti seperempat lingkaran 6 m. */
function courtTexture(){
 const px=60;
 return canvasTexture(20*px,22*px,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#123a8a');grad.addColorStop(1,'#0c2a6b');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=px*1.2){g.fillStyle=i/(px*1.2)%2?'rgba(255,255,255,.025)':'rgba(0,0,0,.04)';g.fillRect(i,0,px*1.2,h);}
  /* Koordinat: x -10..10 m → 0..w; z -2..20 m → 0..h (garis gawang di z=0). */
  const X=x=>(x+10)*px,Z=z=>(z+2)*px;
  g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=0.08*px;
  g.beginPath();g.moveTo(0,Z(0));g.lineTo(w,Z(0));g.stroke();
  g.fillStyle='#f97316';g.globalAlpha=0.18;
  const R=(GOAL.SPOT+1.1)*px;
  g.beginPath();g.moveTo(X(-1.58),Z(0));g.arc(X(-1.58),Z(0),R,Math.PI/2,Math.PI,false);g.lineTo(X(-1.58),Z(0));g.fill();
  g.beginPath();g.moveTo(X(1.58),Z(0));g.arc(X(1.58),Z(0),R,0,Math.PI/2,false);g.lineTo(X(1.58),Z(0));g.fill();
  g.fillRect(X(-1.58),Z(0),3.16*px,R);g.globalAlpha=1;
  g.beginPath();g.arc(X(-1.58),Z(0),R,Math.PI/2,Math.PI,false);g.stroke();
  g.beginPath();g.arc(X(1.58),Z(0),R,0,Math.PI/2,false);g.stroke();
  g.beginPath();g.moveTo(X(-1.58),Z(0)+R);g.lineTo(X(1.58),Z(0)+R);g.stroke();
  g.fillStyle='#fff';
  for(const z of [GOAL.SPOT,GOAL.SPOT+4]){g.beginPath();g.arc(X(0),Z(z),0.12*px,0,Math.PI*2);g.fill();}
  g.beginPath();g.arc(X(0),Z(20),3*px,Math.PI,Math.PI*2);g.stroke();
 });
}

function netTexture(){
 const texture=canvasTexture(128,128,(g,w,h)=>{
  g.clearRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3;
  for(let i=0;i<=w;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}
 });
 texture.wrapS=texture.wrapT=RepeatWrapping;
 return texture;
}

function ballTexture(){
 return canvasTexture(512,256,(g,w,h)=>{
  g.fillStyle='#fbf7fb';g.fillRect(0,0,w,h);
  const spots=[[64,64],[192,40],[320,70],[448,48],[0,170],[128,196],[256,170],[384,200],[512,170]];
  for(const [x,y] of spots){
   g.fillStyle=(x/64)%4===0?'#e62b5e':'#1f2a5a';
   g.beginPath();
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;g.lineTo(x+Math.cos(a)*30,y+Math.sin(a)*30);}
   g.closePath();g.fill();
  }
  g.strokeStyle='rgba(31,42,90,.35)';g.lineWidth=3;
  for(let i=0;i<spots.length-1;i++){g.beginPath();g.moveTo(...spots[i]);g.lineTo(...spots[i+1]);g.stroke();}
 });
}

/* Papan LED: teks bergulir di sekeliling lapangan. */
function ledTexture(){
 const texture=canvasTexture(4096,128,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,0);
  grad.addColorStop(0,'#0b1a4a');grad.addColorStop(0.5,'#140b3a');grad.addColorStop(1,'#0b1a4a');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  const items=[['BIPY FLASH GOAL!','#ff4f8b'],['Bpedia × BSI FLASH 2027','#ffffff'],['Belanja min. Rp50.000 non-COD = 1x main','#ffd166'],['#UNLEASHYOURPOTENTIAL','#5fb4ff']];
  g.font='italic 800 60px Poppins, sans-serif';g.textBaseline='middle';
  const gap=(w-items.reduce((sum,[text])=>sum+g.measureText(text).width,0))/items.length;
  let x=gap/2;
  for(const [text,color] of items){
   g.fillStyle=color;g.fillText(text,x,h/2+4);x+=g.measureText(text).width+gap;
   const b=x-gap/2;
   g.fillStyle='#f97316';g.beginPath();g.moveTo(b+4,24);g.lineTo(b+20,24);g.lineTo(b+10,58);g.lineTo(b+24,58);g.lineTo(b,104);g.lineTo(b+8,68);g.lineTo(b-6,68);g.closePath();g.fill();
  }
 });
 texture.wrapS=RepeatWrapping;
 return texture;
}

function zoneTexture(){
 return canvasTexture(256,256,(g,w,h)=>{
  const r=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*0.7);
  r.addColorStop(0,'rgba(255,240,200,1)');r.addColorStop(0.35,'rgba(255,120,60,.85)');r.addColorStop(0.75,'rgba(230,43,94,.55)');r.addColorStop(1,'rgba(230,43,94,.15)');
  g.fillStyle=r;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.95)';g.beginPath();
  g.moveTo(140,30);g.lineTo(88,136);g.lineTo(128,136);g.lineTo(104,226);g.lineTo(176,108);g.lineTo(134,108);g.lineTo(164,30);g.closePath();g.fill();
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);
 });
}

const dotTexture=()=>canvasTexture(64,64,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.4,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w);});
const confettiTexture=()=>canvasTexture(32,32,(g,w)=>{g.fillStyle='#fff';g.fillRect(4,10,w-8,w-20);});

export class Arena{
 constructor(canvas,{onContextLost}={}){
  this.canvas=canvas;
  this.renderer=new WebGLRenderer({canvas,antialias:(window.devicePixelRatio||1)<2,alpha:true,powerPreference:'high-performance'});
  this.renderer.setClearColor(0x000000,0);
  this.scene=new Scene();
  this.camera=new PerspectiveCamera(42,1,0.1,120);
  this.reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  this.time=0;this.shake=0;
  this.tmp=new Object3D();this.color=new Color();this.v=new Vector3();this.ray=new Raycaster();this.ndc=new Vector2();this.goalPlane=new Plane(new Vector3(0,0,1),0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onContextLost?.();});
  this.tex={court:courtTexture(),net:netTexture(),ball:ballTexture(),led:ledTexture(),zone:zoneTexture(),dot:dotTexture(),confetti:confettiTexture()};
  this.buildArena();
  this.buildGoal();
  this.buildKeeper();
  this.buildBall();
  this.buildEffects();
  this.resize();
  this.resetShot();
 }

 buildArena(){
  const s=this.scene;
  s.fog=new Fog(0x0a1440,11,24);
  s.add(new HemisphereLight(0xbfd4ff,0x1a1036,1.5));
  const key=new DirectionalLight(0xffffff,1.6);key.position.set(4,12,12);s.add(key);
  const rim=new PointLight(0xff4f8b,18,30,1.6);rim.position.set(-5,5,2);s.add(rim);
  const rim2=new PointLight(0x4f9bff,18,30,1.6);rim2.position.set(5,5,2);s.add(rim2);

  const floor=new Mesh(new PlaneGeometry(20,22),new MeshLambertMaterial({map:this.tex.court}));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,9);s.add(floor);
  const apron=new Mesh(new PlaneGeometry(60,60),new MeshLambertMaterial({color:0x0a0f2c}));
  apron.rotation.x=-Math.PI/2;apron.position.set(0,-0.01,10);s.add(apron);

  /* Dinding belakang dan papan LED. */
  const wall=new Mesh(new PlaneGeometry(44,16),new MeshLambertMaterial({color:0x0b1033}));
  wall.position.set(0,7,-9.6);s.add(wall);
  this.ledMat=new MeshBasicMaterial({map:this.tex.led,color:0xb8c0e0});
  this.tex.led.repeat.set(0.7,1);
  const led=new Mesh(new PlaneGeometry(24,0.8),this.ledMat);led.position.set(0,0.4,-3.2);s.add(led);
  const ledTop=new Mesh(new PlaneGeometry(28,1.2),this.ledMat);ledTop.position.set(0,6.4,-9.4);s.add(ledTop);

  /* Tribun penonton: tiga baris di belakang gawang + dua sisi. */
  const seats=[];
  for(let row=0;row<7;row++)for(let i=0;i<54;i++)seats.push([-14+i*0.52+(row%2)*0.26,1.25+row*0.62,-4.6-row*0.62]);
  for(const side of [-1,1])for(let row=0;row<5;row++)for(let i=0;i<18;i++)seats.push([side*(7.2+row*0.6),1.0+row*0.62,-3+i*0.62]);
  const colors=['#a8204a','#8f96b8','#2449b0','#b0561a','#b39245','#5d3fae','#13806f','#b8648a'];
  this.crowd=new InstancedMesh(new CapsuleGeometry(0.13,0.22,4,8),new MeshLambertMaterial({color:0xffffff}),seats.length);
  this.crowdBase=seats;
  seats.forEach((p,i)=>{this.tmp.position.set(p[0],p[1],p[2]);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(1,1,1);this.tmp.updateMatrix();this.crowd.setMatrixAt(i,this.tmp.matrix);this.crowd.setColorAt(i,this.color.set(colors[(i*7+Math.floor(i/13))%colors.length]));});
  this.crowd.instanceMatrix.setUsage(DynamicDrawUsage);
  s.add(this.crowd);
  const stands=new InstancedMesh(new BoxGeometry(1,1,1),new MeshLambertMaterial({color:0x1b2560}),8);
  for(let row=0;row<6;row++){this.tmp.position.set(0,0.98+row*0.62,-4.6-row*0.62);this.tmp.scale.set(30,0.22,0.5);this.tmp.updateMatrix();stands.setMatrixAt(row,this.tmp.matrix);}
  for(const [i,side] of [[6,-1],[7,1]]){this.tmp.position.set(side*8.4,1.2,4);this.tmp.scale.set(2.8,2,15);this.tmp.updateMatrix();stands.setMatrixAt(i,this.tmp.matrix);}
  s.add(stands);

  /* Lampu atap. */
  const glow=new SpriteMaterial({map:this.tex.dot,color:0xdde8ff,transparent:true,depthWrite:false,blending:AdditiveBlending});
  for(let i=0;i<7;i++){const light=new Sprite(glow);light.position.set(-9+i*3,9.8,-8.6);light.scale.set(2.2,2.2,1);s.add(light);}
 }

 buildGoal(){
  const goal=new Group();this.goal=goal;
  const W=GOAL.W,H=GOAL.H,D=GOAL.DEPTH,r=0.05;
  const white=new MeshStandardMaterial({color:0xffffff,roughness:0.35,metalness:0.2});
  const stripe=new MeshStandardMaterial({color:0xe62b5e,roughness:0.4});
  const post=new CylinderGeometry(r,r,H,16);
  for(const x of [-W/2-r,W/2+r]){const p=new Mesh(post,white);p.position.set(x,H/2,0);goal.add(p);for(let k=0;k<4;k++){const band=new Mesh(new CylinderGeometry(r*1.04,r*1.04,0.18,16),stripe);band.position.set(x,0.25+k*0.5,0);goal.add(band);}}
  const bar=new Mesh(new CylinderGeometry(r,r,W+r*4,16),white);bar.rotation.z=Math.PI/2;bar.position.set(0,H+r,0);goal.add(bar);
  const netMat=new MeshBasicMaterial({map:this.tex.net,transparent:true,side:DoubleSide,depthWrite:false,opacity:0.75});
  const back=new Mesh(new PlaneGeometry(W,H,10,8),netMat.clone());back.material.map=this.tex.net.clone();back.material.map.repeat.set(W*5,H*5);back.material.map.needsUpdate=true;back.position.set(0,H/2,-D);goal.add(back);this.netBack=back;this.netBase=Float32Array.from(back.geometry.attributes.position.array);
  const sideTex=this.tex.net.clone();sideTex.repeat.set(D*5,H*5);sideTex.needsUpdate=true;
  for(const x of [-W/2,W/2]){const side=new Mesh(new PlaneGeometry(D,H),new MeshBasicMaterial({map:sideTex,transparent:true,side:DoubleSide,depthWrite:false,opacity:0.7}));side.rotation.y=Math.PI/2;side.position.set(x,H/2,-D/2);goal.add(side);}
  const topTex=this.tex.net.clone();topTex.repeat.set(W*5,D*5);topTex.needsUpdate=true;
  const top=new Mesh(new PlaneGeometry(W,D),new MeshBasicMaterial({map:topTex,transparent:true,side:DoubleSide,depthWrite:false,opacity:0.7}));top.rotation.x=Math.PI/2;top.position.set(0,H,-D/2);goal.add(top);
  this.scene.add(goal);

  /* Enam zona: 3 kolom × 2 baris. Zona FLASH menyala dan berpindah. */
  this.zones=[];
  const zoneGeo=new PlaneGeometry(W/3-0.04,H/2-0.04);
  for(let i=0;i<6;i++){
   const col=i%3,row=Math.floor(i/3);
   /* Zona FLASH digambar di atas kiper supaya selalu terlihat jelas. */
   const mesh=new Mesh(zoneGeo,new MeshBasicMaterial({map:this.tex.zone,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:AdditiveBlending,toneMapped:false,fog:false}));
   mesh.position.set((col-1)*W/3,(row+0.5)*H/2,-0.06);mesh.renderOrder=5;
   this.scene.add(mesh);this.zones.push(mesh);
  }
  const gridMat=new MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.18,depthWrite:false});
  for(const x of [-W/6,W/6]){const line=new Mesh(new PlaneGeometry(0.02,H),gridMat);line.position.set(x,H/2,-0.05);this.scene.add(line);}
  const mid=new Mesh(new PlaneGeometry(W,0.02),gridMat);mid.position.set(0,H/2,-0.05);this.scene.add(mid);
 }

 /* Kiper: tubuh sederhana berjersey pink dengan sarung tangan besar. */
 buildKeeper(){
  const k=new Group();this.keeper=k;
  const body=new Group();k.add(body);this.keeperBody=body;
  const jersey=new MeshStandardMaterial({color:0xe62b5e,roughness:0.6});
  const dark=new MeshStandardMaterial({color:0x1b1f3b,roughness:0.7});
  const skin=new MeshStandardMaterial({color:0xf2c4a0,roughness:0.7});
  const glove=new MeshStandardMaterial({color:0xd9ff4a,roughness:0.5,emissive:0x1d2400});
  const torso=new Mesh(new CapsuleGeometry(0.2,0.42,6,12),jersey);torso.position.y=1.05;body.add(torso);
  const shorts=new Mesh(new CapsuleGeometry(0.19,0.12,6,12),dark);shorts.position.y=0.72;body.add(shorts);
  const head=new Mesh(new SphereGeometry(0.15,20,14),skin);head.position.y=1.5;body.add(head);
  const hair=new Mesh(new SphereGeometry(0.155,20,14,0,Math.PI*2,0,Math.PI*0.55),dark);hair.position.y=1.52;body.add(hair);
  const limb=new CapsuleGeometry(0.065,0.42,4,8);
  this.arms=[];
  for(const side of [-1,1]){
   const arm=new Group();arm.position.set(side*0.26,1.28,0);
   const a=new Mesh(limb,jersey);a.position.y=0.25;arm.add(a);
   const g=new Mesh(new SphereGeometry(0.11,14,10),glove);g.position.y=0.52;g.scale.set(1,1.15,0.7);arm.add(g);
   arm.rotation.z=side*-0.55;body.add(arm);this.arms.push(arm);
   const leg=new Mesh(limb,dark);leg.position.set(side*0.1,0.33,0);leg.rotation.z=side*0.12;body.add(leg);
  }
  k.position.set(0,0,0.3);
  this.scene.add(k);
 }

 buildBall(){
  this.ball=new Mesh(new SphereGeometry(BALL_R,32,20),new MeshStandardMaterial({map:this.tex.ball,roughness:0.45}));
  this.scene.add(this.ball);
  this.shadow=new Mesh(new PlaneGeometry(0.5,0.5),new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.45,depthWrite:false}));
  this.shadow.rotation.x=-Math.PI/2;this.scene.add(this.shadow);
  /* Penanda bidik dan garis lintasan. */
  this.reticle=new Group();
  const ring=new Mesh(new PlaneGeometry(0.46,0.46),new MeshBasicMaterial({map:canvasTexture(128,128,(g,w)=>{g.strokeStyle='#fff';g.lineWidth=10;g.beginPath();g.arc(w/2,w/2,w/2-12,0,Math.PI*2);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(w/2,w/2,9,0,Math.PI*2);g.fill();g.fillRect(w/2-3,6,6,26);g.fillRect(w/2-3,w-32,6,26);g.fillRect(6,w/2-3,26,6);g.fillRect(w-32,w/2-3,26,6);}),transparent:true,depthWrite:false,depthTest:false}));
  this.reticle.add(ring);this.reticle.visible=false;this.reticle.renderOrder=10;
  this.scene.add(this.reticle);
  const n=18;this.pathPos=new Float32Array(n*3);
  const geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(this.pathPos,3).setUsage(DynamicDrawUsage));
  this.path=new Points(geo,new PointsMaterial({size:0.09,map:this.tex.dot,color:0xffffff,transparent:true,opacity:0.75,depthWrite:false}));
  this.path.visible=false;this.path.frustumCulled=false;this.scene.add(this.path);
 }

 buildEffects(){
  this.bursts=[];
  for(let i=0;i<6;i++){
   const n=160,pos=new Float32Array(n*3),vel=new Float32Array(n*3),col=new Float32Array(n*3);
   const geo=new BufferGeometry();
   geo.setAttribute('position',new BufferAttribute(pos,3).setUsage(DynamicDrawUsage));
   geo.setAttribute('color',new BufferAttribute(col,3).setUsage(DynamicDrawUsage));
   const points=new Points(geo,new PointsMaterial({size:0.12,map:this.tex.confetti,vertexColors:true,transparent:true,depthWrite:false}));
   points.visible=false;points.frustumCulled=false;this.scene.add(points);
   this.bursts.push({points,pos,vel,col,n:0,life:0,max:1,gravity:3});
  }
 }

 burst(x,y,z,count,colors,{speed=4,gravity=3.5,size=0.12,life=1.8}={}){
  const slot=this.bursts.reduce((a,b)=>b.life<a.life?b:a,this.bursts[0]);
  const n=Math.min(160,this.reduced?Math.ceil(count/2):count);
  slot.n=n;slot.life=slot.max=life;slot.gravity=gravity;
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,u=Math.random()*2-1,s=Math.sqrt(1-u*u),v=speed*(0.4+Math.random()*0.8);
   slot.pos[i*3]=x;slot.pos[i*3+1]=y;slot.pos[i*3+2]=z;
   slot.vel[i*3]=Math.cos(a)*s*v;slot.vel[i*3+1]=Math.abs(u)*v+1.5;slot.vel[i*3+2]=Math.sin(a)*s*v*0.6+1;
   this.color.set(colors[i%colors.length]);slot.col[i*3]=this.color.r;slot.col[i*3+1]=this.color.g;slot.col[i*3+2]=this.color.b;
  }
  slot.points.material.size=size;
  slot.points.geometry.setDrawRange(0,n);
  slot.points.geometry.attributes.position.needsUpdate=true;slot.points.geometry.attributes.color.needsUpdate=true;
  slot.points.visible=true;
 }

 /* ── Status satu tendangan ──────────────────────────── */
 resetShot(){
  this.shot=null;
  this.ball.position.set(0,BALL_R,GOAL.SPOT);
  this.ball.rotation.set(0,0,0);
  this.ball.visible=true;
  this.kickerState={t:0,phase:'idle'};
  this.keeperState={phase:'idle',t:0,from:new Vector3(),dive:null};
  this.keeper.position.set(0,0,0.3);this.keeper.rotation.set(0,0,0);
  this.keeperBody.position.set(0,0,0);
  this.celebrate=0;
  this.setReticle(null);
 }

 setFlash(zone,lit){
  this.flashZone=lit?zone:null;
 }

 /* Titik bidik ternormalisasi: x -1..1 antar tiang, y 0..1 tanah–mistar. */
 aimFromPointer(clientX,clientY){
  const rect=this.canvas.getBoundingClientRect();
  this.ndc.set((clientX-rect.left)/rect.width*2-1,-((clientY-rect.top)/rect.height)*2+1);
  this.ray.setFromCamera(this.ndc,this.camera);
  const hit=this.ray.ray.intersectPlane(this.goalPlane,this.v);
  if(!hit)return null;
  return {x:MathUtils.clamp(hit.x/(GOAL.W/2),-1.6,1.6),y:MathUtils.clamp(hit.y/GOAL.H,-0.3,1.6)};
 }

 setReticle(aim){
  this.aim=aim;
  this.reticle.visible=Boolean(aim);this.path.visible=Boolean(aim);
  if(!aim)return;
  const tx=aim.x*GOAL.W/2,ty=Math.max(BALL_R,aim.y*GOAL.H);
  this.reticle.position.set(tx,ty,0.02);
  for(let i=0;i<18;i++){
   const p=i/17;
   this.pathPos[i*3]=tx*p;this.pathPos[i*3+1]=BALL_R+(ty-BALL_R)*p+Math.sin(p*Math.PI)*0.35;this.pathPos[i*3+2]=GOAL.SPOT*(1-p);
  }
  this.path.geometry.attributes.position.needsUpdate=true;
  const inside=Math.abs(aim.x)<=0.96&&aim.y>=0&&aim.y<=0.95;
  this.reticle.children[0].material.color.set(inside?0xffffff:0xff8a8a);
 }

 /* Mulai animasi tendangan; hasil server menyusul lewat resolve(). */
 kick(aim){
  const tx=aim.x*GOAL.W/2,ty=MathUtils.clamp(aim.y*GOAL.H,BALL_R,3.4);
  this.setReticle(null);
  this.shot={aim,target:new Vector3(tx,ty,0),p:0,duration:0.62,result:null,after:0,landed:false,rebound:new Vector3(),done:false};
  this.kickerState={t:0,phase:'run'};
 }

 resolve(shot){
  if(!this.shot)return;
  this.shot.result=shot;
  const W=GOAL.W;
  const colX=(shot.keeper.col-1)*W/3;
  const high=shot.keeper.row===1;
  /* Kiper menjatuhkan badan ke samping dari tengah: kaki hampir diam,
     tubuh berputar ke arah tebakan sehingga sarung tangan mencapai zona. */
  const side=shot.keeper.col===1?0:(shot.keeper.col===0?-1:1);
  this.keeperState={phase:'dive',t:0,from:new Vector3(this.keeper.position.x,0,0),toX:side*0.08,toY:high?0.25:0,rot:-side*(high?0.72:1.3),up:side===0&&high,down:side===0&&!high};
  if(shot.outcome==='save'){
   /* Bola berhenti di sarung tangan kiper. */
   this.shot.target.set(colX*0.95,high?1.35:0.4,0.3);
  }
 }

 /* Kamera menyesuaikan rasio layar agar gawang utuh dan bola terlihat. */
 resize(){
  const width=this.canvas.clientWidth||window.innerWidth,height=this.canvas.clientHeight||window.innerHeight;
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,width<700?1.75:2));
  this.renderer.setSize(width,height,false);
  const aspect=width/Math.max(1,height);
  this.camera.aspect=aspect;
  /* Lanskap: kamera rendah di belakang bola. Potret: mundur dan naik
     sedikit supaya gawang tetap utuh di layar sempit. */
  this.portrait=aspect<1;
  this.view=this.portrait?{z:GOAL.SPOT+3.4,y:1.4,look:0.8,needW:3.9,minFov:50}:{z:GOAL.SPOT+2.4,y:1.05,look:0.5,needW:6.4,minFov:height<520?39:42};
  const fromW=2*Math.atan(this.view.needW/2/this.view.z/aspect)*180/Math.PI;
  this.camera.fov=Math.min(75,Math.max(this.view.minFov,fromW));
  this.camera.updateProjectionMatrix();
 }

 frame(dt){
  this.time+=dt;
  const t=this.time;
  /* Kamera: sedikit mendekat saat tendangan, getar saat gol. */
  const push=this.shot?Math.min(1,this.shot.p*1.2):0;
  const sh=this.shake>0&&!this.reduced?this.shake:0;this.shake=Math.max(0,this.shake-dt*1.8);
  const v=this.view;
  const drift=this.reduced?0:Math.sin(t*0.3)*0.08;
  this.camera.position.set(drift+(Math.random()-0.5)*sh*0.12,v.y+(Math.random()-0.5)*sh*0.1,v.z-push*0.5);
  this.camera.lookAt(0,v.look,0);

  this.tex.led.offset.x=(this.tex.led.offset.x+dt*0.05)%1;

  /* Zona FLASH. */
  for(let i=0;i<6;i++){
   const lit=i===this.flashZone;
   const m=this.zones[i].material;
   const target=lit?0.82+Math.sin(t*22)*0.12:0;
   m.opacity+=(target-m.opacity)*Math.min(1,dt*18);
  }

  /* Ancang-ancang: jeda singkat sebelum bola melesat. */
  const ks=this.kickerState;ks.t+=dt;
  if(ks.phase==='run'&&ks.t>=0.14)ks.phase='follow';

  /* Kiper. */
  const kp=this.keeperState;
  if(kp.phase==='idle'){
   const sway=this.reduced?0:Math.sin(t*2.6)*0.32;
   this.keeper.position.x=sway;this.keeper.rotation.z=0;this.keeperBody.position.y=this.reduced?0:Math.abs(Math.sin(t*5.2))*0.03;
   this.arms[0].rotation.z=0.55+Math.sin(t*5)*0.08;this.arms[1].rotation.z=-0.55-Math.sin(t*5)*0.08;
  }else{
   kp.t+=dt;const p=ease(Math.min(1,kp.t/0.36));
   this.keeper.position.x=MathUtils.lerp(kp.from.x,kp.toX,p);
   this.keeperBody.position.y=kp.up?Math.sin(p*Math.PI)*0.45+p*0.1:kp.down?-p*0.35:Math.sin(p*Math.PI)*0.3+kp.toY*p;
   this.keeper.rotation.z=kp.rot*p;
   this.arms[0].rotation.z=MathUtils.lerp(0.55,2.7,p);this.arms[1].rotation.z=MathUtils.lerp(-0.55,-2.7,p);
  }

  /* Bola. */
  const s=this.shot;
  if(s&&!s.done){
   if(ks.phase!=='run'){
    const waiting=!s.result&&s.p>0.55;
    const step=dt/s.duration*(waiting?0.12:1);
    s.p=Math.min(1,s.p+step);
    const p=s.p;
    const from=this.v.set(0,BALL_R,GOAL.SPOT);
    const lift=Math.sin(p*Math.PI)*0.35;
    if(!s.landed){
     this.ball.position.set(from.x+(s.target.x-from.x)*p,from.y+(s.target.y-from.y)*p+lift,from.z+(s.target.z-from.z)*p);
     this.ball.rotation.x-=dt*18;this.ball.rotation.y+=dt*6;
    }
    if(p>=1&&!s.landed&&s.result){s.landed=true;this.onArrive(s);}
   }
   if(s.landed){
    s.after+=dt;
    this.ball.position.addScaledVector(s.rebound,dt);
    s.rebound.y-=9.8*dt;
    if(this.ball.position.y<BALL_R){this.ball.position.y=BALL_R;s.rebound.y=Math.abs(s.rebound.y)*0.45;s.rebound.x*=0.8;s.rebound.z*=0.8;}
    if(s.result.outcome==='goal'&&this.ball.position.z<-GOAL.DEPTH+BALL_R){this.ball.position.z=-GOAL.DEPTH+BALL_R;s.rebound.z=0;s.rebound.x*=0.5;}
    this.ball.rotation.x-=dt*6;
    if(s.after>1.6)s.done=true;
   }
  }
  this.shadow.position.set(this.ball.position.x,0.005,this.ball.position.z);
  const sc=Math.max(0.4,1-this.ball.position.y*0.25);this.shadow.scale.set(sc,sc,1);

  /* Jaring menggembung setelah gol. */
  if(this.netBulge>0){
   this.netBulge=Math.max(0,this.netBulge-dt*1.6);
   const pos=this.netBack.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    const bx=this.netBase[i*3],by=this.netBase[i*3+1];
    const d=Math.hypot(bx-this.bulgeAt.x,by-(this.bulgeAt.y-GOAL.H/2));
    pos.array[i*3+2]=this.netBase[i*3+2]-Math.max(0,0.45-d*0.35)*this.netBulge;
   }
   pos.needsUpdate=true;
  }

  /* Penonton bersorak setelah gol. */
  if(this.celebrate>0){
   this.celebrate=Math.max(0,this.celebrate-dt);
   if(!this.reduced){
    this.crowdBase.forEach((p,i)=>{this.tmp.position.set(p[0],p[1]+Math.max(0,Math.sin(t*14+i*0.7))*0.18*Math.min(1,this.celebrate),p[2]);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(1,1,1);this.tmp.updateMatrix();this.crowd.setMatrixAt(i,this.tmp.matrix);});
    this.crowd.instanceMatrix.needsUpdate=true;
   }
  }

  for(const b of this.bursts){
   if(b.life<=0)continue;
   b.life-=dt;
   for(let i=0;i<b.n;i++){
    b.vel[i*3+1]-=b.gravity*dt;b.vel[i*3]*=0.985;b.vel[i*3+2]*=0.985;
    b.pos[i*3]+=b.vel[i*3]*dt;b.pos[i*3+1]+=b.vel[i*3+1]*dt;b.pos[i*3+2]+=b.vel[i*3+2]*dt;
   }
   b.points.material.opacity=Math.max(0,Math.min(1,b.life/(b.max*0.5)));
   b.points.geometry.attributes.position.needsUpdate=true;
   if(b.life<=0)b.points.visible=false;
  }
  this.renderer.render(this.scene,this.camera);
 }

 onArrive(s){
  const r=s.result;
  if(r.outcome==='goal'){
   s.rebound.set((Math.random()-0.5)*0.6,-0.4,-3.2);
   this.netBulge=1;this.bulgeAt={x:this.ball.position.x,y:this.ball.position.y};
   this.celebrate=2.2;this.shake=r.flash?0.9:0.5;
   const colors=r.flash?['#ffd166','#ff4f8b','#ffffff','#f97316']:['#ff4f8b','#2f6bff','#ffffff','#ffd166'];
   this.burst(this.ball.position.x,this.ball.position.y,0.3,r.flash?160:110,colors,{speed:r.flash?6:4.5});
   if(r.flash)this.burst(0,2.4,0.2,140,['#ffd166','#fff1b8','#f97316'],{speed:7,gravity:2.5,size:0.16,life:2.4});
  }else if(r.outcome==='save'){
   s.rebound.set((this.ball.position.x>=0?1:-1)*(1.6+Math.random()),2.2,3.4);
  }else if(r.outcome==='post'){
   s.rebound.set(-Math.sign(this.ball.position.x||1)*1.2,1.6,3);this.shake=0.3;
  }else{
   s.rebound.set(Math.sign(this.ball.position.x||1)*1.2,0.4,-4.5);
  }
 }

 dispose(){this.renderer.dispose();}
}
