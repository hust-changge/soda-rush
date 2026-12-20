// Local art calibration. Renders the actual race module in an isolated browser.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const target=path.resolve(__dirname,'../../汽水飞车-开发资料/验证')
fs.mkdirSync(target,{recursive:true})
const images=Object.fromEntries(['bay.jpg','dusk.jpg','night.jpg','autos.png','roadside.png','scenery.png'].map(f=>[f.split('.')[0],'data:image/'+(f.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(path.join(__dirname,'../assets',f)).toString('base64')]))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage()
  const modules=['paint','race','road']
  await page.addScriptTag({content:'let lib={},require=k=>lib[k];'+modules.map(k=>"lib['./"+k+"']=(function(){const module={};"+fs.readFileSync(path.join(__dirname,'../js',k+'.js'),'utf8')+'\nreturn module.exports})()').join(';')})
  await page.evaluate(async assets=>{
    window.imgs={}
    for(const key in assets){
      const image=new Image();image.src=assets[key];await image.decode();imgs[key]=image
    }
  },images)
  for(const [track,z,w,h,jet] of [[0,0,390,844,0],[0,527,390,844,0],[1,129,390,844,0],[2,651,390,844,1],[0,380,1244,700,0],[2,854,1244,700,0]]) {
    const png=await page.evaluate(({track,z,w,h,jet})=>{
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
      const m=require('./race')
      const r=m.build(track,0)
      while(r.z<z)m.step(r,m.STEP)
      r.jet=jet;r.shield=0;r.hit=0
      const g={w,h,c:canvas.getContext('2d'),top:0,bottom:0,r,wide:w>h,imgs,cam:r.x,t:1.2,rush:jet,pref:{motion:true}}
      g.c.lineJoin='round';g.c.lineCap='round'
      require('./road').render(g)
      return canvas.toDataURL().split(',')[1]
    },{track,z,w,h,jet})
    fs.writeFileSync(path.join(target,'road-'+track+'-'+z+'.png'),Buffer.from(png,'base64'))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
