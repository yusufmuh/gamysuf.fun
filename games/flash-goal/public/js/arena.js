/* Arena 3D BIPY FLASH GOAL! (Three.js). Ukuran mengikuti lapangan futsal:
   gawang 3 × 2 meter. Hasil setiap tendangan datang dari server; berkas ini
   hanya menggambar Bipy penendang, Bipy kiper, bola, penonton dan efek.
   Pola performa dari Three.js Skills: InstancedMesh untuk penonton,
   tekstur kanvas dibuat sekali, objek bantu dipakai ulang di loop animasi. */
import {
 WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,InstancedMesh,Points,Sprite,
 BoxGeometry,PlaneGeometry,SphereGeometry,CylinderGeometry,CapsuleGeometry,ConeGeometry,BufferGeometry,BufferAttribute,
 MeshStandardMaterial,MeshLambertMaterial,MeshBasicMaterial,PointsMaterial,SpriteMaterial,
 HemisphereLight,DirectionalLight,PointLight,Fog,AdditiveBlending,DoubleSide,DynamicDrawUsage,
 Vector3,Vector2,Color,Object3D,Raycaster,Plane,MathUtils,Quaternion,Euler,GLTFLoader
} from './vendor/three.min.js';
import {GOAL,canvasTexture,courtTexture,netTexture,ballTexture,ledTexture,zoneTexture,dotTexture,confettiTexture,flagTexture} from './textures.js?v=2.0.0';

export {GOAL};
const BALL_R=0.1; // bola futsal ukuran 4, keliling ±62 cm
const ease=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const clamp01=v=>v<0?0:v>1?1:v;
const lerp=MathUtils.lerp;
const MODEL_URL=new URL('../assets/models/bipy.glb',import.meta.url).href;

/* Bipy: kerudung tulip pink, poni pirang, gaun pink berlogo B. Penendang
   memakai warna asli; kiper memakai jersey biru FLASH dan sarung tangan lime. */
const LOOK={
 striker:{hood:0xff6fa3,seam:0xffb3cf,dress:0xff86b4,leg:0xff86b4,boot:0xff5a96,sole:0xffffff,collar:0xffffff,trim:0xffffff,badge:0xffd3e4,letter:0xe8336f,hair:0xf2c47c,brow:0x9b6b3d},
 keeper:{hood:0xff6fa3,seam:0xffb3cf,dress:0x2f6bff,leg:0x18245e,boot:0xf97316,sole:0xffffff,collar:0xd9ff4a,trim:0xd9ff4a,badge:0xd9ff4a,letter:0x18245e,hair:0xf2c47c,brow:0x9b6b3d,gloves:0xd9ff4a}
};
const PART_COLOR=[
 [/^(TulipHood|TulipCrown)/,'hood'],[/^HoodSeam/,'seam'],[/^(TulipDress|Sleeve|RoundedDressHem)$/,'dress'],[/^Leg$/,'leg'],
 [/^RoundedBoot$/,'boot'],[/^Sole$/,'sole'],[/^SoftCollar$/,'collar'],[/^GoldHemTrim$/,'trim'],[/^EmbroideredBadge$/,'badge'],
 [/^EmbroideredB/,'letter'],[/^Fringe/,'hair'],[/^Brow/,'brow']
];
const HIDE=/^(HighCollar|CollarZip)$/;

/* Cadangan bila model gagal dimuat: Bipy sederhana dengan nama simpul sama
   seperti model GLB, jadi animasi tetap berjalan. */
function simpleBipy(){
 const root=new Group();
 const mat=c=>new MeshStandardMaterial({color:c,roughness:0.7});
 const part=(name,x,y)=>{const g=new Group();g.name=name;g.position.set(x,y,0);root.add(g);return g;};
 const body=part('Body',0,1.08);const dress=new Mesh(new ConeGeometry(0.62,1.1,20),mat(0xff86b4));dress.name='TulipDress';body.add(dress);
 const head=part('Head',0,2.1);const hood=new Mesh(new SphereGeometry(0.72,24,16),mat(0xff6fa3));hood.name='TulipHood';head.add(hood);
 const face=new Mesh(new SphereGeometry(0.5,20,14),mat(0xf6c6a8));face.position.set(0,-0.06,0.32);face.name='Face';head.add(face);
 for(const [name,x] of [['ArmL',-0.38],['ArmR',0.38]]){const arm=part(name,x,1.36);const a=new Mesh(new CapsuleGeometry(0.12,0.24,4,8),mat(0xff86b4));a.position.set(x*0.4,-0.18,0);a.name='Sleeve';arm.add(a);}
 for(const [name,x] of [['LegL',-0.17],['LegR',0.17]]){const leg=part(name,x,0.76);const l=new Mesh(new CapsuleGeometry(0.12,0.32,4,8),mat(0xff5a96));l.position.y=-0.32;l.name='Leg';leg.add(l);}
 return root;
}

/* Satu Bipy beranimasi: root = posisi dan arah hadap, pivot = lompat,
   condong dan jatuh (berporos di kaki), lalu simpul tubuh dari model. */
class Bipy{
 constructor(look,scale){
  this.look=look;this.scale=scale;
  this.root=new Group();this.pivot=new Group();this.root.add(this.pivot);
  this.parts={};this.gloves=[];
  this.attach(simpleBipy(),false);
 }

