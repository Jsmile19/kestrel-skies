import { COLORS, TAU, clamp, heading, formatTime, wrap } from './config.js';
import { targetFor, totalScore, rankName, BRIEFINGS } from './missions.js';
const ink='#102b38', cream='#f4efd9',cyan='#9fdfd5',dim='#8eaaa9',gold='#ffd182';
function text(c,s,x,y,size=14,color=cream,weight=400,align='left'){
  c.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);c.textAlign='left';
}
function path(c,pts,color,width=1,fill=false){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));if(fill)c.closePath();c.strokeStyle=color;c.lineWidth=width;if(fill){c.fillStyle=color;c.fill();}else c.stroke();}
function plate(c,x,y,w,h,alpha=.84){c.fillStyle=`rgba(14,39,50,${alpha})`;c.fillRect(x,y,w,h);c.strokeStyle='#98c8bd42';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}
function bar(c,x,y,w,h,fraction,color){c.fillStyle='#6f96963a';c.fillRect(x,y,w,h);c.fillStyle=color;c.fillRect(x,y,w*clamp(fraction,0,1),h);}
function dialBase(c,x,y,label){
  c.save();c.translate(x,y);c.fillStyle='#091e29';c.beginPath();c.arc(0,0,55,0,TAU);c.fill();c.strokeStyle='#43616a';c.lineWidth=3;c.stroke();c.strokeStyle='#b6d3c1';c.lineWidth=1;
  for(let i=0;i<40;i++){const a=i/40*TAU-Math.PI/2,r=i%5?47:43;path(c,[[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(a)*50,Math.sin(a)*50]],i%5?'#5f827f':'#d0d8bf');}
  text(c,label,0,29,9,dim,700,'center');
}
function needle(c,angle,length=39){path(c,[[Math.sin(angle+Math.PI)*7,-Math.cos(angle+Math.PI)*7],[Math.sin(angle)*length,-Math.cos(angle)*length]],gold,2);c.fillStyle=cream;c.beginPath();c.arc(0,0,3.2,0,TAU);c.fill();}
function instruments(c,p){
  const y=718;
  dialBase(c,457,y,'ATTITUDE');
  c.save();c.beginPath();c.arc(0,0,40,0,TAU);c.clip();c.rotate(p.roll);c.translate(0,p.pitch*90);
  c.fillStyle='#408ca0';c.fillRect(-100,-150,200,150);c.fillStyle='#a47d52';c.fillRect(-100,0,200,150);path(c,[[-100,0],[100,0]],cream,2);
  for(let i=-2;i<=2;i++)if(i)path(c,[[-12,i*12],[12,i*12]],'#d9dfcc',1);
  c.restore();path(c,[[-30,0],[-10,0],[-6,5],[6,5],[10,0],[30,0]],gold,2);c.restore();
  dialBase(c,587,y,'AIRSPEED / KT');
  for(let i=0;i<5;i++){const a=(-.75+i*.375)*Math.PI;text(c,String(i*40),Math.sin(a)*33,-Math.cos(a)*33+4,9,dim,400,'center');}
  needle(c,-.75*Math.PI+clamp(p.speed*1.94384/160,0,1)*1.5*Math.PI);text(c,Math.round(p.speed*1.94384).toString(),0,15,14,cream,700,'center');c.restore();
  dialBase(c,717,y,'ALTITUDE / FT');
  for(let i=0;i<10;i++){const a=i/10*TAU;text(c,String(i),Math.sin(a)*34,-Math.cos(a)*34+3,9,dim,400,'center');}
  const ft=Math.max(0,p.y*3.28084);needle(c,(ft%1000)/1000*TAU);needle(c,(ft%10000)/10000*TAU,22);c.restore();
  dialBase(c,847,y,'HEADING');c.save();c.rotate(-p.yaw);
  for(let i=0;i<8;i++){const a=i/8*TAU;const label=['N','NE','E','SE','S','SW','W','NW'][i];c.save();c.translate(Math.sin(a)*33,-Math.cos(a)*33);c.rotate(p.yaw);text(c,label,0,4,i%2?9:12,i===0?gold:cream,700,'center');c.restore();}
  c.restore();path(c,[[0,-23],[-5,10],[0,5],[5,10],[0,-23]],gold,1.5);c.restore();
}
export function drawHud(renderer,p,m,w,state,audio,input){
  const c=renderer.ctx,W=renderer.w,H=renderer.h;c.save();c.scale(W/1280,H/800);
  // Header: a restrained field-notebook identity, separated from flight information.
  plate(c,0,0,1280,75,.88);
  path(c,[[31,26],[49,34],[59,23],[55,41],[43,45],[31,26]],gold,1.5);
  text(c,'KESTREL',74,34,21,cream,700);text(c,'S K I E S',75,53,10,cyan,700);
  text(c,'AZURE COAST',1239,31,13,cream,700,'right');text(c,'K–7 COURIER  /  '+(audio.muted?'AUDIO OFF':'FLIGHT OPERATIONS'),1239,51,10,dim,400,'right');
  // Compass tape: true bearings at fifteen-degree intervals, moving beneath a fixed lubber.
  c.save();c.beginPath();c.rect(388,13,504,59);c.clip();
  const hdg=heading(p.yaw);
  for(let i=-8;i<=8;i++){
    const bearing=(Math.floor(hdg/15)+i)*15,delta=((bearing-hdg+540)%360)-180,x=640+delta*3;
    if(x<390||x>890)continue;
    const major=((bearing%90)+360)%90===0;
    path(c,[[x,48],[x,major?39:43]],'#9dc4bc',1);
    if(bearing%30===0){const h=((bearing%360)+360)%360;const lab=({0:'N',90:'E',180:'S',270:'W'})[h]??String(h).padStart(3,'0');text(c,lab,x,31,11,major?gold:dim,700,'center');}
  }
  c.restore();path(c,[[634,57],[646,57],[640,50]],gold,1,true);text(c,String(Math.round(hdg)).padStart(3,'0')+'°',640,91,16,cream,700,'center');
  const tag=['01  /  RING RUN','02  /  SUPPLY DROP','03  /  HOME LANDING'][m.index];
  const progress=m.index===0?`GATES ${m.ring} / 8`:m.index===1?`ZONES ${m.zones} / 3`:'RUNWAY 00  ·  NORTHBOUND';
  plate(c,30,103,292,89,.83);c.fillStyle=gold;c.fillRect(30,103,3,89);
  text(c,tag,47,127,11,gold,700);text(c,progress,47,153,m.index===2?15:20,cream,700);
  text(c,m.index===0?'FOLLOW THE GOLDEN GATES':m.index===1?'RELEASE BELOW 400 FT':'GEAR DOWN · 45–75 KT',47,177,10,cyan,700);
  plate(c,1084,103,166,70,.8);text(c,'SORTIE TIME',1101,126,10,dim,700);text(c,formatTime(m.time),1101,153,23,cream,700);
  // Revision pass: actionable landing guidance instead of only a runway waypoint.
  if(m.index===2&&!p.grounded){
    const along=Math.max(0,-950-p.z),desired=8+along*.0524+5;
    const error=(p.y-desired)*3.28084,aligned=Math.abs(wrap(p.yaw))<.12&&Math.abs(p.x)<25;
    const slope=Math.abs(error)<22?'ON GLIDE':error>0?'HIGH':'LOW';
    plate(c,1084,187,166,101,.82);text(c,'APPROACH DIRECTOR',1098,209,9,cyan,700);
    text(c,slope+(Math.abs(error)<22?'':` ${Math.abs(Math.round(error))} FT`),1098,234,15,Math.abs(error)<22?cyan:gold,700);
    text(c,!p.gear?'LOWER GEAR':p.speed*1.94384>75?'REDUCE SPEED':p.speed*1.94384<45?'ADD POWER':aligned?'CENTRELINE SET':'ALIGN NORTH / 000°',1098,259,10,cream,700);
    const x=1167,deflection=clamp(-p.x/3,-50,50);path(c,[[x-53,276],[x+53,276]],'#769c96',1);path(c,[[x,271],[x,281]],cream,1);path(c,[[x+deflection,271],[x+deflection-4,276],[x+deflection,281],[x+deflection+4,276],[x+deflection,271]],gold,1.3);
  }

  const target=targetFor(m,w,p);
  if(target){
    const dist=Math.hypot(target.x-p.x,target.z-p.z),proj=renderer.project([target.x,target.y,target.z]);
    const sx=proj?.x/W*1280,sy=proj?.y/H*800;
    const onscreen=proj&&sx>360&&sx<1060&&sy>155&&sy<535;
    if(onscreen){
      const y=sy-64;
      path(c,[[sx-7,y+24],[sx,y+31],[sx+7,y+24]],gold,1.5);
      text(c,target.name||'NEXT GATE',sx,y,11,gold,700,'center');text(c,`${Math.round(dist)} m`,sx,y+17,13,cream,700,'center');
    }else{
      const bearing=wrap(Math.atan2(target.x-p.x,target.z-p.z)-p.yaw);
      const x=clamp(640+Math.sin(bearing)*595,351,1209),y=clamp(340-Math.cos(bearing)*125,206,580);
      c.save();c.translate(x,y);c.rotate(bearing);path(c,[[0,-13],[-9,9],[0,4],[9,9],[0,-13]],gold,1.5);c.restore();
      text(c,`${target.name||'NEXT GATE'}  ${Math.round(dist)} m`,x,y+33,10,gold,700,'center');
    }
    if(m.index===1){plate(c,470,112,340,31,.8);text(c,`${target.name}   /   RANGE ${Math.round(dist)} m`,640,132,12,gold,700,'center');}
  }
  // Air data lives at the sides of the scene so that the gates stay clear.
  plate(c,30,330,126,112,.78);text(c,'AIRSPEED',45,351,10,cyan,700);text(c,Math.round(p.speed*1.94384).toString().padStart(2,'0'),44,397,43,cream,700);text(c,'KNOTS',47,420,10,dim,700);
  plate(c,1124,330,126,112,.78);text(c,'ALTITUDE',1139,351,10,cyan,700);text(c,Math.round(Math.max(0,p.y)*3.28084).toString(),1138,397,37,cream,700);text(c,'FEET MSL',1141,420,10,dim,700);
  const v=Math.round(p.vs*196.85);text(c,`V/S ${v>=0?'+':''}${v} ft/m`,1187,465,11,cream,700,'center');
  path(c,[[625,362],[633,366],[640,361],[647,366],[655,362]],'#e5eed17a',1);
  if(m.noticeTime>0){plate(c,345,603,590,31,.86);text(c,m.notice,640,623,12,gold,700,'center');}
  if(p.crashed){plate(c,440,240,400,100,.93);text(c,'AIRCRAFT LOST',640,279,25,'#f28c6c',700,'center');text(c,'EMERGENCY BEACON ACTIVE',640,307,11,cream,400,'center');}
  // A drawn cockpit shelf, not a second web UI. Four round, live instruments.
  const panel=c.createLinearGradient(0,642,0,800);panel.addColorStop(0,'#244451');panel.addColorStop(.07,'#102c39');panel.addColorStop(1,'#0b222e');
  c.fillStyle=panel;c.fillRect(0,642,1280,158);path(c,[[0,642],[1280,642]],'#9ab9ad',2);path(c,[[0,648],[1280,648]],'#091d27',3);
  for(const x of [18,364,928,1261]){c.fillStyle='#77928a';c.beginPath();c.arc(x,657,2.5,0,TAU);c.fill();}
  text(c,'POWER & AIRFRAME',35,672,10,dim,700);
  text(c,'THR',35,701,10,cream,700);bar(c,79,692,133,8,p.throttle,cyan);text(c,`${Math.round(p.throttle*100)}%`,228,701,12,cream,700);
  text(c,'FUEL',35,726,10,cream,700);bar(c,79,717,133,8,p.fuel/100,p.fuel<25?gold:cyan);text(c,`${Math.round(p.fuel)} / 100`,228,726,12,cream,700);
  text(c,'DMG',35,751,10,cream,700);bar(c,79,742,133,8,p.damage/100,'#ed9473');text(c,`${Math.round(p.damage)}%`,228,751,12,cream,700);
  instruments(c,p);
  const lamps=[['STALL',p.stall,'#f58869'],['GEAR',p.gear,cyan],['LOW FUEL',p.fuel<25,gold]];
  for(let i=0;i<lamps.length;i++){
    const [label,on,color]=lamps[i],x=956+i*96;
    c.fillStyle=on?color:'#203c45';c.fillRect(x,675,84,25);text(c,label,x+42,692,10,on?ink:'#698781',700,'center');
  }
  text(c,'SORTIE SCORE',956,725,10,dim,700);text(c,String(totalScore(m,p)).padStart(5,'0'),1228,749,27,gold,700,'right');
  text(c,p.grounded?(p.airborne?'ON THE GROUND':'READY FOR DEPARTURE'):'K–7  /  AIRBORNE',956,749,10,cyan,700);
  path(c,[[30,768],[1250,768]],'#8cb0a22f',1);
  text(c,'W/S POWER   ·   ↑↓ PITCH   ·   ←→ BANK   ·   A/D RUDDER   ·   G GEAR   ·   B BRAKE   ·   SPACE DROP   ·   P PAUSE   ·   R RESTART   ·   M SOUND',640,788,10,dim,400,'center');
  if(input.stick.held){c.strokeStyle='#e8e8c777';c.beginPath();c.arc(640,470,40,0,TAU);c.stroke();c.fillStyle=gold;c.beginPath();c.arc(640+input.stick.x*38,470-input.stick.y*38,5,0,TAU);c.fill();}
  c.restore();
}
export function drawOverlay(r,state,m,p){
  const c=r.ctx;c.save();c.scale(r.w/1280,r.h/800);
  if(state==='title'){
    const g=c.createLinearGradient(0,0,1100,0);g.addColorStop(0,'#102b38f5');g.addColorStop(.62,'#102b38a8');g.addColorStop(1,'#102b3800');c.fillStyle=g;c.fillRect(0,0,1280,800);
    text(c,'AN AZURE COAST ADVENTURE',64,108,13,gold,700);path(c,[[64,126],[135,126]],gold,3);
    text(c,'KESTREL',58,242,98,cream,700);text(c,'S K I E S',64,326,65,cream,400);
    text(c,'A small plane. A big blue somewhere.',67,376,22,cyan,400);
    text(c,'Thread the gates. Supply the coast. Find your way home.',68,414,14,cream);
    plate(c,65,455,392,61,.9);c.fillStyle=gold;c.fillRect(65,455,4,61);text(c,'ENTER  /  BEGIN SORTIE',91,493,19,gold,700);
    text(c,'01  RING RUN     →     02  SUPPLY DROP     →     03  HOME LANDING',67,553,11,cream,700);
    plate(c,65,594,645,143,.91);text(c,'YOUR FLIGHT CONTROLS',86,620,10,gold,700);
    text(c,'W / S   Throttle     ↑ / ↓   Pitch (↑ climb)     ← / →   Bank     A / D   Rudder',86,647,13,cream);
    text(c,'G   Landing gear     B   Wheel brake     SPACE   Drop / Confirm',86,673,13,cream);
    text(c,'Mouse drag   Steer     Wheel   Throttle     P   Pause     R   Restart     M   Mute',86,699,13,cream);
    text(c,'TAKEOFF: ADD POWER, THEN GENTLY PULL UP ABOVE 43 KT.',86,724,10,cyan,700);
    text(c,'K–7 COURIER  /  AZURE FIELD',1232,753,11,cream,700,'right');text(c,'HANDCRAFTED FLIGHT · SEE YOU ABOVE THE COAST',66,773,10,dim);
  }else if(state==='briefing'){
    c.fillStyle='#08232d80';c.fillRect(0,0,1280,800);plate(c,302,162,676,423,.97);c.fillStyle=gold;c.fillRect(302,162,676,4);
    const b=BRIEFINGS[m.index];text(c,'FLIGHT OPERATIONS   /   '+b.tag,341,211,12,gold,700);text(c,b.title,340,270,36,cream,700);
    wrapText(c,b.body,341,314,591,27,17,cream);text(c,b.detail,341,423,11,cyan,700);
    text(c,b.tip,341,467,13,cream);path(c,[[341,492],[939,492]],'#53736e',1);
    text(c,'ENTER / SPACE  —  '+(m.index?'CONTINUE FLIGHT':'CLEAR FOR TAKEOFF'),341,541,16,gold,700);
  }else if(state==='paused'){
    c.fillStyle='#0927338c';c.fillRect(0,0,1280,800);plate(c,418,257,444,233,.96);text(c,'HOLDING PATTERN',640,313,12,gold,700,'center');text(c,'Flight paused',640,364,36,cream,700,'center');text(c,'P / ENTER to resume    ·    R to restart',640,424,14,cyan,400,'center');
  }else if(state==='debrief'){
    c.fillStyle='#08232dc9';c.fillRect(0,0,1280,800);plate(c,305,98,670,606,.98);c.fillStyle=gold;c.fillRect(305,98,670,4);
    text(c,'AZURE COAST  /  SORTIE DEBRIEF',346,140,11,gold,700);text(c,rankName(m,p),344,189,35,cream,700);text(c,m.grade==='Crash'?'The coast will wait for your next flight.':'Courier home. The coast says thank you.',346,223,15,cyan);
    ['Ring Run','Supply Drop','Home Landing'].forEach((label,i)=>{const y=280+i*48;text(c,`0${i+1}   ${label}`,346,y,16,cream);text(c,String(m.scores[i]),931,y,20,gold,700,'right');path(c,[[346,y+15],[932,y+15]],'#42635f',1);});
    text(c,'LANDING',346,447,10,dim,700);text(c,m.grade||'Unfinished',346,473,21,cream,700);
    text(c,'TIME',510,447,10,dim,700);text(c,formatTime(m.time),510,473,21,cream,700);
    text(c,'FUEL LEFT',650,447,10,dim,700);text(c,`${Math.round(p.fuel)}%`,650,473,21,cream,700);
    text(c,'DAMAGE',817,447,10,dim,700);text(c,`${Math.round(p.damage)}%`,817,473,21,cream,700);
    text(c,'TOTAL SCORE',346,538,12,cyan,700);text(c,String(totalScore(m,p)).padStart(5,'0'),933,554,48,gold,700,'right');
    text(c,'INCLUDES FUEL & AIRFRAME BONUS ON A SAFE RETURN',346,580,10,dim);
    path(c,[[346,606],[932,606]],'#42635f',1);text(c,'ENTER / SPACE  —  FLY ANOTHER SORTIE',346,654,17,gold,700);
  }
  c.restore();
}
function wrapText(c,s,x,y,width,lineHeight,size,color){
  c.font=`400 ${size}px Arial`;let line='';for(const word of s.split(' ')){if(c.measureText(line+word).width>width){text(c,line,x,y,size,color);line='';y+=lineHeight;}line+=word+' ';}text(c,line,x,y,size,color);
}
