// Gemeinsame physische Modelleinheiten für die Werkstätten.
// Alle animierten Baugruppen befinden sich auf fest montierten Tischen;
// bewegliche Innenmechanik ist gegen freie Transportobjekte abgeschirmt.
import {T,V,box,material,panel,text} from '../core/stations3d.js';
const COLORS=[0x45a9cc,0xe9a04c,0x62bd8c,0xa88bd1,0xe9d06a,0xd88277];
const ink='#e6f3f4';
const palette=COLORS.map(material),dark=material(0x354953),steel=material(0x859ba4);
const glass=new T.MeshStandardMaterial({color:0x91d9ea,transparent:true,opacity:.16,roughness:.12,metalness:.05,depthWrite:false});
function add(group,...obj){group.add(...obj);return obj[0];}
export function label(g,s,x,y,z,w=.65,h=.19,bg='#223b49'){
 return panel(g,w,h,x,y,z,(c,W,H)=>text(c,String(s),W/2,H/2,H*.52,ink,'center',W*.94),bg);
}
export function line(g,a,b,color=0xc1dee6,r=.013){
 const d=b.clone().sub(a),m=new T.Mesh(new T.CylinderGeometry(r,r,Math.max(.001,d.length()),8),new T.MeshBasicMaterial({color}));
 m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.userData.noCollider=true;g.add(m);return m;
}
function updateLine(m,a,b){const d=b.clone().sub(a);m.position.copy(a).add(b).multiplyScalar(.5);m.scale.y=Math.max(.001,d.length())/m.geometry.parameters.height;m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()?d.normalize():V(0,1,0));}
function polygon(g,pts,depth,mat,x=0,y=0,z=0,holes=[]){
 const shape=new T.Shape();pts.forEach(([u,v],i)=>i?shape.lineTo(u,v):shape.moveTo(u,v));shape.closePath();
 for(const p of holes){const path=new T.Path();p.forEach(([u,v],i)=>i?path.lineTo(u,v):path.moveTo(u,v));path.closePath();shape.holes.push(path);}
 const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
function circle(g,r,z,mat,x=0,y=0){
 const m=new T.Mesh(new T.CylinderGeometry(r,r,.10,64),mat);m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m;
}
function frame(g,w,h,x,y,z,color=0x7ca4b5){
 for(const [a,b] of [[[x-w/2,y-h/2,z],[x+w/2,y-h/2,z]],[[x+w/2,y-h/2,z],[x+w/2,y+h/2,z]],[[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],[[x-w/2,y+h/2,z],[x-w/2,y-h/2,z]]])line(g,V(...a),V(...b),color,.012);
}
function slab(g,spec){
 const {w,h,hole,notch,triangle}=spec,sc=Math.min(2.55/w,1.06/h),X=w*sc,Y=h*sc,x=-X/2,y=1.00,z=-.23;
 let pts=[[0,0],[X,0],[X,Y],[0,Y]],holes=[];
 if(triangle)pts=[[0,0],[X,0],[X*.36,Y]];
 if(notch){const u=notch[0]*sc,v=notch[1]*sc;pts=[[0,0],[X,0],[X,Y-v],[X-u,Y-v],[X-u,Y],[0,Y]];}
 if(hole){const u=hole[0]*sc,v=hole[1]*sc;holes.push([[(X-u)/2,(Y-v)/2],[(X-u)/2,(Y+v)/2],[(X+u)/2,(Y+v)/2],[(X+u)/2,(Y-v)/2]]);}
 const m=polygon(g,pts,.085,palette[0],x,y,z,holes);
 label(g,w+' cm',0,y-.13,z+.11,1.15,.18);label(g,h+' cm',x-.34,y+Y*.52,z+.11,.62,.18);
 if(hole)label(g,hole.join(' × ')+' cm',0,y+Y*.49,z+.11,1.0,.19);
 if(notch)label(g,notch.join(' × ')+' cm',x+X*.73,y+Y*.86,z+.11,.85,.17);
 if(triangle){line(g,V(x+X*.36,y,z+.12),V(x+X*.36,y+Y,z+.12),0xf7d47a);label(g,'h = '+h, x+X*.36+.28,y+Y*.47,z+.13,.66,.16);}
 if(spec.outline)frame(g,X+.04,Y+.04,0,y+Y*.5,z+.13,0xffce77);
 const cutter=add(g,box(.12,.20,.14,steel,-1.55,2.13,.03));
 return {update(values,t,success){if(success)cutter.position.x=-1.5+3*Math.min(1,t*1.3);}};
}
function barModel(g,m){
 const values=m.values,labels=m.labels||values.map((_,i)=>i+1),max=Math.max(1,...values),count=values.length,cols=[];
 for(let i=0;i<count;i++){
  const h=.82*values[i]/max,x=(i-(count-1)/2)*Math.min(.55,2.8/count),w=Math.min(.43,2.4/count);
  const b=add(g,box(w,h,.21,palette[i%palette.length],x,1+h/2,-.19));cols.push(b);
  label(g,String(Math.round(values[i]*100)/100).replace('.',','),x,1+h+.12,-.04,w+.13,.15);label(g,labels[i],x,.93,-.04,w+.10,.15);
 }
 return {update(v,t,success){if(success)cols.forEach((b,i)=>b.material=palette[(i+2)%palette.length]);}};
}
function circleModel(g,m){
 const radius=m.roll?.33:.58,travel=2*Math.PI*radius,wheel=new T.Group();wheel.position.set(m.roll?-travel/2:-.20,m.roll?1.30:1.58,-.17);g.add(wheel);
 circle(wheel,radius,0,palette[0]);line(wheel,V(0,0,.065),V(radius,0,.065),0xf7d47a,.016);label(wheel,'r = '+m.radius,0,.12,.071,.58,.16);
 add(wheel,box(.06,.06,.04,dark,0,0,.075));
 if(m.roll)add(g,box(2.95,.04,.15,steel,0,.95,-.20));
 else for(let i=0;i<12;i++){const a=i*Math.PI/6;line(wheel,V(0,0,.067),V(Math.cos(a)*radius,Math.sin(a)*radius,.067),0x9bd9ec,.008);}
 return {update(v,t,success){if(success){wheel.rotation.z=m.roll?-Math.min(1,t)*Math.PI*2:t*Math.PI;if(m.roll)wheel.position.x=-travel/2+Math.min(1,t)*travel;}}};
}
function termModel(g,m){
 const texts=m.type==='groups'?Array.from({length:m.a},()=>m.b+'x + '+m.c):[m.a+'x',String(m.b),m.c+'x',m.e?'−'+m.e:''];
 const group=new T.Group();g.add(group);
 texts.filter(Boolean).forEach((s,i)=>{
  const x=(i-(texts.filter(Boolean).length-1)/2)*Math.min(.68,2.9/texts.length),w=Math.min(.58,2.6/texts.length);
  add(group,box(w,.56,.25,palette[i%2],x,1.52,-.17));label(group,s,x,1.52,-.03,w-.03,.20);
 });
 const tray=add(g,box(2.8,.08,.45,steel,0,1.12,-.15));
 return {update(v,t,success){if(success)group.position.y=.16*Math.sin(Math.min(1,t)*Math.PI/2);}};
}
// 3D-Balken mit tatsächlich gruppierten Gewichtsklötzchen.
export function balanceModel(g,m){
 add(g,box(.18,.91,.39,dark,0,1.30,-.17),box(.84,.10,.52,steel,0,.9,-.17));
 const beam=new T.Group();beam.position.set(0,1.64,-.15);g.add(beam);add(beam,box(2.65,.085,.14,steel));
 const pans=[-1,1].map(side=>{const pan=new T.Group();pan.position.set(side*1.02,-.27,0);beam.add(pan);
  add(pan,box(.82,.07,.49,steel));line(beam,V(side*1.02,0,0),V(side*1.02-.38,-.24,0),0xa8c4cc);line(beam,V(side*1.02,0,0),V(side*1.02+.38,-.24,0),0xa8c4cc);
  const tokens=new T.Group();pan.add(tokens);return {pan,tokens};});
 let previous='';
 function update(values,t,success){
  const [x,removedUnit=0,removedX=0]=values,counts=[[m.a-removedX,m.b-removedUnit],[m.c-removedX,m.d-removedUnit]];
  const key=JSON.stringify(counts);
  if(key!==previous){previous=key;pans.forEach(({tokens},i)=>{
    const old=tokens.children.slice();tokens.clear();old.forEach(o=>o.traverse(n=>{n.geometry?.dispose();if(n.material?.map){n.material.map.dispose();n.material.dispose();}}));
    const [nx,n]=counts[i];for(let j=0;j<nx;j++){const X=(j-(nx-1)/2)*.15;
      add(tokens,box(.135,.24,.20,palette[0],X,.17,-.05));label(tokens,'x',X,.17,.058,.13,.13);}
    // Known mass shown as one denomination, not one cube per unit, so large
    // gym-level weights remain legible rather than colliding with neighbours.
    if(n>0){add(tokens,box(.52,.17,.22,palette[1],0,.40,0));label(tokens,n,0,.40,.12,.45,.14);}
  });}
  const diff=(m.a-m.c)*x+m.b-m.d;const target=T.MathUtils.clamp(diff*.05,-.30,.30);
  beam.rotation.z=T.MathUtils.lerp(beam.rotation.z,target,.22);pans.forEach(p=>p.pan.rotation.z=-beam.rotation.z);
 }
 return {update};
}
function temperatureModel(g,m){
 const max=30,min=-50,low=1.00,height=1.05;
 add(g,box(.25,height+.08,.14,steel,-.50,low+height/2,-.17));
 const fill=add(g,box(.14,.001,.04,palette[0],-.50,low,-.075));
 for(let k=-40;k<=20;k+=20)label(g,k+'°',-.94,low+(k-min)/(max-min)*height,-.07,.48,.15);
 const mark=low+(m.target-min)/(max-min)*height;line(g,V(-.68,mark,-.03),V(-.26,mark,-.03),0xffc354);
 const fan=new T.Group();fan.position.set(.65,1.54,-.17);g.add(fan);circle(fan,.53,0,dark);for(let j=0;j<4;j++){const blade=box(.10,.43,.09,palette[0],0,.22,.06);const pivot=new T.Group();pivot.rotation.z=j*Math.PI/2;pivot.add(blade);fan.add(pivot);}
 const read=label(g,m.start+' °C',.61,1.02,.02,1.0,.19);
 return {update(v,t,success){const k=v[0];const h=T.MathUtils.clamp((k-min)/(max-min),0,1)*height;fill.scale.y=Math.max(.001,h)/.001;fill.position.y=low+h/2;fan.rotation.z=-t*4; if(read.value!==k){read.value=k;read.render((c,w,h)=>text(c,k+' °C',w/2,h/2,h*.56));}}};
}
function fractionModel(g,m){
 const groups=m.type==='fractionCompare'?m.fractions:m.parts.map(n=>[Math.abs(n),m.den]);
 groups.forEach(([n,d],j)=>{
  const w=1.32/d,x0=(j-(groups.length-1)/2)*1.55-.66;
  for(let k=0;k<d;k++)add(g,box(Math.max(.02,w-.012),.62,.12,k<Math.abs(n)?(n<0?palette[5]:palette[j]):steel,x0+(k+.5)*w,1.48,-.18));
  label(g,(m.parts?.[j]<0?'−':'')+n+'/'+d,x0+.66,1.92,-.05,1.08,.20);
 });return {update(){}};
}
function binomialModel(g,m){
 const {a,b,mode}=m,scale=Math.min(1.00/(a+b),2/(a+b)),az=a*scale,bz=b*scale;
 if(mode==='minus'||mode==='difference'){
  const sc=1.05/a,x=-.6,y=1.02,A=a*sc,B=b*sc;
  const pts=[[0,0],[A,0],[A,A],[0,A]];
  polygon(g,pts,.10,palette[0],x,y,-.22);
  const cut=box(B,mode==='minus'?A:B,.04,palette[1],x+A-B/2,y+(mode==='minus'?A:B)/2,-.10);g.add(cut);
  if(mode==='minus')add(g,box(A,B,.04,palette[1],x+A/2,y+A-B/2,-.05),box(B,B,.035,palette[2],x+A-B/2,y+A-B/2,0));
  label(g,'a = '+a+' · b = '+b,.60,1.83,-.06,1.22,.20);
  const originalX=cut.position.x;return {update(v,t,success){if(success)cut.position.x=originalX+Math.min(1,t)*.58;}};
 }
 const x=-(az+bz)/2,y=1.05;
 for(const [w,h,px,py,k,s] of [[az,az,x,y,0,'a²'],[bz,az,x+az,y,1,'ab'],[az,bz,x,y+az,1,'ab'],[bz,bz,x+az,y+az,2,'b²']]){
  add(g,box(w-.012,h-.012,.12,palette[k],px+w/2,py+h/2,-.17));label(g,s,px+w/2,py+h/2,-.09,Math.min(.50,w*.89),Math.min(.18,h*.7));}
 return {update(){}};
}
function formulaModel(g,m){
 const a=m.a,b=m.b,sign=m.sign,sc=1.06/(a+b),z=-.18;
 const x=-(a+b)*sc/2,y=1.02;
 const specs=[[a,a,x,y,'x²',0],[b,a,x+a*sc,y,'x',1],[a,b,x,y+a*sc,'x',1],[b,b,x+a*sc,y+a*sc,'1',2]];
 for(const [w,h,px,py,s,k] of specs){add(g,box(w*sc-.009,h*sc-.009,.12,sign<0&&k===1?palette[5]:palette[k],px+w*sc/2,py+h*sc/2,z));label(g,s,px+w*sc/2,py+h*sc/2,z+.071,Math.max(.10,Math.min(.44,w*sc*.85)),Math.max(.09,Math.min(.15,h*sc*.7)));}
 label(g,m.reverse?'Fläche → Seiten':'Seiten → Flächen',.86,1.84,-.05,1.4,.20);
 return {update(){}};
}
function pythModel(g,m){
 // Ein gemeinsamer Massstab für das Dreieck UND alle drei Seitenquadrate.
 const A=[0,0],B=[m.a,0],C=[m.a,m.b],square=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1],n=[dy,-dx];return [p,q,[q[0]+n[0],q[1]+n[1]],[p[0]+n[0],p[1]+n[1]]];};
 const shapes=[square(A,B),square(B,C),square(C,A)],all=shapes.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),
 sc=Math.min(2.84/(maxX-minX),1.14/(maxY-minY)),pt=p=>[(p[0]-(minX+maxX)/2)*sc,1.56+(p[1]-(minY+maxY)/2)*sc];
 polygon(g,[A,B,C].map(pt),.055,dark,0,0,-.2);
 const nums=[m.a,m.b,m.c],letters=['a','b','c'];let result;
 shapes.forEach((shape,i)=>{
  const pts=shape.map(pt);polygon(g,pts,.065,palette[i],0,0,-.19);
  const [p,q]=pts,center=pts.reduce((v,z)=>[v[0]+z[0]/4,v[1]+z[1]/4],[0,0]),w=nums[i]*sc;
  // Draw the unit-square subdivision on the corresponding surface. One
  // shared unit size; the hypotenuse square is not an arbitrary rectangle.
  const grid=panel(g,w*.98,w*.98,center[0],center[1],-.116,(c,W,H)=>{c.fillStyle=['#45a9cc','#e9a04c','#62bd8c'][i];c.fillRect(0,0,W,H);c.strokeStyle='#294b6355';c.lineWidth=1;for(let k=1;k<nums[i];k++){c.beginPath();c.moveTo(k*W/nums[i],0);c.lineTo(k*W/nums[i],H);c.stroke();c.beginPath();c.moveTo(0,k*H/nums[i]);c.lineTo(W,k*H/nums[i]);c.stroke();}text(c,letters[i]+' = '+(m.missing===letters[i]?'?':nums[i]),W/2,H/2,Math.min(H*.23,64),'white','center',W*.94);});
  grid.mesh.rotation.z=Math.atan2(q[1]-p[1],q[0]-p[0]);if(i===2)result=grid;
 });
 let marked=false;
 return {update(v,t,success){if(success&&!marked){marked=true;result.render((c,W,H)=>{
  const n=m.c,total=m.a*m.a;for(let j=0;j<n*n;j++){c.fillStyle=j<total?'#45a9cc':'#e9a04c';c.fillRect((j%n)*W/n,Math.floor(j/n)*H/n,W/n+.4,H/n+.4);}
  text(c,m.a+'² + '+m.b+'² = '+m.c+'²',W/2,H/2,Math.min(H*.15,46),'white','center',W*.97);
 });}}};
}
function triangleAngleModel(g,m){
 const ar=m.a*Math.PI/180,br=m.b*Math.PI/180,cr=Math.PI-ar-br,
 len=Math.sin(br)/Math.sin(cr),C=[len*Math.cos(ar),len*Math.sin(ar)],
 min=Math.min(0,C[0]),max=Math.max(1,C[0]),sc=Math.min(2.40/(max-min),.98/C[1]),origin=-(min+max)*sc/2;
 const A=V(origin,1.10,-.09),B=V(origin+sc,1.10,-.09),P=V(origin+C[0]*sc,1.10+C[1]*sc,-.09);
 line(g,A,B,0xa4d8f0,.014);line(g,A,P,0xe84e4e,.015);const length=B.distanceTo(P),moving=line(g,B,B.clone().add(V(-length,0,0)),0xe84e4e,.015);
 const sensor=add(g,box(.11,.11,.10,dark,P.x,P.y,P.z));const glow=add(g,new T.Mesh(new T.SphereGeometry(.075,12,8),new T.MeshBasicMaterial({color:0x80f3b4})));glow.position.copy(P);glow.visible=false;
 label(g,'α '+m.a+'°',A.x,1.00,-.04,.63,.15);label(g,'β '+m.b+'°',B.x,1.00,-.04,.63,.15);
 return {update(v,t,success){const gamma=(v[0]||5)*Math.PI/180,theta=ar+gamma;const end=B.clone().add(V(Math.cos(theta)*length,Math.sin(theta)*length,0));updateLine(moving,B,end);glow.visible=success;}};
}
function angleModel(g,m){
 const pivot=V(0,1.48,-.05),radius=.71;
 for(let deg=0;deg<360;deg+=15){const a=deg*Math.PI/180;line(g,pivot.clone().add(V(Math.cos(a)*radius,Math.sin(a)*radius,0)),pivot.clone().add(V(Math.cos(a)*(radius+.045),Math.sin(a)*(radius+.045),0)),0xbfd4dd,.007);}
 const fixed=line(g,pivot,pivot.clone().add(V(.79,0,0)),0xf4d67a,.018);
 const pointer=line(g,pivot,pivot.clone().add(V(.70,0,0)),0x3ceab7,.018);
 if(m.a){label(g,'α = '+m.a+'°',-.90,1.98,-.04,.95,.19);const a=m.a*Math.PI/180;line(g,pivot.clone().add(V(-Math.cos(a)*radius,-Math.sin(a)*radius,0)),pivot.clone().add(V(Math.cos(a)*radius,Math.sin(a)*radius,0)),0x91b8cf,.013);}
 if(m.b)label(g,'β = '+m.b+'°',.90,1.98,-.04,.95,.19);
 return {update(v){const a=(v[0]||0)*Math.PI/180;updateLine(pointer,pivot,pivot.clone().add(V(Math.cos(a)*.70,Math.sin(a)*.70,0)));}};
}
export function laserModel(g,m){
 const two=m.second!==undefined,pivot=V(two?-.76:0,two?1.36:1.45,-.09),radius=two?.70:.62,angle=m.target*Math.PI/180,source=V(-1.40,pivot.y,pivot.z),p2=pivot.clone().add(V(Math.cos(angle)*radius,Math.sin(angle)*radius,0)),
 dest=two?p2.clone().add(V(Math.cos(m.second*Math.PI/180)*.72,Math.sin(m.second*Math.PI/180)*.72,0)):p2;
 add(g,box(.27,.22,.25,palette[0],source.x-.08,source.y,-.15));add(g,box(.13,.13,.12,dark,dest.x,dest.y,dest.z));line(g,source,pivot,0xfe4242,.014);
 function mirrorAt(p){const mirror=new T.Group();mirror.position.copy(p);g.add(mirror);add(mirror,box(.48,.042,.20,steel),box(.46,.014,.18,new T.MeshStandardMaterial({color:0xdce8ee,metalness:1,roughness:.07}),0,.029,0));return mirror;}
 const mirror=mirrorAt(pivot),second=two?mirrorAt(p2):null,ray=line(g,pivot,pivot.clone().add(V(radius,0,0)),0xfe4242,.014),ray2=two?line(g,p2,dest,0xfe4242,.014):null;
 const dotted=line(g,pivot,p2,0xa6def3,.006);dotted.visible=!!m.symmetry;
 const glow=new T.Mesh(new T.SphereGeometry(.09,16,8),new T.MeshBasicMaterial({color:0x8bffc1}));glow.position.copy(dest);glow.visible=false;glow.userData.noCollider=true;g.add(glow);
 return {update(v,t,success){const a=(v[0]||0)*Math.PI/180;mirror.rotation.z=a;
  const end=pivot.clone().add(V(Math.cos(2*a)*radius,Math.sin(2*a)*radius,0));updateLine(ray,pivot,end);
  if(second){const b=(v[1]||0)*Math.PI/180;second.rotation.z=b;ray2.visible=end.distanceTo(p2)<.035;if(ray2.visible)updateLine(ray2,p2,p2.clone().add(V(Math.cos(2*b-2*a)*.72,Math.sin(2*b-2*a)*.72,0)));}
  glow.visible=success;}};
}
function tankModel(g,m){
 const base=.99,h=.99,sc=h/m.height,W=1.25,D=.42;
 add(g,box(W+.12,.08,D+.08,steel,0,base-.04,-.17));
 for(const side of [-1,1])add(g,box(.025,h,D,glass,side*W/2,base+h/2,-.17));
 add(g,box(W,.025,D,glass,0,base+.012,-.17),box(W,h,.025,glass,0,base+h/2,-.17-D/2),box(W,h,.025,glass,0,base+h/2,-.17+D/2));
 const water=add(g,box(W-.046,.01,D-.045,new T.MeshStandardMaterial({color:0x37a2df,transparent:true,opacity:.75,roughness:.14}),0,base+.005,-.17));
 water.userData.noCollider=true;const targetY=base+m.h*sc;line(g,V(-W/2-.08,targetY,.09),V(W/2+.08,targetY,.09),0xffd278,.013);
 label(g,m.h+' cm',.99,targetY,.10,.60,.16);label(g,m.w+' × '+m.l+' cm',0,2.06,.10,1.50,.17);
 for(let i=0;i<=m.height;i+=10){const y=base+i*sc;line(g,V(W/2,y,.09),V(W/2+.10,y,.09),0xb4d8e8,.008);}
 return {update(v,t,success){let q=v.length?Math.max(0,v[0]/10):success?m.w*m.l*m.h/1000:0;const height=Math.min(h,q/m.capacity*h);water.scale.y=Math.max(.001,height)/.01;water.position.y=base+height/2;water.visible=height>0;}};
}
function mixModel(g,m){
 const recipe=m.recipe,glassMat=glass,columns=[];
 recipe.forEach((n,i)=>{const x=(i-(recipe.length-1)/2)*.92;
  add(g,box(.65,1.0,.40,glassMat,x,1.50,-.20),box(.74,.07,.49,steel,x,.98,-.20));
  const fluid=add(g,box(.59,.01,.34,palette[i],x,1.005,-.20));fluid.userData.noCollider=true;columns.push(fluid);
  label(g,'Teile: '+n,x,2.10,.04,.76,.18);
 });return {update(v){columns.forEach((fluid,i)=>{const h=Math.min(1,(v[i]||0)/50)*.96;fluid.scale.y=Math.max(.001,h)/.01;fluid.position.y=1+h/2;fluid.visible=h>0;});}};
}
function cuboidModel(g,m){
 const s=Math.min(1.12/m.h,1.4/m.w,.66/m.l),W=m.w*s,H=m.h*s,D=m.l*s;
 const cube=add(g,box(W,H,D,palette[0],0,.98+H/2,-.15));cube.rotation.y=-.33;
 label(g,'L '+m.w+' · B '+m.l+' · H '+m.h+' cm',0,2.08,.35,2.70,.20);
 return {update(v,t,success){if(success)cube.rotation.y=-.33+t*.7;}};
}
function gridModel(g,m){
 const x0=0,y0=1.56,z=-.13,R=.56,xe=Math.max(5,Math.abs(m.x||0)+1,Math.abs(m.tx||0)+1),ye=Math.max(5,Math.abs(m.y||0)+1,Math.abs(m.ty||0)+1,m.type==='graph'?Math.abs(m.a*m.x+m.b)+2:0),sx=R/xe,sy=R/ye;
 for(let k=-xe;k<=xe;k++){line(g,V(k*sx,y0-R,z),V(k*sx,y0+R,z),k===0?0xe0e9ed:0x597582,k===0?.014:.004);}
 const skip=Math.max(1,Math.ceil(ye/7));for(let k=-Math.floor(ye/skip)*skip;k<=ye;k+=skip)line(g,V(-R,y0+k*sy,z),V(R,y0+k*sy,z),k===0?0xe0e9ed:0x597582,k===0?.014:.004);
 label(g,'x: ±'+xe,0,1.00,z+.03,.67,.15);label(g,'y: ±'+ye,.96,1.56,z+.035,.71,.16);
 const point=add(g,box(.075,.075,.075,palette[1],(m.x||0)*sx,y0+(m.y||0)*sy,z+.04));
 if(m.type==='robot')add(g,box(.075,.075,.075,palette[2],m.tx*sx,y0+m.ty*sy,z+.04));
 else{const lo=Math.max(-xe,Math.min((-ye-m.b)/m.a,(ye-m.b)/m.a)),hi=Math.min(xe,Math.max((-ye-m.b)/m.a,(ye-m.b)/m.a));if(lo<=hi)line(g,V(lo*sx,y0+(m.a*lo+m.b)*sy,z+.04),V(hi*sx,y0+(m.a*hi+m.b)*sy,z+.04),0x62d6b3,.012);}
 return {update(v,t,success){if(m.type==='robot'){point.position.x=T.MathUtils.clamp((m.x||0)+(v[0]||0),-xe,xe)*sx;point.position.y=y0+T.MathUtils.clamp((m.y||0)+(v[1]||0),-ye,ye)*sy;}else if(success){point.position.x=m.x*sx;point.position.y=y0+(m.a*m.x+m.b)*sy;}}};
}
function conveyorModel(g,m){
 add(g,box(2.84,.15,.56,dark,0,1.13,-.18));for(let j=0;j<12;j++)add(g,box(.11,.025,.51,steel,-1.30+j*.235,1.223,-.18));
 const wagon=add(g,box(.47,.33,.36,palette[1],-1.08,1.41,-.18));label(g,m.speed+' m/s',0,1.90,-.10,1.15,.20);
 return {update(v,t,success){if(success)wagon.position.x=-1.08+2.16*Math.min(1,t);}};
}
function ballsModel(g,m){
 const cup=new T.Group();g.add(cup);add(cup,box(2.6,.07,.55,steel,0,1.07,-.20));
 let index=0;for(const [i,n] of m.counts.entries())for(let k=0;k<n;k++){
  const mesh=new T.Mesh(new T.SphereGeometry(.095,12,8),palette[i]);mesh.position.set(-1.15+(index%12)*.21,1.20+Math.floor(index/12)*.23,-.20);cup.add(mesh);index++;
 }
 for(const [i,n] of m.counts.entries())if(n)label(g,['Blau','Orange','Grün'][i]+': '+n,-.90+i*.90,1.95,-.05,.86,.18);
 return {update(v,t,success){if(success)cup.rotation.y=.18*Math.sin(t*5);}};
}
function lockModel(g,m){
 const latch=add(g,box(1.25,.65,.32,dark,0,1.42,-.20));for(let i=0;i<m.digits.length;i++)label(g,m.digits[i],(i-(m.digits.length-1)/2)*.31,1.52,-.015,.28,.25);
 const shackle=add(g,box(.17,.40,.20,steel,0,1.93,-.19));return {update(v,t,success){if(success)shackle.position.y=1.93+Math.min(1,t)*.24;}};
}
export function buildModel(g,m){
 const group=new T.Group();group.name='Mathematisches Modell · '+m.type;g.add(group);
 // Feste Gehäusefläche trennt die animierte Maschine vom Greifraum.
 // Hilfsgeometrie lebt im Gehäuse und kann keine beweglichen Rätselstücke fangen.
 group.userData.noCollider=true;
 const casing=box(3.18,1.24,.69,new T.MeshStandardMaterial({color:0x9ed7e4,transparent:true,opacity:.045,roughness:.15,depthWrite:false}),0,1.59,-.12);
 casing.castShadow=false;casing.receiveShadow=false;casing.name='Festes Maschinengehäuse';g.add(casing);
 const makers={plate:slab,bars:barModel,circle:circleModel,term:termModel,groups:termModel,balance:balanceModel,temperature:temperatureModel,fraction:fractionModel,fractionCompare:fractionModel,binomial:binomialModel,formula:formulaModel,pythagoras:pythModel,angle:angleModel,triangleAngle:triangleAngleModel,anglePair:angleModel,laser:laserModel,tank:tankModel,mix:mixModel,cuboid:cuboidModel,robot:gridModel,graph:gridModel,conveyor:conveyorModel,balls:ballsModel,lock:lockModel};
 const controller=(makers[m.type]||barModel)(group,m);return {group,casing,...controller};
}
// Aufräumen zwischen Runden ohne die gemeinsam verwendeten Materialien zu
// entsorgen. Three.js-Geometrien und Canvas-Texturen der alten Runde freigeben.
export function clearModel(model){
 if(!model)return;model.group.traverse(n=>{n.geometry?.dispose();if(n.material?.map){n.material.map.dispose();n.material.dispose();}});
 model.group.removeFromParent();if(model.casing){model.casing.geometry.dispose();model.casing.material.dispose();model.casing.removeFromParent();}
}