 attach(model,recolor=true){
  if(this.model)this.pivot.remove(this.model);
  this.model=model;model.scale.setScalar(this.scale);
  if(recolor){
   const cache=new Map();
   const material=key=>{if(!cache.has(key))cache.set(key,new MeshStandardMaterial({color:this.look[key],roughness:key==='letter'||key==='badge'?0.5:0.72,metalness:0}));return cache.get(key);};
   model.traverse(node=>{
    if(HIDE.test(node.name)){node.visible=false;return;}
    if(!node.isMesh)return;
    const hit=PART_COLOR.find(([pattern])=>pattern.test(node.name));
    if(hit)node.material=material(hit[1]);
   });
  }
  for(const name of ['Body','Head','ArmL','ArmR','LegL','LegR'])this.parts[name]=model.getObjectByName(name)||new Group();
  this.gloves=[];
  if(this.look.gloves){
   const glove=new MeshStandardMaterial({color:this.look.gloves,roughness:0.45,emissive:0x2a3300});
   for(const [name,x] of [['ArmL',-0.18],['ArmR',0.18]]){
    const g=new Mesh(new SphereGeometry(0.2,16,12),glove);g.scale.set(1,1.1,0.8);g.position.set(x,-0.36,0.04);
    this.parts[name].add(g);this.gloves.push(g);
   }
  }
  this.pivot.add(model);
 }

 /* Pose dalam radian. Lengan: z mengangkat ke samping (negatif untuk ArmL),
    x mengayun ke depan (negatif). Kaki: x negatif = ayun ke depan. */
 pose(armL,armLx,armR,armRx,legL,legR,headX=0,headY=0,headZ=0){
  const p=this.parts;
  p.ArmL.rotation.set(armLx,0,armL);p.ArmR.rotation.set(armRx,0,armR);
  p.LegL.rotation.set(legL,0,0);p.LegR.rotation.set(legR,0,0);
  p.Head.rotation.set(headX,headY,headZ);
 }
}

