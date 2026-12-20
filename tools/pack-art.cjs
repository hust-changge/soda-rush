// Optional. The shipped assets are ready to run.
// Run with "sharp" installed and the original, full-resolution sheets alongside the project.
const sharp = require('sharp')
const path = require('node:path')
const src = path.join(__dirname, '../../汽水飞车-开发资料/原画')
const asset = path.join(__dirname, '../assets')
async function pack(name, width, quality, png) {
  const im = sharp(path.join(src, name + '.png')).resize({width, withoutEnlargement:true})
  const out = name + (png ? '.png' : '.jpg')
  const info = await (png ? im.png({palette:true,quality:94,effort:9,dither:0.45})
    : im.jpeg({quality,mozjpeg:true,chromaSubsampling:name==='cover'||name==='wide'?'4:4:4':'4:2:0'}))
    .toFile(path.join(name === 'wide' ? path.join(asset,'../web') : asset, out))
  console.log(out, info.width,info.height,info.size)
}
Promise.all([pack('cover',899,89),pack('wide',1672,90),pack('tablet',1024,87),
  ...['bay','dusk','night'].map(k=>pack(k,1776,87)),
  pack('autos',1120,0,true),pack('roadside',896,0,true),pack('scenery',896,0,true)])
  .catch(e=>{console.error(e);process.exitCode=1})
