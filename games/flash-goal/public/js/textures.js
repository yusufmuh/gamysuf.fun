/* Tekstur kanvas BIPY FLASH GOAL! 3.0: dibuat sekali saat arena dimuat (pola Three.js Skills). */
import {CanvasTexture,SRGBColorSpace,RepeatWrapping} from './vendor/three.min.js?v=3.1.1';

/* Gawang futsal 3 × 2 m. Titik tendang digambar 4,6 m agar proporsi layar HP & TV booth ideal. */
export const GOAL={W:3,H:2,SPOT:4.6,DEPTH:0.95};

export function canvasTexture(width,height,draw){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 draw(canvas.getContext('2d'),width,height);
 const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
 return texture;
}

/* Lapangan futsal championship: lantai biru elektrik mengilap, tepi kayu parket hangat,
   garis penalti tajam, dan markah halus Bpedia × BSI FLASH 2027. */
export function courtTexture(){
 const px=64;
 return canvasTexture(20*px,22*px,(g,w,h)=>{
  /* Tepi kayu parket stadion indoor */
  const wood=g.createLinearGradient(0,0,0,h);
  wood.addColorStop(0,'#6e3b1e');wood.addColorStop(0.5,'#8a4e26');wood.addColorStop(1,'#522a14');
  g.fillStyle=wood;g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=22){
   g.fillStyle=y%44===0?'rgba(255,210,160,0.06)':'rgba(0,0,0,0.08)';
   g.fillRect(0,y,w,20);
  }

  /* Lapangan biru elektrik di tengah */
  const X=x=>(x+10)*px,Z=z=>(z+2)*px;
  const cx=X(-7.8),cw=15.6*px,cz=Z(-0.6),ch=21.2*px;
  const grad=g.createLinearGradient(0,cz,0,cz+ch);
  grad.addColorStop(0,'#133f99');grad.addColorStop(0.45,'#1949ad');grad.addColorStop(1,'#0d2a6b');
  g.fillStyle=grad;g.fillRect(cx,cz,cw,ch);

  /* Garis jalur futsal & kilau lampu stadion */
  for(let i=0;i<cw;i+=px*1.3){
   g.fillStyle=(Math.round(i/(px*1.3))%2)?'rgba(255,255,255,0.032)':'rgba(0,0,0,0.045)';
   g.fillRect(cx+i,cz,px*1.3,ch);
  }
  const sheen=g.createRadialGradient(X(0),Z(3.2),px*0.5,X(0),Z(3.2),px*8.5);
  sheen.addColorStop(0,'rgba(120,190,255,0.22)');
  sheen.addColorStop(0.55,'rgba(234,46,97,0.08)');
  sheen.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=sheen;g.fillRect(cx,cz,cw,ch);

  /* Garis batas lapangan */
  g.strokeStyle='rgba(255,255,255,0.92)';g.lineWidth=0.09*px;
  g.strokeRect(cx+px*0.2,Z(0),cw-px*0.4,ch-px*0.8);

  /* Area penalti seperempat lingkaran dengan aksen oranye-pink BSI × Bpedia */
  const R=(GOAL.SPOT+1.05)*px;
  const areaGrad=g.createLinearGradient(X(-4),Z(0),X(4),Z(5.5));
  areaGrad.addColorStop(0,'rgba(249,115,22,0.22)');
  areaGrad.addColorStop(0.5,'rgba(234,46,97,0.2)');
  areaGrad.addColorStop(1,'rgba(47,107,255,0.22)');
  g.fillStyle=areaGrad;
  g.beginPath();g.moveTo(X(-1.58),Z(0));g.arc(X(-1.58),Z(0),R,Math.PI/2,Math.PI,false);g.lineTo(X(-1.58),Z(0));g.fill();
  g.beginPath();g.moveTo(X(1.58),Z(0));g.arc(X(1.58),Z(0),R,0,Math.PI/2,false);g.lineTo(X(1.58),Z(0));g.fill();
  g.fillRect(X(-1.58),Z(0),3.16*px,R);

  /* Garis area penalti */
  g.strokeStyle='rgba(255,255,255,0.94)';g.lineWidth=0.085*px;
  g.beginPath();g.moveTo(cx+px*0.2,Z(0));g.lineTo(cx+cw-px*0.2,Z(0));g.stroke();
  g.beginPath();g.arc(X(-1.58),Z(0),R,Math.PI/2,Math.PI,false);g.stroke();
  g.beginPath();g.arc(X(1.58),Z(0),R,0,Math.PI/2,false);g.stroke();
  g.beginPath();g.moveTo(X(-1.58),Z(0)+R);g.lineTo(X(1.58),Z(0)+R);g.stroke();

  /* Watermark halus lapangan: BPEDIA × BSI FLASH */
  g.save();
  g.fillStyle='rgba(255,255,255,0.11)';
  g.font=`italic 800 ${Math.round(px*0.7)}px Poppins, sans-serif`;
  g.textAlign='center';g.textBaseline='middle';
  g.fillText('BPEDIA × BSI FLASH 2027',X(0),Z(2.55));
  g.restore();

  /* Titik penalti bercincin */
  g.strokeStyle='rgba(255,209,102,0.85)';g.lineWidth=4;
  g.beginPath();g.arc(X(0),Z(GOAL.SPOT),0.26*px,0,Math.PI*2);g.stroke();
  g.fillStyle='#ffffff';
  for(const z of [GOAL.SPOT,GOAL.SPOT+4]){g.beginPath();g.arc(X(0),Z(z),0.13*px,0,Math.PI*2);g.fill();}
  g.strokeStyle='rgba(255,255,255,0.8)';g.lineWidth=0.08*px;
  g.beginPath();g.arc(X(0),Z(20),3*px,Math.PI,Math.PI*2);g.stroke();
 });
}

