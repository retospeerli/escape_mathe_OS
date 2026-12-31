import {V,SelectiveHologramBloom} from './hologram-visuals.js';
import {HolographicGlassBoard} from './holographic-glass-board.js';
import {HologramProjector} from './hologram-projector.js';
import {FigurativeBoardLesson} from './figurative-board.js';
export {HolographicGlassBoard,HologramProjector};
// Fester Lernbereich in sämtlichen 33 Räumen (28 × 28 m).
// Die Projektionen liegen symmetrisch im Zentrum. Die Tür bleibt auf −Z.
export const GEOMETRY_LAYOUT=Object.freeze({
 board:Object.freeze([-3.8,2.12,0]),projector:Object.freeze([3.8,0,0]),
 tangram:Object.freeze([-5.2,-9.0]),soma:Object.freeze([5.2,-9.0]),
 boardScale:1.12,projectorScale:1.12,boardYaw:0,projectorYaw:Math.PI,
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
export function installGeometryHolograms(ctx,{module='geometry',tutorialBodies=null,lessonKind=null}={}){
 const e=ctx.engine,tutorial=!!tutorialBodies,l=hologramLayout(e.roomHalf,{tutorial,module});
 const board=new HolographicGlassBoard(e,{position:V(...l.board),scale:l.boardScale,yaw:l.boardYaw});
 const projector=new HologramProjector(e,{position:V(...l.projector),tableZ:l.tableZ,tableX:l.tableX,yaw:l.projectorYaw,scale:l.projectorScale,table:l.table,standalone:!l.table&&!tutorial&&!lessonKind,lesson:!!lessonKind});
 if(tutorial){
  projector.externalTutorial=true;
  for(const body of tutorialBodies.bodies)projector.addExistingBody(body,body.userData.tutorialBody,()=>ctx.completed.has('bodies'));
  projector.setInfo();
 }
 const lesson=lessonKind?new FigurativeBoardLesson(ctx,board,projector,lessonKind):null;
 if(lesson)board.setLesson(lesson);
 const bloom=new SelectiveHologramBloom(e);
 ctx.updates.push(dt=>{lesson?.update(dt);board.update(dt);projector.update(dt);});
 const previous=e.levelCleanup;e.setCleanup(()=>{try{lesson?.dispose();bloom.dispose();board.dispose();projector.dispose();}finally{previous?.();}});
 return {board,projector,bloom,lesson,layout:l};
}
