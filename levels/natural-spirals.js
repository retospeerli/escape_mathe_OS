import * as T from '../vendor/three.module.min.js';
import {V,decor,mesh} from './hologram-visuals.js';

// Manuell an erkennbaren Schuppen im bereitgestellten Foto orientierte Stützpunkte.
// Bildkoordinaten im unveränderten 1024 × 572 Pixel grossen Original.
// Die Reihen sind interpretierende Nachzeichnungen, keine gemessenen idealen Spiralen.
export const PHOTO_SIZE=Object.freeze([1024,572]);
export const PHOTO_CROP=Object.freeze([248,24,528,504]);
export const PHOTO_RECT=Object.freeze({x:100,y:206,w:795,h:759});
export const REFERENCE_RECT=Object.freeze({x:56,y:206,w:1140,h:1140*736/1317});
export const PHOTO_FAMILIES=Object.freeze({
 8:Object.freeze([
  [[498,216],[526,196],[568,153],[646,140]],
  [[559,239],[605,230],[655,250],[685,308],[678,396]],
  [[587,300],[610,334],[628,402],[636,464]],
  [[561,349],[572,385],[545,411],[533,455],[458,474]],
  [[533,358],[507,388],[449,392],[390,389],[310,347]],
  [[455,350],[400,337],[342,301],[311,250]],
  [[429,292],[414,238],[397,185],[452,102]],
  [[452,231],[450,184],[475,151],[523,112],[593,113]]
 ]),
 13:Object.freeze([
  [[498,216],[480,195],[450,184],[397,185],[337,196]],
  [[529,228],[526,196],[523,163],[523,112],[452,102]],
  [[559,239],[570,204],[568,153],[550,94]],
  [[587,300],[614,264],[646,212],[646,140]],
  [[574,327],[610,334],[636,300],[655,250],[675,190]],
  [[561,349],[597,372],[640,350],[685,308],[713,246]],
  [[533,358],[572,385],[628,402],[678,396]],
  [[506,367],[507,388],[545,411],[592,427],[636,464]],
  [[482,350],[482,390],[492,425],[533,455],[574,492]],
  [[455,350],[449,392],[449,433],[458,474]],
  [[429,292],[387,304],[355,337],[328,390]],
  [[437,263],[409,272],[361,256],[310,293]],
  [[452,231],[414,238],[377,215],[311,250]]
 ])
});
export const NATURAL_ASSETS=Object.freeze({
 photo:new URL('../assets/holograms/pine-cone-photo.webp',import.meta.url).href,
 8:new URL('../assets/holograms/pine-cone-8.webp',import.meta.url).href,
 13:new URL('../assets/holograms/pine-cone-13.webp',import.meta.url).href,
 fibonacci:new URL('../assets/holograms/fibonacci-reference.webp',import.meta.url).href,
 schema:new URL('../assets/holograms/pine-cone-schema.webp',import.meta.url).href,
 cone:new URL('../assets/holograms/pine-cone.glb',import.meta.url).href,
 ammonite:new URL('../assets/holograms/ammonite.glb',import.meta.url).href
});
export const NATURAL_DURATION=30;
export function naturalFrame(time){
 // Ein Blick auf das unbezeichnete Foto, danach die beiden Schuppenrichtungen
 // separat (kein Linienknäuel); zuletzt der fossil erhaltene Ammonit.
 const t=Math.max(0,Math.min(NATURAL_DURATION,time));
 if(t<10)return {kind:'cone',family:8,count:Math.max(0,Math.min(8,(t-1.2)/7.2*8)),time:t};
 if(t<23)return {kind:'cone',family:13,count:Math.max(0,Math.min(13,(t-10.7)/10.4*13)),time:t};
 return {kind:'ammonite',family:0,count:0,time:t};
}
export function photoPoint([x,y]){
 const [sx,sy,sw,sh]=PHOTO_CROP,r=PHOTO_RECT;
 return [r.x+(x-sx)*r.w/sw,r.y+(y-sy)*r.h/sh];
}
// Kurven durch (nicht nur in der Nähe von) den Stützpunkten. Catmull-Rom
// interpoliert die händische Spur statt einer idealen Logarithmusfunktion.
export function sampledPhotoPath(points){
 const path=new T.CatmullRomCurve3(points.map(p=>{const [x,y]=photoPoint(p);return V(x,y,0);}),false,'centripetal');
 return path.getPoints((points.length-1)*20).map(p=>[p.x,p.y]);
}
// Four user-provided pictures, each shown in its original aspect ratio;
// no generated lines over the photos, no cropped numbers or captions.
export function makePhotoPlane(board,onLoad){
 const geometry=new T.PlaneGeometry(1,1),entries={},rect=REFERENCE_RECT;
 const pose=r=>{const a=board.pos(r.x,r.y,.029),b=board.pos(r.x+r.w,r.y+r.h,.029);return {position:a.clone().add(b).multiplyScalar(.5),width:b.x-a.x,height:a.y-b.y};};
 const fib=pose({x:85,y:208,w:1030,h:1030*310/500}),single=pose(rect),diagram=pose({x:270,y:205,w:645,h:645}),pair=[0,1].map(i=>pose({x:56+i*990,y:235,w:960,h:960*736/1317}));
 for(const key of ['photo','8','13','schema','fibonacci']){
  const material=new T.MeshBasicMaterial({color:0xffffff,depthWrite:false,toneMapped:false,fog:false});
  const plane=decor(mesh(geometry,material));plane.renderOrder=10;plane.visible=false;board.root.add(plane);
  entries[key]={plane,material,status:typeof Image==='undefined'?'error':'loading',texture:null};
 }
 const result={entries,plane:entries.photo.plane,status:typeof Image==='undefined'?'error':'loading',disposed:false,
  show(value,frame){
   const keys=!value?[]:frame?.kind==='ammonite'?['fibonacci']:frame?.display==='schema'?['schema']:frame?.family==='both'?['8','13']:frame?.family&&frame.count>0?[String(frame.family)]:['photo'];
   for(const [key,entry] of Object.entries(entries)){
    const i=keys.indexOf(key),both=keys.length===2;
    // Side by side for comparison; never superimpose two independent photos.
    const p=both?pair[i]:key==='schema'?diagram:key==='fibonacci'?fib:single;
    entry.plane.visible=i>=0&&(entry.status==='ready'||this.status==='ready'&&typeof Image==='undefined');
    if(i<0)continue;
    entry.plane.position.copy(p.position);entry.plane.scale.set(p.width,p.height,1);
   }
   // Compatibility with the previous single-plane API.
   this.plane=entries[keys[0]||'photo'].plane;
  },
  dispose(){this.disposed=true;for(const {plane,material,texture} of Object.values(entries)){plane.removeFromParent();material.dispose();texture?.dispose();}geometry.dispose();}
 };
 if(typeof Image!=='undefined')for(const [key,entry] of Object.entries(entries)){
  const settled=()=>{result.status=Object.values(entries).some(e=>e.status==='loading')?'loading':Object.values(entries).every(e=>e.status==='ready')?'ready':'error';onLoad?.();};
  new T.TextureLoader().load(NATURAL_ASSETS[key],tex=>{
   if(result.disposed){tex.dispose();return;}tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
   entry.material.map=tex;entry.material.needsUpdate=true;entry.texture=tex;entry.status='ready';settled();
  },undefined,()=>{if(!result.disposed){entry.status='error';settled();}});
 }
 return result;
}
