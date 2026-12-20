'use strict'
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const out=path.resolve(__dirname,'../../汽水飞车-开发资料/验证')
fs.mkdirSync(out,{recursive:true})
const file=path.join(out,'local-debug.html')
fs.writeFileSync(file,require('../build.cjs').html(true))
async function run(){
 const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome',args:['--disable-gpu']})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('pageerror',err=>{errors.push(err.stack);console.error(err)})
  await p.goto(pathToFileURL(file).href)
  await p.waitForFunction(()=>window.__testGame,{},{timeout:10000})
  await p.evaluate(()=>{
    const g=window.__testGame
    const real=g.frame
    let now=10000
    window.advance=(seconds)=>{
      for(let i=0;i<Math.ceil(seconds*30);i++){now+=1000/30;real(now)}
      if(!seconds)real(now)
    }
    g.frame=()=>real(now)
    real(now)
  })
  async function advance(t=0){return p.evaluate(s=>window.advance(s),t)}
  async function snap(name) {
    await advance()
    await p.screenshot({path:path.join(out,name+'.png')})
  }
  async function size(width,height){await p.setViewportSize({width,height});await p.evaluate(()=>window.dispatchEvent(new Event('resize')))}
  async function click(key) {
   const pos=await p.evaluate(key=>{
     const g=window.__testGame.state
     const b=g.buttons.find(btn=>btn.key===key)
     if(!b)throw new Error(key+' missing on '+g.screen+' '+g.panels)
     return [(b.x+b.w/2)*innerWidth/g.w,(b.y+b.h/2)*innerHeight/g.h]
   },key)
   await p.mouse.click(...pos)
   await advance()
  }
  await advance(.3)
  await snap('home')
  if(!process.argv.includes('--quick')) {
    for(const [w,h] of [[320,568],[393,852],[414,896],[390,915],[768,1024],[1024,768],[1024,600],[1280,720],[1366,768],[1536,864],[1680,720],[844,390],[896,414],[900,900]]){
      await size(w,h);await snap('home-'+w+'x'+h)
    }
    await size(390,844)
  }
  for(const k of ['settings','help','garage','stats','tracks']){
    await click(k);await snap(k)
    if(k==='garage'){await click('car4');await snap('garage-locked')}
    await click('close')
  }
  await click('prevTrack');await snap('daily-menu')
  await click('nextTrack')
  await click('start');await snap('count')
  await advance(2.1);await snap('start')
  await advance(1.7);await snap('first')
  await p.keyboard.press('ArrowRight')
  await advance(2.2);await snap('rush')
  await click('pause');await snap('pause')
  await click('settings');await snap('settingsGame');await click('close')
  await click('resume');await advance(1.8);await snap('race')
  await size(1280,720);await snap('race-wide')
  await advance(1.2);await snap('race-wide2')
  await size(390,844);await advance(4.6);await snap('race2')
  await advance(50);await snap('results')
  await click('home');await click('stats');await snap('stats-after');await click('close')
  await click('nextTrack');await click('start');await advance(5.1);await snap('sunset')
  await size(1280,720);await snap('sunset-wide')
  await click('pause');await click('exit');await click('nextTrack');await click('start')
  await advance(5.9);await snap('neon-wide')
  await size(390,844);await snap('neon')
  await advance(2.9);await snap('neon2')
  await click('pause');await click('exit');await click('tracks');await click('map3')
  await click('start');await advance(5);await snap('daily-play')
  if(errors.length)throw new Error(JSON.stringify(errors))
  console.log('Rendered',out)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
