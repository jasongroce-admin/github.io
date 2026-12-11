// Authored encounter timing. Tuples are seconds, enemy, count, entry lane, side.
const SAND = [
  [2,'scout',3,1,1],[5,'skimmer',3,0,1],[9,'convoy',2,1,1],
  [12,'supply',1,1,1],[14,'skimmer',3,2,-1],[17,'turret',1,1,-1],
  [21,'interceptor',4,1,1],[25,'convoy',2,1,-1],[28,'skimmer',4,0,1],
  [31,'resupply',1,1,1],[33,'battery',1,1,1],[36,'scout',4,2,-1],[40,'convoy',3,1,1],
  [44,'interceptor',4,1,1],[48,'skimmer',3,2,-1],[52,'bunker',1,1,1],
  [56,'skimmer',4,0,1],[60,'disc',3,1,-1],
];
const FROST = [
  [2,'sentry',2,1,1],[5,'scout',3,0,1],[8,'tender',1,2,-1],
  [12,'supply',1,1,1],[14,'disc',3,1,1],[18,'sentry',2,1,-1],
  [22,'tender',1,0,1],[25,'interceptor',3,2,-1],[29,'battery',1,1,1],
  [33,'drone',4,2,-1],[35,'resupply',1,1,1],[37,'sentry',2,1,-1],[41,'tender',1,2,-1],
  [45,'disc',3,1,1],[49,'bunker',1,1,1],[53,'tender',2,1,1],
  [58,'sentry',2,1,-1],[61,'drone',4,0,1],[65,'interceptor',4,1,1],
];
export const authoredWaves=index=>(index===1?SAND:index===2?FROST:[]).map(([t,kind,count,pattern,side])=>({t,kind,count,pattern,side}));
export const sectorRules=[
  {bossName:'River Fortress', help:'Bomb the gold reactor.'},
  {bossName:'Canyon Gate', help:'Short, alternating salvos. Bomb the gold reactor.', fireBeat:.84},
  {bossName:'Glacier Relay', help:'The blue shield blocks bombs. Hit the reactor when it turns gold.', fireBeat:1.22},
];