export function netTexture(){
 const texture=canvasTexture(128,128,(g,w,h)=>{
  g.clearRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,0.88)';g.lineWidth=3.5;
  for(let i=0;i<=w;i+=16){
   g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();
   g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();
  }
 });
 texture.wrapS=texture.wrapT=RepeatWrapping;
 return texture;
}

/* Bola futsal resmi Bpedia × BSI: panel putih mutiara, pentagon pink Bpedia & navy, aksen emas. */
export function ballTexture(){
 return canvasTexture(512,256,(g,w,h)=>{
  g.fillStyle='#fdf8fc';g.fillRect(0,0,w,h);
  const spots=[[64,64],[192,40],[320,70],[448,48],[0,170],[128,196],[256,170],[384,200],[512,170]];
  g.strokeStyle='rgba(255,209,102,0.55)';g.lineWidth=4;
  for(let i=0;i<spots.length-1;i++){g.beginPath();g.moveTo(...spots[i]);g.lineTo(...spots[i+1]);g.stroke();}
  for(const [idx,[x,y]] of spots.entries()){
   g.fillStyle=idx%2===0?'#ea2e61':'#172357';
   g.beginPath();
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5-Math.PI/2;g.lineTo(x+Math.cos(a)*31,y+Math.sin(a)*31);}
   g.closePath();g.fill();
   g.strokeStyle='#ffd166';g.lineWidth=2.5;g.stroke();
  }
 });
}

/* Papan LED berjalan di pinggir lapangan. */
export function ledTexture(){
 const texture=canvasTexture(4096,128,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,w,0);
  grad.addColorStop(0,'#08143e');grad.addColorStop(0.35,'#190e44');grad.addColorStop(0.7,'#0e205e');grad.addColorStop(1,'#08143e');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  /* Garis atas-bawah neon */
  g.fillStyle='#ea2e61';g.fillRect(0,0,w,6);
  g.fillStyle='#f97316';g.fillRect(0,h-6,w,6);
  const items=[
   ['BIPY FLASH GOAL!','#ff4f8b'],
   ['BPEDIA × BSI FLASH 2027','#ffffff'],
   ['BELANJA MIN. Rp50.000 NON-COD = MAIN','#ffd166'],
   ['100% PASTI DAPAT HADIAH!','#5fb4ff']
  ];
  g.font='italic 800 58px Poppins, sans-serif';g.textBaseline='middle';
  const gap=(w-items.reduce((sum,[text])=>sum+g.measureText(text).width,0))/items.length;
  let x=gap/2;
  for(const [text,color] of items){
   g.fillStyle=color;g.fillText(text,x,h/2+3);x+=g.measureText(text).width+gap;
   const b=x-gap/2;
   g.fillStyle='#ffd166';
   g.beginPath();g.moveTo(b+4,24);g.lineTo(b+20,24);g.lineTo(b+10,58);g.lineTo(b+24,58);g.lineTo(b,104);g.lineTo(b+8,68);g.lineTo(b-6,68);g.closePath();g.fill();
  }
 });
 texture.wrapS=RepeatWrapping;
 return texture;
}

