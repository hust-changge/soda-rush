'use strict'
// The simulation has no Canvas, clock or platform dependencies. Distances are in metres.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>a+(b-a)*t
const ns=n=>String(n).padStart(2,'0')
function stamp(t) {
  if (!(t>0)) return '--:--.--'
  const n=Math.floor(t*100+.00001)
  return ns(Math.floor(n/6000))+':'+ns(Math.floor(n/100)%60)+'.'+ns(n%100)
}
const CARS=[
  ['橘子风暴','#ff7625','初始赛车'],
  ['薄荷冰沙','#16cdb3','完成第一场比赛'],
  ['樱桃烈焰','#fa3450','任意赛道进入前三'],
  ['葡萄闪电','#b87bff','任意赛道夺冠'],
  ['柠檬疾风','#ffcc22','跑完全部三条赛道'],
  ['海盐流星','#71baff','三条赛道全部夺冠']
]
// Each row specifies the first bubble, lane, number of bubbles, and optional barricade lane(s).
// The gap between the last pickup of one line and the next gives time to change lanes.
const TRACKS=[
  {name:'晴浪海湾',image:'bay',distance:2240,difficulty:'入门',tag:'海风长弯',hue:'#11cfe0',
    times:[55.5,52.2,50.4,48.7,47.2,46.1,44.7],target:42.5,
    lines:[
      [34,0,3],[144,1,3],[284,0,2,1],[406,-1,3],[550,0,2,-1],
      [673,1,3],[811,0,2,1],[952,-1,3],[1092,-1,2,0],[1216,0,3],
      [1350,1,2,-1],[1482,1,3,0],[1620,0,2],[1740,-1,3,0],
      [1876,-1,2,1],[1992,0,3],[2128,1,3,0]
    ]},
  {name:'落日风谷',image:'dusk',distance:2600,difficulty:'进阶',tag:'穿越风车群',hue:'#ff9262',
    times:[62.3,59.2,57.5,55.4,53.3,52.0,50.4],target:49,
    lines:[
      [35,0,2],[122,-1,3,1],[254,0,2,-1],[361,1,2,0],[480,0,3,1],
      [604,-1,2,[0,1]],[748,1,3,-1],[884,0,3],[997,-1,2,1],
      [1102,0,2,[-1,1]],[1220,1,2,0],[1360,-1,3,1],[1482,0,2,-1],
      [1590,1,2,0],[1704,1,3,[-1,0]],[1847,-1,2],[1962,0,3,1],
      [2090,1,2,0],[2202,0,2,[-1,1]],[2312,-1,2,0],[2434,0,3,-1],[2542,1,2]
    ]},
  {name:'霓虹港',image:'night',distance:2860,difficulty:'高手',tag:'霓虹连环弯',hue:'#d17aff',
    times:[67.5,64.1,62.3,60.5,58.2,56.1,54.2],target:53,
    lines:[
      [36,0,2],[130,1,3,0],[252,0,2,1],[351,-1,2,[0,1]],[484,1,2,-1],
      [600,0,3,1],[718,-1,2,0],[825,0,2,[-1,1]],[926,1,2,0],
      [1052,-1,3,[0,1]],[1164,0,2,-1],[1269,1,2,0],[1380,0,2,1],
      [1480,-1,2,[0,1]],[1607,1,3,-1],[1724,0,2,[-1,1]],[1828,-1,2,1],
      [1933,0,2,-1],[2035,1,2,[-1,0]],[2165,-1,3,1],[2288,0,2,-1],
      [2398,1,2,0],[2500,0,2,[-1,1]],[2606,-1,2,0],[2728,1,3,-1]
    ]}
]
// The daily route is generated locally. No account, scheduled job, server or network.
function dailyRoute(date) {
  const d=date||new Date()
  const y=d.getFullYear(),m=d.getMonth()+1,day=d.getDate()
  const key=y+'-'+ns(m)+'-'+ns(day)
  const serial=Math.floor(Date.UTC(y,m-1,day)/86400000)
  let state=(serial*31847+8531)>>>0
  const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  const scene=((serial%3)+3)%3
  const lines=[[34,0,3]]
  const distance=2440
  let lane=0,z=145
  while(z<=distance-83){
    const old=lane
    if(!lane){
      lane=rand()>.5?1:-1
      // Avoid repeating the same side of the road indefinitely.
      if(lines.length>=4&&lines[lines.length-2][1]===lane&&lines[lines.length-4][1]===lane)lane=-lane
    }
    else if(rand()<.24&&z>500)lane=-lane
    else if(rand()<.91)lane=0
    if(Math.abs(old-lane)===2)z+=30
    const n=rand()<.54?3:2
    const row=[z,lane,n]
    if(z>230&&rand()<.78){
      const avoid=[-1,0,1].filter(x=>x!==lane)
      row.push(z>680&&rand()<.225?avoid:avoid[Math.floor(rand()*2)])
    }
    lines.push(row)
    z+=Math.floor(95+rand()*24+(n-2)*15)
  }
  return {name:'每日特调',day:key,scene,image:TRACKS[scene].image,distance,difficulty:'限定',
    tag:m+'月'+day+'日',hue:'#ffcd55',lines,target:44.3,
    times:[58.1,55.2,52.6,50.8,49.2,47.8,46.6]}
}
function emptyRecord(){return {time:0,place:0,runs:0,wins:0,splits:[]}}
function dailyScore(p,route){return p.daily.day===route.day?p.daily:emptyRecord()}
const CAP=5, JET=1.88, CRUISE=45, TOP=67, STEP=1/120
function startingSave(){
  return {version:1,car:0,track:0,runs:0,near:0,bubbles:0,jets:0,
    sound:true,music:true,motion:true,vibration:true,seen:false,
    best:TRACKS.map(emptyRecord),daily:Object.assign({day:''},emptyRecord()),dayWins:0,dayPlace:0}
}
function unlocked(p) {
  return [true,p.runs>0,p.dayPlace>0&&p.dayPlace<=3||p.best.some(b=>b.place>0&&b.place<=3),p.dayWins>0||p.best.some(b=>b.place===1),
    p.best.every(b=>b.runs>0),p.best.every(b=>b.place===1)]
}
function fromSave(s){
  const p=startingSave()
  try {
    const src=typeof s==='string'?JSON.parse(s):s
    if (!src||src.version!==1) return p
    const count=(v,max)=>Number.isInteger(v)&&v>0&&v<=max?v:0
    for(const k of ['sound','music','motion','vibration','seen']) if(typeof src[k]==='boolean') p[k]=src[k]
    for(const k of ['runs','near','bubbles','jets']) p[k]=count(src[k],1e9)
    p.track=count(src.track,3)
    p.dayPlace=count(src.dayPlace,8)
    p.dayWins=count(src.dayWins,p.runs)
    if(src.daily&&typeof src.daily.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(src.daily.day))p.daily.day=src.daily.day
    p.best.concat([p.daily]).forEach((b,i)=>{
      const v=i===3?src.daily:src.best&&src.best[i]
      if(!v)return
      b.time=Number.isFinite(v.time)&&v.time>0&&v.time<1000?v.time:0
      b.place=count(v.place,8);b.runs=count(v.runs,1e8);b.wins=count(v.wins,b.runs)
      if(Array.isArray(v.splits)&&v.splits.length===3&&v.splits.every(t=>Number.isFinite(t)&&t>0&&t<b.time))b.splits=v.splits.slice()
    })
    if(unlocked(p)[src.car])p.car=count(src.car,5)
  } catch(_){}
  return p
}
function record(p,r) {
  if(!r.done||r.recorded)return r.result
  const prev=unlocked(p)
  if(r.t.day){
    if(p.daily.day!==r.t.day)p.daily=Object.assign({day:r.t.day},emptyRecord())
    p.dayPlace=p.dayPlace?Math.min(p.dayPlace,r.place):r.place
    if(r.place===1)p.dayWins++
  }
  const b=r.t.day?p.daily:p.best[r.track],last=b.time
  const pb=!last||r.time<last
  if(pb){b.time=r.time;b.splits=r.splits.slice()}
  b.runs++;if(r.place===1)b.wins++
  b.place=b.place?Math.min(b.place,r.place):r.place
  p.runs++;p.jets+=r.jets;p.near+=r.near;p.bubbles+=r.bubbles
  p.seen=true
  const gained=[]
  unlocked(p).forEach((v,i)=>{if(v&&!prev[i])gained.push(i)})
  r.recorded=true
  return r.result={pb,last,gained}
}
function build(track,car,personal,day) {
  const t=track===3?(day||dailyRoute()):TRACKS[track],items=[],blocks=[]
  if(t.day)track=t.scene
  for(const row of t.lines) {
    const z=row[0],l=row[1],n=row[2]
    for(let j=0;j<n;j++)items.push({z:z+23*j,x:l,type:'fizz',used:false})
    if(row.length>3) {
      const lanes=Array.isArray(row[3])?row[3]:[row[3]]
      blocks.push({z:z+10,lanes,safe:l})
      for(const x of lanes)items.push({z:z+10,x,type:'wall',used:false})
    }
  }
  items.sort((a,b)=>a.z-b.z)
  const colors=[1,4,3,5,2,1,2].map((c,i)=>c===car?(c+1+i%4)%6:c)
  const rivals=t.times.map((goal,i)=>{
    const start=[20,47,91,160,244,365,504][i]+track*9
    const x=track===0&&!t.day&&i===0?0:[-1,1,0,-1,1,0,-1][i]
    return {id:i,x,lane:x,z:start,start,goal,car:colors[i],speed:(t.distance-start)/goal,
      passed:false,bumped:false,clear:false,veer:0,warn:0,block:0,
      change:3.4+i*1.71,armed:0,rank:7-i}
  })
  return {track,car,t,time:0,z:0,x:0,lane:0,lean:0,speed:32,gas:0,jet:0,shield:0,hit:0,
    place:8,passed:0,near:0,bubbles:0,jets:0,hits:0,started:false,done:false,
    rivals,items,blocks,first:0,events:[],splits:[],personal:personal?personal.slice():[],
    chain:0,lastPickup:-10,bestChain:0,lastSteer:0,flash:0,final:false}
}
function steer(r,dir) {
  if(r.done||!dir)return false
  const lane=clamp(r.lane+Math.sign(dir),-1,1)
  if(lane===r.lane)return false
  // A close pass must follow an actual player turn out of the slipstream.
  for(const a of r.rivals){
    const gap=a.z-r.z
    const window=clamp(11.5+(r.speed-a.speed)*1.2,13,25)
    if(!a.passed&&!a.bumped&&gap>2.7&&gap<window&&Math.abs(r.x-a.x)<.47)a.armed=r.time+2.95
  }
  r.lane=lane;r.lastSteer=r.time
  r.events.push({kind:'steer'})
  return true
}
function fire(r) {
  r.jet=JET
  r.gas-=CAP;r.jets++
  r.events.push({kind:'jet'})
}
function charge(r,n) {
  r.gas=Math.min(CAP,r.gas+n)
  if(r.gas>=CAP&&r.jet<=0)fire(r)
}
function hit(r,x,type) {
  if (r.shield>0||r.jet>0)return
  r.hits++;r.hit=.63;r.shield=1.42
  r.speed=Math.max(r.speed*.49,21)
  r.chain=0
  r.events.push({kind:'hit',x,type})
}
function opponents(r,dt) {
  const time=r.time
  let place=1
  for(const a of r.rivals){
    const old=a.z,oldX=a.x
    // A small, bounded rhythm changes the gap without using rubber banding.
    a.z=a.start+a.speed*time+3.2*Math.sin(Math.PI*4*time/a.goal)*Math.sin(time*.76+a.id)
    const dz=a.z-r.z
    if(dz>0)place++
    if (dz < -55)continue
    const rel=Math.max(3,r.speed-(a.z-old)/dt)
    while(a.block<r.blocks.length&&r.blocks[a.block].z<a.z-6)a.block++
    const block=r.blocks[a.block]
    const avoid=block&&block.z-a.z<42
    const close=dz<30&&dz>-7
    if(avoid) {
      if(block.lanes.indexOf(a.lane)!==-1)a.lane=block.safe
    } else if(time>a.change&&!close) {
      const side=(a.id+Math.floor(time/3))%2===0?-1:1
      a.lane=a.lane===0?side:0
      a.change=time+3.5+(a.id%4)*.52-r.track*.4
    }
    if(a.bumped&&dz<12&&dz>-5&&a.lane===r.lane&&!avoid)a.lane=r.lane===0?(a.id%2===0?-1:1):0
    a.x+=clamp(a.lane-a.x,-dt*2.4,dt*2.4)
    a.veer=mix(a.veer,(a.x-oldX)/dt*.38,dt*11)
    const dx=Math.abs(a.x-r.x)
    a.warn=(!a.passed&&dz>2.8&&dz<clamp(11.5+rel*1.2,13,25)&&dx<.54&&r.jet<=0&&!a.bumped&&r.shield<=0)?1:0
    if(!a.passed&&!a.bumped&&dz<2.7&&dz>0&&dx<.51&&r.jet<=0&&r.shield<=0){
      a.bumped=true
      hit(r,a.x,'car')
    }
    if(!a.passed&&dz<=0) {
      a.passed=true;r.passed++
      const tight=a.armed>time&&!a.bumped&&dx>.5&&dx<1.43
      const earned=a.bumped?0:tight?2:dx>.5&&dx<1.33?1:0
      if(tight)r.near++
      r.events.push({kind:'pass',tight,earned,id:a.id})
      if(earned)charge(r,earned)
    }
  }
  r.place=place
}
function pickups(r) {
  const list=r.items
  while(r.first<list.length&&list[r.first].z<r.z-12)r.first++
  for(let i=r.first;i<list.length;i++){
    const item=list[i],d=item.z-r.z
    if(d>4.5)break
    if(item.used)continue
    const dx=Math.abs(r.x-item.x)
    if(item.type==='fizz'){
      if(d< -1.7||dx>.53)continue
      item.used=true;r.bubbles++;r.flash=.22
      r.chain=r.time-r.lastPickup<3.5?r.chain+1:1
      r.bestChain=Math.max(r.bestChain,r.chain);r.lastPickup=r.time
      r.events.push({kind:'bubble',x:item.x,tone:r.gas})
      charge(r,1)
    }else if(d<=2.75&&d>-.95&&dx<.55) {
      item.used=true
      if(r.jet>0)r.events.push({kind:'smash',x:item.x})
      else hit(r,item.x,'wall')
    }
  }
}
function step(r,dt) {
  if (r.done)return
  r.started=true
  r.hit=Math.max(0,r.hit-dt);r.shield=Math.max(0,r.shield-dt)
  r.flash=Math.max(0,r.flash-dt)
  r.jet=Math.max(0,r.jet-dt)
  if(r.jet===0&&r.gas>=CAP)fire(r)
  const x=r.x
  r.x+=clamp(r.lane-x,-dt*6.2,dt*6.2)
  r.lean=mix(r.lean,(r.x-x)/dt/6.2,Math.min(1,dt*17))
  const v=r.jet>0?TOP:r.hit>0?27:CRUISE
  r.speed=mix(r.speed,v,Math.min(1,dt*(r.jet>0?6.6:r.hit?2.1:3.2)))
  const advance=Math.min(dt,(r.t.distance-r.z)/r.speed)
  r.time+=advance;r.z+=r.speed*advance
  pickups(r)
  opponents(r,Math.max(advance,1e-7))
  if(r.splits.length<3&&r.z>=r.t.distance*(r.splits.length+1)/4){
    const pb=r.personal[r.splits.length]
    r.splits.push(r.time)
    r.events.push({kind:'split',index:r.splits.length,delta:pb?r.time-pb:null})
  }
  if(!r.final&&r.t.distance-r.z<300){r.final=true;r.events.push({kind:'final'})}
  if(r.z>=r.t.distance-.00001){
    r.z=r.t.distance;r.done=true
    r.place=1+r.rivals.filter(a=>a.goal<r.time).length
    r.events.push({kind:'finish'})
  }
}
module.exports={TRACKS,CARS,CAP,JET,STEP,clamp,mix,stamp,build,steer,step,record,startingSave,unlocked,fromSave,dailyRoute,dailyScore}
