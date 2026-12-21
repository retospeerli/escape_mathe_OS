// Die Stationen werden durch die räumliche Raumregistrierung gebaut.
import {buildSpatial,stationInfo} from './spatial-room.js';
export {jugRounds,jugStep} from './jugs-room.js';
export const names=stationInfo('fractions').map(s=>s.name);
export const buildFractions=ctx=>buildSpatial(ctx,'fractions');
