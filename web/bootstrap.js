const canvas=document.getElementById('stage')
const label=document.getElementById('state')
let loaded=0
const images={}
const ASSET_KEYS=Object.keys(ART)
const saveKey='sodarush.profile.v1'
function launch() {
  const game=require('./game').create({
    canvas,images,
    read:()=>window.localStorage.getItem(saveKey),
    write:v=>window.localStorage.setItem(saveKey,v),
    makeAudio:()=>{const C=window.AudioContext||window.webkitAudioContext;return C?new C():null}
  })
  /*TEST_HOOK*/
  const safe=document.getElementById('safe')
  function fit(){
    const r=canvas.getBoundingClientRect(),st=getComputedStyle(safe)
    game.resize(r.width,r.height,window.devicePixelRatio||1,parseFloat(st.paddingTop)||0,parseFloat(st.paddingBottom)||0)
    game.frame(performance.now())
  }
  let id=null
  function xy(e){
    const b=canvas.getBoundingClientRect()
    return [e.clientX-b.left,e.clientY-b.top]
  }
  canvas.addEventListener('pointerdown',e=>{
    if(id!==null||e.button!==0)return
    e.preventDefault();id=e.pointerId
    try{canvas.setPointerCapture(id)}catch(_){}
    game.down(...xy(e))
  })
  canvas.addEventListener('pointermove',e=>{
    if(id===e.pointerId)game.move(...xy(e))
    else if(id===null&&e.pointerType==='mouse')canvas.style.cursor=game.hasButton(...xy(e))?'pointer':'default'
  })
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId===id){id=null;game.up(...xy(e))}
  })
  function cancel(e){if(e.pointerId===id){id=null;game.cancel()}}
  canvas.addEventListener('pointercancel',cancel)
  canvas.addEventListener('lostpointercapture',cancel)
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(['ArrowLeft','ArrowRight',' ','Enter','Escape','a','A','d','D','m','M','p','P'].indexOf(e.key)<0)return
    e.preventDefault();if(!e.repeat)game.keyDown(e.key)
  })
  window.addEventListener('keyup',e=>game.keyUp(e.key))
  function hide(){id=null;game.hide()}
  document.addEventListener('visibilitychange',()=>document.hidden?hide():game.show())
  window.addEventListener('blur',hide)
  window.addEventListener('focus',()=>game.show())
  window.addEventListener('pagehide',hide)
  window.addEventListener('pageshow',()=>game.show())
  window.addEventListener('resize',fit)
  fit()
  document.getElementById('loading').remove()
  function frame(t){
    if(!document.hidden)game.frame(t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
Promise.all(ASSET_KEYS.map(key=>new Promise((resolve,reject)=>{
  const pic=new Image()
  pic.onload=()=>{images[key]=pic;loaded++;label.textContent='准备赛道  '+Math.round(100*loaded/ASSET_KEYS.length)+'%';resolve()}
  pic.onerror=()=>reject(new Error('无法读取赛车素材 '+key))
  pic.src=ART[key]
}))).then(launch).catch(e=>{label.textContent='加载失败，请尝试重新打开文件';console.error(e)})
