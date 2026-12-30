import {V,SelectiveHologramBloom} from './hologram-visuals.js';
import {HolographicGlassBoard} from './holographic-glass-board.js';
import {HologramProjector} from './hologram-projector.js';
export {HolographicGlassBoard,HologramProjector};
// Tangram in v0.8.6 / v0.8.7 steht bei [0,0]. Die ursprünglichen
// Geometriestationen belegen die Seitenwände, die neuen Geräte die
// beiden freien vorderen Viertel. SOMA (optional) im hinteren linken.
export const GEOMETRY_LAYOUT=Object.freeze({soma:Object.freeze([-5.8,-5.0]),board:Object.freeze([-5.35,2.0,4.7]),projector:Object.freeze([5.35,0,4.7]),tableZ:7.45});
export function installGeometryHolograms(ctx){
 const e=ctx.engine,board=new HolographicGlassBoard(e,{position:V(...GEOMETRY_LAYOUT.board)}),projector=new HologramProjector(e,{position:V(...GEOMETRY_LAYOUT.projector),tableZ:GEOMETRY_LAYOUT.tableZ}),bloom=new SelectiveHologramBloom(e);
 ctx.updates.push(dt=>{board.update(dt);projector.update(dt);});
 const previous=e.levelCleanup;e.setCleanup(()=>{try{bloom.dispose();board.dispose();projector.dispose();}finally{previous?.();}});
 return {board,projector,bloom};
}
