'use strict'
// Run the packaged WeChat entry in a minimal host, without sending data or needing a dev account.
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const base=path.resolve(process.env.GAME_ROOT||path.join(__dirname,'..'))
const hooks={},saves={},haptics=[],files=[]
let frame=null,now=1200,stepCount=0,canvasCount=0
const fakeGradient={addColorStop(){}}
const ctx={globalAlpha:1,createLinearGradient:()=>fakeGradient,createRadialGradient:()=>fakeGradient}
for(const k of 'arc beginPath closePath moveTo lineTo bezierCurveTo quadraticCurveTo fill stroke fillRect strokeRect save restore scale rotate translate transform setTransform fillText strokeText clip'.split(' '))ctx[k]=()=>{}
ctx.drawImage=(img,...a)=>{assert.ok(img.width);if(!a.every(Number.isFinite))throw new Error('Invalid coordinates');stepCount++}
const wx=global.wx={
 createCanvas(){canvasCount++;return {getContext:()=>ctx}},
 getWindowInfo:()=>({windowWidth:393,windowHeight:852,pixelRatio:3,safeArea:{top:47,bottom:818}}),
 getMenuButtonBoundingClientRect:()=>({top:50,bottom:82}),
 createImage(){
   return {set src(name){
     const file=path.join(base,name)
     assert.ok(fs.statSync(file).size>0);files.push(name)
     this.width=1000;this.height=1000;this.onload()
   }}
 },
 getStorageSync:key=>saves[key]||'',
 setStorageSync:(key,val)=>{saves[key]=val},
 vibrateShort:o=>haptics.push(o.type)
}
for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])wx['on'+name]=fn=>{hooks[name]=fn}
global.requestAnimationFrame=f=>{frame=f}
Date.now=()=>now
const entry=require(path.join(base,'js/game'))
const make=entry.create
let game
entry.create=opts=>{game=make(opts);return game}
require(path.join(base,'game.js'))
function advance(t){
  const goal=now+Math.round(t*1000)
  do{now=Math.min(now+100,goal);frame()}while(now<goal)
}
function touch(which,x,y,id=3){
 hooks['Touch'+which]({changedTouches:[{identifier:id,clientX:x,clientY:y}]})
}
function tap(key) {
  const g=game.state,btn=g.buttons.find(b=>b.key===key)
  assert.ok(btn,key+' visible on '+g.screen)
  const x=(btn.x+btn.w*.5)*393/g.w,y=(btn.y+btn.h*.5)*852/g.h
  touch('Start',x,y);touch('End',x,y);advance(.12)
}
advance(.1)
const g=game.state
assert.equal(canvasCount,1)
assert.equal(files.length,entry.ASSETS.length)
assert.equal(g.screen,'home')
tap('settings');tap('set-vibration');assert.equal(g.pref.vibration,false)
tap('set-vibration');tap('close');tap('start');advance(3.75)
assert.equal(g.screen,'race')
assert.ok(g.buttons.find(b=>b.key==='pause').y>=82)
touch('Start',166,713);touch('Move',212,715);touch('End',212,715)
assert.equal(g.r.lane,1)
advance(2.1)
assert.ok(g.r.jets>0)
assert.ok(g.r.near>0)
touch('Start',260,694);touch('Start',100,689,47);touch('Move',98,683,47)
assert.equal(g.r.lane,1);hooks.TouchCancel()
touch('Start',49,711);touch('End',49,711);assert.equal(g.r.lane,0)
const pre=g.r.time
hooks.Hide();advance(4);hooks.Show();advance(.4)
assert.equal(g.r.time,pre)
assert.equal(g.panels[0],'paused')
tap('resume');advance(2);hooks.WindowResize();advance(.4)
assert.ok(g.r.time>pre)
advance(55)
assert.equal(g.screen,'result')
assert.ok(haptics.includes('light'))
assert.equal(JSON.parse(saves['sodarush.profile.v1']).runs,1)
tap('home');tap('garage');tap('car1');tap('useCar')
assert.equal(JSON.parse(saves['sodarush.profile.v1']).car,1)
tap('tracks');tap('map2');tap('start');advance(3.4);tap('pause');tap('restart')
assert.equal(g.r.track,2);assert.equal(g.r.time,0)
assert.equal(g.r.car,1)
console.log('WeChat host simulation passed:',files.length,'images,',stepCount,'drawImage calls,',haptics.length,'haptic requests')
