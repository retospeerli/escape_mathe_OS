import {THREE as T,box} from './lab-engine.js';
export {T,box};
export const material=(c)=>new T.MeshStandardMaterial({color:c,roughness:.65,metalness:.12});
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function panel(root,w,h,x,y,z,draw,background='#112b38'){
 const c=document.createElement('canvas'),virtualW=Math.ceil(w*420),virtualH=Math.ceil(h*420);c.width=c.height=1024;const ctx=c.getContext('2d');
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));mesh.position.set(x,y,z);mesh.userData.noCollider=true;mesh.userData.panelWidth=virtualW;mesh.userData.panelHeight=virtualH;root.add(mesh);
 const render=(fn=draw)=>{ctx.setTransform?.(c.width/virtualW,0,0,c.height/virtualH,0,0);ctx.fillStyle=background;ctx.fillRect(0,0,virtualW,virtualH);fn?.(ctx,virtualW,virtualH);tex.needsUpdate=true;};render();return {mesh,render,ctx};
}
export function text(ctx,value,x,y,size=48,color='#f4f7f5',align='center',maxWidth){
 ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y,maxWidth);
}
export function fraction(ctx,n,d,x,y,size=64,color='#eaf7f5'){
 text(ctx,''+n,x,y-size*.60,size,color);text(ctx,''+d,x,y+size*.60,size,color);
 ctx.strokeStyle=color;ctx.lineWidth=Math.max(3,size*.055);ctx.beginPath();ctx.moveTo(x-size*.65,y);ctx.lineTo(x+size*.65,y);ctx.stroke();
}
export function table(engine,x,z,angle,title,width=3.9){
 const g=new T.Group();g.name=title;g.position.set(x,0,z);g.rotation.y=angle;
 const top=material(0x87999a),legs=material(0x34434c);
 g.add(box(width,.12,1.70,top,0,.74,0));for(const a of [-1,1])for(const b of [-1,1])g.add(box(.12,.68,.12,legs,a*(width/2-.16),.34,b*.69));
 g.add(box(width,.13,.1,legs,0,.57,-.73));
 if(title)panel(g,width-.16,.26,0,2.55,-.55,(c,w,h)=>text(c,title,w/2,h/2,h*.57),'#203f50');
 g.updateMatrixWorld(true);let bounds=new T.Box3().setFromCenterAndSize(V(x,.4,z),V(Math.abs(Math.cos(angle))*width+Math.abs(Math.sin(angle))*1.7,.8,Math.abs(Math.sin(angle))*width+Math.abs(Math.cos(angle))*1.7));
 engine.addFurniture(g,bounds);return g;
}
export function screen(g,w,h,x,y,z,draw){
 const frame=box(w+.07,h+.07,.105,material(0x253641),x,y,z-.064);g.add(frame);return {...panel(g,w,h,x,y,z,draw),frame};
}
export function card(engine,g,x,y,z,n,d,options={}){
 const group=new T.Group();group.name='Bruchkarte '+n+'/'+d;group.userData.fraction=[n,d];group.position.set(x,Math.max(y,.8+.32+.003),z);g.add(group);group.add(box(.49,.64,.09,material(0xe6eee8)));
 const p=panel(group,.455,.605,0,0,.05,null,'#edf4ed');p.render((c,w,h)=>fraction(c,n,d,w/2,h/2,h*.25,'#16404b'));
 g.updateMatrixWorld(true);engine.levelRoot.attach(group);const home={pos:group.position.clone(),q:group.quaternion.clone()};
 let mounted=true;
 const reset=()=>{if(!engine.tryPose(group,home.pos,home.q))return false;mounted=true;return true;};
 const mount=position=>{
   const delta=position.clone().sub(group.position);
   if(!engine.snapDelta(group,delta,true)){
     // Eine bereits befestigte Nachbarkarte darf nicht durchquert werden:
     // im Freiraum vor der Tafel anheben, seitlich verschieben, dann einsetzen.
     const a=g.worldToLocal(group.getWorldPosition(V())),b=g.worldToLocal(position.clone());
     const way=(x,y,z)=>g.localToWorld(V(x,y,z));
     let ok=false;
     paths: for(const z of [.18,.40,.05])for(const height of [1.94,2.10,2.24]){
       if(engine.snapPath(group,[way(a.x,height,z),way(b.x,height,z),way(b.x,b.y,z),position])){ok=true;break paths;}
     }
     if(!ok)return false;
   }
   mounted=true;return true;
 };
 engine.register(group,{draggable:true,solid:true,compoundCollider:true,hoverHint:'Bruchkarte aufnehmen',
   isMounted:()=>mounted,
   carryTarget(obj,e){return e.ray.ray.at(Math.min(1.15,e.carryDistance),V()).add(V(0,-.35,0));},
   onGrab:()=>{if(options.onGrab?.(group)===false)return false;mounted=false;return true;},
   onHeldPlace:()=>options.onPlace?.(group,n,d,reset,mount),
   onCarryLost:reset,onCancelCarry:()=>{if(!reset())return false;options.onCancel?.(group);return true;}});return {group,reset,mount,home,n,d};
}
export function later(ctx,fn,ms=650){const id=setTimeout(()=>{ctx.timers.delete(id);if(ctx.active)fn()},ms);ctx.timers.add(id);}
export function stationFinish(ctx,id,board,headline='Station gelöst'){
 board.render((c,w,h)=>{text(c,'✓',w/2,h*.38,h*.42,'#88f1b9');text(c,headline,w/2,h*.78,h*.16,'#d6ffe9');});ctx.done(id);
}
export {shuffle} from './run-variation.js';
