/* Arena 3D BIPY FLASH GOAL! 3.1 (Three.js r180):
   - Rig 3D Blender & Skeleton AnimationMixer: Bipy Striker (Idle/Run/Kick/Celebrate/Sad)
     & Bipy Kiper (Idle/DiveLeft/DiveRight/Catch) selaras artwork resmi Bpedia.
   - Penonton 3D artikulatif bertingkat dari crowd-fans.glb (4 varian pose, warna natural, lorong tangga,
     pagar pembatas, glowstick, bendera suporter & kilat kamera).
   - Pencahayaan studio RoomEnvironment, PCFSoftShadowMap, EffectComposer + UnrealBloomPass (aman WebGL),
     gelombang kejut tendangan, percikan tiang/save, jaring beriak, dan kamera siaran dinamis. */
import {
 WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,InstancedMesh,Points,Sprite,Object3D,
 BoxGeometry,PlaneGeometry,SphereGeometry,CylinderGeometry,RingGeometry,ConeGeometry,BufferGeometry,BufferAttribute,
 MeshStandardMaterial,MeshLambertMaterial,MeshBasicMaterial,PointsMaterial,SpriteMaterial,
 HemisphereLight,DirectionalLight,PointLight,Fog,AdditiveBlending,DoubleSide,DynamicDrawUsage,
 Vector3,Vector2,Color,Raycaster,Plane,MathUtils,Quaternion,Euler,
 AnimationMixer,LoopOnce,LoopRepeat,ACESFilmicToneMapping,PCFSoftShadowMap,PMREMGenerator,
 GLTFLoader,SkeletonUtils,EffectComposer,RenderPass,UnrealBloomPass,OutputPass,RoomEnvironment
} from './vendor/three.min.js?v=3.1.1';
import {
 GOAL,canvasTexture,courtTexture,netTexture,ballTexture,ledTexture,zoneTexture,
 createJumbotron,beamTexture,dotTexture,confettiTexture,flagTexture
} from './textures.js?v=3.1.1';

export {GOAL};

const BALL_R=0.105;
const IDLE_YAW=0.55;
const TURN=0.2;
const ease=t=>t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const clamp01=v=>v<0?0:v>1?1:v;
const lerp=MathUtils.lerp;

const STRIKER_URL=new URL('../assets/models/bipy-striker.glb?v=3.1.1',import.meta.url).href;
const KEEPER_URL=new URL('../assets/models/bipy-keeper.glb?v=3.1.1',import.meta.url).href;
const CROWD_URL=new URL('../assets/models/crowd-fans.glb?v=3.1.1',import.meta.url).href;

/* Pisahkan geometri varian penonton antara bagian baju/topi (untuk instanceColor) dan kulit/rambut/HP (asli). */
function splitFanGeometry(src){
 const g=src.index?src.toNonIndexed():src.clone();
 const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),col=g.getAttribute('color');
 const shirt={p:[],n:[]},base={p:[],n:[],c:[]};
 if(pos&&norm&&col){
  for(let i=0;i<pos.count;i+=3){
   const isShirt=col.getX(i)>0.85&&col.getY(i)>0.85&&col.getZ(i)>0.85;
   const dst=isShirt?shirt:base;
   for(let k=0;k<3;k++){
    const idx=i+k;
    dst.p.push(pos.getX(idx),pos.getY(idx),pos.getZ(idx));
    dst.n.push(norm.getX(idx),norm.getY(idx),norm.getZ(idx));
    if(!isShirt)dst.c.push(col.getX(idx),col.getY(idx),col.getZ(idx));
   }
  }
 }
 const mk=(d,hasCol)=>{
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(new Float32Array(d.p),3));
  geo.setAttribute('normal',new BufferAttribute(new Float32Array(d.n),3));
  if(hasCol)geo.setAttribute('color',new BufferAttribute(new Float32Array(d.c),3));
  return geo;
 };
 return {shirt:mk(shirt,false),base:mk(base,true)};
}

/* 3.4: kerudung tulip Blender terlalu mekar (kelopak samping seperti tanduk,
   dari belakang tampak gumpalan). Kelopak di atas wajah dirapatkan ke kepala
   supaya siluetnya kuncup tulip seperti artwork resmi Bipy. Diterapkan sekali
   per geometri (geometri dibagi oleh SkeletonUtils.clone). */
function tuckHood(model,{y0=1.02,span=0.75,pinch=0.42,depth=0.2,lift=0.84}={}){
 model.traverse(node=>{
  if(!node.isMesh||!/hood|whitecloth/i.test(node.material?.name||''))return;
  const g=node.geometry;
  if(g.userData.tucked)return;
  g.userData.tucked=true;
  const pos=g.getAttribute('position'),nor=g.getAttribute('normal'),cz=-0.09;
  for(let i=0;i<pos.count;i++){
   const y=pos.getY(i);if(y<=y0)continue;
   const t=Math.min(1,(y-y0)/span),k=t*t*(3-2*t),sx=1-pinch*k,sz=1-depth*k;
   pos.setXYZ(i,pos.getX(i)*sx,y0+(y-y0)*(1-(1-lift)*k),cz+(pos.getZ(i)-cz)*sz);
   if(nor){const nx=nor.getX(i)/sx,ny=nor.getY(i),nz=nor.getZ(i)/sz,l=Math.hypot(nx,ny,nz)||1;nor.setXYZ(i,nx/l,ny/l,nz/l);}
  }
  pos.needsUpdate=true;if(nor)nor.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
 });
}

class RigActor{
 constructor(scale){
  this.scale=scale;
  this.root=new Group();
  this.pivot=new Group();
  this.root.add(this.pivot);
  this.mixer=null;
  this.actions=new Map();
  this.activeName='';
  this.activeAction=null;
  this.bones={};
  this.gloveAnchors=[];
 }

