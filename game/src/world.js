import { WORLD, COLORS } from './config.js';
import { mulberry32, between, choose, hash2 } from './random.js';
export function groundHeight(x,z) {
  const ellipse=Math.hypot((x-340)/1300,(z-350)/1750);
  let main=155*(1-ellipse)+35*Math.sin(x*.0035)*Math.sin(z*.003);
  main=Math.min(main,230);
  if(Math.abs(x)<340&&z>-1300&&z<850){
    const weight=Math.min(1,(340-Math.abs(x))/130,(z+1300)/200,(850-z)/200);
    main=main*(1-weight)+8*weight;
  }
  const volcano=370*(1-Math.hypot((x+1650)/720,(z-2350)/750));
  const isle=110*(1-Math.hypot((x-2150)/650,(z-1900)/850));
  return Math.max(-8,main,volcano,isle);
}
export const isWater=(x,z)=>groundHeight(x,z)<0;
export function onRunway(x,z) { return Math.abs(x)<29&&z>-950&&z<450; }
export function createWorld(seed=1) {
  const rng=mulberry32(seed), terrain=[], houses=[], trees=[], clouds=[], waves=[];
  const height=groundHeight;
  for(let x=WORLD.min;x<WORLD.max;x+=WORLD.mesh){
    for(let z=WORLD.min;z<WORLD.max;z+=WORLD.mesh){
      const d=WORLD.mesh, vertices=[[x,height(x,z),z],[x+d,height(x+d,z),z],[x+d,height(x+d,z+d),z+d],[x,height(x,z+d),z+d]];
      if(vertices.every(v=>v[1]<-1))continue;
      for(const ids of [[0,1,2],[0,2,3]]){
        const points=ids.map(i=>vertices[i]), y=points.reduce((n,v)=>n+v[1],0)/3;
        const grey=x<-850&&z>1500;
        let color=grey?choose(rng,['#7a8584','#89918a','#686f70','#9a9c8f']):choose(rng,['#79a46c','#6c9963','#86ac73','#638b60','#739b69']);
        if(y<14&&!(Math.abs(x)<310&&z>-1180&&z<700))color=choose(rng,['#d6c78e','#e1d29e','#c9c28c']);
        terrain.push({points:points.map(p=>[p[0],Math.max(-2,p[1]),p[2]]),color});
      }
    }
  }
  for(let i=0;i<105;i++){
    const x=between(rng,560,1120),z=between(rng,-40,850),y=height(x,z);
    if(y<12)continue;
    houses.push({x,y,z,w:between(rng,12,25),d:between(rng,13,28),h:between(rng,10,23),roof:choose(rng,['#ba6650','#cd7858','#a75346']),wall:choose(rng,['#eee8cf','#fff1d8','#dedec8'])});
  }
  for(let i=0;i<190;i++){
    const x=between(rng,-1000,1700),z=between(rng,-700,2100),y=height(x,z);
    if(y>18&&!(Math.abs(x)<210&&z<700)&&!(x>500&&x<1200&&z<950)) trees.push({x,y,z,h:between(rng,9,20)});
  }
  for(let i=0;i<32;i++)clouds.push({x:between(rng,-4100,4500),y:between(rng,520,900),z:between(rng,-3200,4700),size:between(rng,85,220),phase:rng()});
  for(let i=0;i<360;i++){
    const x=between(rng,-3800,4200),z=between(rng,-3500,4300);
    if(isWater(x,z))waves.push({x,z,w:between(rng,12,52)});
  }
  const rings=[
    {x:0,y:85,z:670},{x:200,y:130,z:1260},{x:770,y:175,z:1650},
    {x:1440,y:165,z:1490},{x:1710,y:130,z:830},{x:1540,y:125,z:100},
    {x:1040,y:140,z:-400},{x:480,y:115,z:-600},
  ];
  rings.forEach((r,i)=>{const prev=i?rings[i-1]:{x:0,z:0};r.yaw=Math.atan2(r.x-prev.x,r.z-prev.z);});
  const zones=[{name:'HARBOUR',x:1100,z:200},{name:'MARKET',x:1050,z:500},{name:'HILL CLINIC',x:950,z:750}].map(v=>({...v,y:height(v.x,v.z)+1,done:false}));
  return {seed,terrain,houses,trees,clouds,waves,rings,zones,lighthouse:{x:1290,z:670,y:Math.max(3,height(1290,670))},height,isWater,onRunway,noise:(x,z)=>hash2(x,z,seed)};
}
