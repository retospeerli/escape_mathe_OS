// Erzeugt den auslieferbaren ES-Modul-Bundle der Hologramme aus den
// acht Originalmodulen. Die Quellmodule bleiben separat bearbeitbar.
// So kann ein unvollständiges Update nicht einzelne Hologrammmodule mischen.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const base=new URL('../levels/',import.meta.url);
const modules=[
 ['figurative-maths','lessonMath','FIBONACCI FIBONACCI_ANSWERS ODD_TERMS ODD_SUM NUMBER_COLORS fibonacciTiles FIB_TILES arcPoint FIB_STEP FIB_DURATION CONE_DURATION SPIRAL_TOTAL fibonacciFrame ODD_STEP ODD_DURATION oddCells oddFrame FALL_GRAVITY FALL_DT FALL_UNIT FALL_TOTAL fallFrame GOLDEN_ANGLE CONE_COUNT conePoints spiralFamilies coneFrame LESSONS lessonFor'],
 ['hologram-visuals','visuals','V GLOW_LAYER ghost decor glow mesh lightMat ring studioMap label ghostCarry clipLine clipLineInto hologramMaterial coneMaterial magicSparkTexture coneSparks hudMaterial grabMagic HologramAudio batchDecor SelectiveHologramBloom'],
 ['hologram-nets','nets','BODY_NAMES POLYHEDRA getNetModels polyGeometry foldNet'],
 ['holographic-glass-board','glassBoard','GRAPH_FUNCTIONS GLASS_PAGES HolographicGlassBoard'],
 ['planar-holograms','planar','PLANAR_NAMES THEOREM_KINDS makePlanarModel makeFlatFigure'],
 ['hologram-projector','projector','HologramProjector'],
 ['natural-spirals','natural','PHOTO_SIZE PHOTO_CROP PHOTO_RECT REFERENCE_RECT PHOTO_FAMILIES NATURAL_ASSETS NATURAL_DURATION naturalFrame photoPoint sampledPhotoPath makePhotoPlane'],
 ['local-glb','glb','parseLocalGLB createNaturalModel loadNaturalModel makeConeSpirals'],
 ['ammonite-projection','ammonite','AMMONITE_COLORS AMMONITE_DEFAULTS AMMONITE_TILES shellSurface createAmmoniteOverlay'],
 ['figurative-projection','figProjection','FigurativeProjection'],
 ['figurative-board','figBoard','FigurativeBoardLesson'],
 ['geometry-holograms','geometry','HolographicGlassBoard HologramProjector GEOMETRY_LAYOUT TUTORIAL_LAYOUT hologramLayout installGeometryHolograms']
];
const available=new Map();
let out='// GENERATED — node scripts/build-holograms.mjs. Nicht direkt bearbeiten.\n// Escape the Maths: Hologramm-Lernwerkzeuge (atomare Auslieferung).\nimport * as T from \'../vendor/three.module.min.js\';\n';
for(const [file,ns,keys] of modules){
 let source=readFileSync(new URL(file+'.js',base),'utf8');
 source=source.replace(/^import \* as T from '\.\.\/vendor\/three\.module\.min\.js';\r?\n/gm,'');
 source=source.replace(/^import \{([^}]+)\} from '\.\/([^']+)\.js';\r?\n/gm,(_,names,dep)=>{
  if(!available.has(dep))throw new Error('Unbekannte Importreihenfolge: '+file+' -> '+dep);
  return 'const {'+names+'}='+available.get(dep)+';\n';
 });
 source=source.replace(/^export \{[^}]+\};\r?\n/gm,'').replace(/^export (?=(?:const|class|function|async function) )/gm,'');
 if(/^(import|export)\s/m.test(source))throw new Error('Nicht unterstütztes Modul: '+file);
 out+='\n// '+file+'.js\nconst '+ns+'=(()=>{\n'+source+'\nreturn {'+keys.split(' ').join(',')+'};\n})();\n';
 available.set(file,ns);
}
out+='\nexport const {HolographicGlassBoard,HologramProjector,GEOMETRY_LAYOUT,TUTORIAL_LAYOUT,hologramLayout,installGeometryHolograms}=geometry;\nexport const {LESSONS,lessonFor}=lessonMath;\n';
const destination=fileURLToPath(new URL('holograms-v01010.js',base));
if(process.argv.includes('--check')){
 if(readFileSync(destination,'utf8')!==out)throw new Error('Hologramm-Bundle ist veraltet. node scripts/build-holograms.mjs ausführen.');
}else writeFileSync(destination,out);
