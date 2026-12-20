'use strict'
// Plain Node, no package install or development server needed.
const fs=require('node:fs'),path=require('node:path')
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8')
const {ASSETS}=require('./js/game')
function art() {
  const all={}
  for(const file of ASSETS.concat('wide.jpg')){
    const b=fs.readFileSync(path.join(__dirname,file==='wide.jpg'?'web':'assets',file))
    all[file.split('.')[0]]='data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+b.toString('base64')
  }
  return all
}
function bundle() {
  const src=['paint','race','road','menu','hud','audio','game'].map(n=>{
    return "modules['./"+n+"']=(()=>{const module={exports:{}}\n"+read('js/'+n+'.js')+"\nreturn module.exports})()\n"
  }).join('')
  return 'const modules={},require=k=>modules[k]\n'+src+'const ART='+JSON.stringify(art())+'\n'
}
function html(test) {
  const boot=read('web/bootstrap.js').replace('/*TEST_HOOK*/',test?'window.__testGame=game':'')
  const escape=s=>s.replace(/<\/script/gi,'<\\/script')
  return read('web/shell.html').replace('/*BUNDLE*/',()=>escape(bundle())).replace('/*BOOT*/',()=>escape(boot))
}
function pagesHtml() {
  const url=require('./package.json').homepage
  const meta=[
    '<link rel="canonical" href="'+url+'">',
    '<meta name="description" content="单指换道，收集蓝泡泡，喷射超车！在汽水湾挑战 7 辆对手车，还有每天更新的特调赛道。">',
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="zh_CN">',
    '<meta property="og:title" content="汽水飞车 · SODA RUSH">',
    '<meta property="og:description" content="一局约一分钟。集满 5 格自动喷射，追近车尾再闪开！">',
    '<meta property="og:url" content="'+url+'">',
    '<meta property="og:image" content="'+url+'share.png">',
    '<meta property="og:image:alt" content="汽水飞车 · 手机扫码开赛">'
  ]
  return html(false).replace('</head>',meta.join('\n')+'\n</head>')
}
function buildPages(){
  const output=path.join(__dirname,'play')
  fs.mkdirSync(output,{recursive:true})
  fs.writeFileSync(path.join(output,'index.html'),pagesHtml(),'utf8')
  fs.writeFileSync(path.join(output,'.nojekyll'),'')
  console.log('GitHub Pages:',path.join(output,'index.html'))
}
module.exports={html,art,bundle,pagesHtml,buildPages}
if(require.main===module) {
  if(process.argv.includes('--pages'))buildPages()
  else{
    const outfile=path.join(__dirname,'..','汽水飞车-试玩.html')
    fs.writeFileSync(outfile,html(false),'utf8')
    console.log('Offline game:',outfile,fs.statSync(outfile).size,'bytes')
  }
}
