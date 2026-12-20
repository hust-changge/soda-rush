'use strict'
// 微信小游戏入口。始终先创建主画布，未登录也能离线游玩。
const entry=require('./js/game')
const canvas=wx.createCanvas()
const images={}
const saveKey='sodarush.profile.v1'
let game=null,visible=true,id=null,loading=true
function metrics(){
  const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
  const w=info.windowWidth,h=info.windowHeight
  const safe=info.safeArea
  let top=safe?safe.top:info.statusBarHeight||0
  const bottom=safe?Math.max(0,h-safe.bottom):0
  try{
    const menu=wx.getMenuButtonBoundingClientRect&&wx.getMenuButtonBoundingClientRect()
    if(menu&&menu.bottom>0)top=Math.max(top,menu.bottom+2)
  }catch(_){}
  return [w,h,Math.min(2.5,info.pixelRatio||1),top,bottom]
}
function splash(msg){
  const m=metrics(),w=m[0],h=m[1]
  canvas.width=w*m[2];canvas.height=h*m[2]
  const c=canvas.getContext('2d')
  c.setTransform(m[2],0,0,m[2],0,0)
  c.fillStyle='#076cba';c.fillRect(0,0,w,h)
  c.textAlign='center';c.fillStyle='#fff';c.font='bold 36px sans-serif'
  c.fillText('汽水飞车',w/2,h/2-20)
  c.font='bold 15px sans-serif';c.fillStyle='#ffec65';c.fillText(msg,w/2,h/2+25)
}
function size(){if(game)game.resize(...metrics())}
function ready(){
  game=entry.create({
    wx:true,canvas,images,
    read:()=>wx.getStorageSync(saveKey),
    write:v=>wx.setStorageSync(saveKey,v),
    makeAudio:()=>wx.createWebAudioContext?wx.createWebAudioContext():null,
    buzz:type=>{try{if(wx.vibrateShort)wx.vibrateShort({type,fail(){}})}catch(_){}}
  })
  size()
  if(!visible)game.hide()
  function frame(){
    if(visible)game.frame(Date.now())
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
function load(){
  loading=true
  let left=entry.ASSETS.length,failed=false
  splash('正在准备赛道…')
  for(const name of entry.ASSETS){
    const pic=wx.createImage()
    pic.onload=()=>{
      if(failed)return
      images[name.split('.')[0]]=pic
      if(--left===0){loading=false;ready()}
    }
    pic.onerror=()=>{if(!failed){failed=true;loading=false;splash('图片加载失败，点击重试')}}
    pic.src='assets/'+name
  }
}
function touch(e){
  const list=e.changedTouches||e.touches||[]
  for(let i=0;i<list.length;i++)if(list[i].identifier===id)return list[i]
}
wx.onTouchStart(e=>{
  if(!game){if(!loading)load();return}
  if(id!==null)return
  const t=(e.changedTouches||e.touches)[0]
  if(!t)return
  id=t.identifier;game.down(t.clientX,t.clientY)
})
wx.onTouchMove(e=>{const t=touch(e);if(t&&game)game.move(t.clientX,t.clientY)})
wx.onTouchEnd(e=>{const t=touch(e);if(t&&game){id=null;game.up(t.clientX,t.clientY)}})
wx.onTouchCancel(()=>{id=null;if(game)game.cancel()})
wx.onHide(()=>{id=null;visible=false;if(game)game.hide()})
wx.onShow(()=>{visible=true;if(game)game.show()})
if(wx.onWindowResize)wx.onWindowResize(size)
load()
