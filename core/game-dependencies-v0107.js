// Die 3D-Engine und die bestehenden Rätsel erst beim Levelstart laden.
// Das Hauptmenü hängt bewusst nicht von diesem Modulgraphen ab.
export {freshFactory,pick} from './run-variation.js';
export {FIGURES} from './tangram-model.js';
export {SOMA_TARGETS} from './soma-model.js';
export {LabEngine,THREE} from './lab-engine.js';
export {table,screen,box,material,text,V} from './stations3d.js';
export {buildSoma} from '../levels/soma-room.js';
export {buildTangram} from '../levels/tangram-room.js';
export {buildTutorial,tutorialSteps,searchResearch,RESEARCH} from '../levels/tutorial-room.js?v=0.10.6';
export {buildSpatial,stationInfo} from '../levels/spatial-room.js?v=0.10.7';
export {instructionPanel} from './spatial-station.js';
