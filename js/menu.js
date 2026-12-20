'use strict'
const {TRACKS,CARS,clamp,unlocked,stamp,dailyScore}=require('./race')
const {NAVY,WHITE,CYAN,GOLD,grad,poly,line,circle,ellipse,round,plate,text,spark,bolt,star,check,icon,car,bubble}=require('./paint')
const INK='#102b58', DIM='#4a6686', BLUE='#0064bd', PINK='#f24849', PALE='#e1f0fa'
function button(g,key,x,y,w,h) {
  const a=g.local||{x:0,y:0,s:1}
  g.buttons.push({key,x:a.x+x*a.s,y:a.y+y*a.s,w:w*a.s,h:h*a.s})
}
function pressed(g,id) {return g.press===id}
function small(g,key,what,x,y,r) {
  const c=g.c,down=pressed(g,key)
  button(g,key,x-r-4,y-r-4,r*2+8,r*2+8)
  c.save();c.translate(x,y+(down?2:0))
  circle(c,0,down?1:3,r+1,'rgba(4,19,50,.72)')
  circle(c,0,0,r,down?'#027aa6':'rgba(7,32,73,.89)',WHITE,2)
  icon(c,what,0,0,r*.605,WHITE)
  c.restore()
}
function go(g,key,label,x,y,w,h,opts) {
  const c=g.c,o=opts||{},down=pressed(g,key),height=h*.092
  button(g,key,x-5,y-4,w+10,h+height+8)
  c.save();c.translate(x+w*.5,y+h*.5+(down?height:0));c.transform(1,0,-.157,1,0,0)
  const left=-w*.5,top=-h*.5,rad=h*.235
  round(c,left,top+(down?1:height),w,h,rad,'#ed6822',NAVY,h*.115)
  round(c,left,top,w,h,rad,grad(c,0,top,0,-top,['#fff991','#ffdf2e','#ffbf17']),NAVY,h*.064)
  round(c,left+2.5,top+2.4,w-5,h-5,rad*.86,null,'#fffbb3',1.9)
  if(o.big){
    c.save()
    round(c,left+4,top+4,w-8,h-8,rad*.81)
    c.clip()
    c.globalAlpha=.18
    check(c,left+1,top,h*1.32,h,5,6,'#fff698','#ffa100')
    if(g.pref.motion) {
      c.globalAlpha=.43
      const f=(g.t%3.75)/1.25
      const xx=left-80+f*(w+200)
      poly(c,[xx,top,xx+21,top,xx-6,-top,xx-30,-top],WHITE)
      poly(c,[xx+32,top,xx+39,top,xx+12,-top,xx+5,-top],WHITE)
    }
    c.restore()
    icon(c,'flag',left+w*.156,0,h*.32,NAVY,GOLD)
    icon(c,'chev',w*.347+Math.sin(g.t*5)*1.75,0,h*.26,NAVY)
  }else if(o.icon)icon(c,o.icon,left+w*.16,0,h*.256,NAVY,GOLD)
  const sz=o.size||h*(o.big?.484:.403)
  text(c,label,o.icon&&!o.big?w*.048:0,.8,sz,NAVY,{weight:900,stroke:NAVY,strokeWidth:sz*.036,max:w*(o.big?.55:.69)})
  c.restore()
}
function secondary(g,key,label,x,y,w,h,ic,active) {
  const c=g.c,down=pressed(g,key)
  button(g,key,x-2,y-4,w+4,h+9)
  c.save();c.translate(x+w*.5,y+h*.5+(down?2:0));c.transform(1,0,-.135,1,0,0)
  const col=active?CYAN:WHITE
  round(c,-w*.5,-h*.5+3,w,h,11,NAVY,NAVY,2.5)
  round(c,-w*.5,-h*.5,w,h,11,down?'#007bb5':grad(c,0,-h*.5,0,h*.5,['#194678','#08234e']),active?'#5ee9ff':'#c9edff',1.6)
  if(ic)icon(c,ic,-Math.min(w*.25,36),0,h*.286,ic==='cup'?GOLD:CYAN,NAVY)
  text(c,label,ic?h*.294:0,1,Math.min(h*.402,w*.19),col,{weight:900,max:w*(ic?.63:.91)})
  c.restore()
}
function backplate(g) {
  const {c,w,h,wide,imgs}=g
  const tablet=!wide&&w/h>.619&&imgs.tablet
  const pic=wide&&imgs.wide?imgs.wide:tablet?imgs.tablet:imgs.cover
  c.fillStyle='#0a285a';c.fillRect(0,0,w,h)
  if(!pic)return
  if(wide) {
    const dw=clamp(w,h*1.3,h*2.32),dh=h
    const x=(w-dw)*.5
    if(x>0){
      c.save();c.globalAlpha=.23
      check(c,0,0,w,h,16,Math.ceil(w/h*16),'#044b93','#05234c');c.restore()
    }
    c.drawImage(pic,x,0,dw,dh)
    g.menuRect={x,y:0,w:dw,h:dh}
  }else{
    const pictureH=Math.min(h,w*2.13)
    // Give long phones extra asphalt below the car without stretching the logo or sky.
    const dw=tablet?clamp(w,h*.69,h*1.04):w
    const x=(w-dw)*.5
    if(x>0){
      c.save();c.globalAlpha=.23
      check(c,0,0,w,h,16,Math.ceil(w/h*16),'#044b93','#05234c');c.restore()
    }
    if(pictureH<h){
      const cut=Math.floor(pic.height*.782)
      const cutY=pictureH*cut/pic.height
      c.drawImage(pic,0,0,pic.width,cut,x,0,dw,cutY+.5)
      c.drawImage(pic,0,cut,pic.width,pic.height-cut,x,cutY,dw,h-cutY)
    }else c.drawImage(pic,x,0,dw,pictureH)
    g.menuRect={x,y:0,w:dw,h:pictureH}
  }
  if(g.pref.motion){
    const r=g.menuRect
    c.save()
    for(let i=0;i<10;i++){
      const f=(g.t*.096+i*.413)%1
      const sz=2+(i%5)*1.09
      const x=r.x+r.w*(i%2?.936-.031*Math.sin(i*4):.059+.024*Math.cos(i+g.t*.6))
      const y=r.y+r.h*(.73-.71*f)
      c.globalAlpha=.7*Math.sin(f*Math.PI)
      circle(c,x,y,sz,'rgba(57,219,255,.16)','rgba(217,252,255,.86)',1.1)
      circle(c,x-sz*.3,y-sz*.52,.86,WHITE)
    }
    const glints=wide?[[.49,.714],[.686,.618],[.339,.187],[.92,.34]]:[[.125,.632],[.521,.587],[.772,.192],[.703,.469]]
    for(let i=0;i<glints.length;i++){
      const p=glints[i],f=Math.max(0,Math.sin(g.t*2.7+i*1.7)-.63)/.37
      if(f>0)spark(c,r.x+p[0]*r.w,r.y+p[1]*r.h,12*f,WHITE)
    }
    c.restore()
  }
}
function home(g){
  const {c,w,h,wide,pref:p}=g
  backplate(g)
  const r=g.menuRect
  const unit=wide?Math.min(r.w/1220,r.h/684):Math.min(1.16,(h-g.bottom)/765,w/381)
  const width=(wide?408:322)*unit
  const cx=wide?r.x+r.w*.227:w*.5
  const base=wide?r.y+r.h*.948:h-g.bottom-Math.max(14*unit,h*.024)
  const navHeight=(wide?50:42)*unit,mainHeight=(wide?81:64)*unit
  const mainY=base-navHeight-(wide?27:20)*unit-mainHeight
  const trackY=mainY-(wide?39:33)*unit,trackW=width*(wide?.91:.936)
  const iconSize=wide?21:18.5
  const iy=(g.wx?Math.min(g.top,46):g.top)+iconSize+(wide?24:13)
  const right=wide?w-44:w-32
  if(g.wx){
    small(g,'sound',p.sound||p.music?'sound':'mute',32,iy,iconSize)
    small(g,'settings','settings',82,iy,iconSize)
  }else{
    small(g,'sound',p.sound||p.music?'sound':'mute',right-(wide?59:50),iy,iconSize)
    small(g,'settings','settings',right,iy,iconSize)
  }
  const tint=grad(c,0,mainY-67*unit,0,h,['rgba(4,17,48,0)','rgba(4,17,48,.22)','rgba(4,17,48,.34)'])
  c.fillStyle=tint;c.fillRect(0,Math.max(0,mainY-67*unit),w,h-mainY+67*unit)
  c.save();c.translate(cx,trackY);c.scale(unit,unit)
  const tw=trackW/unit,rad=wide?20:18
  plate(c,-tw*.5,-rad,tw,rad*2,.14,rad*.82,'rgba(4,26,64,.86)','#75dcff',1.5)
  for(const dir of [-1,1]){
    const key=dir===1?'nextTrack':'prevTrack'
    const x=dir*(tw*.5-21)
    icon(c,dir===1?'right':'left',x,0,11,pressed(g,key)?GOLD:WHITE)
    button(g,key,cx+(x-22)*unit,trackY-22*unit,44*unit,44*unit)
  }
  button(g,'tracks',cx-trackW*.5+44*unit,trackY-21*unit,trackW-88*unit,42*unit)
  const tr=TRACKS[p.track]||g.daily
  icon(c,tr.day?'bolt':'map',wide?-99:-88,0,11.3,tr.day?GOLD:CYAN)
  text(c,tr.day?'今日':'0'+(p.track+1),wide?-70:-61,.7,tr.day?13.4:wide?18:16.5,tr.day?GOLD:CYAN,{italic:true,num:true,weight:900})
  text(c,tr.name,0,.3,wide?19:17,WHITE,{italic:.1,weight:900})
  plate(c,wide?56:49,-10,wide?55:49,20,.13,6,tr.hue)
  text(c,tr.difficulty,wide?83:73,.5,12.2,NAVY,{italic:.13,weight:900})
  c.restore()
  go(g,'start','开始比赛',cx-width*.5,mainY,width,mainHeight,{big:true})
  const nav=[['garage','车库','garage'],['stats','战绩','cup'],['help','玩法','help']]
  const gap=11*unit,slot=(width-2*gap)/3
  for(let i=0;i<3;i++){
    const m=nav[i]
    secondary(g,m[0],m[1],cx-width*.5+i*(slot+gap),base-navHeight,slot,navHeight,m[2])
  }
}
function sheet(g,title,ic,height,close) {
  const {c,w,h}=g
  const top=g.top+10,available=h-top-g.bottom-12
  const s=Math.min(g.wide?1.045:1.145,(w-27)/354,(available-14)/height)
  const x=(w-354*s)*.5,y=top+(available-height*s)*.5
  c.save()
  c.fillStyle='rgba(3,15,41,.69)';c.fillRect(0,0,w,h)
  c.translate(x,y);c.scale(s,s);g.local={x,y,s}
  round(c,0,6,354,height,23,'#0283b9',NAVY,5)
  round(c,0,0,354,height,23,grad(c,0,0,0,height,['#fff','#ebf8ff']),NAVY,4)
  c.save()
  round(c,1,1,352,height-2,21);c.clip()
  c.fillStyle=grad(c,0,0,0,68,['#16497b','#082557']);c.fillRect(0,0,354,63)
  poly(c,[0,58,354,53,354,62,0,66],CYAN)
  c.save();c.globalAlpha=.1;c.transform(1,0,-.22,1,0,0)
  check(c,182,-2,205,58,4,14,'#4899b8',WHITE);c.restore()
  c.restore()
  plate(c,17,12,38,34,.145,8,GOLD)
  icon(c,ic,36,29,13.8,NAVY,GOLD)
  text(c,title,68,30,24,WHITE,{italic:.13,weight:900,align:'left'})
  if(close)small(g,'close','close',325,29,15.5)
}
function end(g){
  g.c.restore()
  g.local=null
}
function bestStars(c,b,x,y) {
  for(let j=0;j<3;j++){
    const ok=b.runs>0&&(j===0||j===1&&b.place<=3||b.place===1)
    star(c,x+j*19,y,8.7,ok?GOLD:'#b4c8d9',ok?'#bc6900':'#819eb7',1)
  }
}
function tracks(g) {
  const {c,pref:p}=g
  sheet(g,'选择赛道','map',581,true)
  text(c,'三条常规赛道，每日特调每天换一条路线',177,88,13.6,DIM)
  TRACKS.concat(g.daily).forEach((tr,i)=>{
    const y=109+i*114,key='map'+i,sel=i===p.track,b=p.best[i]||dailyScore(p,g.daily)
    button(g,key,16,y,322,105)
    round(c,16,y,322,105,14,INK)
    c.save();round(c,17,y+1,320,103,13);c.clip()
    const pic=g.imgs[tr.image]
    if(pic)c.drawImage(pic,16,y-14,322,129)
    c.fillStyle=grad(c,15,y,329,y,['rgba(6,27,61,.96)','rgba(6,27,61,.70)','rgba(6,27,61,.08)'])
    c.fillRect(15,y,324,106)
    plate(c,33,y+16,38,22,.16,5,tr.hue)
    if(tr.day)icon(c,'bolt',52,y+27,9,NAVY)
    else text(c,'0'+(i+1),52,y+28,16,NAVY,{num:true,italic:true,weight:900})
    text(c,tr.name,82,y+28,21,WHITE,{align:'left',italic:.12,weight:900})
    text(c,tr.day?tr.tag+'   /   '+TRACKS[tr.scene].name:tr.difficulty+'   /   '+(tr.distance/1000).toFixed(2)+' 公里',34,y+56,14,WHITE,{align:'left'})
    if(b.runs)bestStars(c,b,41,y+81)
    text(c,b.runs?'最快  '+stamp(b.time):'尚未完赛',b.runs?101:34,y+82,13.6,b.runs?GOLD:'#c6e9ff',{align:'left'})
    c.restore()
    round(c,16,y,322,105,14,null,sel||pressed(g,key)?'#ffa424':NAVY,sel?3.6:1.7)
    circle(c,308,y+52,16,sel?GOLD:NAVY,WHITE,1.5)
    icon(c,sel?'check':'right',308,y+52,12,sel?NAVY:WHITE)
  })
  end(g)
}
function garage(g) {
  const {c,pref:p}=g,id=g.preview,ok=unlocked(p)
  sheet(g,'我的车库','garage',528,true)
  round(c,17,79,320,163,15,grad(c,0,80,0,242,['#8ceaff','#e4fbff','#7fc6ed']))
  c.save()
  round(c,17,79,320,163,15);c.clip()
  const pic=g.imgs[(TRACKS[p.track]||g.daily).image]
  if(pic)c.drawImage(pic,16,74,370,148)
  c.globalAlpha=.94
  ellipse(c,177,222,212,37,'#244672');ellipse(c,177,215,210,35,'#9fdef4')
  ellipse(c,177,211,158,24,'#f3fdff');ellipse(c,177,208,102,12,'#749bb7')
  c.restore()
  car(c,g.imgs.autos,id,177,209,170,0)
  plate(c,26,88,73,22,.14,6,NAVY)
  text(c,ok.filter(Boolean).length+' / 6 辆',62.5,99.8,12.5,WHITE,{italic:true})
  if(id===p.car){plate(c,249,89,76,22,.14,6,GOLD);text(c,'出赛中',287,100.6,12,NAVY)}
  text(c,CARS[id][0],177,263,22,INK,{italic:.14,weight:900})
  text(c,ok[id]?'不同车款拥有相同的速度':CARS[id][2]+'后解锁',177,288,14,DIM)
  for(let i=0;i<6;i++){
    const x=19+(i%3)*107,y=310+Math.floor(i/3)*62,key='car'+i
    button(g,key,x,y,98,55)
    round(c,x,y,98,55,10,i===id?'#c0f4ff':'#e2ecf6',i===id?BLUE:'#b1cce1',i===id?2.7:1)
    car(c,g.imgs.autos,i,x+49,y+46,65,0)
    if(!ok[i]){round(c,x,y,98,55,10,'rgba(8,25,55,.58)');icon(c,'lock',x+49,y+27,12,WHITE)}
    if(p.car===i){circle(c,x+85,y+11,9,BLUE);icon(c,'check',x+85,y+11,6.5)}
  }
  if(ok[id])go(g,'useCar',id===p.car?'继续使用':'选用这辆车',25,444,304,55,{icon:'check'})
  else secondary(g,'toRace','去比赛',25,444,304,53,'flag')
  end(g)
}
function stats(g) {
  const {c,pref:p}=g
  sheet(g,'我的战绩','cup',529,true)
  const total=p.best.reduce((v,b)=>v+b.wins,p.dayWins)
  const cards=[[p.runs,'完赛'],[total,'夺冠'],[p.jets,'喷射'],[p.near,'极限超车']]
  cards.forEach((row,i)=>{
    const x=19+i*80
    round(c,x,83,75,72,11,i===1?'#fff1ba':'#def0ff')
    text(c,row[0],x+37.5,108,25,i===1?'#ad5c05':BLUE,{num:true,italic:true,weight:900,max:65})
    text(c,row[1],x+37.5,137,13,DIM)
  })
  text(c,'个人最佳',22,183,16,NAVY,{align:'left'})
  text(c,'完赛  /  前三  /  冠军',332,183,12.4,DIM,{align:'right'})
  p.best.concat(dailyScore(p,g.daily)).forEach((b,i)=>{
    const y=202+i*70
    round(c,18,y,318,62,11,WHITE,'#bcd8e9',1.2)
    text(c,i===3?'特调 · 今天':TRACKS[i].name,31,y+19,16.5,NAVY,{align:'left'})
    bestStars(c,b,39,y+44)
    text(c,stamp(b.time),319,y+20,20,BLUE,{align:'right',italic:true,num:true,weight:900})
    text(c,b.runs?'最好名次  第 '+b.place+' 名':'尚未完赛',319,y+44,12.4,DIM,{align:'right'})
  })
  text(c,g.storageFailed?'本机暂时无法保存战绩':'纪录保存在当前设备',177,500,13,DIM)
  end(g)
}
function help(g) {
  const {c}=g
  sheet(g,'怎么玩','help',476,true)
  const lines=[
    ['单指换道，自动踩油门',g.wide?'按 ← → 或 A / D，也能拖动鼠标':'左右滑动，或轻点屏幕左边和右边'],
    ['集满 5 格，自动喷射','蓝泡泡加 1 格，喷射时撞上也不减速'],
    ['贴车超越，再攒一格','追到车尾再闪开，极限超车加 2 格'],
    ['抢在另外 7 辆车之前冲线','撞车或路障只会减速，别放弃！']
  ]
  lines.forEach((row,i)=>{
    const y=85+i*77
    round(c,17,y,320,68,13,i%2?'#ebf4fd':'#dcf3fd')
    if(i===0){circle(c,48,y+34,20,BLUE);icon(c,'left',41,y+34,8);icon(c,'right',55,y+34,8)}
    if(i===1)bubble(c,48,y+34,19.5)
    if(i===2){circle(c,48,y+34,20,NAVY);bolt(c,48,y+34,13,GOLD)}
    if(i===3){circle(c,48,y+34,20,PINK);icon(c,'flag',48,y+34,13,WHITE,NAVY)}
    text(c,row[0],80,y+22,16.1,NAVY,{align:'left',max:247})
    text(c,row[1],80,y+46,13.1,DIM,{align:'left',max:246})
  })
  go(g,'close','知道了',28,402,298,48,{icon:'check'})
  end(g)
}
function settings(g){
  const {c,pref:p}=g
  const list=[['sound','比赛音效','引擎、泡泡和撞击声'],['music','背景音乐','比赛时播放音乐'],['motion','动态效果','速度线、震屏和闪光']]
  if(g.wx)list.push(['vibration','震动反馈','喷射和撞车时短震'])
  const hh=163+list.length*70
  sheet(g,'游戏设置','settings',hh,true)
  list.forEach((item,i)=>{
    const y=82+70*i,on=p[item[0]]
    button(g,'set-'+item[0],22,y,310,62)
    round(c,18,y,318,62,12,'#e3f2ff')
    text(c,item[1],33,y+20,16,NAVY,{align:'left'})
    text(c,item[2],33,y+43,12.7,DIM,{align:'left'})
    round(c,259,y+16,59,30,15,on?'#027cbb':'#91a3b6')
    circle(c,on?303:274,y+31,11,WHITE)
    text(c,on?'开':'关',on?274:302,y+31,11.5,WHITE)
  })
  go(g,'close','完成',26,hh-67,302,45,{icon:'check'})
  end(g)
}
function paused(g){
  const c=g.c
  sheet(g,'比赛暂停','pause',384,false)
  text(c,g.r.t.name,177,99,21,NAVY,{italic:true})
  text(c,'第 '+g.r.place+' 名    /    剩余 '+Math.ceil(g.r.t.distance-g.r.z)+' 米',177,132,15,DIM)
  go(g,'resume','继续比赛',24,160,306,58,{icon:'play'})
  secondary(g,'restart','重新开始',22,243,149,46,'retry')
  secondary(g,'exit','回到首页',183,243,149,46,'home')
  secondary(g,'settings','设置',22,307,149,45,'settings')
  secondary(g,'help','玩法',183,307,149,45,'help')
  end(g)
}
module.exports={home,backplate,button,go,secondary,small,sheet,end,tracks,garage,stats,help,settings,paused,bestStars,INK,DIM,BLUE,PALE,PINK}
