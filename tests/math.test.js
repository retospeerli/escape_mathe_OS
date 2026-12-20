import test from 'node:test';
import assert from 'node:assert/strict';
import {gcd,lcm,prime,factors,frac,eqFrac,readFrac,cardMatch} from '../core/math.js';
import {clean,encrypt,token} from '../core/crypto.js';
import {CAMPAIGNS} from '../config.js';
test('Mathematik: ggT und kgV stimmen mit Brute Force überein',()=>{for(let a=1;a<=100;a++)for(let b=1;b<=100;b++){let g=1;for(let i=1;i<=Math.min(a,b);i++)if(a%i===0&&b%i===0)g=i;assert.equal(gcd(a,b),g);assert.equal(lcm(a,b),a*b/g)}});
test('Primzahlen und Primfaktoren',()=>{assert.equal(Array.from({length:100},(_,i)=>i+1).filter(prime).length,25);for(let n=2;n<=500;n++){const f=factors(n);assert.equal(f.reduce((a,b)=>a*b,1),n);assert.ok(f.every(prime))}});
test('Bruchantworten sind exakt und vollständig gekürzt',()=>{assert.ok(eqFrac('2/3',10,15,true));assert.ok(!eqFrac('4/6',2,3,true));assert.ok(eqFrac('4/6',2,3));assert.ok(!readFrac('1/0'));assert.deepEqual(frac(84,126),[2,3]);assert.ok(eqFrac('1',12,12,true))});
test('3 × 10 Levels, alle freigeschaltet, eindeutige Wörter und personalisierte Codes',()=>{assert.equal(CAMPAIGNS.length,3);assert.ok(CAMPAIGNS.every(c=>c.levels.length===10));const levels=CAMPAIGNS.flatMap(c=>c.levels);assert.equal(levels.filter(x=>x.available).length,30);assert.equal(new Set(levels.map(x=>x.word)).size,30);assert.equal(encrypt('ATTACKATDAWN','LEMON'),'LXFOPVEFRNHR');assert.equal(clean('Änne Ö ü'),'AENNEOEUE');assert.notEqual(token(levels[1],'MATHETEST'),token(levels[1],'SCHUELER'))});