 attachGLTF(gltf,isKeeper=false){
  const model=SkeletonUtils.clone(gltf.scene);
  tuckHood(model);
  model.scale.setScalar(this.scale);
  model.traverse(node=>{
   if(!node.isMesh)return;
   node.castShadow=true;
   node.receiveShadow=true;
   node.frustumCulled=false;
   if(node.material){
    const mats=Array.isArray(node.material)?node.material:[node.material];
    for(const m of mats){
     if(m.isMeshStandardMaterial){
      m.envMapIntensity=0.22;
      m.needsUpdate=true;
     }
    }
   }
  });
  this.model=model;
  this.pivot.add(model);

  this.mixer=new AnimationMixer(model);
  this.actions.clear();
  for(const clip of gltf.animations||[]){
   const act=this.mixer.clipAction(clip);
   this.actions.set(clip.name,act);
  }

  this.bones={};
  for(const name of ['Root','Hips','Spine','Head','UpperArm.L','Forearm.L','UpperArm.R','Forearm.R','Thigh.L','Shin.L','Foot.L','Thigh.R','Shin.R','Foot.R']){
   const b=model.getObjectByName(name);
   if(b)this.bones[name]=b;
  }

  this.gloveAnchors=[];
  if(isKeeper){
   for(const side of ['L','R']){
    const forearm=this.bones[`Forearm.${side}`];
    if(forearm){
     const anchor=new Object3D();
     anchor.position.set(0,0.17,0.03);
     forearm.add(anchor);
     this.gloveAnchors.push(anchor);
    }
   }
  }
  this.play('Idle',{fade:0,loop:true});
 }

 play(name,{loop=true,fade=0.14,speed=1,reset=false}={}){
  if(!this.mixer)return null;
  const next=this.actions.get(name);
  if(!next)return null;
  if(this.activeName===name&&!reset){
   next.timeScale=speed;
   return next;
  }
  next.enabled=true;
  next.setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);
  next.clampWhenFinished=!loop;
  next.timeScale=speed;
  if(reset||!loop)next.reset();
  if(this.activeAction&&this.activeAction!==next&&fade>0){
   next.play();
   this.activeAction.crossFadeTo(next,fade,true);
  }else{
   if(this.activeAction&&this.activeAction!==next)this.activeAction.stop();
   next.reset().play();
  }
  this.activeAction=next;
  this.activeName=name;
  return next;
 }

 update(dt){
  if(this.mixer)this.mixer.update(dt);
 }
}

