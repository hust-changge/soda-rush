'use strict'
const {TRACKS,CARS,clamp,stamp,CAP,JET}=require('./race')
const {NAVY,WHITE,CYAN,GOLD,grad,poly,line,circle,ellipse,round,plate,text,spark,bolt,star,check,icon,car,bubble}=require('./paint')
const {button,go,secondary,small,sheet,end,INK,DIM,BLUE,PINK}=require('./menu')
function progress(g) {
  const {c,r,w,top,wide}=g,reach=r.z/r.t.distance
  const y=top+(wide?42:36)
  const scale=wide?1.28:1
  const left=wide?38:16
  c.save();c.translate(left,y);c.scale(scale,scale)
  plate(c,0,-22,81,48,.15,10,NAVY,WHITE,1.8)
  plate(c,4,-19,42,42,.15,8,r.place===1?GOLD:CYAN)
  text(c,r.place,24,3,37,NAVY,{num:true,italic:true,weight:900})
  text(c,'/ 8',59,8,18,WHITE,{num:true,italic:true,weight:900})
  c.restore()
  const width=wide?Math.min(w*.415,518):Math.min(w-190,300),x=wide?(w-width)*.5:(w-width)*.5+17
  const yy=y-7
  round(c,x-3,yy-5,width+6,12,6,NAVY,'#b7eeff',1.25)
  const n=Math.max(4,(width-1)*reach)
  round(c,x,yy-2,n,6,3,grad(c,x,yy,x+width,yy,[CYAN,'#0ffdcb']))
  for(let i=0;i<3;i++)circle(c,x+width*(i+1)*.25,yy+1,2.9,WHITE)
  const cx=x+reach*width
  circle(c,cx,yy+1,7,GOLD,NAVY,2)
  circle(c,cx-1.5,yy-.4,2,WHITE)
  circle(c,x+width,yy+1,12,NAVY,WHITE,1.3)
  icon(c,'flag',x+width,yy+1,8.3,WHITE)
  const labelWidth=wide?249:Math.min(width+7,188)
  plate(c,x+(width-labelWidth)*.5,yy+13,labelWidth,wide?26:23,.13,9,'rgba(4,30,68,.84)')
  const leftText=wide?'剩余 '+Math.ceil(r.t.distance-r.z)+' 米':Math.ceil(r.t.distance-r.z)+' m'
  text(c,leftText,x+width*.5-labelWidth*.237,yy+(wide?27:25),wide?15:13.4,r.final?GOLD:WHITE,{num:true,italic:true,weight:800})
  line(c,[x+width*.5,yy+19,x+width*.5-2,yy+(wide?33:30)],'#86a9c8',1.3)
  text(c,r.time>0?stamp(r.time):'00:00.00',x+width*.5+labelWidth*.235,yy+(wide?27:25),wide?16.1:13.6,WHITE,{num:true,italic:true,weight:800})
  const px=w-(wide?49:33)
  small(g,'pause','pause',px,y+1,wide?22:19)
}
function gauges(g) {
  const {c,r,w,h,wide}=g
  const x=w*.5,base=h-g.bottom-(wide?34:40)
  const fw=wide?258:202,fh=wide?28:24
  c.save();c.translate(x,base)
  plate(c,-fw*.5,-fh*.5,fw,fh,.2,7,NAVY,WHITE,1.7)
  const dw=(fw-16)/CAP
  for(let i=0;i<CAP;i++) {
    const on=i<r.gas
    plate(c,-fw*.5+8+dw*i,-fh*.32,dw-3.5,fh*.64,.21,3,on?
      grad(c,0,-8,0,9,['#ebffff','#3af7ff','#00cdea']):'#294875')
  }
  circle(c,-fw*.5+1,0,fh*.753,'#0069b6',NAVY,2.7)
  circle(c,-fw*.5+1,0,fh*.662,'#009bdd',WHITE,1.5)
  bolt(c,-fw*.5,0,fh*.515,GOLD,NAVY,1.5)
  if(r.jet>0){
    const k=r.jet/JET
    plate(c,-fw*.49,-fh*.5-10,fw*.98,6,.14,3,NAVY)
    plate(c,-fw*.49,-fh*.5-10,fw*.98*k,6,.14,3,GOLD)
  }
  c.restore()
  const speed=String(r.started?Math.round(r.speed*3.6):0)
  if(wide) {
    const sx=w-116,sy=h-g.bottom-66
    plate(c,sx-82,sy-22,157,56,.16,10,'rgba(6,26,63,.85)',WHITE,1.7)
    text(c,speed,sx-25,sy+8,44,r.jet>0?GOLD:WHITE,{italic:true,num:true,weight:900})
    text(c,'KM/H',sx+44,sy+16,14,CYAN,{italic:true,num:true,weight:900})
    plate(c,28,sy-22,172,56,.12,10,'rgba(6,26,63,.85)',WHITE,1.5)
    icon(c,'left',52,sy+5,11,WHITE);icon(c,'right',176,sy+5,11,WHITE)
    text(c,'左右换道',114,sy+7,16,WHITE,{italic:.1})
    button(g,'left',24,sy-25,87,65);button(g,'right',111,sy-25,94,65)
  } else {
    const sy=base-(r.jet>0?39:33)
    text(c,speed,x-10,sy,27,r.jet>0?GOLD:WHITE,{num:true,italic:true,weight:900,stroke:NAVY,strokeWidth:4})
    text(c,'KM/H',x+34,sy+5,10.5,WHITE,{num:true,italic:true,weight:900,stroke:NAVY,strokeWidth:2.7})
    for(const side of [-1,1]){
      const on=side===g.steerDir&&g.steerTime>0
      const xx=x+side*(w*.5-43),yy=base-6
      circle(c,xx,yy,24,on?'rgba(31,205,255,.74)':'rgba(6,32,70,.53)',on?CYAN:'#cedff3',1.8)
      icon(c,side>0?'right':'left',xx,yy,14.5,WHITE)
    }
  }
}
function banner(g,msg,col,sy,time,kind) {
  const {c,wide}=g
  const s=(wide?1.07:.95)
  c.save();c.translate(g.w/2,sy)
  c.scale(s,s)
  if(time!=null)c.globalAlpha*=clamp(time*5,0,1)
  const ww=Math.max(128,Math.min(338,(msg.length+1)*18.2))
  plate(c,-ww/2,-16,ww,32,.16,11,'rgba(6,26,66,.89)',col,1.5)
  if(kind==='jet')bolt(c,-ww*.37,0,10,GOLD)
  text(c,msg,kind==='jet'?7:0,.7,16.8,col,{italic:.13,weight:900,max:ww-18})
  c.restore()
}
function notices(g) {
  const {r,wide}=g,sy=g.top+(wide?119:98)
  if(g.message&&g.message.life>0){
    const m=g.message
    banner(g,m.text,m.color,sy,m.life,m.kind)
  }else if(r.jet>0)banner(g,'汽水喷射',GOLD,sy,r.jet,'jet')
  else if(!g.pref.seen&&r.time>.7&&r.time<3.65){
    if(!r.t.day&&r.track===0&&r.time>1.67&&r.lane===0)banner(g,wide?'按 → 键，向右躲开前车':'向右滑，躲开前车  →',GOLD,sy,3.65-r.time)
    else banner(g,wide?'跟着蓝泡泡走，集满 5 格自动喷射':'跟着泡泡走，满 5 格喷射',CYAN,sy,3.65-r.time)
  }
  else if(r.final)banner(g,'最后 '+Math.max(0,Math.ceil(r.t.distance-r.z))+' 米',GOLD,sy)
  if(g.split&&g.split.life>0){
    const d=g.split.delta
    const label=d<0?'领先最佳  ':'落后最佳  '
    const xx=wide?105:63,yy=g.top+(wide?98:82)
    plate(g.c,xx-(wide?74:51),yy-10,wide?148:102,21,.16,6,'rgba(6,26,66,.83)')
    text(g.c,label+Math.abs(d).toFixed(2)+'s',xx,yy+1,wide?13.5:11.1,d<0?'#71ffbe':'#ffc57b',{italic:true})
  }
}
function countIn(g) {
  const {w,h,c,wide}=g,y=g.top+(wide?147:145)
  const num=Math.max(1,Math.ceil(g.count/.59))
  c.save();c.translate(w*.5,y)
  let scale=1+Math.max(0,g.count/.59-(num-1)-.61)*.47
  if(!g.pref.motion)scale=1
  c.scale(scale,scale)
  const msg=g.resuming?'继续':String(num)
  text(c,msg,0,0,g.resuming?36:77,GOLD,{num:true,italic:true,weight:900,stroke:NAVY,strokeWidth:8})
  c.restore()
  if(!g.resuming) {
    const s=wide?1.05:1
    const y0=h-g.bottom-(wide?118:124)
    const tx=wide?'←  →  或  A  D  换道':'左右滑动或轻点两侧换道'
    const ww=wide?247:242
    plate(c,w*.5-ww*.5,y0-17,ww,34,.12,9,'rgba(4,27,61,.87)',WHITE,1.5)
    text(c,tx,w*.5,y0+1,s*16,WHITE,{italic:.12,weight:900})
  }
}
function hud(g){
  progress(g);gauges(g)
  if(g.screen==='count')countIn(g)
  if(g.screen==='race')notices(g)
  if(g.screen==='finish'){
    const c=g.c
    c.save();c.translate(g.w*.5,g.h*.28)
    const s=g.wide?1.26:1
    c.scale(s,s)
    plate(c,-156,-33,312,66,.16,12,NAVY,WHITE,2)
    check(c,-145,-20,42,40,4,4,WHITE,NAVY)
    check(c,103,-20,42,40,4,4,WHITE,NAVY)
    text(c,'冲线！',5,2,42,GOLD,{italic:true,weight:900})
    c.restore()
  }
}
function confetti(g) {
  if(!g.pref.motion)return
  const {w,h,c}=g
  const colors=[CYAN,'#fa4b61','#ffdc2a',WHITE,'#4bffb9']
  for(let i=0;i<59;i++) {
    const f=(g.winT*.4+i*.347)%1
    const x=w*((i*.627)%1)+Math.sin(f*9+i)*24
    const y=h*f,r=3+(i%4)
    c.save();c.translate(x,y);c.rotate(i+f*8.7)
    c.fillStyle=colors[i%5];c.fillRect(-r*.5,-r*.6,r*Math.cos(f*14),r*1.64);c.restore()
  }
}
function result(g) {
  const {c,r,pref}=g,pb=r.result.pb,best=r.t.day?pref.daily:pref.best[r.track]
  if(r.place<=3)confetti(g)
  sheet(g,r.place===1?'冠军冲线！':r.place<=3?'登上领奖台！':'顺利完赛！','cup',544,false)
  const podium=r.place<=3
  const k=['','#ffe64b','#e4f3ff','#ffae68'][r.place]||CYAN
  plate(c,19,84,316,101,.044,15,grad(c,0,75,0,190,['#164780','#072351']))
  icon(c,'flag',52,112,13,WHITE)
  text(c,r.t.name,76,112,17.5,WHITE,{align:'left',italic:true,weight:900})
  text(c,'第',40,154,19,WHITE,{italic:true})
  text(c,r.place,74,151,51,k,{num:true,italic:true,weight:900})
  text(c,'名',110,155,19,WHITE,{italic:true})
  text(c,stamp(r.time),310,151,31,GOLD,{num:true,italic:true,weight:900,align:'right'})
  const diff=r.result.last-r.time
  const label=pb?(r.result.last?'刷新 '+diff.toFixed(2)+' 秒':'首场纪录'):'最快 '+stamp(best.time)
  text(c,label,310,110,13.7,pb?GOLD:CYAN,{align:'right',italic:true})
  const row=[[r.bubbles,'泡泡'],[r.jets,'喷射'],[r.near,'极限超车'],[r.hits,'碰撞']]
  row.forEach(([n,title],i)=>{
    const x=57+i*80
    text(c,String(n),x,217,25,BLUE,{num:true,italic:true,weight:900})
    text(c,title,x,242,13,DIM)
    if(i<3)line(c,[x+40,205,x+40,243],'#bdd4e2',1.3)
  })
  const gained=r.result.gained
  round(c,19,267,316,92,13,gained.length?'#fff2bf':'#dff0fc')
  if(gained.length) {
    text(c,'解锁 '+gained.length+' 辆新车',35,291,17,INK,{italic:.12,align:'left'})
    const xx=40
    gained.forEach((id,i)=>car(c,g.imgs.autos,id,xx+24+i*61,344,54,0))
    secondary(g,'rewards','去车库',237,297,84,36)
  }else {
    const msg=r.place===1?(r.time<=r.t.target?'创下赛道精英成绩':'精英目标  '+stamp(r.t.target)):'距冠军还差 '+Math.max(0,r.time-r.t.times[6]).toFixed(2)+' 秒'
    icon(c,podium?'cup':'bolt',47,310,17,BLUE,'#dff0fc')
    text(c,msg,78,296,17,INK,{align:'left',italic:.12,max:238})
    const tip=r.hits>1?'提前变道，避开前车和路障':r.bubbles<20?'跟着蓝色泡泡走，多用喷射':'贴近车尾再变道，多攒一格气'
    text(c,r.place===1&&r.time<=r.t.target?'再试一次，挑战个人最快纪录':tip,78,329,13.9,DIM,{align:'left',max:237})
  }
  go(g,'retry','再来一局',25,382,304,57,{icon:'retry'})
  secondary(g,'home','回首页',22,465,146,47,'home')
  secondary(g,'next','下一站',183,465,148,47,'flag')
  if(g.storageFailed)text(c,'存档不可用，本次战绩仅在当前页面有效',177,531,11.5,PINK)
  end(g)
}
module.exports={hud,result,confetti}
