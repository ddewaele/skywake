// Alternate renderer. All world positions and time come from the simulation.
let realistic=false,desired=false,ready=false,loading=false
const vista=new Image(),woods=new Image(),aircraft=new Image()
const modeSwitch=document.getElementById('graphics')
const tile=document.createElement('canvas'),water=document.createElement('canvas'),atmosphere=document.createElement('canvas')
// Fixed world coordinates, sorted back to front. The whole tree scales
// around its trunk, including when its base has already passed below view.
const conifers=new Image(),crown=document.createElement('canvas')
function prepareTrees(){
crown.width=1024;crown.height=512
const g=crown.getContext('2d')
g.drawImage(conifers,0,0,1024,512)
}
function forestEdge(){
ctx.save()
const first=floor(d*6)
for(let i=first+83;i>=first-16;i--){
let u=i/6-d
if(u<=-2.74)continue
let [a,b,l]=project(u)
if(b-l*.4>h)continue
let radius=1+.09*sin(i/3)
let fade=min(1,(14-u)/5)
ctx.globalAlpha=fade
for(let side of [-1,1]){
let seed=i*59+side*1937
for(let k=0;k<11;k++){
let id=seed+k*37
let gap=.12+k*.182+.1*rng(id)
let base=a+side*l*(radius+gap)
if(side===1?base>w+l*.12:base<-l*.12)break
let size=l*(.16+.23*rng(id+12))
if(base+size*.3<0||base-size*.3>w||b-size>h)continue
let width=size*(.41+.1*rng(id+11))
let species=floor(rng(id+19)*3.25)
let y=b+l*(rng(id+2)-.5)*.032
if(size>30&&y<h){
ctx.fillStyle='#06140977'
ctx.beginPath();ctx.ellipse(base+side*size*.08,y,size*.24,size*.04,side*.18,0,Math.PI*2);ctx.fill()
}
ctx.drawImage(crown,256*species+1,0,254,512,base-width/2,y-size,width,size)
}
}
}
ctx.restore()
}

