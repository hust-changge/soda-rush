'use strict'
// Optional offline screen recorder. Captures the real game via taps and the racing AI.
// Requires Playwright, a Chromium browser and ffmpeg. Nothing here ships inside the game.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {bundle}=require('../build.cjs')
const root=path.resolve(__dirname,'../..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'soda-take-'))
const video=path.join(root,'汽水飞车-玩法预览.mp4')
const ff=process.env.FFMPEG||'ffmpeg',fps=30
const parts=[[],[],[],[]]
async function film(){
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--disable-gpu']})
  try{
    const page=await browser.newPage()
    await page.addScriptTag({content:bundle()+'\nwindow.gameEntry=require("./game");window.art=ART;'})
    await page.evaluate(async ()=>{
      const images={}
      for(const [key,data] of Object.entries(window.art)){
        const pic=new Image();pic.src=data;await pic.decode();images[key]=pic
      }
      const rate=48000,offline=new OfflineAudioContext(1,rate*80,rate)
      let clock=0,frameNumber=0,stage=0
      const api={get currentTime(){return clock},sampleRate:rate,destination:offline.destination}
      for(const name of ['createGain','createOscillator','createBuffer','createBufferSource','createBiquadFilter'])api[name]=offline[name].bind(offline)
      const canvas=document.createElement('canvas')
      let save=''
      const game=window.gameEntry.create({canvas,images,fixedResolution:true,read:()=>save,write:v=>{save=v},makeAudio:()=>api})
      const g=game.state
      game.resize(360,640,2,0,0);game.frame(0)
      const regions=[[],[],[],[]]
      function tap(key){
        const b=g.buttons.find(b=>b.key===key)
        if(!b)throw new Error('Unavailable control '+key+' at '+g.screen)
        const x=(b.x+b.w/2)/g.w*360,y=(b.y+b.h/2)/g.h*640
        game.down(x,y);game.up(x,y);game.frame(clock*1000)
      }
      function drive(){
        const r=g.r
        if(!r||g.screen!=='race'||frameNumber%5!==0)return
        const row=r.t.lines.find(row=>row[0]+23*(row[2]-1)>r.z+4)
        if(!row||row[0]-r.z>r.speed*1.4)return
        if(!r.track&&r.time<2.15)return
        if(row[1]!==r.lane){
          const x=row[1]>r.lane?311:40
          game.down(x,579);game.up(x,579)
        }
      }
      window.advanceBatch=()=>{
        const batch=[]
        for(let i=0;i<10;i++){
          if(stage===4)break
          if(stage===0&&frameNumber===41)tap('start')
          if(stage===0&&g.r&&g.r.time>=8.35)stage=1
          if(stage===1&&g.screen==='result'&&g.winT>3.18){
            stage=2;tap('home');tap('garage');tap('car1');tap('useCar');tap('nextTrack');tap('start')
          }
          if(stage===2&&g.r.time>7.75){
            stage=3;tap('pause');tap('exit');tap('garage');tap('car2');tap('useCar');tap('nextTrack');tap('start')
          }
          if(stage===3&&g.r.time>10.9){stage=4;break}
          const capture=stage===0||stage===1&&g.r.z>2070||stage===2&&g.r.time>2.25||stage===3&&g.r.time>4.9
          if(capture){
            if(!regions[stage].length)regions[stage].push(frameNumber)
            regions[stage][1]=frameNumber+1
            batch.push([stage,canvas.toDataURL('image/jpeg',.94).split(',')[1]])
          }
          drive()
          frameNumber++;clock=frameNumber/30
          game.frame(clock*1000)
          if(clock>=78)throw Error('Capture exceeded running time')
        }
        return {batch,done:stage===4}
      }
      window.renderAudio=async()=>{
        const result=await offline.startRendering()
        const samples=result.getChannelData(0)
        const audio=[]
        let peak=0
        for(const i of [0,2,3,1]){
          const a=regions[i][0]*1600,b=regions[i][1]*1600
          for(let k=a;k<b;k++) {
            const fade=Math.min(1,(k-a)/2200,(b-1-k)/2800)
            audio.push(samples[k]*fade);peak=Math.max(peak,Math.abs(samples[k]))
          }
        }
        const values=Float32Array.from(audio,t=>t*.88/Math.max(.08,peak))
        const bytes=new Uint8Array(values.buffer)
        let str=''
        for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
        return {base64:btoa(str),regions,peak,best:JSON.parse(save).best[0]}
      }
    })
    for(;;){
      const {batch,done}=await page.evaluate(()=>window.advanceBatch())
      for(const [n,pic] of batch)parts[n].push(Buffer.from(pic,'base64'))
      if(done)break
    }
    const sound=await page.evaluate(()=>window.renderAudio())
    console.log('Captured',parts.map(p=>p.length),'frames, peak',sound.peak,'first race',sound.best)
    if(!sound.peak||!sound.best.runs)throw Error('Missing audio or race result')
    fs.writeFileSync(path.join(tmp,'sound.f32'),Buffer.from(sound.base64,'base64'))
    await page.close()
  }finally{await browser.close()}
}
async function encode(){
 const proc=spawn(ff,['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
   '-f','f32le','-ar','48000','-ac','1','-i',path.join(tmp,'sound.f32'),'-c:v','libx264','-threads','5','-preset','medium',
   '-crf','20','-pix_fmt','yuv420p','-r',String(fps),'-c:a','aac','-b:a','128k','-movflags','+faststart',video],
   {stdio:['pipe','ignore','inherit'],windowsHide:true})
 const ended=once(proc,'close')
 for(const i of [0,2,3,1]){
   for(const frame of parts[i])if(!proc.stdin.write(frame))await once(proc.stdin,'drain')
 }
 proc.stdin.end()
 const [status]=await ended
 if(status!==0)throw Error('ffmpeg status '+status)
 fs.unlinkSync(path.join(tmp,'sound.f32'));fs.rmdirSync(tmp)
 console.log(video,fs.statSync(video).size)
}
film().then(encode).catch(err=>{console.error(err);process.exitCode=1})
