// Nur beim Startketten-Test: alle Three.js-Geometrien/Materialien sind echt;
// der GPU-Renderer und die Browser-Canvas-Ausgabe sind ein Testdouble.
export * from '../../vendor/three.module.min.js?real-three';
import {Color} from '../../vendor/three.module.min.js?real-three';
export class WebGLRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.shadowMap={autoUpdate:true};this.capabilities={getMaxAnisotropy:()=>8};this.target=null;this.autoClear=true;this.color=new Color(0);this.alpha=1;}
 setPixelRatio(){}
 setSize(w,h){this.domElement.width=w;this.domElement.height=h;}
 setAnimationLoop(fn){this.loop=fn;}
 getRenderTarget(){return this.target;}
 setRenderTarget(t){this.target=t;}
 getClearColor(c){return c.copy(this.color);}
 getClearAlpha(){return this.alpha;}
 setClearColor(c,a){this.color.set(c);this.alpha=a;}
 getDrawingBufferSize(v){return v.set(this.domElement.width||960,this.domElement.height||600);}
 render(){}
}
