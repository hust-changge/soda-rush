'use strict'
// Small original synth score. All sound is optional and created after a user gesture.
module.exports=function makeSound(factory) {
  let ctx=null,root=null,engine=null,wind=null,noise=null,vol=null,vnoise=null
  let fx=true,music=true,active=false,track=0,beat=0,next=0,disabled=false
  const mtof=n=>440*Math.pow(2,(n-69)/12)
  const bass=[45,41,48,43,45,41,48,43,50,41,48,43,50,41,43,40]
  const lead=[
    [76,0,0,79,0,76,74,0],[72,0,69,0,72,0,74,0],
    [76,0,0,0,79,0,81,0],[79,0,74,0,0,0,0,0],
    [76,0,0,79,0,76,74,0],[72,0,69,0,0,0,72,0],
    [74,76,0,79,0,0,81,0],[83,0,79,0,74,0,0,0],
    [77,0,74,0,0,72,74,0],[76,0,77,0,0,0,76,0],
    [79,0,76,0,0,74,72,0],[74,0,71,0,0,0,0,0],
    [77,0,0,74,0,72,74,0],[76,0,77,0,79,0,0,0],
    [83,0,81,0,79,0,74,0],[76,0,0,0,0,0,0,0]
  ]
  function safe(fn){
    if(disabled)return
    try{fn()}catch(_){
      // A few older game hosts expose only part of the audio API.
      disabled=true
      try{if(root)root.gain.value=0}catch(e){}
    }
  }
  function gain(level,to) {
    const g=ctx.createGain();g.gain.value=level;g.connect(to||root);return g
  }
  function unlock(){
    safe(()=>{
      if(!ctx){
        ctx=factory()
        if(!ctx)return
        root=ctx.createGain();root.gain.value=.58;root.connect(ctx.destination)
        noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.6),ctx.sampleRate)
        let seed=452944
        const ch=noise.getChannelData(0)
        for(let i=0;i<ch.length;i++){seed=seed*16807%2147483647;ch[i]=seed/1073741824-1}
        vol=gain(0)
        engine=ctx.createOscillator();engine.type='triangle'
        engine.frequency.value=65;engine.connect(vol);engine.start()
        wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true
        vnoise=gain(0)
        const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=760
        wind.connect(filter);filter.connect(vnoise);wind.start()
      }
      if(ctx.state==='suspended'&&ctx.resume){const p=ctx.resume();if(p&&p.catch)p.catch(()=>{})}
    })
  }
  function note(f,end,dur,level,kind,when,attack){
    const o=ctx.createOscillator(),s=when||ctx.currentTime,a=attack||.007
    o.type=kind||'sine';o.frequency.setValueAtTime(f,s)
    if(end!==f)o.frequency.exponentialRampToValueAtTime(Math.max(1,end),s+dur)
    const env=gain(0)
    env.gain.setValueAtTime(.0001,s)
    env.gain.linearRampToValueAtTime(level,s+a)
    env.gain.exponentialRampToValueAtTime(.0001,s+dur)
    o.connect(env);o.start(s);o.stop(s+dur+.01)
  }
  function hiss(dur,level,freq,when,type) {
    const o=ctx.createBufferSource(),s=when||ctx.currentTime
    o.buffer=noise
    const filter=ctx.createBiquadFilter()
    filter.type=type||'highpass';filter.frequency.value=freq
    const env=gain(0)
    env.gain.setValueAtTime(.0001,s);env.gain.linearRampToValueAtTime(level,s+.008)
    env.gain.exponentialRampToValueAtTime(.0001,s+dur)
    o.connect(filter);filter.connect(env);o.start(s);o.stop(s+dur)
  }
  function play(name,value) {
    if(!ctx||!fx)return
    safe(()=>{
      const t=ctx.currentTime
      if(name==='tap'){note(528,875,.09,.082);note(938,1440,.06,.057,'sine',t+.035)}
      else if(name==='bubble'){
        const f=mtof([74,76,79,81,86][value%5])
        note(f*.84,f*1.27,.172,.138);note(f*1.9,f*2.05,.123,.044,'sine',t+.055)
      }else if(name==='jet'){
        note(90,340,.46,.16,'triangle')
        hiss(.56,.15,990,t,'lowpass');hiss(.39,.069,2900,t+.05)
        for(let i=0;i<5;i++)note(440*1.23**i,552*1.23**i,.24,.08,'sine',t+.041*i)
      }else if(name==='hit'){note(140,31,.4,.3,'triangle');hiss(.23,.3,1250,t,'lowpass')}
      else if(name==='steer')hiss(.087,.025,2300,t,'lowpass')
      else if(name==='smash'){hiss(.18,.09,1740);note(532,135,.12,.038)}
      else if(name==='tick')note(value?990:550,value?1045:550,value?.45:.16,.135,'triangle')
      else if(name==='pass'){
        note(568,893,.175,.084,'triangle')
        if(value)note(941,1398,.27,.118,'sine',t+.09)
      }else if(name==='finish'){
        const ar=value===1?[72,76,79,84,88,91,96]:[69,72,76,79,81]
        ar.forEach((n,i)=>note(mtof(n),mtof(n),.46,.13,'triangle',t+i*.088))
      }
    })
  }
  function tick(when) {
    const j=beat%8,b=Math.floor(beat/8)%16
    const shift=[0,3,-2][track]
    const low=bass[b]+shift,mel=lead[b][j]
    if(j%2===0)note(155,42,.18,.186,'sine',when,.003)
    if(j===2||j===6){hiss(.18,.063,1270,when);note(190,120,.12,.055,'sine',when)}
    if(j%2===1)hiss(.075,.037,6500,when)
    if(j===0||j===3||j===4||j===6){
      const f=mtof(low+(j===3||j===6?12:0))
      note(f,f,.246,.124,'triangle',when,.009)
    }
    if(j===1||j===5){
      const third=[0,4,8,12].indexOf(b)>=0?3:4
      for(const k of [12,12+third,19]){
        const f=mtof(low+k)
        note(f,f,.163,.025,'triangle',when,.02)
      }
    }
    if(mel){
      const f=mtof(mel+shift)
      note(f,f,.31,.06,'triangle',when,.024)
      note(f*2,f*2,.16,.017,'sine',when)
    }
    beat++
  }
  function mode(p,race,map) {
    fx=p.sound;music=p.music
    if(active!==race||track!==map){beat=0;next=0}
    active=race;track=map
    if(!ctx)return
    safe(()=>{
      if(!race||!fx){
        vol.gain.setTargetAtTime(0,ctx.currentTime,.035)
        vnoise.gain.setTargetAtTime(0,ctx.currentTime,.028)
      }
      root.gain.setTargetAtTime((fx||music)?.58:0,ctx.currentTime,.028)
    })
  }
  function update(r) {
    if(!active||!ctx||!r)return
    safe(()=>{
      const t=ctx.currentTime
      if(music){
        if(next<t-.1)next=t+.024
        while(next<t+.138){tick(next);next+=30/[128,132,140][track]}
      }
      if(fx){
        const pitch=52+(r.speed-18)*1.15+Math.sin(r.time*16)*1.6
        engine.frequency.setTargetAtTime(pitch,t,.057)
        vol.gain.setTargetAtTime(r.jet>0?.034:.022,t,.035)
        vnoise.gain.setTargetAtTime(r.jet>0?.052:.013,t,.035)
      }
    })
  }
  function quiet() {
    if(!ctx)return
    safe(()=>{root.gain.setTargetAtTime(0,ctx.currentTime,.02)})
  }
  return {unlock,mode,update,play,quiet}
}
