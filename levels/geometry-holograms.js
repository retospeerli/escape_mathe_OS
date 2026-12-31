import {V,SelectiveHologramBloom} from './hologram-visuals.js';
import {HolographicGlassBoard} from './holographic-glass-board.js';
import {HologramProjector} from './hologram-projector.js';
import {FigurativeBoardLesson} from './figurative-board.js';
export {HolographicGlassBoard,HologramProjector};
// Fester Lernbereich in sämtlichen 33 Räumen (28 × 28 m).
// Die Projektionen flankieren die Beamerleinwand (+Z) und blicken zur Raummitte.
// Die Tür und Bauplatten bleiben auf −Z. Nur die Position/Ausrichtung der Werkzeuge ändert sich.
const MEDIA_X=5.15,MEDIA_Z=9.0,INWARD=Math.atan2(MEDIA_X,MEDIA_Z);
export const GEOMETRY_LAYOUT=Object.freeze({
 board:Object.freeze([-MEDIA_X,2.12,MEDIA_Z]),projector:Object.freeze([MEDIA_X,0,MEDIA_Z]),
 tangram:Object.freeze([-5.2,-9.0]),soma:Object.freeze([5.2,-9.0]),
 boardScale:1.12,projectorScale:1.12,boardYaw:Math.PI-INWARD,projectorYaw:INWARD,
 tableX:7.6,tableZ:4.2
});
export const TUTORIAL_LAYOUT=Object.freeze({
 numbers:Object.freeze([-11.75,5.8,Math.PI/2]),bodies:Object.freeze([-11.75,-5.8,Math.PI/2]),
 shapes:Object.freeze([11.75,-5.8,-Math.PI/2]),mental:Object.freeze([11.75,5.8,-Math.PI/2]),
 liquid:Object.freeze([-11.75,0,Math.PI/2]),tangram:GEOMETRY_LAYOUT.tangram,soma:GEOMETRY_LAYOUT.soma
});
export function hologramLayout(roomHalf,{tutorial=false,module='geometry'}={}){
 return {...GEOMETRY_LAYOUT,table:!tutorial&&['geometry','volume'].includes(module)};
}
export function installGeometryHolograms(ctx,{module='geometry',tutorialBodies=null,tutorialShapes=null,lessonKind=null}={}){
 const e=ctx.engine,tutorial=!!tutorialBodies,l=hologramLayout(e.roomHalf,{tutorial,module});
 const board=new HolographicGlassBoard(e,{position:V(...l.board),scale:l.boardScale,yaw:l.boardYaw});
 const projector=new HologramProjector(e,{position:V(...l.projector),tableZ:l.tableZ,tableX:l.tableX,yaw:l.projectorYaw,scale:l.projectorScale,table:l.table,standalone:!l.table&&!tutorial&&!lessonKind,lesson:!!lessonKind});
 if(tutorial){
  projector.externalTutorial=true;
  for(const body of tutorialBodies.bodies)projector.addExistingBody(body,body.userData.tutorialBody,()=>ctx.completed.has('bodies'));
  for(const card of tutorialShapes?.cards||[])projector.addExistingBody(card.root,card.id,()=>ctx.completed.has('shapes'));
  projector.setInfo();
 }
 if(!tutorial&&module==='geometry')projector.makeTheoremCards(l.tableX-5.15,l.tableZ);
 const lesson=lessonKind?new FigurativeBoardLesson(ctx,board,projector,lessonKind):null;
 if(lesson)board.setLesson(lesson);
 const bloom=new SelectiveHologramBloom(e);
 // Audio also fades when gameplay is paused or the room is completed.
 bloom.beforeRender=()=>board.syncAudio();
 ctx.updates.push(dt=>{lesson?.update(dt);board.update(dt);projector.update(dt);});
 const previous=e.levelCleanup;e.setCleanup(()=>{try{lesson?.dispose();bloom.dispose();board.dispose();projector.dispose();}finally{previous?.();}});
 return {board,projector,bloom,lesson,layout:l};
}
