'use strict'
// Shared small vector primitives. No Path2D, web fonts, DOM or image filters.
const NAVY='#071d43', WHITE='#ffffff', CYAN='#57f2ff', GOLD='#ffdf31'
const FONT='"Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
const NUM='Arial,"Helvetica Neue",'+FONT
function grad(c,x,y,u,v,stops){
  const g=c.createLinearGradient(x,y,u,v)
  for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i])
  return g
}
function ink(c,fill,stroke,w){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke&&w){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function poly(c,pts,fill,stroke,w){
  c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath()
  ink(c,fill,stroke,w)
}
function line(c,pts,color,w){
  c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function circle(c,x,y,r,fill,stroke,w){
  if(r<=0)return
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);ink(c,fill,stroke,w)
}
function ellipse(c,x,y,rx,ry,fill){
  if(rx<=0||ry<=0)return
  c.save();c.translate(x,y);c.scale(rx,ry)
  circle(c,0,0,1,fill);c.restore()
}
function round(c,x,y,w,h,rad,fill,stroke,lw){
  const r=Math.max(0,Math.min(rad,Math.abs(w)/2,Math.abs(h)/2))
  c.beginPath();c.moveTo(x+r,y)
  c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r)
  c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
  c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r)
  c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()
  ink(c,fill,stroke,lw)
}
function plate(c,x,y,w,h,tilt,r,fill,stroke,lw) {
  c.save();c.translate(x+w*.5,y+h*.5);c.transform(1,0,-tilt,1,0,0)
  round(c,-w*.5,-h*.5,w,h,r,fill,stroke,lw);c.restore()
}
function text(c,msg,x,y,size,col,opts){
  const o=opts||{}
  c.save();c.translate(x,y)
  if(o.italic)c.transform(1,0,-(o.italic===true?.18:o.italic),1,0,0)
  c.textAlign=o.align||'center';c.textBaseline='middle'
  c.font=(o.weight||'bold')+' '+size+'px '+(o.num?NUM:FONT)
  if(o.stroke){
    c.lineJoin='round';c.lineWidth=o.strokeWidth||Math.max(2,size*.12)
    c.strokeStyle=o.stroke
    if(o.max)c.strokeText(msg,0,0,o.max)
    else c.strokeText(msg,0,0)
  }
  c.fillStyle=col
  if(o.max)c.fillText(msg,0,0,o.max)
  else c.fillText(msg,0,0)
  c.restore()
}
function spark(c,x,y,r,color){
  poly(c,[x-r,y,x-r*.18,y-r*.17,x,y-r*1.2,x+r*.18,y-r*.17,x+r,y,x+r*.18,y+r*.17,x,y+r*1.2,x-r*.18,y+r*.17],color)
}
function bolt(c,x,y,r,fill,stroke,w){
  poly(c,[x+.13*r,y-r,x+.7*r,y-r,x+.17*r,y-.16*r,x+.65*r,y-.16*r,
    x-.43*r,y+r*1.05,x-.18*r,y+.18*r,x-.68*r,y+.18*r],fill,stroke,w)
}
function star(c,x,y,r,fill,stroke,w) {
  const pts=[]
  for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2,s=i%2?r*.52:r
    pts.push(x+s*Math.cos(a),y+s*Math.sin(a))}
  poly(c,pts,fill,stroke,w)
}
function check(c,x,y,w,h,rows,cols,a,b) {
  const cw=w/cols,rh=h/rows
  c.fillStyle=a;c.fillRect(x,y,w,h)
  c.fillStyle=b
  for(let r=0;r<rows;r++)for(let j=r%2;j<cols;j+=2)c.fillRect(x+j*cw,y+r*rh,cw+.18,rh+.15)
}
function icon(c,key,x,y,r,col,detail){
  const q=col||WHITE,d=detail||NAVY
  c.save();c.translate(x,y);c.scale(r/12,r/12)
  c.lineJoin='round';c.lineCap='round'
  if(key==='flag'){
    c.transform(1,0,-.14,1,0,0)
    line(c,[-8,10,-8,-9],q,2.4)
    check(c,-8,-9,18,12,3,5,q,d)
    c.strokeStyle=q;c.lineWidth=1.1;c.strokeRect(-8,-9,18,12)
  }else if(key==='cup'){
    round(c,-10.2,-7.8,20.4,9,4,null,q,2)
    c.beginPath();c.moveTo(-6.7,-9.4);c.lineTo(6.7,-9.4);c.lineTo(6,-2.5)
    c.quadraticCurveTo(5,3,0,4);c.quadraticCurveTo(-5,3,-6,-2.5);c.closePath();ink(c,q)
    line(c,[0,3,0,8],q,3.5);line(c,[-5,9,5,9],q,3.2)
    star(c,0,-3.9,4,d)
  }else if(key==='garage'){
    poly(c,[-11,1,-8,-1,-6.5,-6,-4.4,-8,4.4,-8,6.5,-6,8,-1,11,1,11,7,-11,7],q)
    poly(c,[-6,-1,-4.8,-5,4.8,-5,6,-1],d)
    round(c,-9,1,5,2.8,1,d);round(c,4,1,5,2.8,1,d)
    round(c,-10,5,4.2,4.3,1.4,q);round(c,5.8,5,4.2,4.3,1.4,q)
    line(c,[-10,-2,-8,-2],q,2.3);line(c,[10,-2,8,-2],q,2.3)
  }else if(key==='play')poly(c,[-6,-9,9,0,-6,9],q)
  else if(key==='pause'){round(c,-7.2,-8.8,5,17.6,1.3,q);round(c,2.2,-8.8,5,17.6,1.3,q)}
  else if(key==='left'||key==='right'){
    if(key==='left')c.scale(-1,1)
    line(c,[-3.7,-7,3.4,0,-3.7,7],q,3.6)
  }else if(key==='chev'){
    for(const z of [-8.5,1])poly(c,[z-3,-8,z+2,-8,z+9,0,z+2,8,z-3,8,z+3,0],q)
  }else if(key==='close'){
    line(c,[-6,-6,6,6],q,3);line(c,[6,-6,-6,6],q,3)
  }else if(key==='back'){
    line(c,[-1,-8,-9,0,-1,8],q,3);line(c,[-8,0,10,0],q,3)
  }else if(key==='check')line(c,[-8,0,-2,6,9,-6],q,3.6)
  else if(key==='lock'){
    round(c,-5.5,-9,11,12,5.4,null,q,2.6);round(c,-8,-1,16,11,2.2,q);circle(c,0,4,1.8,d)
  }else if(key==='settings'){
    for(let i=0;i<8;i++){round(c,-1.9,-11,3.8,6,1,q);c.rotate(Math.PI/4)}
    circle(c,0,0,8.3,q);circle(c,0,0,3.6,d)
  }else if(key==='sound'||key==='mute'){
    poly(c,[-11,-3.5,-7,-3.5,-1.2,-8.8,-1.2,8.8,-7,3.5,-11,3.5],q)
    if(key==='sound')for(const s of [5.5,10]){
      c.beginPath();c.arc(-1.2,0,s,-.83,.83);ink(c,null,q,2.3)
    }
    else {line(c,[3.5,-3,10,3.5],q,2.2);line(c,[3.5,3.5,10,-3],q,2.2)}
  }else if(key==='help'){
    circle(c,0,0,10,null,q,2.3)
    c.beginPath();c.moveTo(-3.3,-3.2);c.bezierCurveTo(-3.3,-7.3,4.5,-7.3,3.1,-2.5)
    c.bezierCurveTo(2.7,-1,0,-1,0,1.4);ink(c,null,q,2.35)
    circle(c,0,5.2,1.35,q)
  }else if(key==='map'){
    line(c,[-9,7,-2,5,4,8,10,5,10,-7,5,-5,-3,-8,-9,-5,-9,7],q,2.2)
    line(c,[-2,-7,-2,5],q,1.7);line(c,[4,-5,4,7],q,1.7)
  }else if(key==='retry'){
    c.beginPath();c.arc(0,0,8.4,-.54,4.13);ink(c,null,q,2.8)
    poly(c,[-3,-11,-2,-3,-10,-4],q)
  }else if(key==='bolt')bolt(c,0,0,11,q)
  else if(key==='home'){
    poly(c,[-11,0,0,-10,11,0,8,0,8,9,2.5,9,2.5,2,-2.5,2,-2.5,9,-8,9,-8,0],q)
  }
  c.restore()
}
// Source coordinates are expressed in the unscaled atlas grid, independent of image encoding.
const CAR_RECTS=[[79,42,471,353],[705,51,472,345],[58,477,514,328],[704,446,472,358],[60,871,508,357],[671,880,540,351]]
const TREE_RECTS=[[50,0,506,618],[638,189,590,381],[18,648,585,600],[772,626,340,617],
  [6,187,722,364],[784,0,361,565],[112,571,456,675],[738,602,516,648]]