/* Zona FLASH petir heksagonal berkilau (serasi dengan visual poster stadion). */
export function zoneTexture(){
 return canvasTexture(256,256,(g,w,h)=>{
  const r=g.createRadialGradient(w/2,h/2,8,w/2,h/2,w*0.66);
  r.addColorStop(0,'rgba(255,250,210,1)');
  r.addColorStop(0.32,'rgba(255,190,60,0.9)');
  r.addColorStop(0.68,'rgba(234,46,97,0.58)');
  r.addColorStop(1,'rgba(234,46,97,0.08)');
  g.fillStyle=r;g.fillRect(0,0,w,h);
  /* Bingkai heksagon bercahaya */
  g.strokeStyle='rgba(255,255,255,0.95)';g.lineWidth=8;
  g.beginPath();
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3-Math.PI/6;
   const px=w/2+Math.cos(a)*86,py=h/2+Math.sin(a)*86;
   if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
  }
  g.closePath();g.stroke();
  /* Ikon petir di tengah */
  g.fillStyle='#ffffff';
  g.beginPath();
  g.moveTo(138,44);g.lineTo(94,132);g.lineTo(128,132);g.lineTo(108,212);g.lineTo(168,112);g.lineTo(134,112);g.lineTo(160,44);
  g.closePath();g.fill();
  /* Bingkai kotak luar */
  g.strokeStyle='rgba(255,209,102,0.92)';g.lineWidth=8;g.strokeRect(5,5,w-10,h-10);
 });
}

/* Layar Jumbotron 3D raksasa di atas tribun: diperbarui real-time saat gol/FLASH/save. */
export function createJumbotron(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=320;
 const g=canvas.getContext('2d');
 const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;

 function draw(headline='BIPY FLASH GOAL!',subline='BPEDIA × BSI FLASH 2027 · 3 TENDANGAN PASTI HADIAH',accent='#ffd166',badge='LIVE ARENA'){
  const grad=g.createLinearGradient(0,0,canvas.width,canvas.height);
  grad.addColorStop(0,'#09133d');grad.addColorStop(0.5,'#19114b');grad.addColorStop(1,'#0c1e58');
  g.fillStyle=grad;g.fillRect(0,0,canvas.width,canvas.height);

  /* Pola garis kecepatan diagonal */
  g.save();g.globalAlpha=0.14;g.fillStyle=accent;
  for(let x=-120;x<canvas.width+120;x+=96){
   g.beginPath();g.moveTo(x,0);g.lineTo(x+32,0);g.lineTo(x-52,canvas.height);g.lineTo(x-84,canvas.height);g.closePath();g.fill();
  }
  g.restore();

  /* Bingkai neon LED */
  g.strokeStyle=accent;g.lineWidth=10;g.strokeRect(10,10,canvas.width-20,canvas.height-20);
  g.strokeStyle='rgba(255,255,255,0.28)';g.lineWidth=2;g.strokeRect(22,22,canvas.width-44,canvas.height-44);

  /* Badge siaran atas */
  g.fillStyle='#ea2e61';
  g.fillRect(canvas.width/2-155,28,310,40);
  g.fillStyle='#ffffff';g.font='800 22px Poppins, sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(badge,canvas.width/2,49);

  /* Headline besar */
  g.fillStyle='#ffffff';
  g.shadowColor=accent;g.shadowBlur=22;
  g.font='900 84px Anton, Impact, sans-serif';
  g.fillText(headline,canvas.width/2,165);
  g.shadowBlur=0;

  /* Subline */
  g.fillStyle=accent;
  g.font='700 26px Poppins, sans-serif';
  g.fillText(subline,canvas.width/2,252);

  /* Garis scanline LED halus */
  g.fillStyle='rgba(0,0,0,0.16)';
  for(let y=0;y<canvas.height;y+=6)g.fillRect(0,y,canvas.width,2);

  texture.needsUpdate=true;
 }

 draw();
 return {texture,draw};
}

/* Kerucut cahaya lampu sorot stadion volumetrik. */
export function beamTexture(){
 return canvasTexture(128,256,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'rgba(255,255,255,0.45)');
  grad.addColorStop(0.35,'rgba(255,255,255,0.16)');
  grad.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
 });
}

export const dotTexture=()=>canvasTexture(64,64,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.4,'rgba(255,255,255,0.72)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w);});
export const confettiTexture=()=>canvasTexture(32,32,(g,w)=>{g.fillStyle='#fff';g.fillRect(4,10,w-8,w-20);});

/* Bendera suporter di tribun. */
export function flagTexture(text,bg,fg){
 return canvasTexture(256,160,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,0.22)';g.fillRect(0,h*0.72,w,h*0.14);
  g.fillStyle=fg;g.font='italic 800 42px Poppins, sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,w/2,h*0.42);
 });
}
