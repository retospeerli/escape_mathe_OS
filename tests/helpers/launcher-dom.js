// Kleine DOM-Testoberfläche aus den IDs des echten index.html.
// Kein Browser-/WebGL-Ersatz für visuelle Tests; prüft die App-Startkette.
export class TestOption{
 constructor(text,value){this.text=text;this.value=String(value);this.disabled=false;}
}
class Element{
 constructor(tag='div',flags=''){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.open=false;this.hidden=/\bhidden\b/.test(flags);this.valueText='';this.textContent='';this.attrs=new Map();this.listeners=new Map();this.disabled=false;this.selectedIndex=-1;this.classList={toggle(){},add(){},remove(){}};}
 append(...args){this.children.push(...args);}
 appendChild(arg){this.append(arg);return arg;}
 replaceChildren(...args){this.children=args;if(this.tagName==='SELECT')this.selectedIndex=args.length?0:-1;}
 add(o){this.children.push(o);if(this.selectedIndex===-1)this.selectedIndex=0;}
 get options(){return this.children;}
 get value(){return this.tagName==='SELECT'?this.children[this.selectedIndex]?.value??'':this.valueText;}
 set value(x){if(this.tagName==='SELECT')this.selectedIndex=this.children.findIndex(o=>o.value===String(x));else this.valueText=String(x);}
 querySelectorAll(tag){return this.children.filter(c=>c.tagName===tag.toUpperCase());}
 get clientWidth(){return 960;}
 get clientHeight(){return 600;}
 setAttribute(k,v){this.attrs.set(k,String(v));}
 removeAttribute(k){this.attrs.delete(k);}
 getAttribute(k){return this.attrs.get(k)??null;}
 addEventListener(k,fn){const list=this.listeners.get(k)||[];list.push(fn);this.listeners.set(k,list);}
 removeEventListener(k,fn){this.listeners.set(k,(this.listeners.get(k)||[]).filter(f=>f!==fn));}
 focus(){}
 showModal(){this.open=true;}
 close(){if(!this.open)return;this.open=false;for(const f of this.listeners.get('close')||[])f();}
 pause(){this.paused=true;}
 play(){this.paused=false;return Promise.resolve();}
 load(){}
 remove(){}
 getContext(){
  if(!this.context){
   const gradient={addColorStop(){}},pixels=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
   this.context=new Proxy({canvas:this,createImageData:pixels,getImageData:(_x,_y,w,h)=>pixels(w,h),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:s=>({width:String(s).length*15})},{get:(o,k)=>k in o?o[k]:()=>{}});
  }
  return this.context;
 }
}
export function setupDom(html){
 const elements=new Map();
 for(const m of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bid="([^"]+)"[^>]*?)(?:>|\/>)\s*/gi))elements.set(m[3],new Element(m[1],m[2]));
 const document={getElementById:id=>elements.get(id)||null,createElement:tag=>{const el=new Element(tag);if(tag==='video')el.paused=true;return el;},body:new Element('body'),pointerLockElement:null,addEventListener(){},removeEventListener(){},exitPointerLock(){this.pointerLockElement=null;}};
 globalThis.document=document;globalThis.window={devicePixelRatio:1,location:{search:''},addEventListener(){},removeEventListener(){}};globalThis.Option=TestOption;globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.confirm=()=>true;
 return id=>{const e=document.getElementById(id);if(!e)throw new Error('Element fehlt in index.html: '+id);return e;};
}
export const submit={preventDefault(){}};
export async function waitForStart($){
 for(let i=0;i<300;i++){if(!$('login').getAttribute('aria-busy'))return;await new Promise(resolve=>setTimeout(resolve,10));}throw new Error('Start nicht abgeschlossen');
}