function sprite(c,img,rect,x,y,w,h){
  if(!img||w<=0||h<=0)return
  const f=img.width/1254
  c.drawImage(img,rect[0]*f,rect[1]*f,rect[2]*f,rect[3]*f,x,y,w,h)
}
function car(c,img,id,x,y,w,lean) {
  const spec=CAR_RECTS[id],h=w*(.55+(spec[3]/spec[2]-.65)*.48)
  c.save();c.translate(x,y)
  if(lean){c.transform(1,lean*.037,-lean*.12,1,0,0)}
  sprite(c,img,spec,-w*.5,-h,w,h)
  c.restore()
}
function tree(c,img,id,x,y,h){
  const rect=TREE_RECTS[id]
  const w=h*rect[2]/rect[3]
  sprite(c,img,rect,x-w*.5,y-h,w,h)
}
function bubble(c,x,y,r,empty){
  if(r<.5)return
  const g=grad(c,0,y-r,0,y+r,['#edffff','#29eafb','#007fe4','#18f5fd'])
  circle(c,x,y,r,g,'#084ca1',r*.1)
  circle(c,x,y,r*.88,null,'#edffff',r*.08)
  if(!empty)bolt(c,x,y,r*.67,'#ffed3f','#1267ac',r*.095)
  ellipse(c,x-r*.35,y-r*.56,r*.24,r*.105,WHITE)
  circle(c,x+r*.57,y+r*.38,r*.095,WHITE)
}
module.exports={NAVY,WHITE,CYAN,GOLD,clamp:(x,a,b)=>Math.min(b,Math.max(x,a)),
  grad,poly,line,circle,ellipse,round,plate,text,spark,bolt,star,check,icon,car,tree,bubble}