function prepareLandscape(){
prepareTrees()
tile.width=4096;tile.height=2048
let g=tile.getContext('2d')
for(let i=0;i<4;i++)for(let j=0;j<2;j++){
g.setTransform(i%2?-1:1,0,0,j?-1:1,(i+i%2)*1024,2048*j)
g.drawImage(woods,0,0,1024,1024)
}
g.setTransform(1,0,0,1,0,0)
g.fillStyle='#142815b0';g.fillRect(0,0,tile.width,tile.height)
water.width=1536;water.height=1024
g=water.getContext('2d')
g.setTransform(1,0,0,-1,0,1024)
g.drawImage(vista,0,0,1536,1066)
g.setTransform(1,0,0,1,0,0)
let color=g.createLinearGradient(0,0,0,1024)
color.addColorStop(0,'#506c7a33');color.addColorStop(.45,'#004455aa');color.addColorStop(1,'#022c3dec')
g.fillStyle=color;g.fillRect(0,0,1536,1024)
for(let i=0;i<58000;i++){
let u=rng(i+14),y=rng(i+909),light=abs(u-.52)<.02+.1*y*rng(i+34)
g.fillStyle=light?(i%2?'#ffcd76a6':'#fff2bd99'):(i%3?'#b4e2ff25':'#041c3050')
g.fillRect(u*1536,y*1024,2+24*y*rng(i+65),.5+y*1.3)
}
}
function updateGraphics(){
realistic=ready&&desired
modeSwitch.textContent=loading?'LOADING…':realistic?'REALISTIC':'RETRO'
modeSwitch.setAttribute('aria-pressed',String(realistic))
modeSwitch.title='Switch graphics • G'
document.body.classList.toggle('real',realistic)
frozen=false
if(realistic)cacheVista()
}
async function toggleGraphics(value=!desired){
desired=value;modeSwitch.blur()
try{localStorage.skywakeGraphics=value?'realistic':'retro'}catch{}
if(value&&!ready&&!loading){
loading=true;updateGraphics()
try{
await Promise.all([[vista,'vista'],[woods,'forest'],[conifers,'trees'],[aircraft,'jets']].map(([img,key])=>{img.src=key+'.webp';return img.decode()}))
prepareLandscape();ready=true
}catch(e){desired=false;console.warn(e);modeSwitch.title='Could not load textures. Click to retry.'}
loading=false
}
updateGraphics()
}
function cacheVista(){
atmosphere.width=$('c').width;atmosphere.height=Math.ceil($('c').height/2)
const g=atmosphere.getContext('2d')
let aspect=w/H,sw=min(2172,692*aspect),sh=min(692,2172/aspect)
g.filter=['none','hue-rotate(15deg) saturate(.72) brightness(1.13)','sepia(.38) saturate(1.42)','hue-rotate(-26deg)','saturate(.6) brightness(.66)'][stage]
g.drawImage(vista,(2172-sw)*.52,692-sh,sw,sh,0,0,atmosphere.width,atmosphere.height)
}
function mountainRun(){
ctx.drawImage(atmosphere,0,0,w,H+1)
let height=jetY()-H
let density=min(2,$('c').height/540),count=Math.ceil(270*density),dy=270/count
const shores=[[],[]]
for(let i=0;i<count;i++){
let y=(i+.5)*dy,u=(height/y-1)/.36
let [a,b,l]=project(u),z=d+u
let r=l*(1+.09*sin(z*2))
let left=a-r,right=a+r
let scale=max(.035,l/270)
let span=min(2020,w/scale),mid=2048+(center(d)+x*.58)*270
let row=(1024-(z*125%2048)+2048)%2048
let sy=H+i*dy
ctx.drawImage(tile,mid-span/2,row,span,min(2048-row,max(1,dy*125*height/(.36*y*y))),0,sy,w,dy+.6)
let ripple=sin(i*4.4+t*2)+sin(i*1.3+t*3.5)+sin(i*.79-t)
let waterY=max(0,min(1017,y*3.72+3*ripple))
let offset=32+(abs(ripple)*.48+.5)*y*.025*ripple
let edge=max(0,left),visible=min(w,right)-edge
if(visible>0)ctx.drawImage(water,max(0,min(60,offset))+1470*edge/w,waterY,1470*visible/w,5,edge,sy,visible,dy+.65)
shores[0].push([left,sy,l]);shores[1].push([right,sy,l])
}
for(let side=0;side<2;side++){
let path=shores[side]
for(let [n,color] of [[.058,'#514736d6'],[.038,'#bbad8dda'],[.014,'#eef5ebb0'],[-.025,'#02253075']]){
ctx.beginPath()
for(let i=0;i<count;i+=2){
let [a,b,l]=path[i]
ctx.lineTo(a+(side?1:-1)*l*n*(.7+.6*rng(i+side)),b)
}
for(let i=count-1;i>=0;i-=2)ctx.lineTo(path[i][0],path[i][1])
ctx.closePath();ctx.fillStyle=color;ctx.fill()
}
}
forestEdge()
let mist=ctx.createLinearGradient(0,H,0,H+100)
mist.addColorStop(0,'#b08666c0');mist.addColorStop(.26,'#d7c6bb50');mist.addColorStop(1,'#b1daff00')
ctx.fillStyle=mist;ctx.fillRect(0,H,w,100)
// Blend the forest into the lower foothills at the vanishing point.
let haze=ctx.createLinearGradient(0,H-30,0,H+26)
haze.addColorStop(0,'#bc936e00');haze.addColorStop(.52,'#b18562');haze.addColorStop(.55,'#b18562');haze.addColorStop(1,'#b1856200')
ctx.fillStyle=haze;ctx.fillRect(0,H-30,w,56)
let tint=['#00000000','#307aba32','#ff863322','#773b9736','#0c244e80'][stage]
ctx.fillStyle=tint;ctx.fillRect(0,H,w,H)
let shadow=ctx.createLinearGradient(0,0,0,100)
shadow.addColorStop(0,'#03102296');shadow.addColorStop(1,'#07162500')
ctx.fillStyle=shadow;ctx.fillRect(0,0,w,100)
}
function realPlane(){
ctx.drawImage(aircraft,0,0,1086,724,-100,-64,200,126)
for(let side of [-1,1]){
let a=side*16,len=36+7*sin(t*50)+(m==='play'?throttle*24:0)
let fire=ctx.createLinearGradient(0,31,0,34+len)
fire.addColorStop(0,'#fffada');fire.addColorStop(.27,paints[paint][3]);fire.addColorStop(1,'#309fff00')
glow(a,35,23,'#ffb041aa')
poly(fire,a-7,30,a+7,30,a,34+len)
glow(side*94,3,7,side===1?'#24ffc0':'#ff3434')
poly(paints[paint][1],side*59,-7,side*67,-5,side*74,9,side*66,9)
}
}
function realTarget(o){
if(o.cell){
glow(0,0,48,'#15eeffbd')
let metal=ctx.createLinearGradient(-24,0,24,0)
;['#172733','#e6f4f8','#798996','#344655','#b6c6d2'].forEach((col,i)=>metal.addColorStop(i/4,col))
poly(metal,-16,-26,16,-26,23,-19,23,20,15,27,-15,27,-23,20,-23,-19)
rect(-19,-18,38,36,'#083043');rect(-19,-22,38,4,'#38fbff');rect(-19,18,38,4,'#38fbff')
poly('#9cffff',5,-16,-11,3,-2,3,-5,16,11,-4,3,-4)
}else{
ctx.drawImage(aircraft,1086,0,1086,724,-44,-26,88,52)
for(let side of [-1,1]){glow(side*30,0,10,o.gunner?'#ffb000':'#ff3018');rect(side*30-2,-1,4,2,'#ffefe1')}
if(o.gunner)glow(0,12,16,'#ff8c00')
if(o.life>1)for(let k=0;k<o.life;k++)rect(-o.life*7+k*14,-28,11,5,'#dfafff')
if(o.blink>t)glow(0,0,45,'#ffffff')
}
}
