'use strict'
// Drive the browser and wx adapters over actual Canvas in a headless browser.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const builder=require('../build.cjs')
const out=path.resolve(__dirname,'../../汽水飞车-开发资料/验证')
fs.mkdirSync(out,{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--disable-gpu']})
 try {
  const file=path.join(out,'local-debug.html')
  fs.writeFileSync(file,builder.html(true))
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.stack))
  await p.goto(pathToFileURL(file).href)
  await p.waitForFunction(()=>!!window.__testGame)
  await p.evaluate(()=>{
    const game=window.__testGame,g=game.state
    const frame=game.frame
    let now=15000
    game.frame=()=>frame(now)
    window.fastForward=(seconds=0)=>{
      for(let i=0;i<Math.ceil(seconds*10);i++){now+=100;frame(now)}
      frame(now)
    }
    window.btn=key=>{
      const b=g.buttons.find(b=>b.key===key)
      if(!b)throw Error(key+' unavailable on '+g.screen+' '+g.panels)
      return [(b.x+b.w/2)*innerWidth/g.w,(b.y+b.h/2)*innerHeight/g.h]
    }
    window.read=()=>({screen:g.screen,panels:g.panels,pref:g.pref,track:g.r&&g.r.track,lane:g.r&&g.r.lane,
      t:g.r&&g.r.time,x:g.r&&g.r.x,jet:g.r&&g.r.jets,day:g.r&&g.r.t.day})
    window.fastForward()
  })
  const state=()=>p.evaluate(()=>window.read())
  const advance=seconds=>p.evaluate(s=>window.fastForward(s),seconds)
  const tap=async key=>{
    const xy=await p.evaluate(key=>window.btn(key),key)
    await p.touchscreen.tap(...xy)
    await advance(.1)
  }
  const key=async k=>{await p.keyboard.press(k);await advance(.1)}
  const size=async (w,h)=>{
    await p.setViewportSize({width:w,height:h})
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
    await advance(.1)
  }
  const layout=()=>p.evaluate(()=>{
    const g=window.__testGame.state
    return g.buttons.filter(b=>b.x<-.5||b.y<-.5||b.x+b.w>g.w+.5||b.y+b.h>g.h+.5).map(b=>b.key)
  })
  for(const [w,h] of [[320,568],[372,920],[1024,768],[960,540],[768,1024],[1280,720],[390,844]]){
    await size(w,h)
    assert.deepEqual(await layout(),[])
    await tap('tracks');assert.deepEqual(await layout(),[])
    await tap('close')
    await tap('garage');assert.deepEqual(await layout(),[])
    await tap('close')
  }
  await tap('sound');assert.equal((await state()).pref.music,false)
  await key('m');assert.ok((await state()).pref.music)
  await tap('settings');await tap('set-motion');await tap('close')
  assert.equal((await state()).pref.motion,false)
  await key('Enter');await advance(3.86)
  assert.equal((await state()).screen,'race')
  await p.mouse.move(110,690);await p.mouse.down();await p.mouse.move(174,697,{steps:5});await p.mouse.up()
  assert.equal((await state()).lane,1)
  await advance(2);assert.ok((await state()).jet>0)
  await key('ArrowLeft');assert.equal((await state()).lane,0)
  await key('a');assert.equal((await state()).lane,-1)
  const before=await state()
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await advance(4);assert.equal((await state()).t,before.t)
  assert.deepEqual((await state()).panels,['paused'])
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await tap('help');await key('Escape');assert.deepEqual((await state()).panels,['paused'])
  await tap('resume');await advance(1.8);assert.ok((await state()).t>before.t)
  await size(1280,720);assert.equal((await state()).lane,-1)
  await tap('right');assert.equal((await state()).lane,0)
  await key('p');await tap('restart')
  assert.equal((await state()).t,0)
  await tap('pause');await tap('exit');await size(393,852)
  assert.equal((await state()).pref.runs,0)
  await tap('tracks');await tap('map3');await tap('start');await advance(3)
  const day=(await state()).day;assert.ok(day)
  await p.evaluate(()=>{
    const game=window.__testGame,r=game.state.r
    while(!r.done&&r.time<74) {
      const row=r.t.lines.find(l=>l[0]+23*(l[2]-1)>r.z+4)
      if(row&&row[1]!==r.lane&&row[0]-r.z<r.speed*1.4){
        const k=row[1]>r.lane?'d':'a'
        game.keyDown(k);game.keyUp(k)
      }
      window.fastForward(.2)
    }
    window.fastForward(1.5)
  })
  const result=await state()
  assert.equal(result.screen,'result');assert.equal(result.pref.runs,1)
  assert.equal(result.pref.daily.day,day);assert.equal(result.pref.daily.runs,1)
  assert.equal(result.pref.best.reduce((a,b)=>a+b.runs,0),0)
  assert.deepEqual(await layout(),[])
  await tap('rewards');await tap('car1');await tap('useCar')
  assert.equal((await state()).pref.car,1)
  await tap('retry');assert.equal((await state()).day,day)
  await p.reload();await p.waitForFunction(()=>!!window.__testGame)
  const loaded=await p.evaluate(()=>window.__testGame.state.pref)
  assert.equal(loaded.car,1);assert.equal(loaded.daily.time,result.pref.daily.time);assert.equal(loaded.motion,false)
  console.log('Web controls, 7 sizes, sound, motion, pause, resume, retry, daily and reload passed.')
  await p.setViewportSize({width:393,height:852})
  await p.goto('about:blank')
  await p.addScriptTag({content:builder.bundle()+'\nwindow.gameModule=require("./game");window.art=ART;'})
  await p.evaluate(()=>{
    const canvas=document.createElement('canvas')
    document.documentElement.style.cssText='margin:0;padding:0;overflow:hidden'
    document.body.style.margin='0';canvas.style.cssText='display:block;width:393px;height:852px'
    document.body.appendChild(canvas)
    const make=window.gameModule.create
    window.gameModule.create=opts=>window.game=make(opts)
    window.handlers={}
    const host=window.wx={
      createCanvas:()=>canvas,createImage(){
        const pic=new Image()
        const spec=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
        Object.defineProperty(pic,'src',{set(v){spec.set.call(pic,window.art[v.split('/')[1].split('.')[0]])}})
        return pic
      },
      getWindowInfo:()=>({windowWidth:393,windowHeight:852,pixelRatio:2,safeArea:{top:47,bottom:818}}),
      getMenuButtonBoundingClientRect:()=>({bottom:82}),getStorageSync:()=>'',setStorageSync(){},vibrateShort(){}
    }
    for(const key of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show','WindowResize'])host['on'+key]=cb=>window.handlers[key]=cb
    window.clock=400
    Date.now=()=>window.clock
    window.requestAnimationFrame=cb=>window.nextFrame=cb
    window.fire=(what,x,y)=>window.handlers['Touch'+what]({changedTouches:[{identifier:17,clientX:x,clientY:y}]})
  })
  const code=fs.readFileSync(path.join(__dirname,'../game.js'),'utf8')
  await p.addScriptTag({content:'(function(require){\n'+code+'\n})(()=>window.gameModule)'})
  await p.waitForFunction(()=>!!window.nextFrame,null,{polling:50})
  await p.evaluate(()=>window.nextFrame())
  await p.screenshot({path:path.join(out,'wx-home.png')})
  const wxTest=await p.evaluate(()=>{
    const g=window.game.state,b=g.buttons.find(b=>b.key==='start')
    const x=(b.x+b.w/2)*innerWidth/g.w,y=(b.y+b.h/2)*innerHeight/g.h
    window.fire('Start',x,y);window.fire('End',x,y)
    for(let i=0;i<41;i++){window.clock+=100;window.nextFrame()}
    window.fire('Start',110,671);window.fire('Move',161,683);window.fire('End',161,683)
    for(let i=0;i<20;i++){window.clock+=100;window.nextFrame()}
    return {screen:g.screen,lane:g.r.lane,near:g.r.near,jets:g.r.jets,top:g.top,bottom:g.bottom,pause:g.buttons.find(b=>b.key==='pause')}
  })
  assert.ok(wxTest.pause.y>wxTest.top&&wxTest.near&&wxTest.jets&&wxTest.lane===1)
  await p.screenshot({path:path.join(out,'wx-race.png')})
  assert.deepEqual(errors,[])
  console.log('WeChat canvas mock passed',wxTest)
  await p.close()
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
