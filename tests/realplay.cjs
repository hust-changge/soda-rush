'use strict'
// Play the final single-file export in real time. No instrumentation in the game is required.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const out=path.join(__dirname,'../../汽水飞车-开发资料/验证')
fs.mkdirSync(out,{recursive:true})
const file=path.resolve(__dirname,'../../汽水飞车-试玩.html')
const online=process.argv.includes('--pages')
const url=online?require('../package.json').homepage:pathToFileURL(file).href
const prefix=online?'pages':'real'
async function test(){
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--disable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  const errors=[],requests=[]
  page.on('pageerror',err=>{errors.push(String(err));console.error(err)})
  page.on('request',q=>{if(q.url().startsWith('http'))requests.push(q.url())})
  await page.addInitScript(()=>{
    window.clockLog=[];window.sizes=[]
    const tick=now=>{
      window.clockLog.push(now)
      const canvas=document.querySelector('canvas')
      if(canvas&&canvas.width!==window.sizes[window.sizes.length-1])window.sizes.push(canvas.width)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  const response=await page.goto(url,{waitUntil:'load',timeout:90000})
  if(online){
    assert.equal(response.status(),200)
    assert.equal(page.url(),url)
    const received=await response.body()
    assert.ok(received.equals(fs.readFileSync(path.join(__dirname,'../play/index.html'))),'Unexpected online build')
  }
  await page.waitForSelector('#loading',{state:'detached',timeout:15000})
  const snap=async n=>page.screenshot({path:path.join(out,prefix+'-'+n+'.png')})
  await snap('cover')
  await page.touchscreen.tap(197,724)
  const launch=Date.now()
  async function at(sec){const delay=launch+1000*sec-Date.now();if(delay>0)await page.waitForTimeout(delay)}
  await at(1.2);await snap('count')
  await at(3.96);await page.touchscreen.tap(340,733)
  await at(5.9);await snap('jet')
  const moves=[[6.59,0],[8.9,-1],[11.7,0],[13.8,1],[16.6,0],[19.0,-1],[23.6,0],[26,1],[30.7,0],[33.1,-1],[37.6,0],[40.1,1]]
  let lane=1,i=0
  for(const [t,to] of moves){
    await at(t)
    await page.touchscreen.tap(to<lane?38:347,758);lane=to
    if(i++%4===0)await snap('drive'+i)
  }
  const key='sodarush.profile.v1'
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'{}').runs>=1,key,{timeout:30000})
  const elapsed=(Date.now()-launch)/1000
  await page.waitForTimeout(1310)
  await snap('finish')
  const metrics=await page.evaluate(key=>{
    const samples=window.clockLog
    const intervals=samples.slice(1).map((s,i)=>s-samples[i]).sort((a,b)=>a-b)
    const q=n=>Math.round(intervals[Math.floor(n*intervals.length)]*10)/10
    return {samples:samples.length,fps:(1000*samples.length/(samples[samples.length-1]-samples[0])).toFixed(1),
      median:q(.5),p95:q(.95),max:intervals[intervals.length-1],sizes:window.sizes,save:JSON.parse(localStorage.getItem(key))}
  },key)
  const report={elapsed,metrics,errors,requests}
  console.log(JSON.stringify(report,null,2))
  fs.writeFileSync(path.join(out,prefix+'play.json'),JSON.stringify(report,null,2))
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,online?[url]:[])
  assert.equal(metrics.save.runs,1)
  await page.reload()
  await page.waitForSelector('#loading',{state:'detached'})
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).runs,key),1)
  await page.touchscreen.tap(199,803);await page.waitForTimeout(200)
  await snap('saved')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
