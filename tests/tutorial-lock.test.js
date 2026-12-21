import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// v0.8.4: ausschliesslich das von Reto beauftragte Tutorial-Wasserwerk neu gesperrt.
const locked={
  'levels/tutorial-water-v084.js':'c7ae27a4cdb5133d558c5705850e3680c03c0a8887fbbdd3ccab5813f6cebad8',
  'levels/tutorial-workbenches.js':'d3ebbb633326f03754b342e13777bad32574330577db2b02343911f66efefae6',
  'levels/liquid-lab-tutorial-v083.js':'e0dbd34ebf8849ee3ed9d04a145ac75992c739d64f7e3622ab486a7b1c266e9e',

  'core/spatial-station-tutorial-v080.js':'c85a0909aaf7d4d33c54264b9fd7cfeea78762f6674a1f1cbb9d65bf2c96b5f1',
  'levels/spatial-machines-tutorial-v080.js':'70d60d00ebe53572aafd909b3b55a09edc69aafecb7a233b7be0c3624dc8a903',
  'levels/liquid-lab-tutorial-v080.js':'0628ea994a4877379d1532ff5b45630091a9acca9faa209684c0a19ca0d5afb7',
  'levels/tutorial-room.js':'c3c535b492773e3bbdfcd3b7a92a1f4a7c6caaca9ba8a79c516eac2fef610351',
  'core/lab-engine.js':'b4a8b71e6430a3003cbec313bd643c5aebbc85e21b23ad86722702fd330a668c',
  'core/stations3d.js':'4a72cfb3dc4397b9581ad9f9a4038e27c015213954168ee204afdff8b75b0a01',
  'core/run-variation.js':'ac464d926808ac7e79e413b13cc3f1ca74f71dbe301dafc22cde2ce5c0d28820',
  'core/convex-collision.js':'5fa475683f3a273fd1b0e3ba92f080b51222c4f3775334bd98d55c64316eb102',
  'levels/soma-room.js':'d055dd14b6b101cb87b88f75d34ec56f5efc904b86e0edc901d5a6c50814e8aa',
  'levels/tangram-room.js':'f739a718a2d985d79f81975b562609d1077c52e84c9264ada0b72d5d99ffb78a',
  'core/soma-model.js':'a7e3b1e94609e50bc2d5f781ff5d14b3737acfd0edd2e5ba6fa905f2a1e46459',
  'core/tangram-model.js':'d166d813670ea9bdde6aec10fd952213af1339c69b52adf0b697e64e1adb0791',
  'components/soma-geometry.js':'8f85ae93a62755b14c10a9de988db10d04ba128735d355edc2a73c4e42e63031',
};
test('Gameplay-Tutorial v0.8.4 und Goldstandard: eingefrorene Quelldateien unverändert',()=>{
 for(const [file,expected] of Object.entries(locked)){
  const actual=createHash('sha256').update(readFileSync(new URL('../'+file,import.meta.url))).digest('hex');
  assert.equal(actual,expected,file+' ist geschützt');
 }
});
