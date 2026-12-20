'use strict'
const M=require('../js/race')
function run(k,skill,seed=0,day) {
  const r=M.build(k,0,[],day), log=[]
  let next=0
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
  const path=r.t.lines.map(row=>rand()<skill?row[1]:null)
  while(!r.done) {
    if(skill>0&&r.time>next) {
      next=r.time+.16+rand()*.12
      const index=r.t.lines.findIndex(l=>l[0]+23*(l[2]-1)>r.z+4)
      if(index>=0) {
        const lane=path[index]
        const row=r.t.lines[index]
        if(lane!==null&&row[0]-r.z<r.speed*1.5)M.steer(r,lane-r.lane)
      }
    }
    M.step(r,M.STEP)
    for(const e of r.events)if(e.kind==='pass')log.push(Math.round(r.z/r.t.distance*100))
    r.events.length=0
  }
  r.log=log
  return r
}
module.exports=run
if(require.main===module) for(let track=0; track<3; track++){
  console.log(M.TRACKS[track].name)
  for(const rate of [0,.4,.6,.8,1]){
    const hist=Array(8).fill(0)
    let avg=0,last
    for(let j=0;j<50;j++){
      last=run(track,rate,j*38195)
      avg+=last.time
      hist[last.place-1]++
    }
    console.log(rate,(avg/50).toFixed(2),hist.join(','),last.log.join('/'))
  }
}
