import {buildSpatial,stationInfo} from './spatial-room.js';
export const names=stationInfo('primes').map(s=>s.name);
export const buildPrimes=ctx=>buildSpatial(ctx,'primes');
