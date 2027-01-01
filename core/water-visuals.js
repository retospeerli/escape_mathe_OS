// Visual effects only. All water volumes, physical proxies, routing and state
// remain owned by the original stations. All uniforms and scratch data preallocated.
import * as T from '../vendor/three.module.min.js';
const TAU=2*Math.PI;
export function borosilicateMaterial(){
 return new T.MeshPhysicalMaterial({color:0xd8f4f4,transparent:true,opacity:.22,roughness:.06,metalness:.08,clearcoat:.95,clearcoatRoughness:.06,depthWrite:false,transmission:0,forceSinglePass:true,side:T.FrontSide,envMapIntensity:.95});
}
const visual=o=>{o.castShadow=false;o.userData.noCollider=true;o.userData.ignoreRay=true;return o;};
export function glassShell(r,H,coating,base=.014){
 // Double wall and raised rolled rim, with a tiny formed notch at the lip.
 const wall=Math.min(.012,r*.08),b=Math.min(base,H*.12),lip=Math.min(.012,r*.07),p=[
 [0,.001],[r-wall,.001],[r+wall*.65,b*.5],[r+wall,b],[r+wall,H-lip*1.5],[r+wall*1.5,H-lip*.55],[r+wall,H],[r-wall*.25,H],[r-wall*.4,H-lip],[r-wall*.4,b],[r-wall*1.6,b*.85],[0,b*.85]
 ].map(([x,y])=>new T.Vector2(x,y));
 const geom=new T.LatheGeometry(p,64),a=geom.attributes.position;
 for(let i=0;i<a.count;i++){const y=a.getY(i);if(y<H-lip*4||a.getZ(i)>0)continue;const angle=Math.atan2(a.getX(i),-a.getZ(i));a.setY(i,y-lip*.62*Math.exp(-angle*angle/.035)*Math.max(0,(y-H+lip*4)/(lip*4)));}
 geom.computeVertexNormals();geom.computeBoundingBox();const o=visual(new T.Mesh(geom,coating));o.name='Borosilikat · grifflose Glashülle';o.renderOrder=4;return o;
}
export function etchedCapacity(caption,r,H){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const p=c.getContext('2d');
 p.clearRect(0,0,1024,512);p.textAlign='center';p.textBaseline='middle';p.font='bold 260px Arial, sans-serif';p.strokeStyle='#46676b';p.lineWidth=12;p.strokeText(caption,512,256,900);p.fillStyle='#f5f7e8';p.fillText(caption,512,256,900);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 // Exactly the glyph silhouette, not a white badge or scale. Bevel and
 // roughness of etched lettering from a Sobel derivative of its alpha.
 const mask=p.getImageData?.(0,0,1024,512),n=document.createElement('canvas'),q=document.createElement('canvas');n.width=q.width=512;n.height=q.height=256;
 const ng=n.getContext('2d'),rg=q.getContext('2d'),ni=ng.createImageData(512,256),ri=rg.createImageData(512,256);
 const at=(x,y)=>mask?.data?.[(Math.min(511,Math.max(0,y*2))*1024+Math.min(1023,Math.max(0,x*2)))*4+3]/255||0;
 if(ni&&ri)for(let y=0;y<256;y++)for(let x=0;x<512;x++){const dx=at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1),dy=at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1),l=Math.hypot(dx*.35,dy*.35,1),i=(y*512+x)*4,a=at(x,y);ni.data[i]=127.5*(1-dx*.35/l);ni.data[i+1]=127.5*(1-dy*.35/l);ni.data[i+2]=127.5*(1+1/l);ni.data[i+3]=255;ri.data[i]=ri.data[i+1]=ri.data[i+2]=Math.round(80+140*a);ri.data[i+3]=255;}
 if(ni&&ri){ng.putImageData(ni,0,0);rg.putImageData(ri,0,0);}
 const h=Math.min(H*.36,.125),arc=Math.min(1.45,h*2/r),m=new T.MeshStandardMaterial({map:texture,normalMap:new T.CanvasTexture(n),roughnessMap:new T.CanvasTexture(q),normalScale:new T.Vector2(.6,.6),color:0xf7f7e9,roughness:1,metalness:.12,emissive:0x39494a,emissiveIntensity:.2,transparent:true,alphaTest:.035,depthWrite:false,side:T.FrontSide});
 const mesh=visual(new T.Mesh(new T.CylinderGeometry(r+.016,r+.016,h,48,1,true,-arc/2,arc),m));mesh.position.y=H*.56;mesh.renderOrder=6;mesh.name='Lasergravur '+caption;mesh.userData.caption=caption;return mesh;
}
// Top-face marker used by the shader. Shared rim vertices receive the same
// offset as the top surface, so there is no seam in the rendered liquid.
export function markSurface(geo,N,K){const a=new Float32Array(geo.attributes.position.count);a.fill(1,(K+1)*N);geo.setAttribute('aFreeSurface',new T.BufferAttribute(a,1));}
export function waterAppearance(color,r,H,base=0){
 const u={uTime:{value:0},uSlosh:{value:0},uRadius:{value:r},uHeight:{value:H},uBase:{value:base},uTop:{value:1}};
 const m=new T.MeshPhysicalMaterial({color,transparent:true,opacity:.84,roughness:.065,metalness:.04,clearcoat:.95,clearcoatRoughness:.045,envMapIntensity:1.05,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,emissive:color,emissiveIntensity:.045});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.vertexShader=`attribute float aFreeSurface; uniform float uTime,uSlosh,uRadius,uHeight,uBase,uTop; varying vec3 vWaterLoc; varying float vFree;
`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float rad=clamp(length(position.xz)/max(.0001,uRadius),0.,1.);float edge=pow(rad,12.);
  float wave=sin(rad*20.-uTime*8.)*(1.-rad)*.0022+sin(uTime*9.)*position.x*.035+cos(uTime*7.)*position.z*.024;
  float meniscus=uRadius*.020*(edge-.142857);
  transformed.y=clamp(transformed.y+aFreeSurface*uTop*(meniscus+uSlosh*wave),uBase,uHeight);
  vWaterLoc=transformed;vFree=aFreeSurface*uTop;`);
  s.fragmentShader=`uniform float uTime,uSlosh,uRadius,uHeight,uBase;varying vec3 vWaterLoc;varying float vFree;
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float depth=clamp((vWaterLoc.y-uBase)/max(.001,uHeight-uBase),0.,1.);
 diffuseColor.rgb*=mix(vec3(.46,.72,.79),vec3(1.02,1.12,1.17),depth);
 float ring=sin(length(vWaterLoc.xz)/max(.001,uRadius)*38.-uTime*7.);
 diffuseColor.rgb+=vec3(.028,.065,.08)*vFree*uSlosh*(ring*.5+.5);
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 float slope=cos(length(vWaterLoc.xz)/max(.001,uRadius)*38.-uTime*7.)*vFree*uSlosh*.075;
 normal=normalize(normal+vec3(slope,slope*.45,0.));`);
 };
 m.customProgramCacheKey=()=> 'school-water-surface-v1';return {material:m,uniforms:u,previous:0,energy:0,update(t,agitation,top=true){const dt=Math.max(0,Math.min(.12,t-this.previous));this.previous=t;this.energy=Math.max(agitation,this.energy*Math.exp(-dt*3.7));u.uTime.value=t;u.uSlosh.value=this.energy;u.uTop.value=top?1:0;}};
}
export function streamMaterial(color){
 const u={uTime:{value:0}},m=new T.MeshPhysicalMaterial({color,transparent:true,opacity:.84,roughness:.07,clearcoat:.95,clearcoatRoughness:.05,metalness:.035,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vJet;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvJet=position;');s.fragmentShader='varying vec3 vJet;uniform float uTime;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat wave=sin(vJet.y*125.+uTime*15.+sin(vJet.x*90.));normal=normalize(normal+vec3(wave*.14,0.,wave*.06));');};m.customProgramCacheKey=()=> 'school-water-jet-v1';return {material:m,uniforms:u};
}
// One Points pass for an entire flowing stream and the splash at its end.
export function splashPoints(parent,count=34){
 const pos=new Float32Array(count*3),seed=new Float32Array(count);for(let i=0;i<count;i++)seed[i]=(i*.61803398875)%1;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('aSeed',new T.BufferAttribute(seed,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uColor:{value:new T.Color(0x9cecff)},uTime:{value:0}},vertexShader:`attribute float aSeed;varying float vA;uniform float uTime;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vA=.38+.42*sin(aSeed*31.+uTime*12.)*sin(aSeed*31.+uTime*12.);gl_PointSize=clamp(13./max(1.,-mv.z),2.,7.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform vec3 uColor;varying float vA;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float bubble=(1.-smoothstep(.7,1.,r))*(.4+.6*smoothstep(.32,.72,r));gl_FragColor=vec4(mix(uColor,vec3(1.),.52),bubble*vA);
 #include <colorspace_fragment>
 }`});
 const node=visual(new T.Points(geo,m));node.visible=false;node.frustumCulled=false;parent.add(node);
 const p=new T.Vector3();return {node,hide(){node.visible=false;},show(curve,end,time,color){m.uniforms.uTime.value=time;m.uniforms.uColor.value.setHex(color);node.visible=true;for(let i=0;i<count;i++){let phase=(time*2.6+i*.381966)%1,ang=i*2.399963;if(i<count*.53){curve(phase,p);p.x+=Math.cos(ang)*.022*phase;p.z+=Math.sin(ang)*.022*phase;}else{p.copy(end);let radius=.11*phase;p.x+=Math.cos(ang)*radius;p.z+=Math.sin(ang)*radius;p.y+=Math.sin(Math.PI*phase)*.075;}pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;}geo.attributes.position.needsUpdate=true;}};
}
export function caustic(parent,r,top=.8){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:{value:0},uAmount:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vUv;uniform float uTime,uAmount;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float a=atan(p.y,p.x);float w=sin(29.*r+4.*sin(a*5.+uTime*.75)+2.*sin(a*9.-uTime*.5));float c=pow(max(0.,w),9.);float fade=(1.-smoothstep(.35,1.,r))*smoothstep(.08,.35,r);gl_FragColor=vec4(.15,.75,1.,fade*c*uAmount*.22);
 #include <colorspace_fragment>
 }`});
 const mesh=visual(new T.Mesh(new T.PlaneGeometry(r*3.05,r*3.05),m)),loc=new T.Vector3();mesh.rotation.x=-Math.PI/2;mesh.visible=false;mesh.renderOrder=1;parent.add(mesh);
 return {mesh,update(group,amount,t,height=top){parent.worldToLocal(group.getWorldPosition(loc));mesh.visible=amount>.0001&&Math.abs(loc.x)<2.3&&Math.abs(loc.z)<1.03&&loc.y>=height-.03&&loc.y<height+1.3;mesh.position.set(loc.x,height+.006,loc.z);m.uniforms.uTime.value=t;m.uniforms.uAmount.value=amount;}};
}
