/* Arena 3D BIPY FLASH GOAL! 3.0 (Three.js r187).
   Upgrade PES/FIFA Stadium Edition:
   - Fix pewarnaan simpul duplikat bipy.glb (Leg_1, Sleeve_1, RoundedBoot_1, Sole_1, mata & kulit Bipy ceria).
   - Stadion indoor championship: rangka atap baja, 10 sorot lampu volumetrik, Jumbotron 3D dinamis,
     ±720 penonton beranimasi + tongkat cahaya (glowstick) + 10 bendera suporter + kilat kamera.
   - Jejak bola bercahaya (comet trail), slow-motion hit-stop saat FLASH GOAL!, kamera siaran dinamis
     mengikuti bola dan selebrasi Bipy, jaring gawang beriak dinamis, dan semburan kembang api. */
import {
 WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,InstancedMesh,Points,Sprite,
 BoxGeometry,PlaneGeometry,SphereGeometry,CylinderGeometry,CapsuleGeometry,ConeGeometry,BufferGeometry,BufferAttribute,
 MeshStandardMaterial,MeshLambertMaterial,MeshBasicMaterial,PointsMaterial,SpriteMaterial,
 HemisphereLight,DirectionalLight,PointLight,Fog,AdditiveBlending,DoubleSide,DynamicDrawUsage,
 Vector3,Vector2,Color,Object3D,Raycaster,Plane,MathUtils,Quaternion,Euler,GLTFLoader
} from './vendor/three.min.js';
import {GOAL,canvasTexture,courtTexture,netTexture,ballTexture,ledTexture,zoneTexture,createJumbotron,beamTexture,dotTexture,confettiTexture,flagTexture} from './textures.js?v=3.0.0';

export {GOAL};
const BALL_R=0.105;
const ease=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const clamp01=v=>v<0?0:v>1?1:v;
const lerp=MathUtils.lerp;
const MODEL_URL=new URL('../assets/models/bipy.glb',import.meta.url).href;

/* Warna resmi Bipy Striker (Varsity Pink Bpedia) & Bipy Kiper (BSI Electric Blue + sarung tangan neon lime). */
const LOOK={
 striker:{
  hood:0xff5f99,seam:0xffb8d4,dress:0xea2e61,sleeve:0xffffff,leg:0xff82b0,boot:0xea2e61,sole:0xffffff,
  collar:0xffffff,trim:0xffd166,badge:0xffffff,letter:0xea2e61,hair:0xf6cc7f,brow:0x7d4c2a,
  skin:0xffdcc4,cheek:0xff8eb4,iris:0x3b182e,pupil:0x1b0b18,sparkle:0xffffff,lash:0x2b1322,smile:0xb83258
 },
 keeper:{
  hood:0xff5f99,seam:0xffb8d4,dress:0x2563eb,sleeve:0x1d4ed8,leg:0x14205c,boot:0xf97316,sole:0xffffff,
  collar:0xd9ff4a,trim:0xd9ff4a,badge:0xd9ff4a,letter:0x101c4f,hair:0xf6cc7f,brow:0x7d4c2a,
  skin:0xffdcc4,cheek:0xff8eb4,iris:0x1c2b66,pupil:0x0f1638,sparkle:0xffffff,lash:0x1b1e38,smile:0xb83258,
  gloves:0xd9ff4a
 }
};

/* Tanpa anchor '$' di akhir nama agar simpul duplikat GLTF (Leg_1, Sleeve_1, RoundedBoot_1, Sole_1, dll.)
   ikut diwarnai sempurna di kedua sisi tubuh! */
const PART_COLOR=[
 [/^(TulipHood|TulipCrown)/,'hood'],
 [/^HoodSeam/,'seam'],
 [/^(TulipDress|RoundedDressHem)/,'dress'],
 [/^Sleeve/,'sleeve'],
 [/^Leg\b|^Leg[_0-9]/,'leg'],
 [/^RoundedBoot/,'boot'],
 [/^Sole/,'sole'],
 [/^SoftCollar/,'collar'],
 [/^GoldHemTrim/,'trim'],
 [/^EmbroideredBadge/,'badge'],
 [/^EmbroideredB/,'letter'],
 [/^Fringe/,'hair'],
 [/^Brow/,'brow'],
 [/^(Face|Hand|Thumb|Ear|TinyNose)/,'skin'],
 [/^Cheek/,'cheek'],
 [/^EyeSparkle/,'sparkle'],
 [/^Iris/,'iris'],
 [/^(Pupil|Eye[-0-9])/,'pupil'],
 [/^Lashes/,'lash'],
 [/^Smile/,'smile']
];
const HIDE=/^(HighCollar|CollarZip)/;

