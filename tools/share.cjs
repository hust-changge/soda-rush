'use strict'
// Render a share card around the existing cover. Both QR codes carry the canonical HTTPS URL.
const path=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const QRCode=require('qrcode')
const jsQR=require('jsqr')
const {PNG}=require('pngjs')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const out=path.join(root,'play')
const url=require('../package.json').homepage
const opts={errorCorrectionLevel:'H',margin:5,color:{dark:'#061938FF',light:'#FFFFFFFF'}}
function readCode(bytes) {
  const {width,height,data}=PNG.sync.read(bytes)
  const decoded=jsQR(new Uint8ClampedArray(data),width,height,{inversionAttempts:'dontInvert'})
  return decoded&&decoded.data
}
async function generate(){
  assert.match(url,/^https:\/\/[a-z0-9-]+\.github\.io\/[a-z0-9-]+\/$/)
  const qr=await QRCode.toBuffer(url,{...opts,scale:20})
  const small=await QRCode.toBuffer(url,{...opts,scale:9})
  assert.equal(readCode(qr),url)
  const cover=fs.readFileSync(path.join(root,'assets','tablet.jpg')).toString('base64')
  const browser=await chromium.launch({headless:true,channel:process.env.BROWSER||'chrome',args:['--disable-gpu']})
  try{
    const page=await browser.newPage({viewport:{width:1080,height:1440},deviceScaleFactor:1})
    const tpl=fs.readFileSync(path.join(__dirname,'share.html'),'utf8')
    await page.setContent(tpl.replace('@@ART@@',cover)
      .replace('@@CODE@@',small.toString('base64')).replace('@@URL@@',url.slice(8)),{waitUntil:'load'})
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
    const card=await page.screenshot({type:'png'})
    assert.equal(readCode(card),url,'Card must be scannable at publication size')
    for(const width of [720,540,360]){
      const sample=await page.evaluate(async({width,png})=>{
        const pic=new Image();pic.src='data:image/png;base64,'+png;await pic.decode()
        const can=document.createElement('canvas');can.width=width;can.height=width*4/3
        const ctx=can.getContext('2d');ctx.imageSmoothingQuality='high'
        ctx.drawImage(pic,0,0,can.width,can.height)
        return can.toDataURL().split(',')[1]
      },{width,png:card.toString('base64')})
      assert.equal(readCode(Buffer.from(sample,'base64')),url,'QR failed at '+width+' px')
    }
    fs.mkdirSync(out,{recursive:true})
    for(const [file,local,data] of [['qr.png','汽水飞车-二维码.png',qr],['share.png','汽水飞车-扫码游玩.png',card]]){
      fs.writeFileSync(path.join(out,file),data)
      fs.writeFileSync(path.join(root,'..',local),data)
      console.log(file,data.length,readCode(data))
    }
    await page.close()
  }finally{await browser.close()}
}
module.exports={readCode}
if(require.main===module)generate().catch(e=>{console.error(e);process.exitCode=1})
