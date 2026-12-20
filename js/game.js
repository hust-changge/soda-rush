'use strict'
const Race=require('./race')
const Road=require('./road')
const Menu=require('./menu')
const Hud=require('./hud')
const makeSound=require('./audio')
const {GOLD,CYAN,WHITE}=require('./paint')
const {clamp,STEP}=Race
const ASSETS=['cover.jpg','tablet.jpg','bay.jpg','dusk.jpg','night.jpg','autos.png','roadside.png','scenery.png']
function create(opts) {
  const canvas=opts.canvas,c=canvas.getContext('2d')
  const sound=makeSound(opts.makeAudio||(()=>null))
  let saved='',storageFailed=false
  try{saved=opts.read()}catch(_){storageFailed=true}
  const g={canvas,c,imgs:opts.images,wx:!!opts.wx,w:390,h:844,wide:false,t:0,top:0,bottom:0,
    pref:Race.fromSave(saved),daily:Race.dailyRoute(),storageFailed,screen:'home',panels:[],buttons:[],press:'',r:null,
    cam:0,rush:0,heroX:0,heroY:0,heroW:0,steerDir:0,steerTime:0,winT:0,count:0,coast:0,
    message:null,split:null,preview:0,local:null,particles:[]}
  let last=null,bank=0,pointer=null,held=0,repeat=0,dirty=true,mutedBefore=null
  let unit=1,scale=1,paintedAt=-1,density=1,racingDensity=1
  let windowTime=0,sampleCount=0,slowCount=0
  const panel=()=>g.panels[g.panels.length-1]||''
  const active=()=>!panel()&&(g.screen==='race'||g.screen==='count')
  const sync=()=>sound.mode(g.pref,!panel()&&g.screen==='race',g.r?g.r.track:0)
  function save(){
    try{opts.write(JSON.stringify(g.pref));g.storageFailed=false}catch(_){g.storageFailed=true}
    dirty=true
  }
  function cancel() {
    g.press='';pointer=null;held=0;repeat=0;dirty=true
  }
  function bufferSize(d){
    const width=Math.round(g.w*unit*d),height=Math.round(g.h*unit*d)
    if(canvas.width!==width)canvas.width=width
    if(canvas.height!==height)canvas.height=height
    density=d;dirty=true
  }
  // Change only the backing resolution, never the input space or simulation rate.
  // A sustained run of slow frames is required, so a single system hiccup is ignored.
  function pace(dt){
    if(opts.fixedResolution)return
    const moving=!panel()&&(g.screen==='race'||g.screen==='count'||g.screen==='finish')
    if(moving&&g.screen==='race'&&racingDensity>1.3&&dt>0&&dt<.15){
      windowTime+=dt;sampleCount++
      if(dt>.024)slowCount++
      if(windowTime>=1.85){
        if(slowCount>sampleCount*.56&&sampleCount/windowTime<39){
          racingDensity=Math.max(1.3,racingDensity*.805)
        }
        windowTime=0;sampleCount=0;slowCount=0
      }
    }else if(!moving){windowTime=0;sampleCount=0;slowCount=0}
    const desired=moving?racingDensity:scale
    if(density!==desired)bufferSize(desired)
  }
  function resize(width,height,dpr,padTop,padBottom) {
    const w=Math.max(1,width),h=Math.max(1,height)
    g.wide=w/h>=1.19
    unit=g.wide?Math.min(w/1000,h/700):Math.min(w/390,h/681)
    scale=Math.min(dpr||1,2.5,Math.sqrt(3250000/(w*h)))
    g.w=w/unit;g.h=h/unit
    g.top=(padTop||0)/unit;g.bottom=(padBottom||0)/unit
    racingDensity=scale;windowTime=0;sampleCount=0;slowCount=0
    bufferSize(scale)
    cancel();dirty=true;last=null
  }
  function open(which) {
    cancel()
    if(which==='garage')g.preview=g.pref.car
    g.panels.push(which)
    sync()
  }
  function close(){
    const p=g.panels.pop()
    cancel()
    if(p==='paused'){
      if(g.screen==='race'){g.screen='count';g.resuming=true;g.count=.82}
      bank=0;last=null
    }
    sync()
  }
  function home(){
    cancel();g.panels=[];g.screen='home';g.r=null
    g.rush=0;g.cam=0;g.coast=0;sync()
  }
  function start(){
    cancel();g.panels=[]
    g.daily=Race.dailyRoute()
    const best=g.pref.track===3?Race.dailyScore(g.pref,g.daily):g.pref.best[g.pref.track]
    g.r=Race.build(g.pref.track,g.pref.car,best.splits,g.daily)
    g.screen='count';g.resuming=false
    g.count=1.77;g.timeLeft=0;g.coast=0;g.cam=0;g.rush=0;g.message=null;g.split=null
    g.steerDir=0;g.steerTime=0;g.winT=0;g.particles=[];bank=0;last=null
    sync();sound.play('tick',false)
  }
  function change(dir){
    if(!active()||!dir)return
    if(Race.steer(g.r,dir)){
      g.steerDir=dir;g.steerTime=.17;dirty=true
    }
  }
  function setTrack(k){
    const n=Race.TRACKS.length+1
    g.pref.track=(k+n)%n
    save();sync()
  }
  function toggleAudio(){
    const p=g.pref
    if(p.music||p.sound){
      mutedBefore=[p.sound,p.music]
      p.music=false;p.sound=false
    }else{
      p.sound=mutedBefore?mutedBefore[0]:true
      p.music=mutedBefore?mutedBefore[1]:true
    }
    sync();save()
  }
  function act(key){
    const p=g.pref
    if(!key)return
    dirty=true
    sound.unlock()
    if(key==='left'||key==='right'){change(key==='left'?-1:1);return}
    if(key!=='sound'&&key!=='start'&&key!=='retry'&&key!=='restart')sound.play('tap')
    if(key==='start'||key==='retry'||key==='restart'||key==='toRace')start()
    else if(key==='prevTrack'||key==='nextTrack')setTrack(p.track+(key==='nextTrack'?1:-1))
    else if(key==='next'){setTrack(p.track+1);start()}
    else if(key==='sound'){toggleAudio();sound.play('tap')}
    else if(key==='home'||key==='exit')home()
    else if(key==='resume'||key==='close')close()
    else if(key==='pause'&&active())open('paused')
    else if(key==='rewards'){open('garage');g.preview=g.r.result.gained[0]}
    else if(['garage','settings','stats','help','tracks'].indexOf(key)!==-1)open(key)
    else if(key.substring(0,4)==='set-'){
      const prop=key.substring(4)
      p[prop]=!p[prop];save();sync()
      if(prop==='vibration'&&p[prop]&&opts.buzz)opts.buzz('light')
    }else if(key.substring(0,3)==='map'){
      setTrack(Number(key.substring(3)));close()
    }else if(key.substring(0,3)==='car')g.preview=Number(key.substring(3))
    else if(key==='useCar'&&Race.unlocked(p)[g.preview]){
      p.car=g.preview;save();close()
    }
  }
  function back(){
    if(panel())act('close')
    else if(active())act('pause')
    else if(g.screen==='result')home()
  }
  function message(label,col,life,kind) {
    g.message={text:label,color:col||WHITE,life:life||.93,kind}
  }
  function burst(kind) {
    if(!g.pref.motion||!g.heroW)return
    const amount=kind==='bubble'?6:kind==='jet'?16:12
    for(let i=0;i<amount;i++) {
      const a=.52+i*2.4
      const s=(i%3)*.53+1.14
      const ice=kind==='bubble'||kind==='jet'
      g.particles.push({x:g.heroX,y:g.heroY-g.heroW*.29,dx:Math.cos(a)*s,dy:-Math.sin(a)*s-.65,
        t:0,life:.28+.06*(i%4),ice,size:g.heroW*(.013+(i%4)*.006),polarity:i%2})
    }
  }
  function fx(e) {
    const r=g.r
    if(e.kind==='bubble'||e.kind==='smash'||e.kind==='hit'||e.kind==='jet')burst(e.kind)
    if(e.kind==='steer')sound.play('steer')
    else if(e.kind==='bubble')sound.play('bubble',e.tone)
    else if(e.kind==='jet'){
      message('汽水喷射',GOLD,1.04,'jet');sound.play('jet')
      if(g.pref.vibration&&opts.buzz)opts.buzz('light')
    }else if(e.kind==='hit'){
      message(e.type==='car'?'追尾减速':'撞到路障', '#ffb1a8',.79)
      sound.play('hit');if(g.pref.vibration&&opts.buzz)opts.buzz('medium')
    }else if(e.kind==='smash'){sound.play('smash');message('破障冲刺！',GOLD,.6)}
    else if(e.kind==='pass'){
      sound.play('pass',e.tight)
      if(e.tight)message('极限超车  +2',GOLD,1.03)
      else if(e.earned)message('贴车超越  +1',CYAN,.84)
      else message(r.place===1?'抢到第一！':'超到第 '+r.place+' 名',WHITE,.77)
    }else if(e.kind==='split'&&e.delta!==null){
      g.split={delta:e.delta,life:2.58}
    }else if(e.kind==='final')message('最后 300 米！',GOLD,1.17)
    else if(e.kind==='finish'){
      Race.record(g.pref,r);save()
      g.screen='finish';g.winT=0;g.coast=0;sync();cancel()
      sound.play('finish',r.place)
    }
  }
  function tick(dt) {
    if(panel())return
    g.t+=dt
    if(g.screen==='home')return
    if(g.message)g.message.life-=dt
    if(g.split)g.split.life-=dt
    for(let i=g.particles.length-1;i>=0;i--){
      const p=g.particles[i]
      p.t+=dt
      if(p.t>=p.life){g.particles.splice(i,1);continue}
      p.x+=p.dx*g.heroW*dt
      p.dy+=dt*(p.ice?4.3:8.5)
      p.y+=p.dy*g.heroW*dt
    }
    g.steerTime=Math.max(0,g.steerTime-dt)
    if(held&&active()){
      repeat-=dt
      if(repeat<=0){change(held);repeat=.32}
    }
    if(g.screen==='count'){
      const tick=Math.ceil(g.count/.59)
      g.count-=dt
      if(g.count<=0){
        g.screen='race';bank=0;sync()
        if(!g.resuming)message('出发！',GOLD,.65)
        sound.play('tick',true)
      }else if(!g.resuming&&Math.ceil(g.count/.59)<tick)sound.play('tick',false)
    }else if(g.screen==='race'){
      bank+=dt
      while(bank>=STEP&&!g.r.done) {
        Race.step(g.r,STEP);bank-=STEP
      }
      for(let i=0;i<g.r.events.length;i++)fx(g.r.events[i])
      g.r.events.length=0
      sound.update(g.r)
    }else if(g.screen==='finish'||g.screen==='result'){
      g.winT+=dt
      if(g.screen==='finish'){
        g.coast+=dt*g.r.speed*.7
        if(g.winT>1.03){g.screen='result';dirty=true}
      }
    }
    if(g.r){
      g.cam+=(g.r.x-g.cam)*Math.min(1,dt*7.6)
      g.rush+=((g.r.jet>0&&g.pref.motion?1:0)-g.rush)*Math.min(1,dt*8)
    }
  }
  function draw() {
    const p=panel()
    const idle=g.screen==='home'||g.screen==='result'
    if(!dirty&&(p||(idle&&(!g.pref.motion||g.t-paintedAt<1/35))))return
    paintedAt=g.t
    g.buttons.length=0;g.local=null
    c.setTransform(canvas.width/g.w,0,0,canvas.height/g.h,0,0)
    c.lineCap='round';c.lineJoin='round';c.globalAlpha=1
    if(g.screen==='home')Menu.home(g)
    else{
      Road.render(g)
      if(g.screen==='result')Hud.result(g)
      else {
        Hud.hud(g)
        if(g.screen==='finish'){g.buttons.length=0;Hud.confetti(g)}
      }
    }
    if(p){g.buttons.length=0;Menu[p](g)}
    dirty=false
  }
  function frame(now) {
    const dt=last===null?0:clamp((now-last)/1000,0,.2)
    last=now;tick(dt);pace(dt);draw()
  }
  function target(x,y) {
    for(let i=g.buttons.length-1;i>=0;i--){
      const b=g.buttons[i]
      if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b.key
    }
    return ''
  }
  function down(x,y) {
    if(pointer)return
    if(dirty)draw()
    sound.unlock()
    x/=unit;y/=unit
    const key=target(x,y)
    pointer={x,y,at:x,key,moved:false,play:!key&&active()}
    g.press=key;dirty=true
  }
  function move(x,y){
    if(!pointer)return
    x/=unit;y/=unit
    const p=pointer
    if(p.play&&active()){
      const dir=Math.sign(x-p.at)
      const first=p.moved?0:1
      const threshold=Math.min(g.w*.068,38),step=Math.min(g.w*.185,119)
      if(Math.abs(x-p.at)>(first?threshold:step)){
        change(dir)
        p.at+=dir*(first?threshold:step);p.moved=true
        if(Math.abs(x-p.at)>step){change(dir);p.at=x}
      }
    }else if(p.key){
      const next=target(x,y)===p.key?p.key:''
      if(next!==g.press){g.press=next;dirty=true}
    }
  }
  function up(x,y){
    if(!pointer)return
    if(!Number.isFinite(x)||!Number.isFinite(y)){x=pointer.x*unit;y=pointer.y*unit}
    move(x,y)
    const p=pointer
    pointer=null;g.press='';dirty=true
    x/=unit;y/=unit
    if(p.key&&target(x,y)===p.key)act(p.key)
    else if(p.play&&!p.moved&&active()&&Math.abs(y-p.y)<55)change(x<g.w*.5?-1:1)
  }
  function keyDown(key){
    sound.unlock()
    if(key==='Escape'||key==='p'||key==='P'){back();return}
    if(key==='m'||key==='M'){act('sound');return}
    if(key===' '||key==='Enter'){
      if(panel()==='paused')act('resume')
      else if(panel()==='help'||panel()==='settings'||panel()==='stats')act('close')
      else if(panel()==='garage'&&Race.unlocked(g.pref)[g.preview])act('useCar')
      else if(!panel()&&g.screen==='home')act('start')
      else if(!panel()&&g.screen==='result')act('retry')
      else if(active())act('pause')
      return
    }
    const dir=(key==='ArrowLeft'||key==='a'||key==='A')?-1:
      (key==='ArrowRight'||key==='d'||key==='D')?1:0
    if(dir&&active()){
      held=dir;repeat=.315;change(dir)
    }else if(dir&&!panel()&&g.screen==='home')act(dir>0?'nextTrack':'prevTrack')
    else if(dir&&panel()==='garage')act('car'+((g.preview+dir+6)%6))
  }
  function keyUp(key) {
    if(held<0&&['ArrowLeft','a','A'].indexOf(key)>=0)held=0
    if(held>0&&['ArrowRight','d','D'].indexOf(key)>=0)held=0
  }
  function hide() {
    cancel();last=null
    if(active())open('paused')
    sound.quiet()
  }
  function show(){last=null;dirty=true;if(!g.r)g.daily=Race.dailyRoute();sync()}
  sync()
  return {resize,frame,down,move,up,cancel,keyDown,keyUp,hide,show,
    hasButton(x,y){return !!target(x/unit,y/unit)||active()},
    state:g}
}
module.exports={create,ASSETS}