export class Arena{
 constructor(canvas,{onContextLost,onEvent}={}){
  this.canvas=canvas;
  this.onEvent=onEvent||(()=>{});
  const dpr=window.devicePixelRatio||1;
  this.renderer=new WebGLRenderer({canvas,antialias:dpr<2,alpha:true,powerPreference:'high-performance'});
  this.renderer.setClearColor(0x000000,0);
  this.renderer.toneMapping=ACESFilmicToneMapping;
  this.renderer.toneMappingExposure=0.95;

  this.scene=new Scene();
  try{
   const pmrem=new PMREMGenerator(this.renderer);
   this.envRT=pmrem.fromScene(new RoomEnvironment(),0.04);
   this.scene.environment=this.envRT.texture;
   this.scene.environmentIntensity=0.18;
   pmrem.dispose();
  }catch{
   /* Tetap jalan mulus walau perangkat tanpa PMREM */
  }

  this.camera=new PerspectiveCamera(42,1,0.1,130);
  this.reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  this.time=0;this.shake=0;this.slowMo=0;this.crowdClock=0;this.intro=null;this.netBulge=0;
  this.tmp=new Object3D();this.color=new Color();this.v=new Vector3();this.v2=new Vector3();this.look=new Vector3();
  this.q=new Quaternion();this.e=new Euler(0,0,0,'YXZ');
  this.ray=new Raycaster();this.ndc=new Vector2();this.goalPlane=new Plane(new Vector3(0,0,1),0);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();onContextLost?.();});

  this.jumbo=createJumbotron();
  this.tex={
   court:courtTexture(),net:netTexture(),ball:ballTexture(),led:ledTexture(),
   zone:zoneTexture(),beam:beamTexture(),dot:dotTexture(),confetti:confettiTexture()
  };

  this.crowdBatches=[];
  this.shockwaves=[];
  this.buildArena();
  this.buildCrowd([]);
  this.buildGoal();
  this.buildPlayers();
  this.buildBall();
  this.buildEffects();
  this.setupPost();
  this.resize();
  this.resetShot();
  this.ready=this.loadModels();
 }

 setupPost(){
  /* Additive sprites, beams & shockwaves sudah memancarkan kilau tanpa pass bloom berat yang memudarkan warna pastel Bipy. */
  this.composer=null;
 }

 async loadModels(){
  const loader=new GLTFLoader();
  const [strikerRes,keeperRes,crowdRes]=await Promise.allSettled([
   loader.loadAsync(STRIKER_URL),
   loader.loadAsync(KEEPER_URL),
   loader.loadAsync(CROWD_URL)
  ]);
  if(strikerRes.status==='fulfilled')this.striker.attachGLTF(strikerRes.value,false);
  if(keeperRes.status==='fulfilled')this.keeper.attachGLTF(keeperRes.value,true);
  if(crowdRes.status==='fulfilled')this.upgradeCrowdMeshes(crowdRes.value);
  return strikerRes.status==='fulfilled'&&keeperRes.status==='fulfilled';
 }

 setBoard(headline,subline,accent='#ffd166',badge='BPEDIA × BSI FLASH'){
  this.jumbo.draw(headline,subline,accent,badge);
 }

 buildArena(){
  const s=this.scene;
  s.fog=new Fog(0x09133c,15,38);
  s.add(new HemisphereLight(0xcad8fa,0x140d2c,0.88));

  const key=new DirectionalLight(0xfff6ed,1.32);
  key.position.set(3.5,12,11);
  s.add(key);

  const rimPink=new PointLight(0xea2e61,11,30,1.5);rimPink.position.set(-5.6,5.5,2.5);s.add(rimPink);
  const rimBlue=new PointLight(0x2f6bff,11,30,1.5);rimBlue.position.set(5.6,5.5,2.5);s.add(rimBlue);
  const rimGold=new PointLight(0xffd166,7,20,1.6);rimGold.position.set(0,4.5,1);s.add(rimGold);
  this.rims=[rimPink,rimBlue,rimGold];

  /* Lantai futsal championship */
  const floor=new Mesh(new PlaneGeometry(20,22),new MeshStandardMaterial({map:this.tex.court,roughness:0.38,metalness:0.12}));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,9);s.add(floor);
  const apron=new Mesh(new PlaneGeometry(74,74),new MeshLambertMaterial({color:0x070c26}));
  apron.rotation.x=-Math.PI/2;apron.position.set(0,-0.015,10);s.add(apron);

  /* Dinding stadion & papan LED berjalan */
  const wall=new Mesh(new PlaneGeometry(54,20),new MeshLambertMaterial({color:0x070d2c}));
  wall.position.set(0,9,-11.5);s.add(wall);
  this.ledMat=new MeshBasicMaterial({map:this.tex.led,color:0xdce4ff});
  this.tex.led.repeat.set(0.75,1);
  const led=new Mesh(new PlaneGeometry(24,0.86),this.ledMat);led.position.set(0,0.43,-3.2);s.add(led);
  const ledTop=new Mesh(new PlaneGeometry(32,1.15),this.ledMat);ledTop.position.set(0,6.25,-10.2);s.add(ledTop);
  for(const side of [-1,1]){const ledSide=new Mesh(new PlaneGeometry(15,0.75),this.ledMat);ledSide.rotation.y=-side*Math.PI/2;ledSide.position.set(side*6.8,0.38,4);s.add(ledSide);}

  /* Giant 3D Jumbotron di atas tribun belakang */
  const jumboGroup=new Group();
  jumboGroup.position.set(0,4.75,-8.6);
  const jumboFrame=new Mesh(new BoxGeometry(7.6,1.85,0.35),new MeshStandardMaterial({color:0x101c52,roughness:0.38,metalness:0.55}));
  jumboGroup.add(jumboFrame);
  const jumboScreen=new Mesh(new PlaneGeometry(7.25,1.62),new MeshBasicMaterial({map:this.jumbo.texture,fog:false}));
  jumboScreen.position.z=0.19;
  jumboGroup.add(jumboScreen);
  for(const sx of [-2.8,2.8]){
   const strut=new Mesh(new CylinderGeometry(0.08,0.08,6.6,8),new MeshStandardMaterial({color:0x23336e,metalness:0.6,roughness:0.35}));
   strut.position.set(sx,4.2,0);jumboGroup.add(strut);
  }
  s.add(jumboGroup);

  /* Rangka baja atap stadion */
  const trussMat=new MeshStandardMaterial({color:0x162252,roughness:0.48,metalness:0.6});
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

  /* Tribun beton bertingkat + anak tangga LED hangat + pagar pembatas metal */
  const stands=new InstancedMesh(new BoxGeometry(1,1,1),new MeshStandardMaterial({color:0x151e4f,roughness:0.86,metalness:0.12}),12);
  let k=0;
  for(let row=0;row<8;row++){this.tmp.position.set(0,0.62+row*0.6,-4.7-row*0.6);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(32,0.22,0.62);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  for(const side of [-1,1]){this.tmp.position.set(side*8.6,1.2,4);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(3.4,2.4,15);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  for(const side of [-1,1]){this.tmp.position.set(side*10.2,2.6,4);this.tmp.rotation.set(0,0,0);this.tmp.scale.set(1,3,15);this.tmp.updateMatrix();stands.setMatrixAt(k++,this.tmp.matrix);}
  s.add(stands);

  const railMat=new MeshStandardMaterial({color:0x64748b,metalness:0.75,roughness:0.32});
  const topRail=new Mesh(new CylinderGeometry(0.025,0.025,30,8),railMat);
  topRail.rotation.z=Math.PI/2;topRail.position.set(0,1.02,-4.18);s.add(topRail);
  const posts=new InstancedMesh(new CylinderGeometry(0.02,0.02,0.52,6),railMat,15);
  for(let i=0;i<15;i++){
   this.tmp.position.set(-14+i*2,0.78,-4.18);this.tmp.rotation.set(0,0,0);this.tmp.scale.setScalar(1);this.tmp.updateMatrix();
   posts.setMatrixAt(i,this.tmp.matrix);
  }
  s.add(posts);

  const stepGlowMat=new MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0.36});
  const stepLights=new InstancedMesh(new BoxGeometry(0.32,0.03,0.05),stepGlowMat,40);
  let si=0;
  for(const ax of [-11.2,-6.7,-2.2,2.2,6.7,11.2]){
   for(let row=0;row<6&&si<40;row++){
    this.tmp.position.set(ax,0.74+row*0.6,-4.42-row*0.6);this.tmp.rotation.set(0,0,0);this.tmp.scale.setScalar(1);this.tmp.updateMatrix();
    stepLights.setMatrixAt(si++,this.tmp.matrix);
   }
  }
  stepLights.count=si;
  s.add(stepLights);

  /* Lampu sorot atap & kerucut cahaya volumetrik */
  const glowColors=[0x2f6bff,0xf97316,0xea2e61,0xdde8ff,0xdde8ff,0xea2e61,0xf97316,0x2f6bff];
  this.beams=[];
  const coneGeo=new ConeGeometry(2.6,12.5,14,1,true);
  coneGeo.translate(0,-6.25,0);
  for(let i=0;i<8;i++){
   const x=-11.5+i*3.28;
   const col=glowColors[i];
   const light=new Sprite(new SpriteMaterial({map:this.tex.dot,color:col,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false}));
   light.position.set(x,10.9,-9.2);light.scale.set(2.8,2.8,1);s.add(light);
   const beamMat=new MeshBasicMaterial({map:this.tex.beam,color:col,transparent:true,opacity:0.15,side:DoubleSide,depthWrite:false,blending:AdditiveBlending,fog:false});
   const beam=new Mesh(coneGeo,beamMat);
   beam.position.set(x,10.9,-9.2);
   beam.rotation.z=x*0.042;beam.rotation.x=0.38;
   s.add(beam);
   this.beams.push({mesh:beam,mat:beamMat,baseRotZ:beam.rotation.z,ph:i*0.8});
  }
 }

 /* Tata kursi stadion realistis dengan lorong antar blok tribun */
 buildCrowd(){
  const seats=[];
  const aisles=[-11.2,-6.7,-2.2,2.2,6.7,11.2];
  const shirts=['#1e3a8a','#2563eb','#ea2e61','#be185d','#0f172a','#e2e8f0','#f97316','#334155','#1e293b','#f8fafc','#0d9488','#eab308'];
  for(let row=0;row<8;row++)for(let i=0;i<54;i++){
   const x=-14.6+i*0.55+(row%2)*0.22;
   if(aisles.some(ax=>Math.abs(x-ax)<0.36))continue;
   if(Math.random()<0.08)continue;
   seats.push({
    x:x+(Math.random()-0.5)*0.06,
    y:0.74+row*0.6,
    z:-4.72-row*0.6,
    yaw:(Math.random()-0.5)*0.12,
    order:0.25+0.5*(x+14.8)/29.6,
    rowShade:0.74+row*0.028,
    stick:Math.random()<0.22,
    variant:Math.floor(Math.random()*4),
    shirt:shirts[(i*5+row*7)%shirts.length]
   });
  }
  for(const side of [-1,1])for(let row=0;row<4;row++)for(let i=0;i<18;i++){
   if(Math.random()<0.10)continue;
   const z=-2.2+i*0.65;
   seats.push({
    x:side*(7.45+row*0.62),
    y:2.4+row*0.62+Math.max(0,row-1)*0.05,
    z,
    yaw:-side*Math.PI/2+(Math.random()-0.5)*0.12,
    order:side<0?0.25-0.25*(z+2.4)/12:0.75+0.25*(z+2.4)/12,
    rowShade:0.84,
    stick:Math.random()<0.2,
    variant:Math.floor(Math.random()*4),
    shirt:shirts[(i*3+row*11)%shirts.length]
   });
  }
  const stickIndices=[];
  seats.forEach((seat,idx)=>{
   seat.ph=Math.random()*Math.PI*2;
   seat.amp=0.6+Math.random()*0.6;
   seat.delay=Math.random()*0.32;
   seat.size=0.86+Math.random()*0.20;
   if(seat.stick)stickIndices.push(idx);
  });
  this.seats=seats;
  this.crowdN=seats.length;
  this.stickIndices=stickIndices;

  /* Tongkat cahaya suporter */
  const stickGeo=new CylinderGeometry(0.02,0.02,0.32,6);stickGeo.translate(0,0.16,0);
  this.crowdSticks=new InstancedMesh(stickGeo,new MeshBasicMaterial({color:0xffffff,fog:false}),Math.max(1,stickIndices.length));
  const stickCols=['#ff4f8b','#5fb4ff','#ffd166','#f97316','#ffffff'];
  stickIndices.forEach((_,si)=>this.crowdSticks.setColorAt(si,this.color.set(stickCols[si%stickCols.length])));
  this.crowdSticks.instanceMatrix.setUsage(DynamicDrawUsage);
  this.crowdSticks.frustumCulled=false;
  this.scene.add(this.crowdSticks);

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
  for(let i=0;i<m;i++){const seat=seats[Math.floor(Math.random()*seats.length)];this.flashPos[i*3]=seat.x;this.flashPos[i*3+1]=seat.y+0.5;this.flashPos[i*3+2]=seat.z+(Math.abs(seat.yaw)<0.5?0.22:0);}
  const fg=new BufferGeometry();
  fg.setAttribute('position',new BufferAttribute(this.flashPos,3));
  fg.setAttribute('color',new BufferAttribute(this.flashCol,3).setUsage(DynamicDrawUsage));
  this.cameraFlashes=new Points(fg,new PointsMaterial({size:0.62,map:this.tex.dot,vertexColors:true,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false}));
  this.cameraFlashes.frustumCulled=false;this.scene.add(this.cameraFlashes);

  this.crowdMood={name:'idle',at:0,until:Infinity,next:'idle'};
 }

 upgradeCrowdMeshes(gltf){
  for(const batch of this.crowdBatches){
   this.scene.remove(batch.shirtMesh,batch.baseMesh);
   batch.shirtMesh.geometry.dispose();batch.baseMesh.geometry.dispose();
  }
  this.crowdBatches=[];

  const variantGeos=[];
  gltf.scene.traverse(n=>{if(n.isMesh)variantGeos.push(n.geometry);});
  if(!variantGeos.length)return;
  const splitGeos=variantGeos.map(splitFanGeometry);
  const buckets=splitGeos.map(()=>[]);
  this.seats.forEach((seat,idx)=>buckets[seat.variant%splitGeos.length].push(idx));

  const shirtMat=new MeshLambertMaterial({color:0xffffff});
  const baseMat=new MeshLambertMaterial({vertexColors:true});
  buckets.forEach((seatIndices,vi)=>{
   if(!seatIndices.length)return;
   const {shirt,base}=splitGeos[vi];
   const shirtMesh=new InstancedMesh(shirt,shirtMat,seatIndices.length);
   const baseMesh=new InstancedMesh(base,baseMat,seatIndices.length);
   seatIndices.forEach((sIdx,slot)=>{
    const s=this.seats[sIdx];
    this.color.set(s.shirt).multiplyScalar(s.rowShade);
    shirtMesh.setColorAt(slot,this.color);
    baseMesh.setColorAt(slot,this.color.setRGB(s.rowShade,s.rowShade,s.rowShade));
   });
   shirtMesh.instanceMatrix.setUsage(DynamicDrawUsage);shirtMesh.frustumCulled=false;
   baseMesh.instanceMatrix.setUsage(DynamicDrawUsage);baseMesh.frustumCulled=false;
   this.scene.add(shirtMesh,baseMesh);
   this.crowdBatches.push({shirtMesh,baseMesh,seatIndices});
  });
  this.updateCrowd(0,true);
 }

 mood(name,duration=Infinity,next='idle'){
  if(this.crowdMood.name===name&&duration===Infinity)return;
  this.crowdMood={name,at:this.time,until:this.time+duration,next};
 }

 updateCrowd(dt,force=false){
  this.crowdClock+=dt;
  if(!force&&(this.reduced||this.crowdClock<1/24))return;
  this.crowdClock=0;
  const t=this.time;
  let mood=this.crowdMood;
  if(t>mood.until){this.crowdMood=mood={name:mood.next,at:t,until:Infinity,next:'idle'};}
  const since=t-mood.at;
  const tmp=this.tmp,e=this.e,q=this.q,off=this.v;
  const wavePos=((t*0.36)%1.5)-0.25;

  for(const seat of this.seats){
   const lt=Math.max(0,since-seat.delay),ramp=Math.min(1,lt*4);
   let jump=0,lean=Math.sin(t*0.85+seat.ph)*0.04,turn=Math.sin(t*0.38+seat.ph)*0.11;
   if(mood.name==='tense'){lean=0.18*ramp+Math.sin(t*2.4+seat.ph)*0.025;turn*=0.25;}
   else if(mood.name==='cheer'||mood.name==='supercheer'){
    const boost=mood.name==='supercheer'?1.28:1;
    jump=Math.max(0,Math.sin(lt*(8.5+seat.amp*3)+seat.ph))*0.24*seat.amp*ramp*boost;
    lean=-0.08*ramp+Math.sin(lt*11+seat.ph)*0.08;
   }else if(mood.name==='ooh'){
    const k=Math.min(1,lt*5);lean=-0.12*k;jump=Math.max(0,0.06-lt*0.08);
   }else if(mood.name==='clap'){
    jump=Math.max(0,Math.sin(lt*6+seat.ph))*0.045;lean=Math.sin(lt*11+seat.ph)*0.06;
   }else if(mood.name==='wave'){
    const w=Math.max(0,1-Math.abs(seat.order-wavePos)*7);
    jump=w*0.32;lean=-0.07*w;
   }
   seat._jump=jump;seat._lean=lean;seat._turn=turn;
  }

  for(const batch of this.crowdBatches){
   batch.seatIndices.forEach((sIdx,slot)=>{
    const s=this.seats[sIdx];
    e.set(s._lean,s.yaw+s._turn*0.55,0,'YXZ');q.setFromEuler(e);
    tmp.position.set(s.x,s.y+s._jump,s.z);tmp.quaternion.copy(q);tmp.scale.setScalar(s.size);tmp.updateMatrix();
    batch.shirtMesh.setMatrixAt(slot,tmp.matrix);
    batch.baseMesh.setMatrixAt(slot,tmp.matrix);
   });
   batch.shirtMesh.instanceMatrix.needsUpdate=true;
   batch.baseMesh.instanceMatrix.needsUpdate=true;
  }

  let stickIdx=0;
  for(const sIdx of this.stickIndices){
   const s=this.seats[sIdx];
   const sway=Math.sin(t*(mood.name==='cheer'||mood.name==='supercheer'?14:3.5)+s.ph)*0.42;
   e.set(s._lean,s.yaw,0,'YXZ');q.setFromEuler(e);
   off.set(0.22*s.size,0.68*s.size+s._jump,0.1*s.size).applyQuaternion(q);
   tmp.position.set(s.x+off.x,s.y+off.y,s.z+off.z);
   e.set(0.15,s.yaw,sway,'YXZ');tmp.rotation.copy(e);tmp.scale.setScalar(s.size);tmp.updateMatrix();
   this.crowdSticks.setMatrixAt(stickIdx++,tmp.matrix);
  }
  this.crowdSticks.instanceMatrix.needsUpdate=true;
 }

 buildGoal(){
  const goal=new Group();this.goal=goal;
  const W=GOAL.W,H=GOAL.H,D=GOAL.DEPTH,r=0.055;
  const white=new MeshStandardMaterial({color:0xffffff,roughness:0.22,metalness:0.35});
  const stripe=new MeshStandardMaterial({color:0xea2e61,roughness:0.32});
  const post=new CylinderGeometry(r,r,H,16);
  const band=new CylinderGeometry(r*1.05,r*1.05,0.18,16);
  for(const x of [-W/2-r,W/2+r]){
   const p=new Mesh(post,white);p.position.set(x,H/2,0);p.castShadow=true;goal.add(p);
   for(let k=0;k<4;k++){const b=new Mesh(band,stripe);b.position.set(x,0.25+k*0.5,0);goal.add(b);}
  }
  const bar=new Mesh(new CylinderGeometry(r,r,W+r*4,16),white);bar.rotation.z=Math.PI/2;bar.position.set(0,H+r,0);bar.castShadow=true;goal.add(bar);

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

  /* Enam zona target gawang + bingkai petir FLASH bersinar */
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
  this.striker=new RigActor(0.70);
  this.keeper=new RigActor(0.76);
  this.scene.add(this.striker.root,this.keeper.root);
  const shadowMat=new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.32,depthWrite:false});
  this.playerShadows=[this.striker,this.keeper].map(actor=>{
   const m=new Mesh(new PlaneGeometry(0.9,0.6),shadowMat);
   m.rotation.x=-Math.PI/2;this.scene.add(m);
   return {actor,mesh:m};
  });
  this.gloveMid=new Vector3();
 }

 buildBall(){
  this.ball=new Mesh(new SphereGeometry(BALL_R,32,20),new MeshStandardMaterial({map:this.tex.ball,roughness:0.28,metalness:0.12}));
  this.ball.castShadow=true;
  this.scene.add(this.ball);
  this.shadow=new Mesh(new PlaneGeometry(0.48,0.48),new MeshBasicMaterial({map:this.tex.dot,color:0x000000,transparent:true,opacity:0.38,depthWrite:false}));
  this.shadow.rotation.x=-Math.PI/2;this.scene.add(this.shadow);

  /* Jejak cahaya komet */
  this.trailN=30;
  this.trailPos=new Float32Array(this.trailN*3);
  this.trailCol=new Float32Array(this.trailN*3);
  const tg=new BufferGeometry();
  tg.setAttribute('position',new BufferAttribute(this.trailPos,3).setUsage(DynamicDrawUsage));
  tg.setAttribute('color',new BufferAttribute(this.trailCol,3).setUsage(DynamicDrawUsage));
  this.trail=new Points(tg,new PointsMaterial({size:0.32,map:this.tex.dot,vertexColors:true,transparent:true,opacity:0.95,depthWrite:false,blending:AdditiveBlending,toneMapped:false,fog:false}));
  this.trail.visible=false;this.trail.frustumCulled=false;
  this.scene.add(this.trail);

  /* Penanda bidik & lintasan lengkung (mode manual) */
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
  this.path=new Points(geo,new PointsMaterial({size:0.1,map:this.tex.dot,color:0xffd166,transparent:true,opacity:0.85,depthWrite:false}));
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

  /* Cincin gelombang kejut saat tendangan, gol, tiang & penyelamatan */
  const ringGeo=new RingGeometry(0.16,0.28,32);
  for(let i=0;i<4;i++){
   const mat=new MeshBasicMaterial({color:0xffd166,side:DoubleSide,transparent:true,opacity:0,depthWrite:false,blending:AdditiveBlending,toneMapped:false});
   const mesh=new Mesh(ringGeo,mat);
   mesh.visible=false;this.scene.add(mesh);
   this.shockwaves.push({mesh,mat,life:0,max:0.45,scaleTo:6});
  }
 }

 spawnShockwave(x,y,z,color='#ffd166',{flat=true,scaleTo=6,life=0.45}={}){
  const slot=this.shockwaves.find(w=>w.life<=0)||this.shockwaves[0];
  slot.life=slot.max=life;slot.scaleTo=scaleTo;
  slot.mat.color.set(color);slot.mat.opacity=0.95;
  slot.mesh.position.set(x,y,z);
  slot.mesh.rotation.set(flat?-Math.PI/2:0,0,0);
  slot.mesh.scale.setScalar(1);slot.mesh.visible=true;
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
  this.strikerStart=new Vector3(-0.85,0,GOAL.SPOT+0.92);
  this.strikerContact=new Vector3(-0.34,0,GOAL.SPOT+0.28);
  this.ks={phase:'idle',t:0};
  this.kp={phase:'idle',t:0};

  const st=this.striker;
  st.root.position.copy(this.strikerStart);
  this.runYaw=Math.atan2(this.strikerContact.x-this.strikerStart.x,this.strikerContact.z-this.strikerStart.z);
  /* 3.4: saat menunggu tap, Bipy menoleh 3/4 ke pemain (wajah terlihat), lalu berbalik ke bola. */
  st.root.rotation.set(0,IDLE_YAW,0);
  st.pivot.position.set(0,0,0);st.pivot.rotation.set(0,0,0);
  st.play('Idle',{fade:0.18,loop:true,speed:1});

  const kp=this.keeper;
  kp.root.position.set(0,0,0.3);kp.root.rotation.set(0,0,0);kp.pivot.position.set(0,0,0);kp.pivot.rotation.set(0,0,0);
  kp.play('Idle',{fade:0.18,loop:true,speed:1});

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
  this.ks={phase:'turn',t:0,fromYaw:this.striker.root.rotation.y};
  this.kp={phase:'ready',t:0};
  this.striker.play('Run',{fade:0.08,loop:true,speed:1.75});
  this.keeper.play('Idle',{fade:0.1,loop:true,speed:1.45});
  this.mood('tense');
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
  const b=this.striker,ks=this.ks,s=this.shot;
  ks.t+=dt;
  const RUN=0.38;
  if(ks.phase==='idle'){
   b.play('Idle',{fade:0.2,loop:true,speed:1});
  }else if(ks.phase==='turn'){
   const yaw=this.runYaw??Math.PI;
   b.root.rotation.y=lerp(ks.fromYaw,yaw,ease(clamp01(ks.t/TURN)));
   if(ks.t>=TURN){ks.phase='run';ks.t=0;b.root.rotation.y=yaw;}
  }else if(ks.phase==='run'){
   const p=clamp01(ks.t/RUN),e=p*p*(3-2*p);
   b.root.position.lerpVectors(this.strikerStart,this.strikerContact,e);
   if(p>=1){
    ks.phase='wind';ks.t=0;
    b.play('Kick',{fade:0.07,loop:false,speed:1.65,reset:true});
   }
  }else if(ks.phase==='wind'){
   b.root.rotation.y=lerp(b.root.rotation.y,Math.PI+0.14,Math.min(1,dt*16));
   if(ks.t>=0.13&&s?.target){ks.phase='strike';ks.t=0;}
  }else if(ks.phase==='strike'){
   if(ks.t>=0.07&&s&&!s.launched){
    s.launched=true;
    this.trail.visible=!this.reduced;
    this.spawnShockwave(0,0.03,GOAL.SPOT,s.result?.flash?'#ffd166':'#ff4f8b',{flat:true,scaleTo:4.8,life:0.38});
    this.burst(0,0.08,GOAL.SPOT,36,['#ffd166','#ffffff','#ff4f8b'],{speed:2.8,gravity:4.8,size:0.09,life:0.55,up:1.2,spread:0.8});
    this.onEvent('contact',{power:s.result?.power??0.75});
    ks.phase='follow';ks.t=0;
   }
  }else if(ks.phase==='follow'){
   const p=clamp01(ks.t/0.42);
   b.root.position.z=lerp(this.strikerContact.z,this.strikerContact.z-0.22,p);
  }else if(ks.phase==='celebrate'){
   const turn=clamp01(ks.t/0.42);
   b.root.rotation.y=lerp(ks.fromYaw,ks.spin?-Math.PI*2+0.18:0.18,ease(turn));
  }
  b.update(dt);
 }

 animateKeeper(dt){
  const b=this.keeper,kp=this.kp,t=this.time,s=this.shot;
  kp.t+=dt;
  if(kp.phase==='idle'||kp.phase==='ready'||kp.phase==='wait'){
   const ready=kp.phase!=='idle';
   const sway=this.reduced?0:Math.sin(t*(ready?4.2:2.4))*(ready?0.16:0.28);
   b.root.position.x=lerp(b.root.position.x,sway,Math.min(1,dt*6));
   if(kp.phase==='wait'&&s?.launched&&s.p>=0.08){
    kp.phase='dive';kp.t=0;kp.fromX=b.root.position.x;
    if(kp.side<0)b.play('DiveLeft',{fade:0.05,loop:false,speed:1.45,reset:true});
    else if(kp.side>0)b.play('DiveRight',{fade:0.05,loop:false,speed:1.45,reset:true});
    else b.play('Catch',{fade:0.05,loop:false,speed:1.35,reset:true});
   }
  }else if(kp.phase==='dive'||kp.phase==='down'){
   const p=ease(clamp01(kp.t/0.38));
   const {side,high}=kp;
   if(side!==0){
    b.root.position.x=lerp(kp.fromX,side*(high?0.52:0.42),p);
    b.pivot.position.y=high?Math.sin(p*Math.PI*0.8)*0.45:Math.sin(p*Math.PI)*0.16;
   }else if(high){
    b.root.position.x=lerp(kp.fromX,0,p);
    b.pivot.position.y=Math.sin(p*Math.PI*0.85)*0.42;
   }else{
    b.root.position.x=lerp(kp.fromX,0,p);
    b.pivot.position.y=0;
   }
   if(kp.t>=0.38&&kp.phase==='dive')kp.phase='down';
  }
  b.update(dt);
 }

 resize(){
  const width=this.canvas.clientWidth||window.innerWidth,height=this.canvas.clientHeight||window.innerHeight;
  this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,width<700?1.75:2));
  this.renderer.setSize(width,height,false);
  if(this.composer){
   this.composer.setSize(width,height);
   this.bloomPass?.resolution?.set(width,height);
  }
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
  const v=this.view,t=this.time,s=this.shot;
  const push=s&&s.launched?Math.min(1,s.p*1.25):0;
  const sh=this.shake>0&&!this.reduced?this.shake:0;this.shake=Math.max(0,this.shake-dt*1.9);
  const drift=this.reduced?0:Math.sin(t*0.32)*0.08;
  let tx=v.x+drift+push*0.38,ty=v.y+push*0.12,tz=v.z-push*0.48;
  let lx=v.lookX,ly=v.look,lz=0;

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
    this.trailCol[i*3]=1.1*fade;
    this.trailCol[i*3+1]=(0.55+0.5*fade)*fade;
    this.trailCol[i*3+2]=0.2*fade;
   }else{
    this.trailCol[i*3]=1.0*fade;
    this.trailCol[i*3+1]=0.35*fade;
    this.trailCol[i*3+2]=0.78*fade;
   }
  }
  this.trail.geometry.attributes.position.needsUpdate=true;
  this.trail.geometry.attributes.color.needsUpdate=true;
 }

 frame(rawDt){
  let dt=rawDt;
  if(this.slowMo>0&&!this.reduced){
   this.slowMo=Math.max(0,this.slowMo-rawDt);
   dt=rawDt*0.24;
  }
  this.time+=dt;
  const t=this.time;
  this.placeCamera(rawDt);
  this.tex.led.offset.x=(this.tex.led.offset.x+rawDt*0.055)%1;

  for(let i=0;i<6;i++){
   const lit=i===this.flashZone;
   const m=this.zones[i].material;
   const target=lit?0.88+Math.sin(t*22)*0.12:0;
   m.opacity+=(target-m.opacity)*Math.min(1,rawDt*18);
  }
  if(this.reticle.visible&&!this.reduced)this.reticle.rotation.z=t*1.6;

  this.animateStriker(dt);
  this.animateKeeper(dt);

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
     if(s.result?.outcome==='save'&&p>0.52){this.keeperGloves();target.lerp(this.gloveMid,Math.min(1,dt*10));}
     this.ball.position.set(from.x+(target.x-from.x)*p+curve,from.y+(target.y-from.y)*p+lift*(1-p*0.58),from.z+(target.z-from.z)*p);
     this.ball.rotation.x-=dt*20;this.ball.rotation.y+=dt*7;
     this.updateTrail(Boolean(s.result?.flash));
    }
    if(p>=1&&!s.landed&&s.result){s.landed=true;this.onArrive(s);}
   }
   if(s.landed){
    s.after=s.landedAt?(performance.now()-s.landedAt)/1000:s.after+rawDt;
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
  for(const {actor,mesh} of this.playerShadows){
   mesh.position.set(actor.root.position.x,0.005,actor.root.position.z);
   const lift=Math.max(0.5,1-actor.pivot.position.y*0.58);mesh.scale.set(lift,lift,1);
  }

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

  for(const beam of this.beams){
   const sweep=this.reduced?0:Math.sin(t*(hype?3.8:0.7)+beam.ph)*(hype?0.24:0.06);
   beam.mesh.rotation.z=beam.baseRotZ+sweep;
   beam.mat.opacity=hype?0.24+Math.max(0,Math.sin(t*12+beam.ph))*0.12:0.14;
  }

  const rate=this.reduced?0:(this.crowdMood.name==='supercheer'?85:this.crowdMood.name==='cheer'?60:this.crowdMood.name==='wave'?24:3.5);
  for(let i=0;i<this.flashLife.length;i++){
   if(this.flashLife[i]>0)this.flashLife[i]=Math.max(0,this.flashLife[i]-rawDt*8.5);
   else if(Math.random()<rate*rawDt/this.flashLife.length)this.flashLife[i]=1;
   const v=this.flashLife[i];this.flashCol[i*3]=v;this.flashCol[i*3+1]=v;this.flashCol[i*3+2]=v*0.95;
  }
  this.cameraFlashes.geometry.attributes.color.needsUpdate=true;

  const pulse=hype&&!this.reduced?Math.max(0,Math.sin(t*11)):0;
  this.rims[0].intensity=11+pulse*22;this.rims[1].intensity=11+pulse*22;this.rims[2].intensity=7+pulse*16;

  for(const w of this.shockwaves){
   if(w.life<=0)continue;
   w.life=Math.max(0,w.life-rawDt);
   const prog=1-w.life/w.max;
   w.mesh.scale.setScalar(1+prog*w.scaleTo);
   w.mat.opacity=(1-prog)*(1-prog)*0.92;
   if(w.life<=0)w.mesh.visible=false;
  }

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

  if(this.composer)this.composer.render();
  else this.renderer.render(this.scene,this.camera);
 }

 keeperGloves(){
  const g=this.keeper.gloveAnchors;
  if(g.length===2){
   g[0].getWorldPosition(this.gloveMid);
   g[1].getWorldPosition(this.v2);
   this.gloveMid.add(this.v2).multiplyScalar(0.5);
   this.gloveMid.z+=0.08;
  }else if(this.keeper.bones.Head){
   this.keeper.bones.Head.getWorldPosition(this.gloveMid);
  }
  return this.gloveMid;
 }

 onArrive(s){
  const r=s.result;
  const ks=this.ks;
  s.landedAt=performance.now();
  if(r.outcome==='goal'){
   s.rebound.set((Math.random()-0.5)*0.6,-0.4,-3.4);
   this.netBulge=1.15;this.bulgeAt={x:this.ball.position.x,y:this.ball.position.y};
   this.shake=r.flash?1.1:0.55;
   if(r.flash)this.slowMo=0.18;
   const colors=r.flash?['#ffd166','#ff4f8b','#ffffff','#f97316']:['#ea2e61','#2f6bff','#ffffff','#ffd166'];
   this.burst(this.ball.position.x,this.ball.position.y,0.3,r.flash?110:85,colors,{speed:r.flash?6.5:4.8});
   this.spawnShockwave(this.ball.position.x,this.ball.position.y,0.06,r.flash?'#ffd166':'#ff4f8b',{flat:false,scaleTo:r.flash?9.5:6.5,life:0.52});
   if(r.flash){
    this.burst(0,2.45,0.2,95,['#ffd166','#fff5cc','#f97316'],{speed:7.2,gravity:2.4,size:0.17,life:2.3});
    for(const x of [-2.4,2.4])this.burst(x,0.2,-0.3,75,['#ffd166','#f97316','#ffffff'],{speed:2.2,gravity:3,size:0.14,life:1.6,up:7.5,spread:0.25});
    this.setBoard('FLASH GOAL!!','+2.000 POIN · PELUANG HADIAH UTAMA NAIK!','#ffd166','⚡ SUPER SHOT ⚡');
   }else{
    this.setBoard('GOOOOOL!!','+1.000 POIN · TENDANGAN MAUT BIPY!','#ff4f8b','BPEDIA × BSI FLASH');
   }
   this.mood(r.flash?'supercheer':'cheer',3.8,'clap');
   Object.assign(ks,{phase:'celebrate',t:0,fromYaw:this.striker.root.rotation.y,spin:r.flash});
   this.striker.play('Celebrate',{fade:0.12,loop:true,speed:r.flash?1.25:1.05});
  }else{
   if(r.outcome==='save'){
    s.held=true;
    this.keeper.play('Catch',{fade:0.08,loop:false,speed:1.25,reset:true});
    this.spawnShockwave(this.ball.position.x,this.ball.position.y,0.35,'#d9ff4a',{flat:false,scaleTo:5,life:0.4});
    this.burst(this.ball.position.x,this.ball.position.y,this.ball.position.z,55,['#d9ff4a','#ffffff','#5fb4ff'],{speed:2.4,size:0.1,life:0.9});
    this.setBoard('DITANGKAP KIPER!','+100 POIN · PENYELAMATAN GEMILANG!','#5fb4ff','BSI FLASH KEEPER');
   }else if(r.outcome==='post'){
    s.rebound.set(-Math.sign(this.ball.position.x||1)*1.3,1.65,3.2);this.shake=0.35;
    this.spawnShockwave(this.ball.position.x,this.ball.position.y,0.08,'#f97316',{flat:false,scaleTo:4.5,life:0.36});
    this.burst(this.ball.position.x,this.ball.position.y,0.08,45,['#ffd166','#f97316','#ffffff'],{speed:3.2,size:0.08,life:0.7});
    this.setBoard('KENA TIANG!','+200 POIN · NYARIS MASUK!','#f97316','TIPIS SEKALI');
   }else{
    s.rebound.set(Math.sign(this.ball.position.x||1)*1.2,0.4,-4.5);
    this.setBoard('MELENCENG!','AYO SEMANGAT DI TENDANGAN BERIKUTNYA!','#93c5fd','TETAP SEMANGAT');
   }
   this.mood('ooh',1.9,r.outcome==='save'?'clap':'idle');
   Object.assign(ks,{phase:'sad',t:0});
   this.striker.play('Sad',{fade:0.14,loop:false,speed:1.05,reset:true});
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
 dispose(){
  this.composer?.dispose();
  this.envRT?.dispose();
  this.renderer.setAnimationLoop(null);
  this.renderer.dispose();
 }
}
