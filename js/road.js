'use strict'
const {clamp,mix,JET}=require('./race')
const {NAVY,WHITE,CYAN,GOLD,grad,poly,line,circle,ellipse,round,plate,text,spark,bolt,check,icon,car,tree,bubble}=require('./paint')
const TAU=Math.PI*2
const PI=Math.PI
const THEMES=[
  {sky:'#138df2',sea:'#04c9e4',sea2:'#1b98ce',sand:'#fbdfae',grass:'#8fea74',verge:'#6baa53',
    road:['#8898ad','#546881','#394b68','#30425b'],rail:'#ebf9ff',steel:'#85a6c7',post:'#516681',light:'#fff3bd',stripe:'#f3544d',shade:'rgba(30,39,68,.16)',fog:'rgba(210,243,255,.72)'},
  {sky:'#b65aaf',sea:'#ed9e9c',sea2:'#8863a2',sand:'#ffbd8b',grass:'#cf9961',verge:'#925765',
    road:['#a78997','#765f79','#504564','#373953'],rail:'#ffe3b5',steel:'#c79492',post:'#6a5273',light:'#ffd682',stripe:'#f76346',shade:'rgba(44,26,81,.19)',fog:'rgba(255,196,171,.65)'},
  {sky:'#0c195a',sea:'#103a85',sea2:'#251359',sand:'#544083',grass:'#414778',verge:'#29275a',
    road:['#57558b','#353868','#202a54','#111e42'],rail:'#5edfff',steel:'#3b53a6',post:'#774bb3',light:'#ff94fc',stripe:'#ff42ac',shade:'rgba(8,8,55,.25)',fog:'rgba(56,63,135,.64)'}
]
function frac(v){return v-Math.floor(v)}
function wave(z,k) {
  return (18+k*1.8)*Math.sin(z/(111-11*k)+.18+k*1.3)+4.3*Math.sin(z/(61-k*5)+.2)+28*Math.sin(z/203+1.37*k)
}
// Chase camera. The visible curve is the road's displacement from the local tangent.
function camera(g,r) {
  const {w,h,wide}=g,track=r.track,zoom=g.rush,z=r.z+(g.coast||0)
  const hy=h*(wide?.374:.332)+h*.014*Math.sin(z/157+track)+g.top*(wide?.15:.35)
  const py=h-(wide?Math.max(104,h*.151):Math.max(132,h*.208))-g.bottom*.48
  const half=(wide?Math.min(w*.363,h*.555):Math.min(w*.495,h*.301))*(1-.075*zoom)
  const lens=(wide?25:31)*(1-zoom*.12),far=485
  const k0=wave(z,track),dx=(wave(z+1,track)-wave(z-1,track))*.5
  const cv=(wave(z+6,track)+wave(z-6,track)-k0*2)/.1
  const f=lens/(lens+far)
  function project(d) {
    const p=lens/(lens+d),a=(p-f)/(1-f)
    const shift=(wave(z+d,track)-k0-d*dx)*p/6.5
    const bend=shift/(1+Math.abs(shift)*.46)
    const x=w*.5+half*(bend-.125*g.cam*p)
    const y=hy+(py-hy)*a
    return {x,y,k:half*p,p,d}
  }
  return {hy,py,z,track,half,far,lens,dx,cv,project,theme:THEMES[track]}
}
function sky(g,v) {
  const {c,imgs,w,h}=g,t=v.theme,idx=v.track
  const bg=imgs[g.r.t.image],y0=v.hy
  if(!bg){c.fillStyle=t.sky;c.fillRect(0,0,w,h)}
  if(bg) {
    const ySea=idx===1?.851:.812
    const hh=Math.max(Math.min(w/2.5*1.007,y0*1.54),(y0-3)/ySea*1.1)
    const ww=Math.max(w,hh*2.5)
    const edge=[.28,.707,.695][idx]
    const x=clamp(w*.5-ww*edge-v.dx*hh*1.05,w-ww,0)
    const waterline=y0+hh*(1-ySea)-6
    c.drawImage(bg,x,y0-ySea*hh-4,ww,hh+.5)
    const fade=grad(c,0,y0+2,0,waterline,[['rgba(8,204,226,0)','rgba(218,126,148,0)','rgba(19,48,135,0)'][idx],t.sea])
    c.fillStyle=fade;c.fillRect(0,y0,w,waterline-y0)
    c.fillStyle=grad(c,0,waterline,0,h,[t.sea,t.sea2,t.sea2]);c.fillRect(0,waterline-.5,w,h-y0)
  }
  // Water glints below the skyline move much more slowly than the guardrail.
  for(let i=0;i<40;i++) {
    const p=frac(i*.3743),yy=y0+(h-y0)*p*p
    c.fillStyle=idx===2?(i%2?'rgba(51,190,255,.32)':'rgba(252,100,210,.26)'):'rgba(255,255,255,.43)'
    c.fillRect(frac(i*.743+Math.sin(g.t*.75+i)*.017)*w,yy,(.008+.095*p)*w,p*2+.5)
  }
}
function quad(c,a,b,lo,hi,col,over) {
  const e=over==null?.65:over
  poly(c,[a.x+a.k*lo,a.y,b.x+b.k*lo,b.y-e,b.x+b.k*hi,b.y-e,a.x+a.k*hi,a.y],col)
}

