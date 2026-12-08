/* Tekstur kanvas BIPY FLASH GOAL!: dibuat sekali saat arena dimuat. */
import {CanvasTexture,SRGBColorSpace,RepeatWrapping} from './vendor/three.min.js';

/* Gawang 3 × 2 m. Titik tendang digambar 4,6 m (lebih dekat dari titik
   penalti 6 m) supaya gawang cukup besar di layar HP; hasil tetap dari server. */
export const GOAL={W:3,H:2,SPOT:4.6,DEPTH:0.9};

export function canvasTexture(width,height,draw){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 draw(canvas.getContext('2d'),width,height);
 const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.anisotropy=4;
 return texture;
}

/* Lapangan futsal: lantai biru, garis putih, area penalti seperempat lingkaran 6 m. */
export function courtTexture(){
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

export function netTexture(){
 const texture=canvasTexture(128,128,(g,w,h)=>{
  g.clearRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3;
  for(let i=0;i<=w;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}
 });
 texture.wrapS=texture.wrapT=RepeatWrapping;
 return texture;
}

export function ballTexture(){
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
export function ledTexture(){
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

export function zoneTexture(){
 return canvasTexture(256,256,(g,w,h)=>{
  const r=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*0.7);
  r.addColorStop(0,'rgba(255,240,200,1)');r.addColorStop(0.35,'rgba(255,120,60,.85)');r.addColorStop(0.75,'rgba(230,43,94,.55)');r.addColorStop(1,'rgba(230,43,94,.15)');
  g.fillStyle=r;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.95)';g.beginPath();
  g.moveTo(140,30);g.lineTo(88,136);g.lineTo(128,136);g.lineTo(104,226);g.lineTo(176,108);g.lineTo(134,108);g.lineTo(164,30);g.closePath();g.fill();
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);
 });
}

export const dotTexture=()=>canvasTexture(64,64,(g,w)=>{const r=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.4,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w);});
export const confettiTexture=()=>canvasTexture(32,32,(g,w)=>{g.fillStyle='#fff';g.fillRect(4,10,w-8,w-20);});


/* Bendera penonton: pink Bpedia dan biru BSI FLASH. */
export function flagTexture(text,bg,fg){
 return canvasTexture(256,160,(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,h*0.72,w,h*0.12);
  g.fillStyle=fg;g.font='italic 800 44px Poppins, sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,w/2,h*0.42);
 });
}
