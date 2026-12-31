// Rendering only: raw task strings and numbers remain untouched.
const pattern=/(?<![\w/])([+−-]?)(\d+)\s*\/\s*(\d+)(?![\w/])/gu;
export const frac=(n,d)=>({type:'fraction',n,d});
export const row=(...parts)=>({type:'row',parts});
export function mathParts(value){
 const s=String(value);if(/https?:\/\/|\d{1,4}\/\d{1,2}\/\d{1,4}/.test(s))return [s];
 const parts=[];let last=0;
 for(const m of s.matchAll(pattern)){
  if(m.index>last)parts.push(s.slice(last,m.index));
  if(m[1])parts.push(m[1]==='-'?'−':m[1]);
  parts.push(frac(m[2],m[3]));last=m.index+m[0].length;
 }
 if(last<s.length)parts.push(s.slice(last));return parts.length?parts:[s];
}
const fontSize=font=>Number(/([\d.]+)px/.exec(font)?.[1])||32;
const sizeFont=(font,size)=>font.replace(/[\d.]+px/,size+'px');
function measure(c,part,size,font){
 if(part?.type==='fraction'){
  const n=measure(c,part.n,size*.76,font),d=measure(c,part.d,size*.76,font),gap=size*.11;
  return {w:Math.max(n.w,d.w)+size*.27,h:n.h+d.h+gap*2+size*.055,n,d,gap};
 }
 if(part?.type==='row'){
  const children=part.parts.map(p=>measure(c,p,size,font));return {w:children.reduce((a,p)=>a+p.w,0),h:Math.max(size,...children.map(p=>p.h)),children};
 }
 c.font=sizeFont(font,size);return {w:c.measureText(String(part)).width,h:size};
}
function paint(c,part,layout,x,y,size,font,raw,stroke){
 if(part?.type==='fraction'){
  const {n,d,gap,w}=layout,bar=size*.055;
  paint(c,part.n,n,x+(w-n.w)/2,y-bar/2-gap-n.h/2,size*.76,font,raw,stroke);
  paint(c,part.d,d,x+(w-d.w)/2,y+bar/2+gap+d.h/2,size*.76,font,raw,stroke);
  c.save();c.strokeStyle=stroke?c.strokeStyle:c.fillStyle;c.lineWidth=stroke?Math.max(bar,c.lineWidth):Math.max(1,bar);
  c.beginPath();c.moveTo(x+size*.05,y);c.lineTo(x+w-size*.05,y);c.stroke();c.restore();return;
 }
 if(part?.type==='row'){
  for(let i=0;i<part.parts.length;i++){const child=layout.children[i];paint(c,part.parts[i],child,x,y,size,font,raw,stroke);x+=child.w;}return;
 }
 c.font=sizeFont(font,size);raw.call(c,String(part),x,y);
}
/** A mixed-text or nested mathematical expression centred on the mathematical axis. */
export function drawMathText(c,value,x,y,{size=fontSize(c.font),maxWidth=Infinity,maxHeight=Infinity,align=c.textAlign,raw=c.fillText,stroke=false}={}){
 const part=typeof value==='string'?row(...mathParts(value)):value;
 c.save();const font=c.font;let layout=measure(c,part,size,font);
 const factor=Math.min(1,maxWidth/Math.max(1,layout.w),maxHeight/Math.max(1,layout.h));size*=factor;layout=measure(c,part,size,font);
 const left=align==='center'?x-layout.w/2:align==='right'||align==='end'?x-layout.w:x;
 c.textAlign='left';c.textBaseline='middle';paint(c,part,layout,left,y,size,font,raw,stroke);c.restore();return layout;
}
const installed=new WeakSet();
// Existing protected puzzles call fillText on detached texture canvases. Install
// a visual adapter rather than modifying any of those puzzle modules.
export function installFractionCanvasAdapter(){
 const proto=globalThis.CanvasRenderingContext2D?.prototype;if(!proto||installed.has(proto))return;
 installed.add(proto);
 for(const method of ['fillText','strokeText']){
  const raw=proto[method];if(typeof raw!=='function')continue;
  proto[method]=function(value,x,y,maxWidth){
   const s=String(value),parts=mathParts(s);
   if(this.canvas?.isConnected||!/\d\/\d/.test(s)||!parts.some(p=>p?.type==='fraction'))return raw.apply(this,arguments);
   const size=fontSize(this.font),H=this.canvas?.height||size*3;
   const base=this.textBaseline,axis=base==='middle'?y:base==='top'||base==='hanging'?y+size*.5:base==='bottom'||base==='ideographic'?y-size*.5:y-size*.35;
   const transform=this.getTransform?.(),scale=transform?Math.hypot(transform.c,transform.d)||1:1,viewY=transform?transform.b*x+transform.d*axis+transform.f:axis;
   const maxHeight=Math.max(size*.55,Math.min(size*1.8,2*Math.max(0,Math.min(viewY,H-viewY))/scale-2));
   return drawMathText(this,row(...parts),x,axis,{size,maxWidth:maxWidth??Infinity,maxHeight,raw,stroke:method==='strokeText'});
  };
 }
}
export function appendMathText(element,value){
 for(const p of mathParts(value)){
  if(p?.type!=='fraction'){element.append(document.createTextNode(String(p)));continue;}
  const f=document.createElement('span');f.className='math-fraction';f.setAttribute('aria-label',p.n+' durch '+p.d);
  for(const v of [p.n,p.d]){const e=document.createElement('span');e.textContent=v;f.append(e);}element.append(f);
 }return element;
}
