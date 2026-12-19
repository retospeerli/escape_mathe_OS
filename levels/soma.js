import * as T from '../vendor/three.module.min.js';
import {PIECES,normalize,dimensions,turn,canPlace,place,remove,reset,isSolved} from '../core/soma-model.js';
import {pieceMesh,cage,cubePosition,disposeGroup} from '../components/soma-geometry.js';
const $=(root,sel)=>root.querySelector(sel);
// Gemeinsame Werkbank für Level 0 aller drei Kampagnen.
export function somaTutorial(root,state,onDone,onChange=()=>{}){
 root.innerHTML=`<div class="soma-layout">
  <section class="soma-stage"><div class="soma-toolbar"><span>Würfelaufbau · 3 × 3 × 3</span><div><button data-view="reset">Ansicht zurücksetzen</button><button data-view="closer" aria-label="Vergrössern">+</button><button data-view="farther" aria-label="Verkleinern">−</button></div></div><div class="soma-canvas" tabindex="0" aria-label="Interaktive dreidimensionale SOMA-Werkbank"></div><p class="soma-note">Teil anklicken · mit der Maus ziehen: Ansicht drehen · Mausrad: zoomen</p><div class="soma-legend"><span><i style="background:#92d6ac"></i> Einsetzen möglich</span><span><i style="background:#ff7777"></i> Kollision / ungültig</span><span><i style="background:#f3cc76"></i> Zwei Teile sind vorgegeben</span></div></section>
  <section class="soma-controls">
   <div class="soma-count"><b id="somaCount"></b><span id="somaCells"></span></div>
   <p class="soma-intro">Ergänze die fünf freien Teile. Baue den vollständigen Würfel ohne Lücken oder Überschneidungen.</p>
   <div id="somaPieces"></div>
   <div class="soma-actionblock"><div class="soma-section-head"><b>Verschieben</b><span id="somaCoord"></span></div>
    <div class="soma-axis"><label>X · links/rechts</label><button data-move-axis="0" data-dir="-1" aria-label="X minus">−</button><button data-move-axis="0" data-dir="1" aria-label="X plus">+</button></div>
    <div class="soma-axis"><label>Y · unten/oben</label><button data-move-axis="1" data-dir="-1" aria-label="Y minus">−</button><button data-move-axis="1" data-dir="1" aria-label="Y plus">+</button></div>
    <div class="soma-axis"><label>Z · hinten/vorne</label><button data-move-axis="2" data-dir="-1" aria-label="Z minus">−</button><button data-move-axis="2" data-dir="1" aria-label="Z plus">+</button></div>
   </div>
   <div class="soma-actionblock"><div class="soma-section-head"><b>Drehen</b><span>90° pro Schritt</span></div>
    <div class="soma-axis"><label>Um X</label><button data-rot="x" data-dir="-1" aria-label="X minus 90 Grad">↶</button><button data-rot="x" data-dir="1" aria-label="X plus 90 Grad">↷</button></div>
    <div class="soma-axis"><label>Um Y</label><button data-rot="y" data-dir="-1" aria-label="Y minus 90 Grad">↶</button><button data-rot="y" data-dir="1" aria-label="Y plus 90 Grad">↷</button></div>
    <div class="soma-axis"><label>Um Z</label><button data-rot="z" data-dir="-1" aria-label="Z minus 90 Grad">↶</button><button data-rot="z" data-dir="1" aria-label="Z plus 90 Grad">↷</button></div>
   </div>
   <div id="somaStatus" class="feedback" role="status" aria-live="polite"></div>
   <div class="stack soma-actions"><button id="somaPlace" class="primary">Teil einrasten</button><button id="somaRemove">Teil zurücklegen</button><button id="somaCancel">Auswahl aufheben</button><button id="somaReset">Neu beginnen (gleiche Vorgabe)</button></div>
   <details class="soma-keys"><summary>Tastatursteuerung</summary><p>A / D: X · R / F: Y · W / S: Z · X / Y / Z: drehen (Shift: Gegenrichtung) · Enter: einrasten · Rücktaste: zurücklegen.</p></details>
  </section></div>`;
 const host=$(root,'.soma-canvas'),tray=$(root,'#somaPieces'),status=$(root,'#somaStatus'),stage=$(root,'.soma-stage');
 const scene=new T.Scene();scene.background=new T.Color(0x172d38);scene.add(new T.HemisphereLight(0xffffff,0x819196,1.6));const lamp=new T.DirectionalLight(0xfff7df,2.4);lamp.position.set(-5,10,6);scene.add(lamp);
 const camera=new T.PerspectiveCamera(42,1,.05,80);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.9));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;host.append(renderer.domElement);
 const cell=.82,group=new T.Group(),selectable=new T.Group();scene.add(group,selectable);
 const plinth=new T.Mesh(new T.BoxGeometry(10.6,.13,8.4),new T.MeshStandardMaterial({color:0x668289,roughness:.9}));plinth.position.y=-.13;scene.add(plinth);
 const base=new T.Mesh(new T.BoxGeometry(3*cell+.12,.08,3*cell+.12),new T.MeshStandardMaterial({color:0x263f48,roughness:.85}));base.position.y=-.025;scene.add(base);
 const grid=cage(cell,0x8cdbdd);scene.add(grid);
 // Kleine Achsenanzeige am Raster; der Würfel bleibt in Weltkoordinaten.
 const axisOrigin=new T.Vector3(-1.5*cell-.55,.08,1.5*cell+.43);
 for(const [axis,dir,col] of [['X',new T.Vector3(1,0,0),0xff9292],['Y',new T.Vector3(0,1,0),0x9ae2b1],['Z',new T.Vector3(0,0,1),0x8ec5ff]]){
  const arrow=new T.ArrowHelper(dir,axisOrigin,.78,col,.15,.10);scene.add(arrow);
  const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');ctx.font='bold 68px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#'+col.toString(16);ctx.fillText(axis+'+',64,64);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const caption=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false,transparent:true}));caption.position.copy(axisOrigin).addScaledVector(dir,.96);caption.scale.set(.38,.38,.38);scene.add(caption);
 }
 const trayLoc=[[-3.75,0,2.55],[-3.75,0,.0],[-3.75,0,-2.6],[3.75,0,2.55],[3.75,0,0],[3.75,0,-2.6],[0,0,-3.3]];
 const markers=new T.Group();scene.add(markers);
 let angle=.50,elev=.64,radius=13.0,target=new T.Vector3(0,.7,-.2),disposed=false,finished=isSolved(state),ptr=null,raf;
 function aim(){camera.position.set(target.x+Math.sin(angle)*Math.cos(elev)*radius,target.y+Math.sin(elev)*radius,target.z+Math.cos(angle)*Math.cos(elev)*radius);camera.lookAt(target);renderer.render(scene,camera)}
 const observer=new ResizeObserver(()=>resize());observer.observe(host);
 function resize(){if(disposed||!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();aim()}resize();
 function part(id){return PIECES.find(p=>p.id===id)}
 function clampDraft(){if(!state.draft)return;const dim=dimensions(state.draft.cells);state.draft.anchor=state.draft.anchor.map((v,i)=>Math.max(0,Math.min(3-dim[i],v)))}
 function select(id){
  if(finished)return;
  if(state.fixed.includes(id)){say(part(id).name+' ist fest vorgegeben und kann nicht bewegt werden.',true);return}
  state.selected=id;const p=state.placements[id];state.draft=p?{cells:p.cells.map(c=>[...c]),anchor:[...p.anchor]}:{cells:normalize(part(id).cells),anchor:[0,0,0]};
  clampDraft();draw()
 }
 function say(msg,bad=false){status.textContent=msg;status.classList.toggle('bad',bad)}
 function move(axis,delta){if(!state.draft||finished)return;state.draft.anchor[axis]+=delta;clampDraft();draw()}
 function rotate(axis,delta){if(!state.draft||finished)return;state.draft.cells=turn(state.draft.cells,axis,delta);clampDraft();draw()}
 function cancel(){state.selected=null;state.draft=null;draw()}
 function commit(){
  if(!state.selected||!state.draft||finished)return;
  const check=place(state,state.selected,state.draft.cells,state.draft.anchor);if(!check.ok){say(check.reason,true);return}
  const id=state.selected;state.selected=null;state.draft=null;onChange();
  if(isSolved(state)){finished=true;draw();say('✓ Alle 27 Rasterzellen sind exakt besetzt. Der SOMA-Würfel ist vollständig.');onDone()}
  else{draw();say('✓ '+part(id).name+' ist eingerastet.')}
 }
 function back(){if(!state.selected||finished)return;const id=state.selected;remove(state,id);state.selected=null;state.draft=null;onChange();draw();say(part(id).name+' liegt wieder auf dem Tisch.')}
 function draw(){
  disposeGroup(group);disposeGroup(selectable);disposeGroup(markers);
  for(const [index,p] of PIECES.entries()){
   const placed=state.placements[p.id],current=state.selected===p.id;
   // Das gewählte, bereits eingesetzte Teil wird erst beim Einrasten oder Zurücklegen dauerhaft verändert.
   if(placed&&!current){const m=pieceMesh(p.id,placed.cells,cell,{edge:state.fixed.includes(p.id)?0xf1cb7c:undefined});m.position.set(...cubePosition(placed.anchor,cell));selectable.add(m)}
   if(!placed){const c=normalize(p.cells),d=dimensions(c),m=pieceMesh(p.id,c,cell);m.position.set(trayLoc[index][0]-(d[0]-1)*cell/2,cell/2,trayLoc[index][2]-(d[2]-1)*cell/2);selectable.add(m)}
  }
  const check=state.selected&&state.draft?canPlace(state,state.selected,state.draft.cells,state.draft.anchor):null;
  if(check){
   const ghost=pieceMesh(state.selected,state.draft.cells,cell,{ghost:true,edge:check.ok?0x8fffaa:0xff4c53});ghost.position.set(...cubePosition(state.draft.anchor,cell));group.add(ghost);
   // Markierung der Ankerzelle auf der aktuellen Höhenebene.
   const [x,y,z]=cubePosition(state.draft.anchor,cell);const square=new T.Mesh(new T.BoxGeometry(cell*.98,.024,cell*.98),new T.MeshBasicMaterial({color:check.ok?0x70e3a1:0xff6570,transparent:true,opacity:.5,depthWrite:false}));square.position.set(x,y-cell/2+.025,z);markers.add(square);
  }
  const count=Object.keys(state.placements).length,cubeCount=Object.values(state.placements).reduce((n,p)=>n+p.cells.length,0);
  $(root,'#somaCount').textContent=count+' / 7 Teile';$(root,'#somaCells').textContent=cubeCount+' / 27 Einheitswürfel';
  tray.replaceChildren();
  for(const p of PIECES){
   const b=document.createElement('button');b.type='button';b.className='soma-piece'+(state.selected===p.id?' active':'');b.dataset.piece=p.id;b.setAttribute('aria-pressed',state.selected===p.id);b.disabled=finished||state.fixed.includes(p.id);
   const swatch=document.createElement('i');swatch.style.background='#'+p.color.toString(16).padStart(6,'0');const text=document.createElement('span');text.textContent=p.name;const sub=document.createElement('small');sub.textContent=state.fixed.includes(p.id)?'fixiert':state.placements[p.id]?'eingesetzt':'frei';b.append(swatch,text,sub);b.onclick=e=>{select(p.id);if(e.detail>0)host.focus({preventScroll:true})};tray.append(b)
  }
  const enabled=!!state.selected&&!finished;
  root.querySelectorAll('[data-move-axis],[data-rot],#somaCancel,#somaRemove').forEach(b=>b.disabled=!enabled);
  $(root,'#somaPlace').disabled=!enabled||!check?.ok;
  $(root,'#somaRemove').disabled=!enabled||!state.placements[state.selected];
  $(root,'#somaReset').disabled=finished;
  if(finished){root.querySelectorAll('.soma-actionblock,.soma-keys,.soma-actions>button').forEach(e=>e.hidden=true);$(root,'.soma-intro').textContent='Alle sieben Teile wurden korrekt zusammengesetzt.';}
  $(root,'#somaCoord').textContent=state.draft?'X '+(state.draft.anchor[0]+1)+' · Y '+(state.draft.anchor[1]+1)+' · Z '+(state.draft.anchor[2]+1):'Teil auswählen';
  say(finished?'✓ Der Würfel ist vollständig.':check?(check.ok?'Die grün umrandete Vorschau passt.':'✗ '+check.reason):'Wähle ein freies Teil auf dem Tisch oder in der Farbliste.',!!check&&!check.ok);
  aim()
 }
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function clickAt(e){
  if(finished)return;const r=renderer.domElement.getBoundingClientRect();pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);ray.setFromCamera(pointer,camera);
  const result=ray.intersectObjects(selectable.children,true).find(h=>h.object.isMesh);
  if(result){let obj=result.object;while(obj&&!obj.userData.part)obj=obj.parent;if(obj?.userData.part){select(obj.userData.part);return}}
  if(state.draft){const plane=new T.Plane(new T.Vector3(0,1,0),-(state.draft.anchor[1]*cell+.025)),p=new T.Vector3();if(ray.ray.intersectPlane(plane,p)&&Math.abs(p.x)<1.5*cell&&Math.abs(p.z)<1.5*cell){state.draft.anchor[0]=Math.round(p.x/cell+1);state.draft.anchor[2]=Math.round(p.z/cell+1);clampDraft();draw()}}
 }
 const canvas=renderer.domElement;
 canvas.onpointerdown=e=>{if(e.button!==0&&e.button!==2)return;ptr={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);host.focus()};
 canvas.onpointermove=e=>{if(!ptr||ptr.id!==e.pointerId)return;const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;ptr.x=e.clientX;ptr.y=e.clientY;if(Math.hypot(e.clientX-ptr.sx,e.clientY-ptr.sy)>4){angle-=dx*.007;elev=T.MathUtils.clamp(elev+dy*.006,.14,1.48);aim()}};
 canvas.onpointerup=e=>{if(!ptr)return;const m=Math.hypot(e.clientX-ptr.sx,e.clientY-ptr.sy);ptr=null;if(m<5&&e.button===0)clickAt(e)};
 canvas.onpointercancel=()=>ptr=null;canvas.oncontextmenu=e=>e.preventDefault();canvas.addEventListener('wheel',e=>{e.preventDefault();radius=T.MathUtils.clamp(radius*Math.exp(e.deltaY*.001),5.0,23);aim()},{passive:false});
 root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.view==='reset'){angle=.50;elev=.64;radius=13}else radius=T.MathUtils.clamp(radius*(b.dataset.view==='closer'?.82:1.20),5,23);aim()});
 root.querySelectorAll('[data-move-axis]').forEach(b=>b.onclick=e=>{move(+b.dataset.moveAxis,+b.dataset.dir);if(e.detail>0)host.focus({preventScroll:true})});root.querySelectorAll('[data-rot]').forEach(b=>b.onclick=e=>{rotate(b.dataset.rot,+b.dataset.dir);if(e.detail>0)host.focus({preventScroll:true})});
 $(root,'#somaPlace').onclick=commit;$(root,'#somaRemove').onclick=back;$(root,'#somaCancel').onclick=cancel;$(root,'#somaReset').onclick=()=>{reset(state);onChange();draw()};
 function keys(e){
  if(finished||!host.isConnected||!host.closest('dialog')?.open)return;if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT')return;
  const k=e.key.toLowerCase(),moves={a:[0,-1],d:[0,1],f:[1,-1],r:[1,1],w:[2,-1],s:[2,1],arrowleft:[0,-1],arrowright:[0,1],arrowup:[2,-1],arrowdown:[2,1]};
  if(moves[k]){e.preventDefault();move(...moves[k])}else if(['x','y','z'].includes(k)){e.preventDefault();rotate(k,e.shiftKey?-1:1)}else if(k==='enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();commit()}else if(k==='backspace'){e.preventDefault();back()}
 }
 window.addEventListener('keydown',keys);
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('keydown',keys);disposeGroup(scene);renderer.dispose();renderer.forceContextLoss()}
 function tick(){if(!host.isConnected||!host.closest('dialog')?.open){dispose();return}raf=requestAnimationFrame(tick)}tick();
 draw()
}
