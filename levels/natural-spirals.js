import * as T from '../vendor/three.module.min.js';
import {V,decor,mesh} from './hologram-visuals.js';

// Manuell an erkennbaren Schuppen im bereitgestellten Foto orientierte Stützpunkte.
// Bildkoordinaten im unveränderten 1024 × 572 Pixel grossen Original.
// Die Reihen sind interpretierende Nachzeichnungen, keine gemessenen idealen Spiralen.
export const PHOTO_SIZE=Object.freeze([1024,572]);
export const PHOTO_CROP=Object.freeze([248,24,528,504]);
export const PHOTO_RECT=Object.freeze({x:100,y:206,w:795,h:759});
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
export function makePhotoPlane(board,onLoad){
 const r=PHOTO_RECT,[sx,sy,sw,sh]=PHOTO_CROP,[w,h]=PHOTO_SIZE;
 const p1=board.pos(r.x,r.y,.029),p2=board.pos(r.x+r.w,r.y+r.h,.029);
 const material=new T.MeshBasicMaterial({color:0xe1e5e8,depthWrite:false,toneMapped:false});
 const plane=decor(mesh(new T.PlaneGeometry(p2.x-p1.x,p1.y-p2.y),material));
 plane.position.copy(p1.clone().add(p2).multiplyScalar(.5));plane.renderOrder=10;plane.visible=false;board.root.add(plane);
 const result={plane,status:typeof Image==='undefined'?'error':'loading',texture:null,disposed:false,
  show(value){plane.visible=!!value&&this.status==='ready';},
  dispose(){this.disposed=true;plane.removeFromParent();plane.geometry.dispose();material.dispose();this.texture?.dispose();}
 };
 // The photograph retains its colours on a separate opaque plane; the
 // existing luminous canvas projects only annotation lines and typography.
 if(typeof Image!=='undefined'){
  new T.TextureLoader().load(NATURAL_ASSETS.photo,tex=>{
   if(result.disposed){tex.dispose();return;}
   tex.colorSpace=T.SRGBColorSpace;tex.offset.set(sx/w,1-(sy+sh)/h);tex.repeat.set(sw/w,sh/h);
   tex.anisotropy=8;material.map=tex;material.needsUpdate=true;result.texture=tex;result.status='ready';onLoad?.();
  },undefined,()=>{if(!result.disposed){result.status='error';onLoad?.();}});
 }
 return result;
}