function laneLine(c,a,b,off,width,col){
  quad(c,a,b,off-width,off+width,col,.2)
}
function scenery(g,v,s,side,n,dist,y) {
  const {c,imgs,w}=g,k=s.k,t=v.theme
  const x=s.x+side*k*dist
  if(x<-k*2.1||x>w+k*2.1||s.p<.045||k<2)return
  const dusk=v.track===1,dark=v.track===2
  const scale=.9+.17*frac(n*.3465)
  const isLand=side===-1
  const type=((n%15)+15)%15
  const ground=y+1
  if(isLand&&n%2===0){
    if(dark)tree(c,imgs.scenery,6,x-k*1.22,ground,k*(1.94+scale*.54))
    else tree(c,imgs.scenery,4,x-k*1.66,ground,k*(.89+scale*.46))
  }
  if(dusk&&isLand&&type%4===1)tree(c,imgs.scenery,5,x-k*.92,ground,k*2.24)
  if(k>13&&(type%3===0||type===5||type===7||type===11||type===13))
    ellipse(c,x,ground,k*.198,k*.046,t.shade)
  if(dark) {
    if(n%3===0) {
      const high=k*1.16,dir=-side
      line(c,[x,ground,x,ground-high,x+dir*k*.113,ground-high-k*.092,x+dir*k*.32,ground-high-k*.092],'#201c50',k*.039)
      line(c,[x,ground,x,ground-high,x+dir*k*.113,ground-high-k*.092,x+dir*k*.32,ground-high-k*.092],'#6e7ec0',k*.015)
      const gx=x+dir*k*.25,gy=ground-high-k*.092
      const color=side<0?'#ff6ae7':'#48e9ff'
      c.save();c.globalAlpha*=.18
      poly(c,[gx-k*.09,gy,gx+k*.09,gy,gx+k*.38,ground,gx-k*.38,ground],grad(c,0,gy,0,ground,[color,'rgba(54,113,255,0)']))
      c.restore()
      line(c,[gx-k*.1,gy,gx+k*.1,gy],color,k*.052)
      line(c,[gx-k*.085,gy,gx+k*.085,gy],WHITE,k*.022)
    } else if(type===5||type===8||type===13){
      const hh=k*(.84+.34*scale)
      c.save()
      tree(c,imgs.scenery,7,x,ground,hh)
      c.restore()
    } else if(n%5===1)sign(c,x,ground,k,side,2)
    return
  }
  if(isLand&&(type===1||type===2||type===8||type===11)){
    tree(c,imgs.roadside,2,x+side*k*.94,ground,k*1.36*scale)
  }
  if(type%3===0||type===7||type===11){
    const palm=k*(type%2?1.46:1.85)*scale
    c.save();c.translate(x,ground)
    if(side===1)c.scale(-1,1)
    if(dusk)c.globalAlpha*=.89
    tree(c,imgs.roadside,0,0,0,palm)
    c.restore()
  }else if(type===5){
    tree(c,imgs.roadside,3,x,ground,k*1.01)
  }else if(type===4||type===13) {
    sign(c,x,ground,k,side,v.track)
  }
  if(isLand&&n%3!==1)tree(c,imgs.roadside,1,x+side*k*.08,ground,k*.37*scale)
}
function sign(c,x,y,k,side,idx) {
  c.save();c.translate(x,y);c.scale(k/100,k/100)
  const neon=idx===2
  c.fillStyle=neon?'#594b8d':'#8091a5'
  c.fillRect(-2,-79,4,79)
  const q=neon?'#ed51dc':'#ff5846'
  poly(c,[-3,-95,18,-95,18,-39,-3,-48],q,WHITE,1.4)
  bolt(c,8,-70,12,GOLD,NAVY,1.1)
  c.restore()
}
function corner(c,x,y,k,side,v){
  c.save();c.translate(x,y);c.scale(k/100,k/100)
  c.fillStyle=v.theme.post;c.fillRect(-1.7,-36,3.4,36)
  round(c,-16,-41,32,19,2.5,v.track===2?'#fa4db2':'#ffca23',NAVY,1.6)
  c.scale(-side,1)
  icon(c,'chev',0,-31.5,11,NAVY)
  c.restore()
}
// Project each world section once, then draw continuous strips. This keeps the
// road edges watertight and avoids a separate fill per marking per section.
function ribbon(c,points,l,r,fill,first,top,base) {
  const begin=first||0,u=top||0,v=base||0
  if(begin>=points.length-1)return
  const f=points[begin]
  c.beginPath()
  c.moveTo(l===null?-2:f.x+f.k*l,f.y-u*f.k)
  for(let i=begin+1;i<points.length;i++){
    const a=points[i];c.lineTo(l===null?-2:a.x+a.k*l,a.y-u*a.k)
  }
  for(let i=points.length-1;i>=begin;i--){
    const a=points[i];c.lineTo(a.x+a.k*r,a.y-v*a.k)
  }
  c.closePath();c.fillStyle=fill;c.fill()
}
function marks(c,draw,spans,fill,far,period,duty) {
  c.beginPath()
  for(let i=0;i<draw.length;i++){
    const s=draw[i]
    if(s.a.d>far||s.n%period>=duty)continue
    const a=s.a,b=s.b
    for(let j=0;j<spans.length;j+=2){
      const l=spans[j],r=spans[j+1]
      c.moveTo(l===null?-2:a.x+a.k*l,a.y)
      c.lineTo(l===null?-2:b.x+b.k*l,b.y)
      c.lineTo(b.x+b.k*r,b.y);c.lineTo(a.x+a.k*r,a.y);c.closePath()
    }
  }
  c.fillStyle=fill;c.fill()
}
function rails(g,v,draw,pts,first){
  const {c,w}=g,t=v.theme,night=v.track===2
  for(let side=-1;side<=1;side+=2) {
    const u=side*1.133
    for(let i=first;i<draw.length;i++) {
      const d=draw[i],a=d.b
      if(d.n%2!==0)continue
      const x=a.x+a.k*u
      if(x<-12||x>w+12)continue
      c.fillStyle=t.post;c.fillRect(x-.025*a.k,a.y-.187*a.k,a.k*.05,a.k*.195)
      if(a.d<130) {
        c.fillStyle=t.steel;c.fillRect(x-.018*a.k,a.y-.187*a.k,a.k*.026,a.k*.19)
        c.fillStyle=night?'#ff4eb2':'#fff4c9'
        c.fillRect(x-.023*a.k,a.y-.182*a.k,a.k*.046,a.k*.023)
      }
    }
    ribbon(c,pts,u,u,t.steel,first,.164,.077)
    ribbon(c,pts,u,u,t.rail,first,.164,.131)
    ribbon(c,pts,u,u,t.post,first,.092,.077)
    if(night)ribbon(c,pts,u,u,'#f0fbff',first,.127,.12)
  }
}
function road(g,v) {
  const {w,h,c}=g,t=v.theme,idx=v.track
  const asp=grad(c,0,v.hy,0,h,t.road)
  const start=Math.floor(v.z/6)
  const dark=idx===2,draw=[],pts=[v.project(v.far)]
  const end=Math.floor((v.z+v.far)/6)
  let b=pts[0],near=0,fence=0
  for(let n=end;n>=start-3;n--){
    const d=n*6-v.z
    if(d< -v.lens*.76||b.y>h+7)break
    if(d>360&&n%4!==0)continue
    const a=v.project(d)
    if(d>265)fence++
    if(d>115)near++
    pts.push(a);draw.push({a,b,n})
    b=a
  }
  ribbon(c,pts,null,-1.85,t.verge)
  marks(c,draw,[null,-1.88],'rgba(252,255,195,.073)',212,6,3)
  ribbon(c,pts,-1.89,-1.385,t.grass)
  ribbon(c,pts,-1.41,-1.045,t.sand)
  ribbon(c,pts,1.045,1.585,t.sand)
  ribbon(c,pts,1.58,1.68,t.steel)
  ribbon(c,pts,1.554,1.59,t.rail)
  marks(c,draw,[-1.41,-1.08,1.08,1.55],'rgba(65,79,119,.055)',180,2,1)
  ribbon(c,pts,-1.074,1.074,asp)
  marks(c,draw,[-1.04,1.04],'rgba(240,243,255,.025)',205,2,1)
  for(let u=-1;u<=1;u+=2){
    const at=(n,dx,color,first)=>ribbon(c,pts,n*u-dx,n*u+dx,color,first)
    at(1.03,.041,t.rail)
    at(.979,.009,dark?'#87eaff':'#faffff')
    at(.944,.0035,dark?'#a481ff':'rgba(255,255,255,.52)',fence)
    at(.665,.115,'rgba(9,23,66,.035)',near)
    at(.77,.017,'rgba(8,15,48,.06)',near)
    at(.555,.016,'rgba(8,15,48,.05)',near)
    at(.111,.016,'rgba(8,15,48,.04)',near)
  }
  marks(c,draw,[-1.071,-.989,.989,1.071],t.stripe,335,2,1)
  marks(c,draw,[-.3437,-.323,.323,.3437],dark?'#b2deff':'#fffefa',335,2,1)
  let haze=true
  for(const seg of draw){
    const {a,n}=seg
    if(a.d>340)continue
    if(haze&&a.d<115){
      haze=false
      c.fillStyle=grad(c,0,v.hy-9,0,v.hy+Math.max(26,(v.py-v.hy)*.115),
        ['rgba(130,186,230,0)',t.fog,'rgba(130,186,230,0)'])
      c.fillRect(0,v.hy-9,w,(v.py-v.hy)*.16)
    }
    if(a.k>15&&n%9===5&&!dark){
      poly(c,[a.x-a.k*1.07,a.y,a.x-a.k*.76,a.y-a.k*.05,
        a.x-a.k*.76,a.y-a.k*.065,a.x-a.k*1.07,a.y-a.k*.032],t.shade)
    }
    if(n%4===0)scenery(g,v,a,-1,n/4,1.58,a.y)
    if(n%6===3)scenery(g,v,a,1,(n-3)/6+5,1.38,a.y)
    if(n%7===2&&Math.abs(v.cv)>.21) {
      const side=v.cv<0?1:-1
      corner(c,a.x+side*a.k*1.235,a.y,a.k,side,v)
    }
  }
  rails(g,v,draw,pts,fence)
  // Texture streaks are distance-locked; no per-frame randomness.
  for(let i=0;i<32;i++){
    const d=frac(i*.237-v.z/71)*71-8
    const a=v.project(d),z=(frac(i*.803)-.5)*1.88
    if(a.y>h+10)continue
    const b=v.project(d+.8+frac(i*.173)*3)
    laneLine(c,a,b,z,.0016,i%3?'rgba(232,253,255,.085)':'rgba(7,41,75,.16)')
  }
}
function gate(c,s,finish) {
  const {x,y,k}=s
  c.save();c.translate(x,y);c.scale(k/100,k/100)
  const color=finish?'#fe4938':'#028bbc'
  for(let a=-1;a<=1;a+=2){
    round(c,a*104-4,-107,8,108,1.4,NAVY)
    round(c,a*104-2.8,-98,5.6,96,1.2,color)
    for(let j=0;j<3;j++)icon(c,'chev',a*104,-68+14*j,3.7,WHITE)
    check(c,a*104-3,-29,6,24,8,2,WHITE,NAVY)
  }
  plate(c,-115,-115,230,32,.08,4,NAVY,WHITE,2.4)
  plate(c,-111,-112,222,25,.08,2,color)
  check(c,-108,-110,41,21,4,8,WHITE,NAVY)
  check(c,67,-110,41,21,4,8,WHITE,NAVY)
  text(c,finish?'FINISH':'SODA  RUSH',0,-98.5,finish?25:19,WHITE,{italic:true,num:true,weight:900,max:124})
  c.restore()
}
function barricade(c,s,x,t){
  const w=s.k*.483
  c.save();c.translate(x,s.y);c.scale(w/100,w/100)
  ellipse(c,0,1,54,7,'rgba(17,12,39,.38)')
  for(const z of [-36,36]){
    round(c,z-5,-40,10,40,1,'#e43929',NAVY,2)
    round(c,z-12,-6,24,7,2,'#222746')
    circle(c,z,-42,7,'#ff6023',NAVY,1.6)
    circle(c,z,-43,4.4,Math.sin(t*10)>0?'#fffadb':'#ffae22')
  }
  round(c,-51,-36,102,26,3,'#ff4227',NAVY,2.4)
  for(let i=-47;i<37;i+=25)poly(c,[i,-13,i+11,-13,i+20,-33,i+9,-33],'#fff9e6')
  poly(c,[-14,-28,0,-53,14,-28],'#ffce25',NAVY,2.5)
  line(c,[0,-43,0,-36],NAVY,3.2);circle(c,0,-32,1.55,NAVY)
  c.restore()
}
function glow(c,x,y,r,rgb,alpha){
  if(r<2)return
  const gl=c.createRadialGradient(x,y,0,x,y,r)
  gl.addColorStop(0,'rgba('+rgb+','+alpha+')')
  gl.addColorStop(1,'rgba('+rgb+',0)')
  c.fillStyle=gl;c.fillRect(x-r,y-r,r*2,r*2)
}
function traffic(g,v,e) {
  const {c,imgs,r,t}=g,carData=e.ref,a=v.project(e.d)
  const x=a.x+carData.x*a.k*(2/3),y=a.y,w=a.k*.467
  if(x+w<0||x-w>g.w||w<3)return
  c.save()
  if(e.d<0)c.globalAlpha*=clamp(1+e.d/10,0,1)
  if(e.d>185)c.globalAlpha*=clamp((330-e.d)/145,0,1)
  if(e.d<4&&Math.abs(r.x-carData.x)<.54)c.globalAlpha*=clamp(.28+e.d*.14,.25,1)
  ellipse(c,x,y,w*.54,w*.094,'rgba(6,12,37,.55)')
  car(c,imgs.autos,carData.car,x,y,w,carData.veer)
  if(e.d>3&&e.d<117&&w>14) {
    const scale=clamp(w/58,.61,1.15),yy=y-w*.646-12*scale
    c.translate(x,yy);c.scale(scale,scale)
    if(carData.warn) {
      const pin=g.pref.motion?1+Math.sin(t*13)*.07:1
      c.scale(pin,pin)
      poly(c,[0,-14,13,8,-13,8],'#ff453d',WHITE,1.8)
      text(c,'!',0,.5,16,WHITE,{weight:900,num:true})
    }else{
      const rank=1+r.rivals.filter(other=>other.z>carData.z).length
      const col=rank===1?GOLD:NAVY
      plate(c,-14,-10,28,18,.17,4,col,WHITE,1.4)
      poly(c,[-4,8,4,8,0,13],WHITE)
      text(c,rank,0,-.3,13.8,rank===1?NAVY:WHITE,{num:true,italic:true,weight:900})
    }
  }
  c.restore()
}
function things(g,v) {
  const {r,c}=g,arr=[]
  for(const a of r.rivals) {
    const d=a.z-v.z
    if(d> -10&&d<330)arr.push({d,ref:a,kind:'car'})
  }
  for(let i=r.first;i<r.items.length;i++){
    const item=r.items[i],d=item.z-v.z
    if(d>263)break
    if(!item.used&&d>=-9)arr.push({d,ref:item,kind:item.type})
  }
  const goal=r.t.distance-v.z
  if(goal> -v.lens*.84&&goal<408)arr.push({d:goal,kind:'gate'})
  if(v.z<35+v.lens*.84)arr.push({d:35-v.z,kind:'start'})
  if(goal<200&&goal>-8){
    for(let row=0;row<2;row++){
      const a=v.project(goal+row*1.4),b=v.project(goal+row*1.4+1.4)
      for(let j=0;j<14;j++)quad(c,a,b,-.98+j*.14,-.98+(j+1)*.14,(row+j)%2===0?WHITE:NAVY,.05)
    }
  }
  arr.sort((a,b)=>b.d-a.d)
  for(const e of arr) {
    if(e.kind==='car'){traffic(g,v,e);continue}
    const s=v.project(e.d)
    if(e.kind==='gate'||e.kind==='start'){
      if(e.d<0){
        // Once the camera passes under the gantry the top clears the view.
        const f=-e.d/(v.lens*.84)
        s.y-=f*f*g.h*2.46
        c.save();c.globalAlpha*=clamp(1-f*1.8,0,1);gate(c,s,e.kind==='gate');c.restore()
      }else gate(c,s,e.kind==='gate')
      continue
    }
    const x=s.x+e.ref.x*s.k*2/3
    if(x<-s.k*.27||x>g.w+s.k*.27)continue
    if(e.kind==='wall')barricade(c,s,x,g.t)
    else {
      const rr=s.k*.114,yy=s.y-s.k*(.191+.022*Math.sin(g.t*4+e.ref.z))
      ellipse(c,x,s.y,rr*.91,rr*.19,'rgba(2,32,74,.28)')
      if(rr>4.5)glow(c,x,yy,rr*1.69,'0,244,255',.45)
      bubble(c,x,yy,rr)
      if(rr>8)spark(c,x+rr*.62,yy-rr*.75,rr*.21,WHITE)
    }
  }
}
function trail(c,x,y,w,z,t,boost){
  c.save();c.translate(x,y);c.scale(w,w)
  if(boost){
    const len=.96+.081*Math.sin(t*40+z)
    const g=grad(c,0,0,0,len,['#f9ffff','#63f7ff','#008afe','rgba(0,87,255,0)'])
    c.beginPath();c.moveTo(-.118,-.031)
    c.bezierCurveTo(-.23,.24,-.09+z*.055,len*.72,z*.096,len)
    c.bezierCurveTo(.092+z*.055,len*.72,.21,.24,.118,-.031)
    c.closePath();c.fillStyle=g;c.fill()
    poly(c,[-.077,0,.07,0,.086,.19,.034,.36,z*.031,len*.73,-.065,.33,-.09,.19],'#f6ffff')
    for(let i=0;i<9;i++){
      const p=frac(i*.275+t*1.8)
      const px=z*(.172+p*.3)+.028*Math.cos(i*p*2)
      circle(c,px,p*.88,.009+.025*(1-p),i%2?WHITE:CYAN)
    }
  }
  c.restore()
}
function player(g,v) {
  const {c,r,imgs,t}=g,a=v.project(0)
  const w=a.k*(g.wide?.493:.527)
  let x=a.x+r.x*a.k*(2/3),y=a.y
  const fx=g.pref.motion
  const lean=(r.lean*.97+clamp(v.cv,-1,1)*.16)*(fx?1:.13)
  const shake=r.hit*5
  if(fx){x+=Math.cos(t*83)*shake;y+=Math.sin(t*39)*.42}
  g.heroX=x;g.heroY=y;g.heroW=w
  ellipse(c,x,y+w*.01,w*.57,w*.121,'rgba(7,15,37,.38)')
  ellipse(c,x,y,w*.505,w*.081,'rgba(10,10,21,.6)')
  if(Math.abs(r.lean)>.17&&fx) {
    for(let i=0;i<8;i++){
      const f=frac(i*.672+t*2.3)
      circle(c,x-Math.sign(r.lean)*w*(.37+f*.19),y+f*w*.23,w*(.026+.065*f),'rgba(236,247,255,'+(.36*(1-f))+')')
    }
  }
  if(g.rush>.06){
    c.save();c.globalAlpha*=g.rush
    glow(c,x,y,w*.86,'0,218,255',.8)
    const p=grad(c,0,y-w*.45,0,y+w*.75,['rgba(18,244,255,0)','rgba(125,249,255,.86)','rgba(9,169,255,0)'])
    for(const s of [-1,1]){
      poly(c,[x+s*w*.38,y-w*.42,x+s*w*.57,y+w*.07,x+s*w*.89,y+w*.77,
        x+s*w*.5,y+w*.58,x+s*w*.23,y-w*.1],p)
      for(let i=0;i<9;i++){
        const f=frac(t*1.33+.173*i)
        circle(c,x+s*w*(.38+f*.37+Math.sin(i*2)*.044),y+w*(f-.425),w*(.007+.015*f),i%3?WHITE:CYAN)
      }
    }
    c.restore()
  }
  for(const s of [-1,1])trail(c,x+s*w*.298,y-w*.036,w,s,t,r.jet>0)
  if(r.shield>0&&r.jet<=0){
    c.save();c.globalAlpha*=.58+.18*Math.cos(t*32)
    ellipse(c,x,y-w*.243,w*.621,w*.414,'rgba(255,119,43,.3)')
    c.restore()
  }
  car(c,imgs.autos,r.car,x,y,w,lean)
  if(fx&&r.flash>.01){
    const amount=1-r.flash/.22
    for(let j=0;j<7;j++){
      const ang=TAU*(j/7)
      spark(c,x+w*Math.cos(ang)*(.36+amount*.3),y-w*.32+w*Math.sin(ang)*(.3+amount*.16),w*.055*(1-amount),j%2?CYAN:WHITE)
    }
  }
}
function spray(g){
  const c=g.c
  if(!g.pref.motion)return
  for(const p of g.particles){
    const f=p.t/p.life
    c.save();c.globalAlpha=Math.max(0,1-f*f)
    const size=p.size*(1-f*.36)
    if(p.ice){
      if(p.polarity)spark(c,p.x,p.y,size*1.83,WHITE)
      else circle(c,p.x,p.y,size*1.34,'rgba(57,234,255,.59)',WHITE,size*.48)
    }else{
      c.translate(p.x,p.y);c.rotate(f*7+p.dx)
      c.fillStyle=p.polarity?'#ff652d':GOLD;c.fillRect(-size,-size*.58,size*2.7,size*1.36)
    }
    c.restore()
  }
}
function rush(g,v){
  const {c,h,w,t}=g
  if(g.rush<.05||!g.pref.motion)return
  c.save()
  const x=w*.5,y=v.hy
  c.globalAlpha=g.rush*.62
  for(let i=0;i<46;i++){
    const a=TAU*i/46,dx=Math.cos(a)*w*.77,dy=Math.sin(a)*h*.84
    const p=.41+frac(t*1.7+i*.231)*.54,q=p+.055+.113*frac(i*.48)
    line(c,[x+dx*p,y+dy*p,x+dx*q,y+dy*q],i%4?'rgba(225,255,255,.72)':'#08e4ff',.76+frac(i*.77)*2.16)
  }
  const fog=grad(c,0,0,w,0,['rgba(0,188,255,.64)','rgba(0,188,255,0)','rgba(0,188,255,0)','rgba(0,188,255,0)','rgba(0,188,255,.64)'])
  c.fillStyle=fog;c.fillRect(0,0,w,h)
  c.restore()
}
function render(g) {
  const v=camera(g,g.r)
  g.horizon=v.hy
  sky(g,v);road(g,v);things(g,v);rush(g,v);player(g,v)
  if(g.particles&&g.particles.length)spray(g)
}
module.exports={render,camera,THEMES}