function simpleBipy(){
 const root=new Group();
 const mat=c=>new MeshStandardMaterial({color:c,roughness:0.65});
 const part=(name,x,y)=>{const g=new Group();g.name=name;g.position.set(x,y,0);root.add(g);return g;};
 const body=part('Body',0,1.08);const dress=new Mesh(new ConeGeometry(0.62,1.1,20),mat(0xea2e61));dress.name='TulipDress';body.add(dress);
 const head=part('Head',0,2.1);const hood=new Mesh(new SphereGeometry(0.72,24,16),mat(0xff5f99));hood.name='TulipHood';head.add(hood);
 const face=new Mesh(new SphereGeometry(0.5,20,14),mat(0xffdcc4));face.position.set(0,-0.06,0.32);face.name='Face';head.add(face);
 for(const [name,x] of [['ArmL',-0.38],['ArmR',0.38]]){const arm=part(name,x,1.36);const a=new Mesh(new CapsuleGeometry(0.12,0.24,4,8),mat(0xffffff));a.position.set(x*0.4,-0.18,0);a.name='Sleeve';arm.add(a);}
 for(const [name,x] of [['LegL',-0.17],['LegR',0.17]]){const leg=part(name,x,0.76);const l=new Mesh(new CapsuleGeometry(0.12,0.32,4,8),mat(0xea2e61));l.position.y=-0.32;l.name='Leg';leg.add(l);}
 return root;
}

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
   const material=key=>{
    if(!cache.has(key)){
     const isGloss=key==='sparkle'||key==='iris'||key==='pupil';
     cache.set(key,new MeshStandardMaterial({
      color:this.look[key],
      roughness:isGloss?0.18:(key==='trim'||key==='boot'?0.42:0.65),
      metalness:key==='trim'?0.25:0,
      emissive:key==='sparkle'?0xffffff:0x000000,
      emissiveIntensity:key==='sparkle'?0.4:0
     }));
    }
    return cache.get(key);
   };
   model.traverse(node=>{
    if(HIDE.test(node.name)){node.visible=false;return;}
    if(!node.isMesh)return;
    const hit=PART_COLOR.find(([pattern])=>pattern.test(node.name));
    if(hit&&this.look[hit[1]]!==undefined)node.material=material(hit[1]);
   });
  }
  for(const name of ['Body','Head','ArmL','ArmR','LegL','LegR'])this.parts[name]=model.getObjectByName(name)||new Group();
  this.gloves=[];
  if(this.look.gloves){
   const glove=new MeshStandardMaterial({color:this.look.gloves,roughness:0.35,emissive:0x364400,emissiveIntensity:0.5});
   for(const [name,x] of [['ArmL',-0.18],['ArmR',0.18]]){
    const g=new Mesh(new SphereGeometry(0.22,16,12),glove);g.scale.set(1.05,1.15,0.85);g.position.set(x,-0.36,0.05);
    this.parts[name].add(g);this.gloves.push(g);
   }
  }
  this.pivot.add(model);
 }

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
  this.camera=new PerspectiveCamera(42,1,0.1,130);
  this.reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  this.time=0;this.shake=0;this.slowMo=0;this.crowdClock=0;this.intro=null;this.netBulge=0;
  this.tmp=new Object3D();this.color=new Color();this.v=new Vector3();this.v2=new Vector3();this.look=new Vector3();
  this.camPos=new Vector3();this.camLook=new Vector3();
  this.q=new Quaternion();this.e=new Euler(0,0,0,'YXZ');
  this.ray=new Raycaster();this.ndc=new Vector2();this.goalPlane=new Plane(new Vector3(0,0,1),0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onContextLost?.();});
  this.jumbo=createJumbotron();
  this.tex={court:courtTexture(),net:netTexture(),ball:ballTexture(),led:ledTexture(),zone:zoneTexture(),beam:beamTexture(),dot:dotTexture(),confetti:confettiTexture()};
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
   return false;
  }
 }

 setBoard(headline,subline,accent='#ffd166',badge='BPEDIA × BSI FLASH'){
  this.jumbo.draw(headline,subline,accent,badge);
 }

 buildArena(){
  const s=this.scene;
  s.fog=new Fog(0x09133c,15,38);
  s.add(new HemisphereLight(0xd4e2ff,0x1a1036,1.65));
  const key=new DirectionalLight(0xffffff,1.85);key.position.set(3,13,14);s.add(key);
  const rimPink=new PointLight(0xea2e61,28,34,1.5);rimPink.position.set(-5.5,5.5,2.5);s.add(rimPink);
  const rimBlue=new PointLight(0x2f6bff,28,34,1.5);rimBlue.position.set(5.5,5.5,2.5);s.add(rimBlue);
  const rimGold=new PointLight(0xffd166,18,22,1.6);rimGold.position.set(0,4.5,1);s.add(rimGold);
  this.rims=[rimPink,rimBlue,rimGold];

  /* Lantai futsal championship */
  const floor=new Mesh(new PlaneGeometry(20,22),new MeshStandardMaterial({map:this.tex.court,roughness:0.42,metalness:0.08}));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,9);s.add(floor);
  const apron=new Mesh(new PlaneGeometry(74,74),new MeshLambertMaterial({color:0x080d28}));
  apron.rotation.x=-Math.PI/2;apron.position.set(0,-0.015,10);s.add(apron);

  /* Dinding stadion & papan LED berjalan */
  const wall=new Mesh(new PlaneGeometry(54,20),new MeshLambertMaterial({color:0x080e2e}));
  wall.position.set(0,9,-11.2);s.add(wall);
  this.ledMat=new MeshBasicMaterial({map:this.tex.led,color:0xdce4ff});
  this.tex.led.repeat.set(0.75,1);
  const led=new Mesh(new PlaneGeometry(24,0.86),this.ledMat);led.position.set(0,0.43,-3.2);s.add(led);
  const ledTop=new Mesh(new PlaneGeometry(32,1.15),this.ledMat);ledTop.position.set(0,6.25,-10.2);s.add(ledTop);
  for(const side of [-1,1]){const ledSide=new Mesh(new PlaneGeometry(15,0.75),this.ledMat);ledSide.rotation.y=-side*Math.PI/2;ledSide.position.set(side*6.8,0.38,4);s.add(ledSide);}

  /* Giant 3D Jumbotron di atas tribun belakang (terlihat penuh di kamera pertandingan!) */
  const jumboGroup=new Group();
  jumboGroup.position.set(0,4.75,-8.6);
  const jumboFrame=new Mesh(new BoxGeometry(7.6,1.85,0.35),new MeshStandardMaterial({color:0x101c52,roughness:0.4,metalness:0.5}));
  jumboGroup.add(jumboFrame);
  const jumboScreen=new Mesh(new PlaneGeometry(7.25,1.62),new MeshBasicMaterial({map:this.jumbo.texture,fog:false}));
  jumboScreen.position.z=0.19;
  jumboGroup.add(jumboScreen);
  for(const sx of [-2.8,2.8]){
   const strut=new Mesh(new CylinderGeometry(0.08,0.08,6.6,8),new MeshStandardMaterial({color:0x23336e,metalness:0.6,roughness:0.35}));
   strut.position.set(sx,4.2,0);jumboGroup.add(strut);
  }
  s.add(jumboGroup);

  /* Rangka baja atap stadion (InstancedMesh) */
  const trussMat=new MeshStandardMaterial({color:0x162252,roughness:0.5,metalness:0.55});
  const trusses=new InstancedMesh(new BoxGeometry(1,1,1),trussMat,10);
  let ti=0;
  for(let i=0;i<6;i++){
   this.tmp.position.set(-14+i*5.6,11.6,-9.2);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(0.32,0.32,16);this.tmp.updateMatrix();
   trusses.setMatrixAt(ti++,this.tmp.matrix);
  }
  for(let i=0;i<4;i++){
   this.tmp.position.set(0,11.6,-9.8+i*4.6);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(32,0.35,0.35);this.tmp.updateMatrix();
   trusses.setMatrixAt(ti++,this.tmp.matrix);
  }
  s.add(trusses);

  /* Tribun bertingkat */
  const stands=new InstancedMesh(new BoxGeometry(1,1,1),new MeshLambertMaterial({color:0x19235c}),12);
  let k=0;
  for(let row=0;row<8;row++){this.tmp.position.set(0,0.62+row*0.6,-4.7-row*0.6);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(32,0.22,0.6);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  for(const side of [-1,1]){this.tmp.position.set(side*8.6,1.2,4);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(3.4,2.4,15);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  for(const side of [-1,1]){this.tmp.position.set(side*10.2,2.6,4);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(1,3,15);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  s.add(stands);

  /* Lampu sorot atap & kerucut cahaya volumetrik ala PES/FIFA */
  const glowColors=[0x2f6bff,0xf97316,0xea2e61,0xdde8ff,0xdde8ff,0xea2e61,0xf97316,0x2f6bff];
  this.beams=[];
  const coneGeo=new ConeGeometry(2.6,12.5,14,1,true);
  coneGeo.translate(0,-6.25,0);
  for(let i=0;i<8;i++){
   const x=-11.5+i*3.28;
   const col=glowColors[i];
   const light=new Sprite(new SpriteMaterial({map:this.tex.dot,color:col,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false}));
   light.position.set(x,10.9,-9.2);light.scale.set(2.8,2.8,1);s.add(light);
   const beamMat=new MeshBasicMaterial({map:this.tex.beam,color:col,transparent:true,opacity:0.16,side:DoubleSide,depthWrite:false,blending:AdditiveBlending,fog:false});
   const beam=new Mesh(coneGeo,beamMat);
   beam.position.set(x,10.9,-9.2);
   beam.rotation.z=x*0.042;beam.rotation.x=0.38;
   s.add(beam);
   this.beams.push({mesh:beam,mat:beamMat,baseRotZ:beam.rotation.z,ph:i*0.8});
  }
 }

 /* Penonton ±720 orang + tongkat cahaya (glowstick) + 10 bendera suporter + kilat kamera. */
 buildCrowd(){
  const seats=[];
  for(let row=0;row<8;row++)for(let i=0;i<58;i++){
   if(Math.random()<0.05)continue;
   const x=-14.8+i*0.52+(row%2)*0.26+(Math.random()-0.5)*0.08;
   seats.push({x,y:0.73+row*0.6,z:-4.75-row*0.6,yaw:0,order:0.25+0.5*(x+14.8)/29.6,stick:Math.random()<0.28});
  }
  for(const side of [-1,1])for(let row=0;row<4;row++)for(let i=0;i<20;i++){
   if(Math.random()<0.07)continue;
   const z=-2.4+i*0.62;
   seats.push({x:side*(7.4+row*0.62),y:2.4+row*0.62+Math.max(0,row-1)*0.05,z,yaw:-side*Math.PI/2,order:side<0?0.25-0.25*(z+2.4)/12:0.75+0.25*(z+2.4)/12,stick:Math.random()<0.25});
  }
  const n=seats.length;this.crowdN=n;this.seats=seats;
  const stickIndices=[];
  seats.forEach((seat,idx)=>{
   seat.ph=Math.random()*Math.PI*2;seat.amp=0.65+Math.random()*0.65;seat.delay=Math.random()*0.32;seat.size=0.9+Math.random()*0.22;
   if(seat.stick)stickIndices.push(idx);
  });
  this.stickIndices=stickIndices;
  const shirts=['#ea2e61','#ff4f8b','#ff86b4','#2f6bff','#1d4ed8','#f97316','#ffffff','#ffd166','#7c4dff','#14b8a6','#1e2c6e'];
  const skins=['#f6d2b5','#f2c4a0','#d9a27c','#b27a55','#8a5a3c'];
  const mat=new MeshLambertMaterial({color:0xffffff});
  const torsoGeo=new CapsuleGeometry(0.15,0.2,4,8);
  const headGeo=new SphereGeometry(0.115,10,8);
  const armGeo=new CapsuleGeometry(0.045,0.24,3,6);armGeo.translate(0,-0.15,0);
  this.crowdTorso=new InstancedMesh(torsoGeo,mat,n);
  this.crowdHead=new InstancedMesh(headGeo,mat,n);
  this.crowdArmL=new InstancedMesh(armGeo,mat,n);
  this.crowdArmR=new InstancedMesh(armGeo,mat,n);
  seats.forEach((seat,i)=>{
   const shirt=shirts[(i*7+Math.floor(i/11))%shirts.length];
   this.crowdTorso.setColorAt(i,this.color.set(shirt));
   this.crowdArmL.setColorAt(i,this.color);this.crowdArmR.setColorAt(i,this.color);
   this.crowdHead.setColorAt(i,this.color.set(skins[(i*3+Math.floor(i/7))%skins.length]));
  });
  for(const mesh of [this.crowdTorso,this.crowdHead,this.crowdArmL,this.crowdArmR]){
   mesh.instanceMatrix.setUsage(DynamicDrawUsage);mesh.frustumCulled=false;this.scene.add(mesh);
  }

  /* Tongkat cahaya suporter (glowsticks) */
  const stickGeo=new CylinderGeometry(0.022,0.022,0.34,6);stickGeo.translate(0,0.17,0);
  this.crowdSticks=new InstancedMesh(stickGeo,new MeshBasicMaterial({color:0xffffff,fog:false}),stickIndices.length);
  const stickCols=['#ff4f8b','#5fb4ff','#ffd166','#f97316','#ffffff'];
  stickIndices.forEach((_,si)=>this.crowdSticks.setColorAt(si,this.color.set(stickCols[si%stickCols.length])));
  this.crowdSticks.instanceMatrix.setUsage(DynamicDrawUsage);this.crowdSticks.frustumCulled=false;
  this.scene.add(this.crowdSticks);

  this.crowdMood={name:'idle',at:0,until:Infinity,next:'idle'};
  this.updateCrowd(0,true);

  /* 10 bendera suporter */
  const flagDefs=[['BPEDIA','#ea2e61','#ffffff'],['BSI FLASH','#2563eb','#ffffff'],['BIPY!','#f97316','#ffffff'],['GOAL!','#0f1a4a','#ffd166'],['BPEDIA','#ffffff','#ea2e61'],['#UNLEASH','#16205a','#ff86b4']];
  const flagTex=flagDefs.map(([text,bg,fg])=>flagTexture(text,bg,fg));
  const poleMat=new MeshLambertMaterial({color:0xe5ebff});
  const poleGeo=new CylinderGeometry(0.016,0.016,1.35,6);
  const clothGeo=new PlaneGeometry(0.98,0.62);clothGeo.translate(0.49,0,0);
  this.flags=[];
  const spots=[-12.5,-9.8,-7.2,-4.6,-1.8,1.5,4.2,6.9,9.6,12.2];
  spots.forEach((x,i)=>{
   const row=2+(i*3)%5;
   const flag=new Group();flag.position.set(x,0.73+row*0.6+0.5,-4.75-row*0.6);
   const pole=new Mesh(poleGeo,poleMat);pole.position.y=0.68;flag.add(pole);
   const cloth=new Mesh(clothGeo,new MeshLambertMaterial({map:flagTex[i%flagTex.length],side:DoubleSide}));cloth.position.y=1.02;flag.add(cloth);
   this.scene.add(flag);this.flags.push({flag,cloth,baseY:flag.position.y,ph:Math.random()*6});
  });

  /* Kilat kamera penonton */
  const m=110;this.flashPos=new Float32Array(m*3);this.flashCol=new Float32Array(m*3);this.flashLife=new Float32Array(m);
  for(let i=0;i<m;i++){const seat=seats[Math.floor(Math.random()*n)];this.flashPos[i*3]=seat.x;this.flashPos[i*3+1]=seat.y+0.45;this.flashPos[i*3+2]=seat.z+(seat.yaw===0?0.22:0);}
  const fg=new BufferGeometry();
  fg.setAttribute('position',new BufferAttribute(this.flashPos,3));
  fg.setAttribute('color',new BufferAttribute(this.flashCol,3).setUsage(DynamicDrawUsage));
  this.cameraFlashes=new Points(fg,new PointsMaterial({size:0.6,map:this.tex.dot,vertexColors:true,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false}));
  this.cameraFlashes.frustumCulled=false;this.scene.add(this.cameraFlashes);
 }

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
  const wavePos=((t*0.36)%1.5)-0.25;
  let stickIdx=0;
  for(let i=0;i<this.crowdN;i++){
   const s=this.seats[i];
   const lt=Math.max(0,since-s.delay);
   const ramp=Math.min(1,lt*4);
   let jump=0,lean=Math.sin(t*0.9+s.ph)*0.045,lz=-0.18,rz=0.18,lx=0,rx=0,turn=Math.sin(t*0.4+s.ph)*0.12;
   switch(mood.name){
    case 'tense':lean=0.25*ramp+Math.sin(t*2.4+s.ph)*0.025;lx=rx=-0.95*ramp;lz=0.35*ramp;rz=-0.35*ramp;turn*=0.3;break;
    case 'cheer':
    case 'supercheer':{
     const boost=mood.name==='supercheer'?1.35:1;
     const beat=Math.sin(lt*(9+s.amp*3.5)+s.ph);
     jump=Math.max(0,beat)*0.27*s.amp*ramp*boost;lean=-0.1;
     lz=-2.7+Math.sin(lt*12+s.ph)*0.32;rz=2.7+Math.sin(lt*12+s.ph+1)*0.32;
     if(s.amp>1.05){lz=-2.95+Math.sin(lt*16+s.ph)*0.45;rz=0.45;}
     break;}
    case 'ooh':{
     const k=Math.min(1,lt*5);
     lean=-0.14*k;lz=-2.35*k;rz=2.35*k;lx=rx=-0.55*k;jump=Math.max(0,0.07-lt*0.1);
     break;}
    case 'clap':{
     const c=Math.abs(Math.sin(lt*12.5+s.ph));
     lx=rx=-1.15;lz=0.15+c*0.35;rz=-0.15-c*0.35;jump=Math.max(0,Math.sin(lt*6+s.ph))*0.05;
     break;}
    case 'wave':{
     const w=Math.max(0,1-Math.abs(s.order-wavePos)*7);
     jump=w*0.35;lz=lerp(-0.18,-2.85,w);rz=lerp(0.18,2.85,w);lean=-0.08*w;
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
   if(s.stick&&stickIdx<this.stickIndices.length){
    const sway=Math.sin(t*(mood.name==='cheer'||mood.name==='supercheer'?14:3.5)+s.ph)*0.45;
    off.set(0.2*size,0.34*size+jump,0.08).applyQuaternion(q);
    tmp.position.set(s.x+off.x,s.y+off.y,s.z+off.z);
    e.set(0.15,s.yaw,sway,'YXZ');tmp.rotation.copy(e);tmp.scale.setScalar(size);tmp.updateMatrix();
    this.crowdSticks.setMatrixAt(stickIdx++,tmp.matrix);
   }
  }
  this.crowdTorso.instanceMatrix.needsUpdate=true;this.crowdHead.instanceMatrix.needsUpdate=true;
  this.crowdArmL.instanceMatrix.needsUpdate=true;this.crowdArmR.instanceMatrix.needsUpdate=true;
  this.crowdSticks.instanceMatrix.needsUpdate=true;
 }

 buildGoal(){
  const goal=new Group();this.goal=goal;
  const W=GOAL.W,H=GOAL.H,D=GOAL.DEPTH,r=0.055;
  const white=new MeshStandardMaterial({color:0xffffff,roughness:0.25,metalness:0.25});
  const stripe=new MeshStandardMaterial({color:0xea2e61,roughness:0.35});
  const post=new CylinderGeometry(r,r,H,16);
  const band=new CylinderGeometry(r*1.05,r*1.05,0.18,16);
  for(const x of [-W/2-r,W/2+r]){const p=new Mesh(post,white);p.position.set(x,H/2,0);goal.add(p);for(let k=0;k<4;k++){const b=new Mesh(band,stripe);b.position.set(x,0.25+k*0.5,0);goal.add(b);}}
  const bar=new Mesh(new CylinderGeometry(r,r,W+r*4,16),white);bar.rotation.z=Math.PI/2;bar.position.set(0,H+r,0);goal.add(bar);
  /* Penyangga belakang gawang */
  const supportMat=new MeshStandardMaterial({color:0xc8d4ff,roughness:0.4,metalness:0.4});
  for(const x of [-W/2-r,W/2+r]){
   const backPost=new Mesh(new CylinderGeometry(0.025,0.025,H,10),supportMat);backPost.position.set(x,H/2,-D);goal.add(backPost);
   const baseBar=new Mesh(new CylinderGeometry(0.025,0.025,D,10),supportMat);baseBar.rotation.x=Math.PI/2;baseBar.position.set(x,0.025,-D/2);goal.add(baseBar);
  }
  const back=new Mesh(new PlaneGeometry(W,H,12,9),new MeshBasicMaterial({map:this.tex.net.clone(),transparent:true,side:DoubleSide,depthWrite:false,opacity:0.78}));
  back.material.map.repeat.set(W*5,H*5);back.material.map.needsUpdate=true;back.position.set(0,H/2,-D);goal.add(back);
  this.netBack=back;this.netBase=Float32Array.from(back.geometry.attributes.position.array);
  const sideTex=this.tex.net.clone();sideTex.repeat.set(D*5,H*5);sideTex.needsUpdate=true;
  for(const x of [-W/2,W/2]){const side=new Mesh(new PlaneGeometry(D,H),new MeshBasicMaterial({map:sideTex,transparent:true,side:DoubleSide,depthWrite:false,opacity:0.72}));side.rotation.y=Math.PI/2;side.position.set(x,H/2,-D/2);goal.add(side);}
  const topTex=this.tex.net.clone();topTex.repeat.set(W*5,D*5);topTex.needsUpdate=true;
  const top=new Mesh(new PlaneGeometry(W,D),new MeshBasicMaterial({map:topTex,transparent:true,side:DoubleSide,depthWrite:false,opacity:0.72}));top.rotation.x=Math.PI/2;top.position.set(0,H,-D/2);goal.add(top);
  this.scene.add(goal);

  /* Enam zona target gawang + zona petir FLASH */
  this.zones=[];
  const zoneGeo=new PlaneGeometry(W/3-0.04,H/2-0.04);
  for(let i=0;i<6;i++){
   const col=i%3,row=Math.floor(i/3);
   const mesh=new Mesh(zoneGeo,new MeshBasicMaterial({map:this.tex.zone,transparent:true,opacity:0,depthWrite:false,depthTest:false,blending:AdditiveBlending,toneMapped:false,fog:false}));
   mesh.position.set((col-1)*W/3,(row+0.5)*H/2,-0.05);mesh.renderOrder=5;
   this.scene.add(mesh);this.zones.push(mesh);
  }
  this.gridMat=new MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.2,depthWrite:false});
  for(const x of [-W/6,W/6]){const line=new Mesh(new PlaneGeometry(0.022,H),this.gridMat);line.position.set(x,H/2,-0.04);this.scene.add(line);}
  const mid=new Mesh(new PlaneGeometry(W,0.022),this.gridMat);mid.position.set(0,H/2,-0.04);this.scene.add(mid);
 }

 buildPlayers(){
  this.striker=new Bipy(LOOK.striker,0.38);
  this.keeper=new Bipy(LOOK.keeper,0.45);
  this.scene.add(this.striker.root,this.keeper.root);
  const shadowMat=new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.44,depthWrite:false});
  this.playerShadows=[this.striker,this.keeper].map(bipy=>{const m=new Mesh(new PlaneGeometry(0.95,0.65),shadowMat);m.rotation.x=-Math.PI/2;this.scene.add(m);return {bipy,mesh:m};});
  this.gloveMid=new Vector3();
 }

 buildBall(){
  this.ball=new Mesh(new SphereGeometry(BALL_R,32,20),new MeshStandardMaterial({map:this.tex.ball,roughness:0.35,metalness:0.08}));
  this.scene.add(this.ball);
  this.shadow=new Mesh(new PlaneGeometry(0.54,0.54),new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.48,depthWrite:false}));
  this.shadow.rotation.x=-Math.PI/2;this.scene.add(this.shadow);

  /* Jejak cahaya komet di belakang bola saat ditendang */
  this.trailN=28;
  this.trailPos=new Float32Array(this.trailN*3);
  this.trailCol=new Float32Array(this.trailN*3);
  const tg=new BufferGeometry();
  tg.setAttribute('position',new BufferAttribute(this.trailPos,3).setUsage(DynamicDrawUsage));
  tg.setAttribute('color',new BufferAttribute(this.trailCol,3).setUsage(DynamicDrawUsage));
  this.trail=new Points(tg,new PointsMaterial({size:0.28,map:this.tex.dot,vertexColors:true,transparent:true,opacity:0.9,depthWrite:false,blending:AdditiveBlending,fog:false}));
  this.trail.visible=false;this.trail.frustumCulled=false;
  this.scene.add(this.trail);

  /* Penanda bidik dan lintasan lengkung (mode manual) */
  this.reticle=new Group();
  const ring=new Mesh(new PlaneGeometry(0.5,0.5),new MeshBasicMaterial({map:canvasTexture(128,128,(g,w)=>{
   g.strokeStyle='#ffd166';g.lineWidth=10;g.beginPath();g.arc(w/2,w/2,w/2-12,0,Math.PI*2);g.stroke();
   g.fillStyle='#ffffff';g.beginPath();g.arc(w/2,w/2,9,0,Math.PI*2);g.fill();
   g.fillRect(w/2-3,4,6,26);g.fillRect(w/2-3,w-30,6,26);g.fillRect(4,w/2-3,26,6);g.fillRect(w-30,w/2-3,26,6);
  }),transparent:true,depthWrite:false,depthTest:false}));
  this.reticle.add(ring);this.reticle.visible=false;this.reticle.renderOrder=10;
  this.scene.add(this.reticle);
  const n=18;this.pathPos=new Float32Array(n*3);
  const geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(this.pathPos,3).setUsage(DynamicDrawUsage));
  this.path=new Points(geo,new PointsMaterial({size:0.1,map:this.tex.dot,color:0xffd166,transparent:true,opacity:0.8,depthWrite:false}));
  this.path.visible=false;this.path.frustumCulled=false;this.scene.add(this.path);
 }

 buildEffects(){
  this.bursts=[];
  for(let i=0;i<10;i++){
   const n=160,pos=new Float32Array(n*3),vel=new Float32Array(n*3),col=new Float32Array(n*3);
   const geo=new BufferGeometry();
   geo.setAttribute('position',new BufferAttribute(pos,3).setUsage(DynamicDrawUsage));
   geo.setAttribute('color',new BufferAttribute(col,3).setUsage(DynamicDrawUsage));
   const points=new Points(geo,new PointsMaterial({size:0.13,map:this.tex.confetti,vertexColors:true,transparent:true,depthWrite:false}));
   points.visible=false;points.frustumCulled=false;this.scene.add(points);
   this.bursts.push({points,pos,vel,col,n:0,life:0,max:1,gravity:3});
  }
 }

 burst(x,y,z,count,colors,{speed=4.2,gravity=3.5,size=0.13,life=1.9,up=1.6,spread=1}={}){
  const slot=this.bursts.reduce((a,b)=>b.life<a.life?b:a,this.bursts[0]);
  const n=Math.min(160,this.reduced?Math.ceil(count/2):count);
  slot.n=n;slot.life=slot.max=life;slot.gravity=gravity;
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,u=Math.random()*2-1,s=Math.sqrt(1-u*u),v=speed*(0.4+Math.random()*0.85);
   slot.pos[i*3]=x;slot.pos[i*3+1]=y;slot.pos[i*3+2]=z;
   slot.vel[i*3]=Math.cos(a)*s*v*spread;slot.vel[i*3+1]=Math.abs(u)*v+up;slot.vel[i*3+2]=Math.sin(a)*s*v*0.6*spread+1;
   this.color.set(colors[i%colors.length]);slot.col[i*3]=this.color.r;slot.col[i*3+1]=this.color.g;slot.col[i*3+2]=this.color.b;
  }
  slot.points.material.size=size;
  slot.points.geometry.setDrawRange(0,n);
  slot.points.geometry.attributes.position.needsUpdate=true;slot.points.geometry.attributes.color.needsUpdate=true;
  slot.points.visible=true;
 }

 resetShot(){
  this.shot=null;this.slowMo=0;
  this.ball.position.set(0,BALL_R,GOAL.SPOT);
  this.ball.rotation.set(0,0,0);
  this.ball.visible=true;
  this.trail.visible=false;
  this.strikerStart=new Vector3(-0.82,0,GOAL.SPOT+0.88);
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

 setFlash(zone,lit){this.flashZone=lit?zone:null;}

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
   this.pathPos[i*3]=tx*p;this.pathPos[i*3+1]=BALL_R+(ty-BALL_R)*p+Math.sin(p*Math.PI)*0.36;this.pathPos[i*3+2]=GOAL.SPOT*(1-p);
  }
  this.path.geometry.attributes.position.needsUpdate=true;
  const inside=Math.abs(aim.x)<=0.96&&aim.y>=0&&aim.y<=0.95;
  this.reticle.children[0].material.color.set(inside?0xffffff:0xff7b89);
 }

 kick(aim){
  this.setReticle(null);
  this.shot={aim,target:aim?this.targetFor(aim):null,p:0,duration:0.6,result:null,after:0,landed:false,launched:false,rebound:new Vector3(),done:false,held:false};
  this.ks={phase:'run',t:0};
  this.kp={phase:'ready',t:0};
  this.mood('tense');
  /* Reset jejak bola ke titik penalti */
  for(let i=0;i<this.trailN;i++){this.trailPos[i*3]=0;this.trailPos[i*3+1]=BALL_R;this.trailPos[i*3+2]=GOAL.SPOT;}
  this.trail.geometry.attributes.position.needsUpdate=true;
 }

 targetFor(aim){
  return new Vector3(aim.x*GOAL.W/2,MathUtils.clamp(aim.y*GOAL.H,BALL_R,3.4),0);
 }

 resolve(shot){
  if(!this.shot)return;
  const s=this.shot;
  s.result=shot;
  if(!s.target)s.target=this.targetFor({x:shot.x,y:shot.y});
  s.duration=0.48+(1-(shot.power??0.7))*0.24;
  const side=shot.keeper.col===1?0:(shot.keeper.col===0?-1:1);
  const high=shot.keeper.row===1;
  this.kp={phase:'wait',t:0,side,high,save:shot.outcome==='save'};
 }

 animateStriker(dt){
  const b=this.striker,ks=this.ks,t=this.time,s=this.shot;
  ks.t+=dt;
  const RUN=0.4;
  if(ks.phase==='idle'){
   const bob=this.reduced?0:Math.abs(Math.sin(t*3.4))*0.028;
   b.pivot.position.y=bob;b.pivot.rotation.x=0.05;
   const sw=this.reduced?0:Math.sin(t*3.4)*0.12;
   b.pose(-0.28-sw,0.05,0.28-sw,0.05,sw*0.3,-sw*0.3,0.12,0,0);
  }else if(ks.phase==='run'){
   const p=clamp01(ks.t/RUN),e=p*p*(3-2*p);
   b.root.position.lerpVectors(this.strikerStart,this.strikerContact,e);
   const stride=Math.sin(ks.t*23);
   b.pivot.position.y=Math.abs(stride)*0.055;b.pivot.rotation.x=0.2;
   b.pose(-0.3,stride*0.95,0.3,-stride*0.95,-stride*1.0,stride*1.0,0.1);
   if(p>=1){ks.phase='wind';ks.t=0;}
  }else if(ks.phase==='wind'){
   const p=clamp01(ks.t/0.1);
   b.root.rotation.y=lerp(b.root.rotation.y,Math.PI+0.18,Math.min(1,dt*15));
   b.pivot.position.y=0;b.pivot.rotation.x=lerp(0.2,0.08,p);
   b.pose(-1.0*p,0,0.75*p,-0.32*p,1.0*p,-0.16*p,0.05);
   if(p>=1&&s?.target){ks.phase='strike';ks.t=0;}
  }else if(ks.phase==='strike'){
   const p=clamp01(ks.t/0.11);
   b.pose(-1.1,0,0.8,-0.42,lerp(1.0,-1.35,p*p),-0.16+p*0.28,0.08);
   b.pivot.rotation.x=lerp(0.08,-0.14,p);
   if(p>0.48&&s&&!s.launched){s.launched=true;this.trail.visible=!this.reduced;this.onEvent('contact',{power:s.result?.power??0.75});}
   if(p>=1){ks.phase='follow';ks.t=0;}
  }else if(ks.phase==='follow'){
   const p=clamp01(ks.t/0.42);
   b.pose(lerp(-1.1,-0.3,p),0,lerp(0.8,0.3,p),0,lerp(-1.35,0,p),lerp(0.12,0,p),lerp(0.08,-0.15,p));
   b.pivot.rotation.x=lerp(-0.14,0,p);
   b.root.position.z=lerp(this.strikerContact.z,this.strikerContact.z-0.2,p);
  }else if(ks.phase==='celebrate'){
   /* Selebrasi PES/FIFA: berbalik menghadap kamera, melompat tinggi (berputar 360 saat FLASH GOAL!) */
   const turn=clamp01(ks.t/0.44);
   b.root.rotation.y=lerp(ks.fromYaw,ks.spin?-Math.PI*2+0.2:0.2,ease(turn));
   const hop=this.reduced?0:Math.max(0,Math.sin(ks.t*9.5))*(ks.spin?0.38:0.3);
   b.pivot.position.y=hop;b.pivot.rotation.x=-0.08;
   const wave=Math.sin(ks.t*15)*0.3;
   b.pose(-2.25+wave,-0.4,2.25+wave,-0.4,hop>0.05?-0.55:0,hop>0.05?0.45:0,-0.22,0,Math.sin(ks.t*7.5)*0.14);
  }else if(ks.phase==='sad'){
   const p=clamp01(ks.t/0.35);
   b.pivot.position.y=0;b.pivot.rotation.x=lerp(0,0.24,p);
   const sway=Math.sin(ks.t*2.6)*0.06;
   b.pose(-2.3*p,-0.78*p,2.3*p,-0.78*p,0,0,0.48*p,sway,0);
  }
 }

 animateKeeper(dt){
  const b=this.keeper,kp=this.kp,t=this.time,s=this.shot;
  kp.t+=dt;
  if(kp.phase==='idle'||kp.phase==='ready'||kp.phase==='wait'){
   const ready=kp.phase!=='idle';
   const sway=this.reduced?0:Math.sin(t*(ready?4.2:2.5))*(ready?0.16:0.32);
   b.root.position.x=lerp(b.root.position.x,sway,Math.min(1,dt*6));
   b.pivot.position.y=this.reduced?0:Math.abs(Math.sin(t*(ready?8.5:5.2)))*(ready?0.055:0.032);
   b.pivot.rotation.set(ready?0.18:0.06,0,0);
   const arm=ready?0.98:0.62;
   b.pose(-arm-Math.sin(t*5)*0.08,-0.38,arm+Math.sin(t*5)*0.08,-0.38,0.12,-0.12,ready?0.12:0,0,0);
   if(kp.phase==='wait'&&s?.launched&&s.p>=0.14){kp.phase='dive';kp.t=0;kp.fromX=b.root.position.x;}
  }else if(kp.phase==='dive'||kp.phase==='down'){
   const p=ease(clamp01(kp.t/0.36));
   const {side,high}=kp;
   if(side!==0){
    b.root.position.x=lerp(kp.fromX,side*(high?0.42:0.34),p);
    b.pivot.rotation.set(0.1,0,-side*(high?0.84:1.34)*p);
    b.pivot.position.y=high?Math.sin(p*Math.PI*0.8)*0.78:Math.sin(p*Math.PI)*0.3+p*0.1;
    const reach=lerp(0.9,2.88,p);
    b.pose(-reach,-0.22*p,reach,-0.22*p,side>0?0.1:-0.52*p,side>0?-0.52*p:0.1,0,0,side*0.22*p);
   }else if(high){
    b.root.position.x=lerp(kp.fromX,0,p);
    b.pivot.rotation.set(0,0,0);b.pivot.position.y=Math.sin(p*Math.PI*0.85)*0.65;
    b.pose(-0.3*p,-2.58*p,0.3*p,-2.58*p,-0.3*p,-0.3*p,-0.2*p);
   }else{
    b.root.position.x=lerp(kp.fromX,0,p);
    b.pivot.rotation.set(0.32*p,0,0);b.pivot.position.y=0;
    b.pose(0.35*p,-1.38*p,-0.35*p,-1.38*p,0.2*p,0.2*p,0.3*p);
   }
   if(kp.t>=0.36&&kp.phase==='dive'){kp.phase='down';}
   if(kp.phase==='down'&&kp.t>0.68&&side!==0){
    const q=clamp01((kp.t-0.68)/0.3);
    b.pivot.position.y=lerp(high?Math.sin(Math.PI*0.8)*0.78:0.1,0.12,q);
    b.pivot.rotation.z=-side*lerp(high?0.84:1.34,1.42,q);
   }
  }
 }

 resize(){
  const width=this.canvas.clientWidth||window.innerWidth,height=this.canvas.clientHeight||window.innerHeight;
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,width<700?1.75:2));
  this.renderer.setSize(width,height,false);
  const aspect=width/Math.max(1,height);
  this.camera.aspect=aspect;
  this.portrait=aspect<1;
  this.view=this.portrait
   ?{x:0.55,y:2.18,z:GOAL.SPOT+5.7,look:1.18,lookX:0.1,needW:4.1,needH:5.6}
   :{x:0.78,y:1.78,z:GOAL.SPOT+5.05,look:0.86,lookX:0.12,needW:7.5,needH:height<520?4.8:5.55};
  const fromW=2*Math.atan(this.view.needW/2/this.view.z/aspect)*180/Math.PI;
  const fromH=2*Math.atan(this.view.needH/2/this.view.z)*180/Math.PI;
  this.camera.fov=Math.min(70,Math.max(fromH,fromW));
  this.camera.updateProjectionMatrix();
 }

 playIntro(seconds=3.8){
  this.intro={t:0,d:this.reduced?0.01:seconds};
  this.mood('wave',seconds+0.8,'idle');
 }

 placeCamera(dt){
  const v=this.view,t=this.time;
  const s=this.shot;
  const push=s&&s.launched?Math.min(1,s.p*1.25):0;
  const sh=this.shake>0&&!this.reduced?this.shake:0;this.shake=Math.max(0,this.shake-dt*1.9);
  const drift=this.reduced?0:Math.sin(t*0.32)*0.08;
  let tx=v.x+drift+push*0.38,ty=v.y+push*0.12,tz=v.z-push*0.48;
  let lx=v.lookX,ly=v.look,lz=0;

  /* Kamera siaran PES/FIFA: saat gol, geser halus ke pose selebrasi Bipy! */
  if(s?.landed&&s.result?.outcome==='goal'&&!this.reduced){
   const c=ease(clamp01(s.after/0.55));
   tx=lerp(tx,this.striker.root.position.x+0.85,c*0.6);
   ty=lerp(ty,1.45,c*0.55);
   tz=lerp(tz,this.striker.root.position.z+3.6,c*0.55);
   lx=lerp(lx,this.striker.root.position.x*0.5,c*0.6);
   ly=lerp(ly,0.95,c*0.5);
  }

  if(this.intro){
   this.intro.t+=dt;
   const p=clamp01(this.intro.t/this.intro.d),e=ease(p),k=1-e;
   const ax=-8.8,ay=6.5,az=11.4,bx=6.8,by=3.9,bz=9.6;
   tx=k*k*ax+2*k*e*bx+e*e*tx;ty=k*k*ay+2*k*e*by+e*e*ty;tz=k*k*az+2*k*e*bz+e*e*tz;
   lx=lerp(-0.8,v.lookX,e);ly=lerp(2.4,v.look,e);lz=lerp(-4.5,0,e);
   if(p>=1)this.intro=null;
  }
  this.look.set(lx,ly,lz);
  this.camera.position.set(tx+(Math.random()-0.5)*sh*0.14,ty+(Math.random()-0.5)*sh*0.11,tz);
  this.camera.lookAt(this.look);
 }

 updateTrail(isFlash){
  if(!this.trail.visible)return;
  for(let i=this.trailN-1;i>0;i--){
   this.trailPos[i*3]=this.trailPos[(i-1)*3];
   this.trailPos[i*3+1]=this.trailPos[(i-1)*3+1];
   this.trailPos[i*3+2]=this.trailPos[(i-1)*3+2];
  }
  this.trailPos[0]=this.ball.position.x;
  this.trailPos[1]=this.ball.position.y;
  this.trailPos[2]=this.ball.position.z;
  for(let i=0;i<this.trailN;i++){
   const fade=1-i/this.trailN;
   if(isFlash){
    this.trailCol[i*3]=1.0*fade;
    this.trailCol[i*3+1]=(0.45+0.5*fade)*fade;
    this.trailCol[i*3+2]=0.15*fade;
   }else{
    this.trailCol[i*3]=0.95*fade;
    this.trailCol[i*3+1]=0.35*fade;
    this.trailCol[i*3+2]=0.75*fade;
   }
  }
  this.trail.geometry.attributes.position.needsUpdate=true;
  this.trail.geometry.attributes.color.needsUpdate=true;
 }

 frame(rawDt){
  /* Slow-motion impact singkat pada FLASH GOAL! untuk sensasi siaran PES/FIFA */
  let dt=rawDt;
  if(this.slowMo>0&&!this.reduced){
   this.slowMo=Math.max(0,this.slowMo-rawDt);
   dt=rawDt*0.24;
  }
  this.time+=dt;
  const t=this.time;
  this.placeCamera(rawDt);
  this.tex.led.offset.x=(this.tex.led.offset.x+rawDt*0.055)%1;

  /* Zona FLASH berdenyut */
  for(let i=0;i<6;i++){
   const lit=i===this.flashZone;
   const m=this.zones[i].material;
   const target=lit?0.86+Math.sin(t*22)*0.12:0;
   m.opacity+=(target-m.opacity)*Math.min(1,rawDt*18);
  }
  if(this.reticle.visible&&!this.reduced)this.reticle.rotation.z=t*1.6;

  this.animateStriker(dt);
  this.animateKeeper(dt);

  /* Fisika & lintasan bola */
  const s=this.shot;
  if(s&&!s.done){
   if(s.launched&&s.target){
    const waiting=!s.result&&s.p>0.55;
    const step=dt/s.duration*(waiting?0.12:1);
    s.p=Math.min(1,s.p+step);
    const p=s.p;
    const from=this.v.set(0,BALL_R,GOAL.SPOT);
    const lift=Math.sin(p*Math.PI)*0.36;
    const curve=Math.sin(p*Math.PI)*(s.target.x*0.14);
    if(!s.landed){
     const target=s.target;
     if(s.result?.outcome==='save'&&p>0.54){this.keeperGloves();target.lerp(this.gloveMid,Math.min(1,dt*10));}
     this.ball.position.set(from.x+(target.x-from.x)*p+curve,from.y+(target.y-from.y)*p+lift*(1-p*0.58),from.z+(target.z-from.z)*p);
     this.ball.rotation.x-=dt*20;this.ball.rotation.y+=dt*7;
     this.updateTrail(Boolean(s.result?.flash));
    }
    if(p>=1&&!s.landed&&s.result){s.landed=true;this.onArrive(s);}
   }
   if(s.landed){
    s.after+=rawDt;
    if(s.after>0.35)this.trail.visible=false;
    if(s.held){
     this.keeperGloves();this.ball.position.lerp(this.gloveMid,Math.min(1,dt*20));
    }else{
     this.ball.position.addScaledVector(s.rebound,dt);
     s.rebound.y-=9.8*dt;
     if(this.ball.position.y<BALL_R){this.ball.position.y=BALL_R;s.rebound.y=Math.abs(s.rebound.y)*0.45;s.rebound.x*=0.8;s.rebound.z*=0.8;}
     if(s.result.outcome==='goal'&&this.ball.position.z<-GOAL.DEPTH+BALL_R){this.ball.position.z=-GOAL.DEPTH+BALL_R;s.rebound.z=0;s.rebound.x*=0.5;}
     this.ball.rotation.x-=dt*7;
    }
    if(s.after>(s.result.outcome==='goal'?2.35:1.8))s.done=true;
   }
  }

  this.shadow.position.set(this.ball.position.x,0.006,this.ball.position.z);
  const sc=Math.max(0.4,1-this.ball.position.y*0.25);this.shadow.scale.set(sc,sc,1);
  for(const {bipy,mesh} of this.playerShadows){
   mesh.position.set(bipy.root.position.x,0.005,bipy.root.position.z);
   const lift=Math.max(0.5,1-bipy.pivot.position.y*0.58);mesh.scale.set(lift,lift,1);
  }

  /* Riak jaring gawang setelah gol */
  if(this.netBulge>0){
   this.netBulge=Math.max(0,this.netBulge-dt*1.45);
   const pos=this.netBack.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    const bx=this.netBase[i*3],by=this.netBase[i*3+1];
    const d=Math.hypot(bx-this.bulgeAt.x,by-(this.bulgeAt.y-GOAL.H/2));
    const ripple=Math.sin(t*28-d*6)*0.06*this.netBulge;
    pos.array[i*3+2]=this.netBase[i*3+2]-Math.max(0,0.52-d*0.36)*this.netBulge+ripple;
   }
   pos.needsUpdate=true;
  }

  this.updateCrowd(dt);

  const hype=this.crowdMood.name==='cheer'||this.crowdMood.name==='supercheer'||this.crowdMood.name==='wave'?1:0;
  for(const f of this.flags){
   const speed=hype?7.5:2.3;
   f.cloth.rotation.y=Math.sin(t*speed+f.ph)*(hype?0.72:0.35);
   f.flag.rotation.z=Math.sin(t*speed*0.5+f.ph)*(hype?0.36:0.08);
   f.flag.position.y=f.baseY+Math.sin(t*speed+f.ph)*0.04*hype;
  }

  /* Lampu sorot volumetrik menyapu stadion saat selebrasi */
  for(const beam of this.beams){
   const sweep=this.reduced?0:Math.sin(t*(hype?3.8:0.7)+beam.ph)*(hype?0.24:0.06);
   beam.mesh.rotation.z=beam.baseRotZ+sweep;
   beam.mat.opacity=hype?0.26+Math.max(0,Math.sin(t*12+beam.ph))*0.14:0.15;
  }

  /* Kilat kamera penonton */
  const rate=this.reduced?0:(this.crowdMood.name==='supercheer'?85:this.crowdMood.name==='cheer'?60:this.crowdMood.name==='wave'?24:3.5);
  for(let i=0;i<this.flashLife.length;i++){
   if(this.flashLife[i]>0)this.flashLife[i]=Math.max(0,this.flashLife[i]-rawDt*8.5);
   else if(Math.random()<rate*rawDt/this.flashLife.length)this.flashLife[i]=1;
   const v=this.flashLife[i];this.flashCol[i*3]=v;this.flashCol[i*3+1]=v;this.flashCol[i*3+2]=v*0.95;
  }
  this.cameraFlashes.geometry.attributes.color.needsUpdate=true;

  /* Lampu tepi stadion berdenyut saat gol */
  const pulse=hype&&!this.reduced?Math.max(0,Math.sin(t*11)):0;
  this.rims[0].intensity=28+pulse*36;this.rims[1].intensity=28+pulse*36;this.rims[2].intensity=18+pulse*26;

  for(const b of this.bursts){
   if(b.life<=0)continue;
   b.life-=rawDt;
   for(let i=0;i<b.n;i++){
    b.vel[i*3+1]-=b.gravity*rawDt;b.vel[i*3]*=0.985;b.vel[i*3+2]*=0.985;
    b.pos[i*3]+=b.vel[i*3]*rawDt;b.pos[i*3+1]+=b.vel[i*3+1]*rawDt;b.pos[i*3+2]+=b.vel[i*3+2]*rawDt;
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
   s.rebound.set((Math.random()-0.5)*0.6,-0.4,-3.4);
   this.netBulge=1.15;this.bulgeAt={x:this.ball.position.x,y:this.ball.position.y};
   this.shake=r.flash?1.1:0.55;
   if(r.flash)this.slowMo=0.18;
   const colors=r.flash?['#ffd166','#ff4f8b','#ffffff','#f97316']:['#ea2e61','#2f6bff','#ffffff','#ffd166'];
   this.burst(this.ball.position.x,this.ball.position.y,0.3,r.flash?160:120,colors,{speed:r.flash?6.5:4.8});
   if(r.flash){
    this.burst(0,2.45,0.2,150,['#ffd166','#fff5cc','#f97316'],{speed:7.2,gravity:2.4,size:0.17,life:2.5});
    for(const x of [-2.4,2.4])this.burst(x,0.2,-0.3,130,['#ffd166','#f97316','#ffffff'],{speed:2.2,gravity:3,size:0.14,life:1.7,up:7.5,spread:0.25});
    this.setBoard('FLASH GOAL!!','+2.000 POIN · PELUANG HADIAH UTAMA NAIK!','#ffd166','⚡ SUPER SHOT ⚡');
   }else{
    this.setBoard('GOOOOOL!!','+1.000 POIN · TENDANGAN MAUT BIPY!','#ff4f8b','BPEDIA × BSI FLASH');
   }
   this.mood(r.flash?'supercheer':'cheer',3.8,'clap');
   Object.assign(ks,{phase:'celebrate',t:0,fromYaw:this.striker.root.rotation.y,spin:r.flash});
  }else{
   if(r.outcome==='save'){
    s.held=true;
    this.burst(this.ball.position.x,this.ball.position.y,this.ball.position.z,45,['#d9ff4a','#ffffff'],{speed:2.2,size:0.09,life:0.85});
    this.setBoard('DITANGKAP KIPER!','+100 POIN · PENYELAMATAN GEMILANG!','#5fb4ff','BSI FLASH KEEPER');
   }else if(r.outcome==='post'){
    s.rebound.set(-Math.sign(this.ball.position.x||1)*1.3,1.65,3.2);this.shake=0.35;
    this.setBoard('KENA TIANG!','+200 POIN · NYARIS MASUK!','#f97316','TIPIS SEKALI');
   }else{
    s.rebound.set(Math.sign(this.ball.position.x||1)*1.2,0.4,-4.5);
    this.setBoard('MELENCENG!','AYO SEMANGAT DI TENDANGAN BERIKUTNYA!','#93c5fd','TETAP SEMANGAT');
   }
   this.mood('ooh',1.9,r.outcome==='save'?'clap':'idle');
   Object.assign(ks,{phase:'sad',t:0});
  }
  this.onEvent('arrive',r);
 }

 finale(tier){
  this.mood(tier==='utama'?'supercheer':'wave',tier==='utama'?5.5:4.5,'clap');
  const label=tier==='utama'?'HADIAH UTAMA!':tier==='spesial'?'HADIAH SPESIAL!':'SELAMAT PEMENANG!';
  const col=tier==='utama'?'#ffd166':tier==='spesial'?'#ff4f8b':'#5fb4ff';
  this.setBoard(label,'100% PASTI DAPAT HADIAH · BOOTH BPEDIA',col,'🏆 WINNER 🏆');
  const colors=tier==='utama'?['#ffd166','#ea2e61','#ffffff']:tier==='spesial'?['#ff86b4','#7c4dff','#ffffff']:['#2f6bff','#ff86b4','#ffffff'];
  this.burst(0,2.6,0,160,colors,{speed:6.2,gravity:2.1,size:0.16,life:2.8});
  if(tier==='utama')for(const x of [-2.4,2.4])this.burst(x,0.2,-0.3,150,['#ffd166','#f97316','#ffffff'],{speed:2.2,gravity:3,size:0.15,life:1.9,up:8.2,spread:0.25});
 }

 get settled(){return !this.shot||this.shot.done;}
 dispose(){this.renderer.setAnimationLoop(null);this.renderer.dispose();}
}