export class Arena{
 constructor(canvas,{onContextLost,onEvent}={}){
  this.canvas=canvas;this.onEvent=onEvent||(()=>{});
  this.renderer=new WebGLRenderer({canvas,antialias:(window.devicePixelRatio||1)<2,alpha:true,powerPreference:'high-performance'});
  this.renderer.setClearColor(0x000000,0);
  this.scene=new Scene();
  this.camera=new PerspectiveCamera(42,1,0.1,120);
  this.reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  this.time=0;this.shake=0;this.crowdClock=0;this.intro=null;
  this.tmp=new Object3D();this.color=new Color();this.v=new Vector3();this.v2=new Vector3();this.look=new Vector3();
  this.q=new Quaternion();this.e=new Euler(0,0,0,'YXZ');
  this.ray=new Raycaster();this.ndc=new Vector2();this.goalPlane=new Plane(new Vector3(0,0,1),0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onContextLost?.();});
  this.tex={court:courtTexture(),net:netTexture(),ball:ballTexture(),led:ledTexture(),zone:zoneTexture(),dot:dotTexture(),confetti:confettiTexture()};
  this.buildArena();
  this.buildCrowd();
  this.buildGoal();
  this.buildPlayers();
  this.buildBall();
  this.buildEffects();
  this.resize();
  this.resetShot();
  this.ready=this.loadModel();
 }

 async loadModel(){
  try{
   const gltf=await new GLTFLoader().loadAsync(MODEL_URL);
   this.striker.attach(gltf.scene.clone(true));
   this.keeper.attach(gltf.scene.clone(true));
   return true;
  }catch{
   return false; // Bipy sederhana tetap tampil.
  }
 }

 buildArena(){
  const s=this.scene;
  s.fog=new Fog(0x0a1440,12,30);
  s.add(new HemisphereLight(0xc8d8ff,0x1a1036,1.55));
  const key=new DirectionalLight(0xffffff,1.7);key.position.set(3,12,14);s.add(key);
  const rim=new PointLight(0xff4f8b,22,30,1.6);rim.position.set(-5,5,2);s.add(rim);
  const rim2=new PointLight(0x4f9bff,22,30,1.6);rim2.position.set(5,5,2);s.add(rim2);
  this.rims=[rim,rim2];

  const floor=new Mesh(new PlaneGeometry(20,22),new MeshLambertMaterial({map:this.tex.court}));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,9);s.add(floor);
  const apron=new Mesh(new PlaneGeometry(70,70),new MeshLambertMaterial({color:0x0a0f2c}));
  apron.rotation.x=-Math.PI/2;apron.position.set(0,-0.01,10);s.add(apron);

  /* Dinding belakang dan papan LED berjalan. */
  const wall=new Mesh(new PlaneGeometry(50,18),new MeshLambertMaterial({color:0x0b1033}));
  wall.position.set(0,8,-10.4);s.add(wall);
  this.ledMat=new MeshBasicMaterial({map:this.tex.led,color:0xb8c0e0});
  this.tex.led.repeat.set(0.7,1);
  const led=new Mesh(new PlaneGeometry(24,0.8),this.ledMat);led.position.set(0,0.4,-3.2);s.add(led);
  const ledTop=new Mesh(new PlaneGeometry(30,1.3),this.ledMat);ledTop.position.set(0,7.2,-10.2);s.add(ledTop);
  for(const side of [-1,1]){const ledSide=new Mesh(new PlaneGeometry(14,0.7),this.ledMat);ledSide.rotation.y=-side*Math.PI/2;ledSide.position.set(side*6.6,0.35,4);s.add(ledSide);}

  /* Tribun bertingkat. */
  const stands=new InstancedMesh(new BoxGeometry(1,1,1),new MeshLambertMaterial({color:0x1b2560}),12);
  let k=0;
  for(let row=0;row<8;row++){this.tmp.position.set(0,0.62+row*0.6,-4.7-row*0.6);this.tmp.scale.set(32,0.22,0.6);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  for(const side of [-1,1]){this.tmp.position.set(side*8.6,1.2,4);this.tmp.scale.set(3.4,2.4,15);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  for(const side of [-1,1]){this.tmp.position.set(side*10.2,2.6,4);this.tmp.scale.set(1,3,15);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  s.add(stands);

  /* Lampu atap stadion. */
  const glow=new SpriteMaterial({map:this.tex.dot,color:0xdde8ff,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false});
  for(let i=0;i<9;i++){const light=new Sprite(glow);light.position.set(-12+i*3,10.4,-9.4);light.scale.set(2.4,2.4,1);s.add(light);}
  for(const side of [-1,1])for(let i=0;i<4;i++){const light=new Sprite(glow);light.position.set(side*11,9,-4+i*4);light.scale.set(2,2,1);s.add(light);}
 }

 /* Penonton: badan, kepala dan dua lengan tiap orang memakai InstancedMesh.
    Gerakan: diam bergoyang, tegang condong ke depan, bersorak melompat
    dengan tangan di atas, "ooh" memegang kepala, tepuk tangan, dan ombak. */
 buildCrowd(){
  const seats=[];
  for(let row=0;row<8;row++)for(let i=0;i<56;i++){
   if(Math.random()<0.06)continue;
   const x=-14.5+i*0.52+(row%2)*0.26+(Math.random()-0.5)*0.08;
   seats.push({x,y:0.73+row*0.6,z:-4.75-row*0.6,yaw:0,order:0.25+0.5*(x+14.5)/29});
  }
  for(const side of [-1,1])for(let row=0;row<4;row++)for(let i=0;i<20;i++){
   if(Math.random()<0.08)continue;
   const z=-2.4+i*0.62;
   seats.push({x:side*(7.4+row*0.62),y:0.45+row*0.62+Math.max(0,row-1)*0.05,z,yaw:-side*Math.PI/2,order:side<0?0.25-0.25*(z+2.4)/12:0.75+0.25*(z+2.4)/12});
  }
  /* Tinggi platform sisi: berdiri di atas balok sisi. */
  for(const seat of seats)if(seat.yaw!==0)seat.y+=2.4-0.45;
  const n=seats.length;this.crowdN=n;this.seats=seats;
  for(const seat of seats){seat.ph=Math.random()*Math.PI*2;seat.amp=0.6+Math.random()*0.6;seat.delay=Math.random()*0.35;seat.size=0.9+Math.random()*0.2;}
  const shirts=['#ff4f8b','#ff4f8b','#e62b5e','#2f6bff','#2449b0','#16205a','#f97316','#ffffff','#ffd166','#7c4dff','#13806f','#ff86b4'];
  const skins=['#f2c4a0','#d9a27c','#b27a55','#8a5a3c','#f6d2b5'];
  const mat=new MeshLambertMaterial({color:0xffffff});
  const torsoGeo=new CapsuleGeometry(0.15,0.2,4,8);
  const headGeo=new SphereGeometry(0.11,10,8);
  const armGeo=new CapsuleGeometry(0.045,0.24,3,6);armGeo.translate(0,-0.15,0);
  this.crowdTorso=new InstancedMesh(torsoGeo,mat,n);
  this.crowdHead=new InstancedMesh(headGeo,mat,n);
  this.crowdArmL=new InstancedMesh(armGeo,mat,n);
  this.crowdArmR=new InstancedMesh(armGeo,mat,n);
  const meshes=[this.crowdTorso,this.crowdHead,this.crowdArmL,this.crowdArmR];
  seats.forEach((seat,i)=>{
   const shirt=shirts[(i*7+Math.floor(i/11))%shirts.length];
   this.crowdTorso.setColorAt(i,this.color.set(shirt));
   this.crowdArmL.setColorAt(i,this.color);this.crowdArmR.setColorAt(i,this.color);
   this.crowdHead.setColorAt(i,this.color.set(skins[(i*3+Math.floor(i/7))%skins.length]));
  });
  for(const mesh of meshes){mesh.instanceMatrix.setUsage(DynamicDrawUsage);mesh.frustumCulled=false;this.scene.add(mesh);}
  this.crowdMood={name:'idle',at:0,until:Infinity,next:'idle'};
  this.updateCrowd(0,true);

  /* Bendera suporter. */
  const flagDefs=[['BPEDIA','#ff4f8b','#ffffff'],['FLASH 2027','#2449b0','#ffffff'],['BIPY!','#f97316','#ffffff'],['GOAL!','#0f1a4a','#ffd166'],['BPEDIA','#ffffff','#e62b5e'],['#UNLEASH','#16205a','#ff86b4']];
  const flagTex=flagDefs.map(([text,bg,fg])=>flagTexture(text,bg,fg));
  const poleMat=new MeshLambertMaterial({color:0xdfe4ff});
  const poleGeo=new CylinderGeometry(0.015,0.015,1.3,6);
  const clothGeo=new PlaneGeometry(0.95,0.6);clothGeo.translate(0.475,0,0);
  this.flags=[];
  const spots=[-11,-8.2,-5.6,-2.2,1.4,4.6,7.4,10.6];
  spots.forEach((x,i)=>{
   const row=2+(i*3)%5;
   const flag=new Group();flag.position.set(x,0.73+row*0.6+0.5,-4.75-row*0.6);
   const pole=new Mesh(poleGeo,poleMat);pole.position.y=0.65;flag.add(pole);
   const cloth=new Mesh(clothGeo,new MeshLambertMaterial({map:flagTex[i%flagTex.length],side:DoubleSide}));cloth.position.y=1.0;flag.add(cloth);
   this.scene.add(flag);this.flags.push({flag,cloth,ph:Math.random()*6});
  });

  /* Lampu kilat kamera penonton. */
  const m=90;this.flashPos=new Float32Array(m*3);this.flashCol=new Float32Array(m*3);this.flashLife=new Float32Array(m);
  for(let i=0;i<m;i++){const seat=seats[Math.floor(Math.random()*n)];this.flashPos[i*3]=seat.x;this.flashPos[i*3+1]=seat.y+0.45;this.flashPos[i*3+2]=seat.z+(seat.yaw===0?0.2:0);}
  const fg=new BufferGeometry();
  fg.setAttribute('position',new BufferAttribute(this.flashPos,3));
  fg.setAttribute('color',new BufferAttribute(this.flashCol,3).setUsage(DynamicDrawUsage));
  this.cameraFlashes=new Points(fg,new PointsMaterial({size:0.55,map:this.tex.dot,vertexColors:true,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false}));
  this.cameraFlashes.frustumCulled=false;this.scene.add(this.cameraFlashes);
 }

 /* Suasana penonton. duration dalam detik; setelahnya kembali ke `next`. */
 mood(name,duration=Infinity,next='idle'){
  if(this.crowdMood.name===name&&duration===Infinity)return;
  this.crowdMood={name,at:this.time,until:this.time+duration,next};
 }

 updateCrowd(dt,force=false){
  this.crowdClock+=dt;
  if(!force&&(this.reduced||this.crowdClock<1/30))return;
  this.crowdClock=0;
  const t=this.time;
  let mood=this.crowdMood;
  if(t>mood.until){this.crowdMood=mood={name:mood.next,at:t,until:Infinity,next:'idle'};}
  const since=t-mood.at;
  const tmp=this.tmp,e=this.e,q=this.q,off=this.v;
  const wavePos=((t*0.32)%1.5)-0.25;
  for(let i=0;i<this.crowdN;i++){
   const s=this.seats[i];
   const lt=Math.max(0,since-s.delay);
   const ramp=Math.min(1,lt*4);
   let jump=0,lean=Math.sin(t*0.8+s.ph)*0.04,lz=-0.18,rz=0.18,lx=0,rx=0,turn=Math.sin(t*0.37+s.ph)*0.12;
   switch(mood.name){
    case 'tense':lean=0.22*ramp+Math.sin(t*2+s.ph)*0.02;lx=rx=-0.9*ramp;lz=0.35*ramp;rz=-0.35*ramp;turn*=0.3;break;
    case 'cheer':{
     const beat=Math.sin(lt*(8+s.amp*3)+s.ph);
     jump=Math.max(0,beat)*0.24*s.amp*ramp;lean=-0.08;
     lz=-2.65+Math.sin(lt*11+s.ph)*0.28;rz=2.65+Math.sin(lt*11+s.ph+1)*0.28;
     if(s.amp>1.05){lz=-2.9+Math.sin(lt*16+s.ph)*0.4;rz=0.4;} // sebagian mengibas satu tangan
     break;}
    case 'ooh':{
     const k=Math.min(1,lt*5);
     lean=-0.12*k;lz=-2.35*k;rz=2.35*k;lx=rx=-0.55*k;jump=Math.max(0,0.06-lt*0.1);
     break;}
    case 'clap':{
     const c=Math.abs(Math.sin(lt*12+s.ph));
     lx=rx=-1.15;lz=0.15+c*0.35;rz=-0.15-c*0.35;jump=Math.max(0,Math.sin(lt*6+s.ph))*0.04;
     break;}
    case 'wave':{
     const w=Math.max(0,1-Math.abs(s.order-wavePos)*7);
     jump=w*0.32;lz=lerp(-0.18,-2.8,w);rz=lerp(0.18,2.8,w);lean=-0.06*w;
     break;}
    default:break;
   }
   const size=s.size;
   e.set(lean,s.yaw+turn*0.4,0,'YXZ');q.setFromEuler(e);
   tmp.position.set(s.x,s.y+jump,s.z);tmp.quaternion.copy(q);tmp.scale.setScalar(size);tmp.updateMatrix();
   this.crowdTorso.setMatrixAt(i,tmp.matrix);
   off.set(0,0.3*size,0.02).applyQuaternion(q);
   tmp.position.set(s.x+off.x,s.y+jump+off.y,s.z+off.z);e.set(lean*0.5,s.yaw+turn,0,'YXZ');tmp.rotation.copy(e);tmp.updateMatrix();
   this.crowdHead.setMatrixAt(i,tmp.matrix);
   for(const [mesh,side,z,x] of [[this.crowdArmL,-1,lz,lx],[this.crowdArmR,1,rz,rx]]){
    off.set(side*0.17*size,0.12*size,0).applyQuaternion(q);
    tmp.position.set(s.x+off.x,s.y+jump+off.y,s.z+off.z);
    e.set(lean+x,s.yaw+turn*0.4,z,'YXZ');tmp.rotation.copy(e);tmp.updateMatrix();
    mesh.setMatrixAt(i,tmp.matrix);
   }
  }
  this.crowdTorso.instanceMatrix.needsUpdate=true;this.crowdHead.instanceMatrix.needsUpdate=true;
  this.crowdArmL.instanceMatrix.needsUpdate=true;this.crowdArmR.instanceMatrix.needsUpdate=true;
 }

 buildGoal(){
  const goal=new Group();this.goal=goal;
  const W=GOAL.W,H=GOAL.H,D=GOAL.DEPTH,r=0.05;
  const white=new MeshStandardMaterial({color:0xffffff,roughness:0.35,metalness:0.2});
  const stripe=new MeshStandardMaterial({color:0xe62b5e,roughness:0.4});
  const post=new CylinderGeometry(r,r,H,16);
  const band=new CylinderGeometry(r*1.04,r*1.04,0.18,16);
  for(const x of [-W/2-r,W/2+r]){const p=new Mesh(post,white);p.position.set(x,H/2,0);goal.add(p);for(let k=0;k<4;k++){const b=new Mesh(band,stripe);b.position.set(x,0.25+k*0.5,0);goal.add(b);}}
  const bar=new Mesh(new CylinderGeometry(r,r,W+r*4,16),white);bar.rotation.z=Math.PI/2;bar.position.set(0,H+r,0);goal.add(bar);
  const back=new Mesh(new PlaneGeometry(W,H,10,8),new MeshBasicMaterial({map:this.tex.net.clone(),transparent:true,side:DoubleSide,depthWrite:false,opacity:0.75}));
  back.material.map.repeat.set(W*5,H*5);back.material.map.needsUpdate=true;back.position.set(0,H/2,-D);goal.add(back);
  this.netBack=back;this.netBase=Float32Array.from(back.geometry.attributes.position.array);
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
  this.gridMat=new MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.18,depthWrite:false});
  for(const x of [-W/6,W/6]){const line=new Mesh(new PlaneGeometry(0.02,H),this.gridMat);line.position.set(x,H/2,-0.05);this.scene.add(line);}
  const mid=new Mesh(new PlaneGeometry(W,0.02),this.gridMat);mid.position.set(0,H/2,-0.05);this.scene.add(mid);
 }

 buildPlayers(){
  this.striker=new Bipy(LOOK.striker,0.36);
  this.keeper=new Bipy(LOOK.keeper,0.44);
  this.scene.add(this.striker.root,this.keeper.root);
  /* Bayangan lembut di bawah kedua Bipy. */
  const shadowMat=new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.4,depthWrite:false});
  this.playerShadows=[this.striker,this.keeper].map(bipy=>{const m=new Mesh(new PlaneGeometry(0.9,0.6),shadowMat);m.rotation.x=-Math.PI/2;this.scene.add(m);return {bipy,mesh:m};});
  this.gloveMid=new Vector3();
 }

 buildBall(){
  this.ball=new Mesh(new SphereGeometry(BALL_R,32,20),new MeshStandardMaterial({map:this.tex.ball,roughness:0.45}));
  this.scene.add(this.ball);
  this.shadow=new Mesh(new PlaneGeometry(0.5,0.5),new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.45,depthWrite:false}));
  this.shadow.rotation.x=-Math.PI/2;this.scene.add(this.shadow);
  /* Penanda bidik dan garis lintasan (mode manual). */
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
  for(let i=0;i<8;i++){
   const n=160,pos=new Float32Array(n*3),vel=new Float32Array(n*3),col=new Float32Array(n*3);
   const geo=new BufferGeometry();
   geo.setAttribute('position',new BufferAttribute(pos,3).setUsage(DynamicDrawUsage));
   geo.setAttribute('color',new BufferAttribute(col,3).setUsage(DynamicDrawUsage));
   const points=new Points(geo,new PointsMaterial({size:0.12,map:this.tex.confetti,vertexColors:true,transparent:true,depthWrite:false}));
   points.visible=false;points.frustumCulled=false;this.scene.add(points);
   this.bursts.push({points,pos,vel,col,n:0,life:0,max:1,gravity:3});
  }
 }

 burst(x,y,z,count,colors,{speed=4,gravity=3.5,size=0.12,life=1.8,up=1.5,spread=1}={}){
  const slot=this.bursts.reduce((a,b)=>b.life<a.life?b:a,this.bursts[0]);
  const n=Math.min(160,this.reduced?Math.ceil(count/2):count);
  slot.n=n;slot.life=slot.max=life;slot.gravity=gravity;
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,u=Math.random()*2-1,s=Math.sqrt(1-u*u),v=speed*(0.4+Math.random()*0.8);
   slot.pos[i*3]=x;slot.pos[i*3+1]=y;slot.pos[i*3+2]=z;
   slot.vel[i*3]=Math.cos(a)*s*v*spread;slot.vel[i*3+1]=Math.abs(u)*v+up;slot.vel[i*3+2]=Math.sin(a)*s*v*0.6*spread+1;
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
  this.strikerStart=new Vector3(-0.8,0,GOAL.SPOT+0.85);
  this.strikerContact=new Vector3(-0.36,0,GOAL.SPOT+0.28);
  this.ks={phase:'idle',t:0};
  this.kp={phase:'idle',t:0};
  const st=this.striker;
  st.root.position.copy(this.strikerStart);
  st.root.rotation.set(0,Math.atan2(this.strikerContact.x-this.strikerStart.x,this.strikerContact.z-this.strikerStart.z),0);
  st.pivot.position.set(0,0,0);st.pivot.rotation.set(0,0,0);
  const kp=this.keeper;
  kp.root.position.set(0,0,0.3);kp.root.rotation.set(0,0,0);kp.pivot.position.set(0,0,0);kp.pivot.rotation.set(0,0,0);
  this.setReticle(null);
  if(this.crowdMood.name!=='wave')this.mood('idle');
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

 /* Bipy mulai berlari. aim boleh null (tap otomatis): arah bola baru
    diketahui saat jawaban server tiba lewat resolve(). */
 kick(aim){
  this.setReticle(null);
  this.shot={aim,target:aim?this.targetFor(aim):null,p:0,duration:0.62,result:null,after:0,landed:false,launched:false,rebound:new Vector3(),done:false,held:false};
  this.ks={phase:'run',t:0};
  this.kp={phase:'ready',t:0};
  this.mood('tense');
 }

 targetFor(aim){
  return new Vector3(aim.x*GOAL.W/2,MathUtils.clamp(aim.y*GOAL.H,BALL_R,3.4),0);
 }

 resolve(shot){
  if(!this.shot)return;
  const s=this.shot;
  s.result=shot;
  if(!s.target)s.target=this.targetFor({x:shot.x,y:shot.y});
  s.duration=0.5+(1-(shot.power??0.7))*0.25;
  const side=shot.keeper.col===1?0:(shot.keeper.col===0?-1:1);
  const high=shot.keeper.row===1;
  this.kp={phase:'wait',t:0,side,high,save:shot.outcome==='save'};
 }

 /* Animasi penendang. */
 animateStriker(dt){
  const b=this.striker,ks=this.ks,t=this.time,s=this.shot;
  ks.t+=dt;
  const RUN=0.42;
  if(ks.phase==='idle'){
   const bob=this.reduced?0:Math.abs(Math.sin(t*3.2))*0.025;
   b.pivot.position.y=bob;b.pivot.rotation.x=0.05;
   const sw=this.reduced?0:Math.sin(t*3.2)*0.12;
   b.pose(-0.28-sw,0.05,0.28-sw,0.05,sw*0.3,-sw*0.3,0.12,0,0);
  }else if(ks.phase==='run'){
   const p=clamp01(ks.t/RUN),e=p*p*(3-2*p);
   b.root.position.lerpVectors(this.strikerStart,this.strikerContact,e);
   const stride=Math.sin(ks.t*22);
   b.pivot.position.y=Math.abs(stride)*0.05;b.pivot.rotation.x=0.18;
   b.pose(-0.3,stride*0.9,0.3,-stride*0.9,-stride*0.95,stride*0.95,0.1);
   if(p>=1){ks.phase='wind';ks.t=0;}
  }else if(ks.phase==='wind'){
   /* Ayunan belakang; tahan bila arah bola belum diketahui (tap otomatis). */
   const p=clamp01(ks.t/0.1);
   b.root.rotation.y=lerp(b.root.rotation.y,Math.PI+0.18,Math.min(1,dt*14));
   b.pivot.position.y=0;b.pivot.rotation.x=lerp(0.18,0.08,p);
   b.pose(-0.95*p,0,0.7*p,-0.3*p,0.95*p,-0.15*p,0.05);
   if(p>=1&&s?.target){ks.phase='strike';ks.t=0;}
  }else if(ks.phase==='strike'){
   const p=clamp01(ks.t/0.12);
   b.pose(-1.05,0,0.75,-0.4,lerp(0.95,-1.3,p*p),-0.15+p*0.25,0.08);
   b.pivot.rotation.x=lerp(0.08,-0.12,p);
   if(p>0.5&&s&&!s.launched){s.launched=true;this.onEvent('contact',{power:s.result?.power??0.75});}
   if(p>=1){ks.phase='follow';ks.t=0;}
  }else if(ks.phase==='follow'){
   const p=clamp01(ks.t/0.45);
   b.pose(lerp(-1.05,-0.3,p),0,lerp(0.75,0.3,p),0,lerp(-1.3,0,p),lerp(0.1,0,p),lerp(0.08,-0.15,p));
   b.pivot.rotation.x=lerp(-0.12,0,p);
   b.root.position.z=lerp(this.strikerContact.z,this.strikerContact.z-0.18,p);
  }else if(ks.phase==='celebrate'){
   /* Berbalik menghadap kamera, melompat dengan tangan di atas. */
   const turn=clamp01(ks.t/0.45);
   b.root.rotation.y=lerp(ks.fromYaw,ks.spin?-Math.PI*2+0.25:0.25,ease(turn));
   const hop=this.reduced?0:Math.max(0,Math.sin(ks.t*9))*0.32;
   b.pivot.position.y=hop;b.pivot.rotation.x=-0.06;
   const wave=Math.sin(ks.t*14)*0.25;
   b.pose(-2.15+wave,-0.35,2.15+wave,-0.35,hop>0.05?-0.5:0,hop>0.05?0.4:0,-0.2,0,Math.sin(ks.t*7)*0.12);
  }else if(ks.phase==='sad'){
   const p=clamp01(ks.t/0.35);
   b.pivot.position.y=0;b.pivot.rotation.x=lerp(0,0.22,p);
   const sway=Math.sin(ks.t*2.4)*0.05;
   b.pose(-2.25*p,-0.75*p,2.25*p,-0.75*p,0,0,0.45*p,sway,0);
  }
 }

 /* Animasi kiper. Kiper menunggu bola sejenak (reaksi), lalu melompat
    ke kolom tebakan dari server. Bila hasilnya tepis, bola ditangkap. */
 animateKeeper(dt){
  const b=this.keeper,kp=this.kp,t=this.time,s=this.shot;
  kp.t+=dt;
  if(kp.phase==='idle'||kp.phase==='ready'||kp.phase==='wait'){
   const ready=kp.phase!=='idle';
   const sway=this.reduced?0:Math.sin(t*(ready?4:2.4))*(ready?0.14:0.3);
   b.root.position.x=lerp(b.root.position.x,sway,Math.min(1,dt*6));
   b.pivot.position.y=this.reduced?0:Math.abs(Math.sin(t*(ready?8:5)))*(ready?0.05:0.03);
   b.pivot.rotation.set(ready?0.16:0.06,0,0);
   const arm=ready?0.95:0.6;
   b.pose(-arm-Math.sin(t*5)*0.08,-0.35,arm+Math.sin(t*5)*0.08,-0.35,0.12,-0.12,ready?0.12:0,0,0);
   if(kp.phase==='wait'&&s?.launched&&s.p>=0.16){kp.phase='dive';kp.t=0;kp.fromX=b.root.position.x;}
  }else if(kp.phase==='dive'||kp.phase==='down'){
   const p=ease(clamp01(kp.t/0.38));
   const {side,high}=kp;
   if(side!==0){
    b.root.position.x=lerp(kp.fromX,side*(high?0.38:0.3),p);
    b.pivot.rotation.set(0.1,0,-side*(high?0.82:1.32)*p);
    b.pivot.position.y=high?Math.sin(p*Math.PI*0.8)*0.75:Math.sin(p*Math.PI)*0.28+p*0.1;
    const reach=lerp(0.9,2.85,p);
    b.pose(-reach,-0.2*p,reach,-0.2*p,side>0?0.1:-0.5*p,side>0?-0.5*p:0.1,0,0,side*0.2*p);
   }else if(high){
    b.root.position.x=lerp(kp.fromX,0,p);
    b.pivot.rotation.set(0,0,0);b.pivot.position.y=Math.sin(p*Math.PI*0.85)*0.62;
    b.pose(-0.3*p,-2.55*p,0.3*p,-2.55*p,-0.3*p,-0.3*p,-0.2*p);
   }else{
    b.root.position.x=lerp(kp.fromX,0,p);
    b.pivot.rotation.set(0.32*p,0,0);b.pivot.position.y=0;
    b.pose(0.35*p,-1.35*p,-0.35*p,-1.35*p,0.2*p,0.2*p,0.3*p);
   }
   if(kp.t>=0.38&&kp.phase==='dive'){kp.phase='down';}
   /* Setelah melompat tinggi, kiper turun dan berbaring sambil memeluk bola. */
   if(kp.phase==='down'&&kp.t>0.7&&side!==0){
    const q=clamp01((kp.t-0.7)/0.3);
    b.pivot.position.y=lerp(high?Math.sin(Math.PI*0.8)*0.75:0.1,0.12,q);
    b.pivot.rotation.z=-side*lerp(high?0.82:1.32,1.42,q);
   }
  }
 }

 /* Kamera menyesuaikan rasio layar agar gawang utuh dan bola terlihat. */
 resize(){
  const width=this.canvas.clientWidth||window.innerWidth,height=this.canvas.clientHeight||window.innerHeight;
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,width<700?1.75:2));
  this.renderer.setSize(width,height,false);
  const aspect=width/Math.max(1,height);
  this.camera.aspect=aspect;
  /* Kamera di belakang penendang, sedikit ke kanan dan lebih tinggi
     (gaya siaran), supaya Bipy tidak menutupi bola dan gawang. */
  this.portrait=aspect<1;
  this.view=this.portrait?{x:0.6,y:2.2,z:GOAL.SPOT+5.6,look:0.95,lookX:0.12,needW:4.0,needH:5}:{x:0.8,y:1.75,z:GOAL.SPOT+5,look:0.5,lookX:0.15,needW:7.4,needH:height<520?4.6:5};
  const fromW=2*Math.atan(this.view.needW/2/this.view.z/aspect)*180/Math.PI;
  const fromH=2*Math.atan(this.view.needH/2/this.view.z)*180/Math.PI;
  this.camera.fov=Math.min(70,Math.max(fromH,fromW));
  this.camera.updateProjectionMatrix();
 }

 /* Intro sinematik: kamera menyapu tribun lalu turun ke belakang Bipy. */
 playIntro(seconds=3.6){
  this.intro={t:0,d:this.reduced?0.01:seconds};
  this.mood('wave',seconds+0.6,'idle');
 }

 /* Kamera untuk satu frame. */
 placeCamera(dt){
  const v=this.view,t=this.time;
  const push=this.shot&&this.shot.launched?Math.min(1,this.shot.p*1.2):0;
  const sh=this.shake>0&&!this.reduced?this.shake:0;this.shake=Math.max(0,this.shake-dt*1.8);
  const drift=this.reduced?0:Math.sin(t*0.3)*0.08;
  let x=v.x+drift+push*0.35,y=v.y+push*0.1,z=v.z-push*0.35;
  this.look.set(v.lookX,v.look,0);
  if(this.intro){
   this.intro.t+=dt;
   const p=clamp01(this.intro.t/this.intro.d),e=ease(p),k=1-e;
   /* Kurva Bezier: dari sudut tribun kiri atas, melewati sisi kanan. */
   const ax=-8.5,ay=6.2,az=11,bx=6.5,by=3.8,bz=9.5;
   x=k*k*ax+2*k*e*bx+e*e*x;y=k*k*ay+2*k*e*by+e*e*y;z=k*k*az+2*k*e*bz+e*e*z;
   this.look.set(lerp(-1,v.lookX,e),lerp(2.2,v.look,e),lerp(-4,0,e));
   if(p>=1)this.intro=null;
  }
  this.camera.position.set(x+(Math.random()-0.5)*sh*0.12,y+(Math.random()-0.5)*sh*0.1,z);
  this.camera.lookAt(this.look);
 }

 frame(dt){
  this.time+=dt;
  const t=this.time;
  this.placeCamera(dt);
  this.tex.led.offset.x=(this.tex.led.offset.x+dt*0.05)%1;

  /* Zona FLASH. */
  for(let i=0;i<6;i++){
   const lit=i===this.flashZone;
   const m=this.zones[i].material;
   const target=lit?0.82+Math.sin(t*22)*0.12:0;
   m.opacity+=(target-m.opacity)*Math.min(1,dt*18);
  }

  this.animateStriker(dt);
  this.animateKeeper(dt);

  /* Bola. */
  const s=this.shot;
  if(s&&!s.done){
   if(s.launched&&s.target){
    const waiting=!s.result&&s.p>0.55;
    const step=dt/s.duration*(waiting?0.12:1);
    s.p=Math.min(1,s.p+step);
    const p=s.p;
    const from=this.v.set(0,BALL_R,GOAL.SPOT);
    const lift=Math.sin(p*Math.PI)*0.35;
    if(!s.landed){
     const target=s.target;
     /* Tepisan: bola diarahkan ke sarung tangan kiper di akhir lintasan. */
     if(s.result?.outcome==='save'&&p>0.55){this.keeperGloves();target.lerp(this.gloveMid,Math.min(1,dt*10));}
     this.ball.position.set(from.x+(target.x-from.x)*p,from.y+(target.y-from.y)*p+lift*(1-p*0.6),from.z+(target.z-from.z)*p);
     this.ball.rotation.x-=dt*18;this.ball.rotation.y+=dt*6;
    }
    if(p>=1&&!s.landed&&s.result){s.landed=true;this.onArrive(s);}
   }
   if(s.landed){
    s.after+=dt;
    if(s.held){
     this.keeperGloves();this.ball.position.lerp(this.gloveMid,Math.min(1,dt*20));
    }else{
     this.ball.position.addScaledVector(s.rebound,dt);
     s.rebound.y-=9.8*dt;
     if(this.ball.position.y<BALL_R){this.ball.position.y=BALL_R;s.rebound.y=Math.abs(s.rebound.y)*0.45;s.rebound.x*=0.8;s.rebound.z*=0.8;}
     if(s.result.outcome==='goal'&&this.ball.position.z<-GOAL.DEPTH+BALL_R){this.ball.position.z=-GOAL.DEPTH+BALL_R;s.rebound.z=0;s.rebound.x*=0.5;}
     this.ball.rotation.x-=dt*6;
    }
    if(s.after>(s.result.outcome==='goal'?2.1:1.7))s.done=true;
   }
  }
  this.shadow.position.set(this.ball.position.x,0.005,this.ball.position.z);
  const sc=Math.max(0.4,1-this.ball.position.y*0.25);this.shadow.scale.set(sc,sc,1);
  for(const {bipy,mesh} of this.playerShadows){
   mesh.position.set(bipy.root.position.x,0.004,bipy.root.position.z);
   const lift=Math.max(0.5,1-bipy.pivot.position.y*0.6);mesh.scale.set(lift,lift,1);
  }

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

  this.updateCrowd(dt);
  /* Bendera berkibar; lebih kencang saat penonton bersorak. */
  const hype=this.crowdMood.name==='cheer'||this.crowdMood.name==='wave'?1:0;
  for(const f of this.flags){
   const speed=hype?7:2.2;
   f.cloth.rotation.y=Math.sin(t*speed+f.ph)*(hype?0.7:0.35);
   f.flag.rotation.z=Math.sin(t*speed*0.5+f.ph)*(hype?0.35:0.08);
   f.flag.position.y+=(Math.sin(t*speed+f.ph)*0.003)*hype;
  }
  /* Kilat kamera penonton. */
  const rate=this.reduced?0:(this.crowdMood.name==='cheer'?55:this.crowdMood.name==='wave'?20:2.5);
  for(let i=0;i<this.flashLife.length;i++){
   if(this.flashLife[i]>0)this.flashLife[i]=Math.max(0,this.flashLife[i]-dt*9);
   else if(Math.random()<rate*dt/this.flashLife.length)this.flashLife[i]=1;
   const v=this.flashLife[i];this.flashCol[i*3]=v;this.flashCol[i*3+1]=v;this.flashCol[i*3+2]=v*0.95;
  }
  this.cameraFlashes.geometry.attributes.color.needsUpdate=true;
  /* Lampu sorot berdenyut setelah gol. */
  const pulse=hype&&!this.reduced?Math.max(0,Math.sin(t*10)):0;
  this.rims[0].intensity=22+pulse*30;this.rims[1].intensity=22+pulse*30;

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

 keeperGloves(){
  const g=this.keeper.gloves;
  if(g.length===2){g[0].getWorldPosition(this.gloveMid);g[1].getWorldPosition(this.v2);this.gloveMid.add(this.v2).multiplyScalar(0.5);this.gloveMid.z+=0.08;}
  else this.keeper.parts.Head.getWorldPosition(this.gloveMid);
  return this.gloveMid;
 }

 onArrive(s){
  const r=s.result;
  const ks=this.ks;
  if(r.outcome==='goal'){
   s.rebound.set((Math.random()-0.5)*0.6,-0.4,-3.2);
   this.netBulge=1;this.bulgeAt={x:this.ball.position.x,y:this.ball.position.y};
   this.shake=r.flash?0.9:0.5;
   const colors=r.flash?['#ffd166','#ff4f8b','#ffffff','#f97316']:['#ff4f8b','#2f6bff','#ffffff','#ffd166'];
   this.burst(this.ball.position.x,this.ball.position.y,0.3,r.flash?160:110,colors,{speed:r.flash?6:4.5});
   if(r.flash){
    this.burst(0,2.4,0.2,140,['#ffd166','#fff1b8','#f97316'],{speed:7,gravity:2.5,size:0.16,life:2.4});
    /* Semburan api kembang api di kedua sisi gawang. */
    for(const x of [-2.3,2.3])this.burst(x,0.2,-0.3,120,['#ffd166','#f97316','#ffffff'],{speed:2,gravity:3,size:0.13,life:1.6,up:7,spread:0.25});
   }
   this.mood('cheer',3.6,'clap');
   Object.assign(ks,{phase:'celebrate',t:0,fromYaw:this.striker.root.rotation.y,spin:r.flash});
  }else{
   if(r.outcome==='save'){s.held=true;this.burst(this.ball.position.x,this.ball.position.y,this.ball.position.z,40,['#d9ff4a','#ffffff'],{speed:2,size:0.08,life:0.8});}
   else if(r.outcome==='post'){s.rebound.set(-Math.sign(this.ball.position.x||1)*1.2,1.6,3);this.shake=0.3;}
   else s.rebound.set(Math.sign(this.ball.position.x||1)*1.2,0.4,-4.5);
   this.mood('ooh',1.8,r.outcome==='save'?'clap':'idle');
   Object.assign(ks,{phase:'sad',t:0});
  }
  this.onEvent('arrive',r);
 }

 /* Hadiah akhir: penonton membuat ombak, kembang api di atas gawang. */
 finale(tier){
  this.mood(tier==='utama'?'cheer':'wave',tier==='utama'?5:4.5,'clap');
  const colors=tier==='utama'?['#ffd166','#ff4f8b','#ffffff']:tier==='spesial'?['#ff86b4','#7c4dff','#ffffff']:['#2f6bff','#ff86b4','#ffffff'];
  this.burst(0,2.6,0,160,colors,{speed:6,gravity:2.2,size:0.16,life:2.6});
  if(tier==='utama')for(const x of [-2.3,2.3])this.burst(x,0.2,-0.3,140,['#ffd166','#f97316','#ffffff'],{speed:2,gravity:3,size:0.14,life:1.8,up:8,spread:0.25});
 }

 /* True bila animasi tendangan selesai dan siap tendangan berikutnya. */
 get settled(){return !this.shot||this.shot.done;}

 dispose(){this.renderer.setAnimationLoop(null);this.renderer.dispose();}
}
