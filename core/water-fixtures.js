// Shared plumbing appearance and bounded WebAudio water effect. No engine changes.
import {T,V} from './stations3d.js';
const chrome=new T.MeshStandardMaterial({color:0xc5d6db,metalness:.86,roughness:.22});
const darker=new T.MeshStandardMaterial({color:0x455b62,metalness:.75,roughness:.32});
const gasket=new T.MeshStandardMaterial({color:0x253238,roughness:.62});
function turn(r1,r2,h,x,y,z,mat=chrome){
 const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,48),mat);m.position.set(x,y,z);return m;
}
function pipe(points,r,mat=chrome){return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),40,r,14,false),mat);}
// origin is the work surface directly below the outlet, dimensions in world metres.
export function curvedFaucet(parent,origin,outlet,{reach=.28,radius=.027}={}){
 const g=new T.Group();g.position.copy(origin);parent.add(g);
 const h=outlet.y-origin.y,z=-reach,bend=Math.min(.17,reach*.57),stem=h+bend*.37;
 g.add(turn(radius*2.0,radius*2.2,.027,0,.013,z,darker),
  turn(radius*1.42,radius*1.72,.062,0,.052,z),
  turn(radius,radius*1.2,stem-.095,0,(stem+.095)/2,z));
 // A smooth, high-arched gooseneck, ending at an accurately placed aerator.
 const curve=new T.CatmullRomCurve3([V(0,stem-.03,z),V(0,h+bend*.78,z+.025),V(0,h+bend, z+reach*.48),V(0,h+bend*.70,-.035),V(0,h+.048,0)]);
 // Several short, continuous curved segments give the engine tight collision bounds.
 for(let i=0;i<6;i++){const points=[];for(let j=0;j<=5;j++)points.push(curve.getPoint((i+j/5)/6));g.add(pipe(points,radius));}
 g.add(turn(radius*1.25,radius*1.30,.045,0,h+.026,0),
  turn(radius*1.11,radius*1.11,.009,0,h+.004,0,gasket));
 // Cartridge collar and a rounded lever, like a polished laboratory mixer.
 const bodyY=Math.min(.24,stem*.46);
 g.add(turn(radius*1.5,radius*1.5,.080,0,bodyY,z,darker),
  turn(radius*1.57,radius*1.57,.014,0,bodyY+.041,z),
  pipe([V(radius*.75,bodyY+.018,z),V(radius*2.0,bodyY+.038,z),V(radius*3.5,bodyY+.091,z)],radius*.38));
 const knob=new T.Mesh(new T.SphereGeometry(radius*.57,18,12),chrome);knob.position.set(radius*3.5,bodyY+.091,z);g.add(knob);
 return g;
}
// Short, naturally fluctuating broadband splash/rushing-water sound. It uses
// the already unlocked game AudioContext and ends by itself even on level exit.
export function startWaterSound(audio,duration,kind='pour'){
 const c=audio?.ctx;if(!c||c.state!=='running')return null;
 try{
  const seconds=Math.max(.08,Math.min(12,duration)),rate=c.sampleRate,n=Math.ceil(rate*seconds);
  const buffer=c.createBuffer(1,n,rate),data=buffer.getChannelData(0);
  let slow=0,fast=0,drop=0,phase=0,seed=0x73f91a;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<n;i++){
   const t=i/rate,w=random()*2-1;slow+=.024*(w-slow);fast+=.24*(w-fast);
   if(random()<.0017){drop=.25+random()*.65;phase=random()*6.283;}
   phase+=.23;drop*=.992;
   const envelope=Math.min(1,t/.045,Math.max(0,(seconds-t)/.10));
   data[i]=envelope*(.67*(fast-slow)+.13*w+.30*slow+.17*drop*Math.sin(phase))*(.82+.18*Math.sin(2*Math.PI*9*t));
  }
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
  src.buffer=buffer;filter.type='bandpass';filter.frequency.value=kind==='fill'?1450:1050;filter.Q.value=.55;gain.gain.value=.24;src.connect(filter);filter.connect(gain);gain.connect(c.destination);
  src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};src.start();
  return {stop(){try{src.stop();}catch{}}};
 }catch{return null;}
}

// High-resolution transparent ink on a cylindrical glass arc; no label plate.
export function glassPrint(caption,radius,h,maxHeight=.11){
 const c=document.createElement('canvas');c.width=768;c.height=384;const p=c.getContext('2d');
 p.clearRect(0,0,c.width,c.height);p.textAlign='center';p.textBaseline='middle';
 p.font='700 290px sans-serif';p.fillStyle='#fffdf2';p.strokeStyle='#18323d';p.lineWidth=15;
 p.strokeText(caption,384,192,705);p.fillText(caption,384,192,705);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const height=Math.min(h*.83,maxHeight),arc=1.92;
 const m=new T.Mesh(new T.CylinderGeometry(radius,radius,height,48,1,true,-arc/2,arc),
  new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.FrontSide,toneMapped:false}));
 m.position.y=h*.56;m.renderOrder=5;m.name='Glasaufdruck '+caption;m.userData.caption=caption;m.userData.noCollider=true;m.userData.ignoreRay=true;
 return m;
}
