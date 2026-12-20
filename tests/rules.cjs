'use strict'
const assert=require('node:assert/strict')
const M=require('../js/race')
const drive=require('./pilot.cjs')
function route(t) {
  assert.equal(t.times.length,7)
  assert.ok(t.times.every((v,i)=>!i||v<t.times[i-1]))
  let z=-99,last=0
  for(const row of t.lines){
    const [start,lane,n,obs]=row
    assert.ok(start>z+31+Math.abs(last-lane)*7)
    assert.ok(n>=2&&n<=3&&Math.abs(lane)<=1)
    assert.ok(![obs].flat().includes(lane))
    z=start+23*(n-1)
    assert.ok(z<t.distance)
    last=lane
  }
}
function sample(r,t) {
 for(let i=0;i<Math.round(t/M.STEP);i++)M.step(r,M.STEP)
}
function policyCheck(){
 const r=M.build(0,0)
 assert.equal(r.place,8)
 sample(r,2.18);assert.equal(r.bubbles,3);assert.equal(r.gas,3)
 assert.equal(r.rivals[0].warn,1)
 M.steer(r,1);assert.equal(M.steer(r,1),false)
 sample(r,2.04);assert.equal(r.near,1)
 assert.equal(r.jets,1);assert.ok(r.jet>0);assert.ok(r.speed>60)
 assert.equal(r.hits,0);assert.ok(r.place<8)
 assert.equal(r.gas,3)
 const b=M.build(0,0)
 sample(b,4.26);assert.equal(b.hits,1);assert.ok(b.shield>0);assert.ok(b.speed<36)
 sample(b,2.27);assert.ok(b.speed>40)
 const s=M.build(1,0)
 s.rivals=[];s.items=[{type:'wall',z:1,x:0},{type:'wall',z:17,x:0}]
 s.jet=M.JET;sample(s,1);assert.equal(s.hits,0)
 assert.equal(s.events.filter(e=>e.kind==='smash').length,2)
 const d=M.build(0,0)
 d.rivals=[];d.items=Array.from({length:10},(_,j)=>({type:'fizz',z:2+7*j,x:0}))
 sample(d,1.5);assert.equal(d.jet>0,true);assert.equal(d.gas,M.CAP)
 sample(d,1.6);assert.equal(d.jets,2);assert.ok(d.jet>0)
}
function records() {
 const p=M.startingSave()
 assert.deepEqual(M.unlocked(p),[true,false,false,false,false,false])
 for(let i=0;i<3;i++){
  const r=drive(i,1,9038)
  assert.equal(r.place,1)
  assert.equal(r.done,true);assert.equal(r.z,M.TRACKS[i].distance)
  assert.ok(r.splits.length===3&&r.splits[2]<r.time)
  assert.ok(r.time<r.t.times[6])
  const before=p.runs
  const got=M.record(p,r)
  assert.equal(M.record(p,r),got)
  assert.equal(before+1,p.runs)
  assert.ok(got.pb)
  const s=drive(i,0)
  assert.ok(s.place>3)
  assert.ok(!M.record(p,s).pb)
  assert.equal(p.best[i].time,r.time)
  assert.equal(p.best[i].place,1)
  assert.equal(p.best[i].runs,2)
  assert.equal(p.best[i].wins,1)
 }
 p.track=3;p.car=5
 assert.ok(M.unlocked(p).every(Boolean))
 assert.deepEqual(M.fromSave(JSON.stringify(p)),p)
 const d=M.dailyRoute(new Date(2026,2,4))
 const next=M.dailyRoute(new Date(2026,2,5))
 assert.deepEqual(d,M.dailyRoute(new Date(2026,2,4,22)))
 const first=drive(3,1,5,d)
 M.record(p,first)
 assert.equal(p.daily.time,first.time);assert.equal(M.dailyScore(p,next).time,0)
 const second=drive(3,1,8,next)
 M.record(p,second);assert.equal(p.daily.runs,1);assert.equal(p.daily.day,'2026-03-05')
 assert.equal(p.dayWins,2)
 assert.equal(p.best.length,3)
 assert.deepEqual(M.fromSave(JSON.stringify(p)),p)
 assert.deepEqual(M.fromSave('not-json!'),M.startingSave())
 assert.equal(M.fromSave({version:1,track:99,car:5}).car,0)
 assert.equal(M.fromSave({version:1,track:6,car:7}).track,0)
 assert.equal(M.fromSave({version:1,track:2,best:[null,{splits:[1,2,{a:4}]}]}).track,2)
}
function dates() {
 const days=new Set(),mat=[0,0,0]
 let max=0,min=Infinity,wins=0,idle=0,worst='',best=0,retries=0
 for(let i=0;i<365;i++){
  const t=M.dailyRoute(new Date(2027,0,1+i))
  route(t);days.add(JSON.stringify(t.lines));mat[t.scene]++
  const r=drive(3,1,18934*i,t)
  if(r.place===1)wins++
  else {
    // Repeat with different human-scale input intervals on the closest finishes.
    for(let j=0;j<25;j++){
      if(drive(3,1,123456*j,t).place===1){retries++;break}
    }
  }
  if(r.time>max){max=r.time;worst=t.day}
  min=Math.min(min,r.time)
  const p=drive(3,0,i,t)
  if(p.place===1)idle++
  best=Math.max(best,p.place)
 }
 console.log('daily routes',{days:days.size,scenes:mat,min,max,worst,wins,retries,idle,best})
 assert.equal(days.size,365)
 assert.equal(idle,0)
 assert.equal(wins+retries,365)
}
M.TRACKS.forEach(route)
policyCheck()
records()
dates()
console.log('Race checks passed')
