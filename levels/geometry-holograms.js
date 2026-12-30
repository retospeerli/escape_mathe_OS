import {V,SelectiveHologramBloom} from './hologram-visuals.js';
import {HolographicGlassBoard} from './holographic-glass-board.js';
import {HologramProjector} from './hologram-projector.js';
import {FigurativeBoardLesson} from './figurative-board.js';
export {HolographicGlassBoard,HologramProjector};
// Die bisherige Level-4-Aufstellung bleibt unverändert.
export const GEOMETRY_LAYOUT=Object.freeze({soma:Object.freeze([-5.8,-5.0]),board:Object.freeze([-5.35,2.0,4.7]),projector:Object.freeze([5.35,0,4.7]),tableZ:7.45});
// Die zentralen Bauplatten/Tische sind Bestand. In jedem Raum nutzen die
// Lernprojektionen die vorderen freien Viertel; VOR den Wandstationen,
// nie auf deren Ablagefläche. Kleine Räume erhalten kompaktere Geräte.
export function hologramLayout(roomHalf,{tutorial=false,module='geometry'}={}){
 if(tutorial)return {board:[-3.65,1.90,5.85],projector:[3.65,0,5.75],tableZ:null,boardScale:.67,projectorScale:.77,table:false};
 if(module==='geometry')return {...GEOMETRY_LAYOUT,boardScale:1,projectorScale:1,table:true};
 if(module==='volume')return {board:[-5.0,2.0,4.55],projector:[5.0,0,4.55],tableZ:7.25,boardScale:.95,projectorScale:.95,table:true};
 const compact=roomHalf<9.6,dx=roomHalf*.39,z=roomHalf*.52;
 return {board:[-dx,1.93,z],projector:[dx,0,z],tableZ:null,boardScale:compact?.73:.85,projectorScale:compact?.76:.84,table:false};
}
export function installGeometryHolograms(ctx,{module='geometry',tutorialBodies=null,lessonKind=null}={}){
 const e=ctx.engine,tutorial=!!tutorialBodies,l=hologramLayout(e.roomHalf,{tutorial,module});
 const board=new HolographicGlassBoard(e,{position:V(...l.board),scale:l.boardScale});
 const projector=new HologramProjector(e,{position:V(...l.projector),tableZ:l.tableZ??0,scale:l.projectorScale,table:l.table,standalone:!l.table&&!tutorial&&!lessonKind,lesson:!!lessonKind});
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
