// TV remotes often move a browser cursor without sending arrow keys.
const tvOverride=new URLSearchParams(location.search).get('tv')
const tvMode=tvOverride==='1'||(tvOverride!=='0'&&/\b(?:smart[- ]?tv|hbbtv|netcast|web0s|android tv|tv safari)\b/i.test(navigator.userAgent))
let $=id=>document.getElementById(id),ctx=$('c').getContext('2d'),{sin,cos,abs,min,max,floor,random}=Math
let w,h,H,X,t=0,d=0,x=0,v=0,m='intro',hp,fuel,points,objects=[],sparks=[],shots=[],next,lock=0,flash=0,keys={},touch=null,high=0,toast=0
try{high=Number(localStorage.skywake)||0}catch{}
const pad=n=>String(floor(n)).padStart(6,'0')
$('record').textContent=pad(high)
const stages=['Sunset Pass','Glacier Reach','Ember Gorge','Violet Narrows','Midnight Delta']
const skies=['#c4389c','#209ece','#f24938','#8646de','#215ca5']
const weapons=['Pulse','Twin','Rail']
const specs=['Fast single shot. Tap for each round.','Two parallel shots. Covers a wider lane.','Pierces armor and multiple targets. Recharges in 0.8 s.']
const paints=[['Comet','#ff386f','#f7f5ff','#00eeff'],['Volt','#c0ff49','#394174','#cbff5d'],['Solar','#ff902e','#ffe691','#ffb03a'],['Frost','#27faff','#abbcff','#b98aff']]
let stage=0,weapon=0,paint=0,pilot='ACE',board=[],favorite=0,hostile=[],shield=0,damage=1,efficiency=1,reload=0,kills=0,stored=true
const panel=$('panel')
try{
let data=JSON.parse(localStorage.skywakePilot||'{}')
pilot=data.pilot||pilot;paint=paints[data.paint]?data.paint:0;favorite=weapons[data.favorite]?data.favorite:0
board=data.board|| (high?[{pilot:'ACE',score:high,stage:'–',kills:'–'}]:[])
}catch{stored=false}
function save(){
try{localStorage.skywakePilot=JSON.stringify({pilot,paint,favorite,board});localStorage.skywake=high}catch{stored=false}
}
const levels=['Easy','Normal','Hard']
let difficulty=0
try{difficulty=max(0,levels.indexOf(localStorage.skywakeLevel))}catch{}
function showLevel(){
$('difficulty').textContent='DIFFICULTY · '+levels[difficulty].toUpperCase()+' ▾'
}
showLevel()
$('difficulty').onclick=()=>{
panel.innerHTML='<h2>DIFFICULTY</h2><p>Choose enemy movement for your next flight.</p>'
levels.forEach((name,i)=>{
let b=document.createElement('button')
b.className='pick';b.setAttribute('aria-pressed',i===difficulty)
b.innerHTML='<span>'+name+'<small>'+['Enemies stay in their lanes.','Enemies patrol gently from side to side.','Enemies weave faster across wider lanes.'][i]+'</small></span>'
b.onclick=()=>{difficulty=i;try{localStorage.skywakeLevel=name}catch{}showLevel();panel.close();$('difficulty').blur()}
panel.append(b)
})
panel.showModal()
}
function patrol(o,dt){
if(o.cell||!difficulty)return
const hard=difficulty===2
o.phase+=dt*(hard?2.45:1.32)*o.rate
const span=hard?.36:.17
const middle=max(-.83+span,min(.83-span,o.lane))
o.x=middle+span*sin(o.phase)
o.bank=cos(o.phase)*(hard?.21:.105)
}

function showScores(){
panel.innerHTML='<h2>HIGH SCORES</h2><p>Top 10 flights · '+(stored?'Saved in this browser':'This session only')+'</p><table><thead><tr><th>#</th><th>PILOT</th><th>MODE</th><th>LVL</th><th>KOs</th><th>SCORE</th></tr></thead><tbody></tbody></table><button class=done>BACK</button>'
let body=panel.querySelector('tbody')
board.forEach((r,i)=>{let row=body.insertRow();for(let val of [i+1,r.pilot,r.level||"Easy",r.stage,r.kills,pad(r.score)])row.insertCell().textContent=val})
if(!board.length)body.innerHTML='<tr><td colspan=6>Complete a flight to set the first score.</td></tr>'
panel.querySelector('.done').onclick=()=>panel.close();panel.showModal()
}
function hangar(){
let chosen=paint,loadout=favorite
panel.innerHTML='<h2 tabindex="-1" autofocus>HANGAR</h2><canvas id=preview width=620 height=200></canvas><label for=pilot>CALL SIGN</label><input id=pilot inputmode=text enterkeyhint=done maxlength=9 autocomplete=off><h3>PAINT</h3><div class=row id=colors></div><h3>STARTING WEAPON</h3><div class=row id=guns></div><p id=spec></p><small>Switch in flight with Q, 1–3 or the weapon button. Shoot orange fighters before they lock on. Dodge red rounds and collect cyan fuel cells.</small><button class=done>SAVE &amp; RETURN</button>'
$('pilot').value=pilot
$('pilot').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}}
function preview(){
let main=ctx,old=paint
paint=chosen;ctx=$('preview').getContext('2d');ctx.clearRect(0,0,620,200);ctx.save();ctx.translate(310-X,78-448);jet(1.48);ctx.restore();ctx=main;paint=old
$('spec').textContent=specs[loadout]
for(let [id,n] of [['colors',chosen],['guns',loadout]])Array.from($(id).children).forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
}
paints.forEach(([name,color],i)=>{let b=document.createElement('button');b.innerHTML='<i class=swatch style="background:'+color+'"></i>'+name;b.onclick=()=>{chosen=i;preview()};$('colors').append(b)})
weapons.forEach((name,i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>{loadout=i;preview()};$('guns').append(b)})
panel.querySelector('.done').onclick=()=>{
pilot=$('pilot').value.trim().toUpperCase().slice(0,9)||'ACE';paint=chosen;favorite=loadout;save();panel.close();frozen=false
}
preview();panel.showModal()
}
$('hangar').onclick=hangar;$('scores').onclick=showScores
function selectWeapon(i){weapon=i;note(340+i*120,.13,.16);$('switch').blur()}
$('switch').onclick=()=>selectWeapon((weapon+1)%3)
const bonuses=[
['Armor','Restore 2 hull points, up to 5.',()=>hp=min(5,hp+2)],
['Deflector','Block the next 2 hits.',()=>shield+=2],
['Heavy rounds','Deal +1 damage per shot.',()=>damage++],
['Fuel saver','Reduce fuel use by 30%.',()=>efficiency*=.7]
]
function advance(){
points+=500;note(450,.4,.4,'triangle',900)
if(stage==4)return end('CAMPAIGN COMPLETE')
mode('upgrade');$('menu').hidden=$('guide').hidden=true
panel.innerHTML='<h2>LEVEL '+(stage+1)+' CLEAR</h2><p>+500 points · '+hp+' hull · '+floor(fuel)+'% fuel</p><h3>CHOOSE A FLIGHT UPGRADE</h3>'
let choices=bonuses.filter((_,i)=>!(i===0&&hp>=5||i===2&&damage>=2))
choices.forEach(([name,desc,apply],i)=>{
let b=document.createElement('button');b.className='pick';b.innerHTML='<kbd>'+(i+1)+'</kbd><span>'+name+'<small>'+desc+'</small></span>'
b.onclick=()=>{apply();stage++;panel.close();objects=[];shots=[];hostile=[];sparks=[];next=stage*40+3;d=stage*40;x=v=reload=0;lock=1;fuel=min(100,fuel+20);cacheSky();mode('play');focusFlight();notify(stages[stage].toUpperCase()+' · '+name.toUpperCase())}
panel.append(b)
})
panel.insertAdjacentHTML('beforeend','<p>Next up · '+stages[stage+1]+' · +20 fuel at launch</p>')
const exit=document.createElement('button')
exit.textContent='Quit flight';exit.onclick=askExit;panel.append(exit)
panel.showModal()
}
panel.oncancel=e=>{if(m=='upgrade')e.preventDefault()}
function enemyFire(dt){
for(let o of objects){
if(!o.gunner||o.dead||o.fired||o.z-d>4.6)continue
if(o.aim==null){o.wait=.68;o.aimY=jetY()
let arrival=d+(1.55+stage*.23)*(o.wait+1.04-stage*.08)
let drift=stage>0?.75*(center(d)-center(arrival)):0
o.aim=(X+max(-.92,min(.92,x+drift))*.42*min(214,w*.37))/w;note(330,.12,.1,'sine',520)}
o.wait-=dt
if(o.wait<=0){
let [a,b]=targetPosition(o);o.fired=true
hostile.push({a:a/w,b,target:o.aim,aimY:o.aimY,time:0,duration:1.04-stage*.08})
note(320,.2,.16,'sawtooth',68)
}}
for(let bullet of hostile){
bullet.time+=dt/bullet.duration
bullet.x=w*(bullet.a+(bullet.target-bullet.a)*bullet.time)
bullet.y=bullet.b+(bullet.aimY-bullet.b)*bullet.time
if(abs(bullet.y-jetY())<10&&abs(bullet.x-gunX())<jetWidth()*.31+4){bullet.dead=true;hit();if(m!='play')return}
}
hostile=hostile.filter(b=>!b.dead&&b.y<550&&b.time<4)
}

function size(){h=540;w=h*innerWidth/innerHeight;H=270;X=w/2
const canvas=$('c'),ratio=tvMode?min(1,1280/innerWidth,720/innerHeight):min(max(1,window.devicePixelRatio||1),Math.sqrt(4000000/(innerWidth*innerHeight)))
canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);cacheSky();frozen=false}
let backdrop=document.createElement('canvas')
function cacheSky(){
if(realistic)cacheVista()
let main=ctx
backdrop.width=$('c').width;backdrop.height=$('c').height;ctx=backdrop.getContext('2d');ctx.setTransform(backdrop.width/w,0,0,backdrop.height/h,0,0);sky();ctx=main
}
onresize=size
const rect=(a,b,l,k,color)=>{ctx.fillStyle=color;ctx.fillRect(floor(a),floor(b),Math.ceil(l),Math.ceil(k))}
function poly(color,...p){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.fill()}
function glow(a,b,r,color){let g=ctx.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(a-r,b-r,r*2,r*2,g)}
function rng(i){let z=sin(i*124.73+31)*8234;return z-floor(z)}
function gradient(...colors){let g=ctx.createLinearGradient(0,0,0,h);colors.forEach(([s,c])=>g.addColorStop(s,c));return g}
// Each valley has its own atmospheric, water and foliage colors.
const valleys=[
'160d50 7735d2 ff4592 ffc45c ff827d 197ec3 193578 072459 fff6b4 ff9760 c94a99 77368e 392164 0c777f 39d4a0 11365c ff639a',
'071543 2357be 15bbde b1fffa 65e5fe 247fce 1754a4 092668 ffffff 8af9ff 5089ca 3956a0 183860 249cae a5fff5 124569 94bcff',
'2e0c49 a7236d ff633b ffd36a ff8751 b64871 502c82 1c215e ffffa6 ffb246 e55655 99374e 502151 aa4e53 ffad43 532048 ff6742',
'180f52 5b27ab d456fa ffa7c9 f58ccc 7541cd 3b368f 231559 ffffd4 ff96ec a54bd9 513899 251959 524db2 50ecd7 302865 ff6ed1',
'040b2e 202170 335ace 53f4db 53d0d8 195899 162976 070d40 cefffa 75efff 344eae 313080 101a4d 11607a 28dfb6 0c2755 d774ff'
].map(s=>s.split(' ').map(c=>'#'+c))
function sky(){
const c=valleys[stage]
rect(0,0,w,h,gradient([0,c[0]],[.16,c[1]],[.35,c[2]],[.5,c[3]],[.501,c[4]],[.65,c[5]],[.84,c[6]],[1,c[7]]))
for(let i=0;i<w*.46;i++){
let a=rng(i)*w,b=rng(i+563)*188;ctx.globalAlpha=.35+rng(i+222)*.65
rect(a,b,1,1,'white')
if(i%21==0){rect(a-2,b,5,1,'#ffe9ef');rect(a,b-2,1,5,'white')}
}
ctx.globalAlpha=1
glow(X,209,264,c[9]+'b5')
for(let j=-88;j<66;j++){
let l=Math.sqrt(7744-j*j)
if(j<-30||(j+30)%12>2+j*.065)rect(X-l,216+j,l*2,1,j<0?c[8]:c[3])
}
for(let i=0;i<37;i++){
let a=rng(i+95)*w,b=78+rng(i+9)*153,s=22+rng(i+2)*112
poly(c[9]+'52',a-s,b,a-s*.23,b-3,a,b-8,a+s*.3,b-4,a+s,b)
poly(c[8]+'69',a-s,b,a+s,b,a,b+1.6)
}
// Lit facets face the setting sun.
for(let side of [-1,1])for(let layer=0;layer<3;layer++){
let base=c[10+layer],light=[c[9],c[2],c[11]][layer],step=62+layer*16
for(let i=0;i<X/step+2;i++){
let id=i+layer*71+side*96+stage*16,a=X+side*(i*step+12+rng(id)*29)
let r=min(1,abs(a-X)/min(260,X*.87)),b=H-6-r*(68+88*rng(id+5)-layer*30)
let p=a-side*step,q=a+side*step
poly(base,p,H,a,b,q,H)
poly(light,p,H,a,b,a-side*step*.21,b+(H-b)*.59,a-side*step*.43,b+(H-b)*.49)
poly(c[12]+'55',a,b,q,H,a+side*step*.38,H)
if(layer<2){
let s=stage==1?.35:.15
poly(c[8]+'cc',a,b,a-side*step*s*1.35,b+(H-b)*s*1.35,a-side*step*s*.35,b+(H-b)*s*.58,a,b+(H-b)*s,a+side*step*s*.65,b+(H-b)*s*.65)
}
}
}
for(let i=0;i<w;i+=5){
let r=abs(i-X)/min(360,X),y=H-3-(5+sin(i*.047)*3)*min(3,r*4)
if((stage===4||stage===0)&&r>.19&&r<.61){
let ht=8+floor(rng(i)*32)
rect(i,y-ht,7,ht+4,c[12])
for(let j=2;j<ht;j+=4)if(rng(i+j)>.4)rect(i+1,y-j,2,1,c[8])
if(i%35===0)rect(i+3,y-ht-8,1,9,c[12])
}
rect(i,y,6,H-y,c[15])
if(r>.23)tree(i,y,4+min(1,r)*rng(i)*32,c[15])
}
}
function tree(a,b,s,col){for(let j=0;j<3;j++){let y=b-s+j*s*.25,l=s*(.13+j*.04);poly(col,a,y,a-l,y+s*.52,a+l,y+s*.52)}}
function palm(a,b,s,side,c,seed){
ctx.save();ctx.translate(a,b);ctx.scale(side*s,s)
let lean=.11*sin(seed)
poly(c[15],-.047,0,lean-.032,-.48,0,-1,.034,-1,lean+.04,-.48,.055,0)
poly(c[9],-.047,0,lean-.032,-.48,0,-1,lean,-.48)
ctx.translate(.015,-.97);ctx.rotate(.045*sin(t*2+seed))
for(let i=0;i<8;i++){
let dir=i%2?1:-1,r=.29+.13*sin(i*3.4+seed),y=-.25+floor(i/2)*.185
poly(i<4?c[14]:c[13],0,0,dir*r*.38,y*.58-.105,dir*r*.85,y-.07,dir*r,y+.085,dir*r*.76,y,dir*r*.69,y+.035,dir*r*.6,y-.024)
poly(c[15],0,0,dir*r*.68,y-.037,dir*r,y+.085,dir*r*.59,y+.012)
}
ctx.restore()
}
function shrub(a,b,s,c,id){
poly(c[15],a-s,b,a-s*.5,b-s*.56,a+s*.14,b-s*.69,a+s,b)
poly(c[13],a-s,b,a-s*.5,b-s*.56,a+s*.14,b-s*.69,a,b-s*.23)
poly(c[14],a-s*.5,b-s*.56,a+s*.14,b-s*.69,a+s*.5,b-s*.4)
if(id%3===0)for(let k=0;k<5;k++)rect(a+s*(rng(id+k)-.6),b-s*(.21+rng(id-k)*.49),s*.13,s*.12,c[16])
}
const center=z=>.62*sin(z*.52)+.29*sin(z*1.16)
let throttle=0,vertical=0,gesture=0,fireTime=-10,flashes=[],lastInput=0
function jetY(){return m==='play'?448-vertical*(vertical>0?68:44):448}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let leaking=false,spill=[],sprayTime=0,alarmAt=0,alarmGain,engine,wind,roar,whine
function engineStart(){
 if(!ac||engine)return
 engine=ac.createGain();engine.gain.value=0;engine.connect(bus)
 let buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
 let samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=random()*2-1
 roar=ac.createBufferSource();roar.buffer=buffer;roar.loop=true
 wind=ac.createBiquadFilter();wind.type='lowpass';wind.Q.value=1.5
 roar.connect(wind);wind.connect(engine);roar.start()
 whine=ac.createOscillator();whine.type='triangle'
 let gain=ac.createGain();gain.gain.value=.18
 whine.connect(gain);gain.connect(engine);whine.start()
 alarmGain=ac.createGain();alarmGain.gain.value=0;alarmGain.connect(bus)
}
function alertTone(){
 const now=ac.currentTime
 for(let i=0;i<2;i++){
  const start=now+i*.235,osc=ac.createOscillator(),env=ac.createGain()
  osc.type='triangle';osc.frequency.setValueAtTime(i?740:555,start)
  osc.frequency.linearRampToValueAtTime(i?925:740,start+.12)
  env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(.42,start+.015)
  env.gain.setValueAtTime(.32,start+.12);env.gain.linearRampToValueAtTime(0,start+.18)
  osc.connect(env);env.connect(alarmGain);osc.start(start);osc.stop(start+.19)
 }
}
function flightAudio(){
 if(!engine)return
 const now=ac.currentTime,active=m==='play'&&!muted
 engine.gain.setTargetAtTime(active?.13+.15*throttle+.055*abs(throttle):0,now,.065)
 wind.frequency.setTargetAtTime(860+650*throttle+1100*max(0,throttle),now,.07)
 whine.frequency.setTargetAtTime(149+87*throttle+85*max(0,throttle),now,.075)
 const warn=active&&fuel<=25
 if(warn&&fuel<=10)alarmAt=min(alarmAt,now+.83)
 alarmGain.gain.setTargetAtTime(warn?1:0,now,.012)
 if(!warn)alarmAt=0
 else if(now>=alarmAt){alertTone();alarmAt=now+(fuel<=10?.83:1.35)}
}
function sealTank(){
 leaking=false;spill=[];sprayTime=0
}
function spillFX(dt){
 if(!leaking)return
 sprayTime+=dt
 const speed=190+throttle*96
 while(sprayTime>.012){
  sprayTime-=.012
  spill.push({a:gunX()-jetWidth()*.29,b:jetY()+3,vx:-16+random()*30,vy:speed*(.76+random()*.48),life:.7,r:1+random()*2})
 }
 ctx.save()
 for(let p of spill){
  p.life-=dt;p.b+=p.vy*dt;p.a+=(p.vx-v*10)*dt
  ctx.globalAlpha=max(0,p.life)
  ctx.fillStyle=realistic?'#ffcd72':'#ffb32e'
  ctx.beginPath();ctx.ellipse(p.a,p.b,p.r,p.r*2.7,.1,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#fff9cc';ctx.fillRect(p.a-1,p.b-1,1.3,3)
 }
 ctx.restore();spill=spill.filter(p=>p.life>0&&p.b<550)
}
function flightStatus(){
 let low=m==='play'&&fuel<=25
 $('alert').hidden=!low
 $('leak').hidden=m!=='play'||!leaking
 $('fuelValue').textContent=Math.ceil(max(0,fuel))+'%'
 if(low){
  let msg=(fuel<=10?'CRITICAL FUEL':'LOW FUEL')+' · '+Math.ceil(fuel)+'%'
  if($('warning').textContent!==msg)$('warning').textContent=msg
 }
 flightAudio()
}
function slipstream(){
 let power=abs(throttle)
 if(power<.04||reducedMotion.matches)return
 ctx.save()
 const boost=throttle>0
 let edge=ctx.createLinearGradient(0,0,w,0)
 let color=boost?'#4aeaff':'#ff7740'
 edge.addColorStop(0,color+'70');edge.addColorStop(.24,color+'00');edge.addColorStop(.76,color+'00');edge.addColorStop(1,color+'70')
 ctx.globalAlpha=power;ctx.fillStyle=edge;ctx.fillRect(0,0,w,h)
 for(let i=1;i<=88;i++){
  const phase=(rng(i)+t*(boost?1.95:.86)*(1+rng(i+20)*.65))%1
  const p=.25+.86*(boost?phase:1-phase)
  const dx=(i%2?1:-1)*w*(.32+rng(i+32)*.65),dy=(rng(i+89)-.5)*720
  const tail=p+(boost?-.19:.09)*power
  ctx.globalAlpha=sin(Math.PI*phase)*.6*power
  ctx.strokeStyle=i%3?color:'#fff';ctx.lineWidth=.55+rng(i+7)*1.3
  ctx.beginPath();ctx.moveTo(X+dx*tail,H+dy*tail);ctx.lineTo(X+dx*p,H+dy*p);ctx.stroke()
 }
 for(let side of [-1,1]){
  let a=gunX()+side*jetWidth()*.44,b=jetY()
  let ribbon=ctx.createLinearGradient(0,b,0,b+130)
  ribbon.addColorStop(0,boost?'#bafcff':'#ffdcac');ribbon.addColorStop(1,'#ffffff00')
  ctx.globalAlpha=power*.86
  poly(ribbon,a-1,b,a+1,b,a+side*35-v*19,b+130,a+side*22-v*19,b+130)
 }
 ctx.restore()
}

function throttleStep(dt){
let input=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))||gesture
if(input!==lastInput&&input)note(input>0?95:270,.31,.14,'triangle',input>0?450:65)
lastInput=input
throttle+=(input-throttle)*(1-Math.exp(-11*dt))
vertical+=(throttle-vertical)*(1-Math.exp(-8*dt))
let ratio=1+(throttle>0?.78:.62)*throttle
let label=throttle>.12?'BOOST':throttle<-.12?'BRAKE':'CRUISE'
let speedEl=$('speed')
let value=label+' · '+Math.round(ratio*100)+'%'
if(speedEl.textContent!==value){speedEl.textContent=value;speedEl.style.color=label==='BRAKE'?'#ff8b67':label==='BOOST'?'#6cffff':'white'}
return ratio
}
function speedFX(){
let power=abs(throttle)
if(power<.04)return
ctx.save()
ctx.translate(gunX(),jetY());ctx.rotate(max(-.16,min(.16,v*.048)))
let scale=jetWidth()/51
ctx.scale(scale,scale)
for(let side of [-1,1]){
ctx.save();ctx.scale(side,1);ctx.globalAlpha=power
if(throttle>0){
let length=92+sin(t*57)*9
glow(6,19,32,'#00cbffb0')
poly('#068cff',1,3,11,3,6,length+23);poly('#44faff',3,4,9,4,6,length);poly('white',4,4,8,4,6,length*.58)
for(let j=0;j<4;j++){let y=12+(j*13+t*138)%52;rect(5,y,2,4,'#ffffff')}
}else{
glow(19,1,25,'#ff4400cc')
poly('#ff4a30',12,4,24,7,30,-10,17,-6)
poly('#fff2a1',15,3,23,5,27,-5,18,-3)
for(let j=0;j<3;j++){
let f=(j/3+t*2.7)%1
ctx.globalAlpha=power*(1-f)
ctx.strokeStyle='#ffad64';ctx.lineWidth=2
ctx.beginPath();ctx.moveTo(11+f*10,-7-f*23);ctx.lineTo(26+f*14,-2-f*23);ctx.stroke()
}
}
ctx.restore()
}
ctx.restore()
}
function muzzleFX(){
flashes=flashes.filter(f=>t-f.start<.22)
for(let f of flashes){
let q=(t-f.start)/.22, size=[17,12,25][f.type],color=['#ffdc45','#57ffff','#e07aff'][f.type]
ctx.save();ctx.translate(f.x*w,f.y);ctx.globalAlpha=(1-q)**2
glow(0,0,size*1.9,color)
ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,size*(.4+q),size*(.15+q*.5),0,0,Math.PI*2);ctx.stroke()
ctx.scale(size*(1-q),size*(1-q))
poly('white',0,-1.7,.15,-.2,1,0,.15,.13,0,.53,-.15,.13,-1,0,-.15,-.2)
ctx.restore()
}
}
function project(u){let p=1/(1+u*.36);return [X+(center(d+u)-center(d)-x*.58)*p*min(214,w*.37),H+(jetY()-H)*p,p*min(214,w*.37)]}
function river(){
const rows=[],c=valleys[stage]
for(let j=2;j<=270;j+=2){
let u=(jetY()-H)/(j*.36)-1/.36,[a,b,l]=project(u),r=l*(1+.09*sin((d+u)*2))
rows.push([a,r,H+j,.05*sin((u+d)*3)+.025*sin((u+d)*8)])
}
for(let side of [-1,1]){
for(let [n,color] of [[1,c[8]],[1.016,c[9]],[1.065,c[14]],[1.105,c[13]],[1.32,c[15]],[1.7,c[12]],[2.12,c[15]]]){
ctx.beginPath();ctx.moveTo(X+side*w,H);ctx.lineTo(X,H)
for(let [a,r,y,noise] of rows)ctx.lineTo(a+side*r*(n+(n>1.1?noise:0)),y)
ctx.lineTo(X+side*w*2,h);ctx.fillStyle=color;ctx.fill()
}}
for(let i=0;i<(tvMode?60:250);i++){
let j=(rng(i)*270+d*24)%270,[a,r]=rows[floor(j/2)]
let off=(rng(i+941)-.5)*1.84
rect(a+r*off,H+j,r*.09*rng(i+135),1,abs(off)<.32?c[8]+'8c':c[14]+'80')
}
for(let i=floor(d*6)+65;i>=floor(d*6)-9;i--){
if(tvMode&&i%3===0)continue
let u=i/6-d,[a,b,l]=project(u)
for(let side of [-1,1]){
let id=i+side*387, s=rng(id),z=a+side*l*(1.55+s*1.42)
let r=l*(.27+rng(id+46)*.5)
if(z>-r&&z<w+r){
if(stage===0||stage===4){
if(i%2===0)palm(z,b,r,side,c,id)
else shrub(z,b,r*.44,c,id)
}else if(stage===2){
poly(c[12],z-r*.33,b,z-r*.18,b-r*.65,z+r*.16,b-r*.71,z+r*.31,b)
poly(c[13],z-r*.33,b,z-r*.18,b-r*.65,z+r*.16,b-r*.71,z,b)
poly(c[14],z-r*.18,b-r*.65,z+r*.16,b-r*.71,z+r*.19,b-r*.57)
}else{
tree(z,b,r,c[15]);tree(z,b-r*.16,r*.82,c[13]);tree(z,b-r*.58,r*.43,c[14])
}
}
let bank=a+side*l*(1.22+rng(id+6)*.23)
shrub(bank,b,l*(.08+.135*rng(id+12)),c,id)
if(i%6===0){
z=a+side*l*1.1
let height=l*.105
rect(z,b-height,2,height,c[15]);rect(z-1,b-height,4,3,c[8]);glow(z,b-height,min(12,height),c[9]+'c0')
}
}}
}
function gunX(){return X+x*.42*min(214,w*.37)}
function fire(){
if(weapon===2&&reload>0)return
if(weapon===2)reload=.8
fireTime=t
for(let offset of (weapon===1?[-.32,.32]:[0])){
let round={x:(gunX()+jetWidth()*offset)/w,y:jetY()-jetWidth()*.24,type:weapon,hit:new Set()}
shots.push(round);flashes.push({...round,start:t})
}
note([780,540,220][weapon],weapon===2?.35:.13,.09,'square',80)
}
function jetWidth(){return 200*min(.255,w/1840)}
function objectWidth(o){return jetWidth()*(1-.025*max(0,min(10,o.z-d)))}
function targetPosition(o){
let [a,b,l]=project(o.z-d)
return [a+l*o.x,b,l]
}
function jet(scale){
ctx.save();ctx.translate(m=="play"?gunX():X,jetY()+sin(t*3)*2+(m==="play"?max(0,1-(t-fireTime)*8)*4:0));ctx.rotate(max(-.16,min(.16,v*.048)));ctx.scale(scale,scale)
if(realistic){realPlane();ctx.restore();return}
for(let side of [-1,1]){ctx.save();ctx.scale(side,1)
glow(23,16,44,'#05edffaa')
let len=(60+sin(t*39)*6)*(m==="play"?1+min(0,throttle)*.7:1)
poly('#126af7',13,9,33,9,23,len+25);poly(paints[paint][3],15,10,31,10,23,len);poly('white',18,10,28,10,23,len*.64)
poly('#120d35',0,-49,14,-20,98,11,101,21,36,16,53,30,9,25,0,30)
poly('#879ad9',8,-19,94,11,96,16,31,11,9,4)
poly(paints[paint][2],12,-20,94,11,62,8,14,-8)
poly(paints[paint][1],54,-3,71,3,80,15,62,13)
poly('#4551a0',11,0,47,26,12,20)
rect(13,0,20,16,'#1b1641');rect(15,9,16,6,'#04efff');rect(17,10,12,3,'white')
poly('#192051',15,5,34,-39,40,-37,32,6)
poly(paints[paint][1],20,0,35,-36,38,-36,31,0)
poly(paints[paint][2],0,-48,7,-28,13,9,0,26)
poly('#7586c4',0,8,11,-1,8,17,0,27)
glow(95,13,10,paints[paint][1]);rect(94,12,4,2,'white');ctx.restore()}
poly('#130d35',0,-34,-7,-13,-5,2,5,2,7,-13);poly('#45faff',0,-31,-5,-14,5,-14);poly('#2371c2',-5,-14,5,-14,3,-3,-3,-3);ctx.restore()
}
let ac,bus,beat=0,clock=0,muted=false
function audio(){
if(!window.AudioContext)return
if(!ac){ac=new AudioContext;bus=ac.createGain();bus.connect(ac.destination)}
bus.gain.value=muted?0:.45;ac.resume();engineStart()
}
function note(freq,dur,vol,type='triangle',end=freq,at=ac?.currentTime){
if(!ac||muted)return
let a=ac.createOscillator(),g=ac.createGain();a.type=type;a.frequency.setValueAtTime(freq,at);a.frequency.exponentialRampToValueAtTime(end,at+dur)
g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+dur);a.connect(g);g.connect(bus);a.start(at);a.stop(at+dur)
}
// "Afterglow" • 152 BPM • D major. Each row is an eight-bar section.
const changes=[
'D A B G D G E A','B G D A B G E A','G A F B G A B A','D A B G D A G A',
'B F G D E B G A','G D A B G D E A','D A B G D A G A','G A B F G A D A'
].map(row=>row.split(' '))
const harmony={D:[38,62,66,69],A:[33,61,64,69],B:[35,62,66,71],G:[31,62,67,71],E:[40,64,67,71],F:[42,61,66,69]}
// Timing, degree in D major and length in sixteenths.
const phrases=[
[[0,4,3],[3,5,1],[4,7,5],[10,6,2],[13,4,2]],
[[0,2,5],[6,4,2],[9,5,2],[12,4,3]],
[[0,5,2],[2,4,2],[5,2,3],[8,1,2],[11,2,4]],
[[0,3,6],[7,2,1],[8,1,4],[12,4,3]],
[[0,7,4],[4,6,2],[7,4,3],[10,2,2],[12,4,4]],
[[0,5,3],[3,6,1],[4,7,4],[9,9,2],[12,8,2],[14,7,2]],
[[0,4,2],[2,4,1],[4,5,4],[8,7,3],[11,5,2],[14,4,2]],
[[0,1,6],[7,2,3],[10,4,5]],
[[0,2,6],[8,1,6]],[[0,0,9],[12,2,3]],[[0,3,4],[6,4,3],[10,5,5]],
[[0,6,3],[3,5,3],[6,4,5],[12,6,2],[14,7,2]]
]
const melody=[[0,7,2,3,0,10,8,7],[1,3,0,7,2,10,8,11],[10,11,1,2,10,7,5,11],[4,7,5,6,4,11,10,7],[8,7,9,1,10,2,9,7],[3,0,11,2,10,4,8,11],[4,7,5,6,4,11,5,7],[10,11,2,1,5,11,4,7]]
let kit,echo,band
const hz=n=>440*2**((n-69)/12)
function instruments(){
band=ac.createGain();band.gain.value=.78
let limiter=ac.createDynamicsCompressor();band.connect(limiter);limiter.connect(bus)
echo=ac.createDelay();echo.delayTime.value=45/152
let repeat=ac.createGain();repeat.gain.value=.24
echo.connect(repeat);repeat.connect(band);repeat.connect(echo)
kit=ac.createBuffer(1,Math.ceil(ac.sampleRate*.5),ac.sampleRate)
let samples=kit.getChannelData(0)
for(let i=0;i<samples.length;i++)samples[i]=random()*2-1
}
function synth(n,start,len,volume,type,cut,pan=0,wet=false){
let osc=ac.createOscillator(),amp=ac.createGain(),filter=ac.createBiquadFilter(),stereo=ac.createStereoPanner()
osc.type=type;osc.frequency.value=hz(n);stereo.pan.value=pan
filter.frequency.setValueAtTime(cut,start);filter.frequency.exponentialRampToValueAtTime(max(240,cut*.32),start+len)
amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(volume,start+.009)
amp.gain.linearRampToValueAtTime(volume*.52,start+len*.6);amp.gain.exponentialRampToValueAtTime(.0001,start+len)
osc.connect(filter);filter.connect(amp);amp.connect(stereo);stereo.connect(band)
if(wet)stereo.connect(echo)
osc.start(start);osc.stop(start+len+.01)
}
function noise(at,len,level,cut){
let src=ac.createBufferSource(),amp=ac.createGain(),f=ac.createBiquadFilter()
src.buffer=kit;f.type='highpass';f.frequency.value=cut
amp.gain.setValueAtTime(level,at);amp.gain.exponentialRampToValueAtTime(level*.24,at+len*.8)
amp.gain.linearRampToValueAtTime(0,at+len)
src.connect(f);f.connect(amp);amp.connect(band);src.start(at);src.stop(at+len)
}
function musicStep(step,at){
let bar=floor(step/16)%64,section=floor(bar/8),j=bar%8,i=step%16,unit=15/152
let [root,...chord]=harmony[changes[section][j]]
let lift=section===3||section>=6,breakdown=section===4&&j<4
let fill=j===7&&i>=10
if(i===0||(!breakdown&&(i%4===0||i===10&&j%2)))note(158,.23,.54,'sine',43,at)
if(i===4||i===12){noise(at,.17,.24,1300);noise(at+.023,.11,.11,2500);note(192,.145,.32,'triangle',113,at)}
if(i%2===0||fill)noise(at,i%4===2&&lift?.125:.042,i%4===2?.106:.055,7300)
if(i===0&&j===0)noise(at,.48,.16,5100)
if(fill&&(i%2===0||i>=14))note(290-(i-10)*24,.15,.3,'sine',76,at)
if((breakdown?[0,6,8]:lift?[0,2,4,6,8,10,12,14]:[0,3,6,8,10,14]).includes(i)){
let bass=root+(i===6||i===14?12:i===10?7:0)
synth(bass,at,.18,.27,'triangle',1200);synth(bass,at,.16,.135,'sawtooth',880)
}
if((lift?[0,3,6,10,12]:breakdown?[0]:[0,6,12]).includes(i)){
chord.forEach((n,k)=>synth(n,at,breakdown?1.48:lift?.24:.42,.063,'sawtooth',lift?3400:1750,(k-1)*.52))
}
if(!breakdown&&i%2===1&&section!==1){
let idx=(floor(i/2)+(j%2)*2)%6
synth(chord[[0,1,2,1,0,2][idx]]+(idx===4?12:0),at,.16,.071,'triangle',4100,i%4===1?.6:-.6)
}
for(let [pos,degree,length] of phrases[melody[section][j]]){
if(i!==pos)continue
let n=62+floor(degree/7)*12+[0,2,4,5,7,9,11][degree%7]
if(i===0)n=chord.map(p=>p+12*Math.round((n-p)/12)).sort((a,b)=>abs(a-n)-abs(b-n))[0]
let len=length*unit
synth(n,at,len,.147,breakdown?'triangle':'sawtooth',3700,-.12,true)
synth(n+.07,at,len,.097,'triangle',4000,.18,true)
if(lift)synth(n-12,at,len,.06,'square',1900,.04)
}
}
setInterval(()=>{
if(!ac||m!=='play'||muted||ac.state!=='running')return
if(!band)instruments()
clock=max(clock,ac.currentTime+.012)
while(clock<ac.currentTime+.145){
musicStep(beat++,clock);clock+=15/152
}
},28)
function mode(state){
gesture=lastInput=0
if(state==='play'&&m!=='paused'){sealTank();vertical=throttle=0;flashes=[];fireTime=-10}
$('difficulty').hidden=state==='paused'
$('quit').hidden=state!=='paused'
m=state;let play=m=='play'
$('menu').hidden=$('guide').hidden=play;$('hud').hidden=$('pause').hidden=!play
$('summary').hidden=state!='over'
$('message').textContent=state=='paused'?'FLIGHT PAUSED':state=='over'?reason:'◆  ARCADE FLIGHT  ◆'
$('start').textContent=state=='paused'?'▶  RESUME':state=='over'?'↻  FLY AGAIN':'▶  START FLIGHT'
keys={};clearPointers();flightStatus()
}
let reason=''
function begin(){
audio()
if(m!='paused'){
stage=shield=kills=reload=0;damage=efficiency=1;weapon=favorite;hostile=[];cacheSky()
hp=3;fuel=100;points=x=v=d=lock=flash=0;objects=[];shots=[];sparks=[];next=3;beat=[0,128,384,640,768][floor(random()*5)];notify('SUNSET PASS · COLLECT CYAN FUEL')
}
mode('play');focusFlight()
}
function notify(text){$('notice').textContent=text;toast=2}
function end(msg){
if(m!='play')return
reason=msg;high=max(high,floor(points))
board.push({pilot,level:levels[difficulty],score:floor(points),stage:stage+1,kills});board.sort((a,b)=>b.score-a.score);board=board.slice(0,10);save()
$('record').textContent=pad(high);$('summary').textContent=pad(points)+' PTS · LVL '+(stage+1)+' · '+kills+' KOs';mode('over');note(240,1,.4,'sawtooth',32)
}
function hit(){
if(lock>0||m!='play')return
if(shield>0){shield--;lock=1;notify('HIT BLOCKED');note(720,.25,.3);return}
lock=1.6;flash=.28;hp--;note(144,.5,.5,'sawtooth',20);burst(X+x*.42*min(214,w*.37),jetY(),'#ff4979')
if(hp<=0)return end('AIRCRAFT LOST')
leaking=true;notify('FUEL LEAK · COLLECT A CYAN CELL')
}
function burst(a,b,color){for(let i=0;i<(tvMode?12:36);i++)sparks.push({a,b,color,dx:random()*360-180,dy:random()*320-210,life:random()*.6})}
function update(dt){
let speed=(1.55+stage*.23)*throttleStep(dt),step=speed*dt;reload=max(0,reload-dt)
lock-=dt;flash-=dt;toast-=dt
if(toast<0)$('notice').textContent=''
let dir=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))
v=touch==null?dir*2.7:max(-5,min(5,(touch-x)/dt))
x+=v*dt+(center(d)-center(d+step))*.75;d+=step;points+=step*10
if(abs(x)>.98+.09*sin(d*2)){hit();x*=.6;v=0}
if(m!='play')return
fuel-=step*1.65*efficiency+(leaking?dt*1.8:0)
if(fuel<=0)return end('OUT OF FUEL')
if(d>=(stage+1)*40){d=(stage+1)*40;return advance()}
while(next<d+12&&next<(stage+1)*40-1){
let index=Math.round((next-3)/2)
let cell=index%5==2,gunner=!cell&&index%max(2,5-stage)===(stage===0?3:0)
let armor=!cell&&stage>=1&&index%3==1
let lane=index===0?0:sin(index*13.1)*.65
if(stage>0&&cell)lane=(index%2?1:-1)*.64
if(stage>0&&gunner)lane=(floor(index/2)%2?1:-1)*.67
objects.push({z:next,x:lane,lane,phase:index*2.39,rate:.83+.34*rng(index+31),cell,gunner,life:armor?(stage>=3?3:2):1})
next+=2
}
for(let o of objects)patrol(o,dt)
// Keep each shot in screen coordinates, independent of the scrolling river.
for(let s of shots){
let previous=s.y
s.y-=[450,335,670][s.type]*dt
for(let o of objects){
if(s.hit.has(o)||o.dead||o.cell||o.z<d||o.z-d>10)continue
let [a,b]=targetPosition(o),width=objectWidth(o)
if(b<s.y-8-width*.24||b>previous+8+width*.24||abs(s.x*w-a)>width*.46+2)continue
s.hit.add(o);o.life-=s.type===2?damage+2:damage
if(o.life<=0){o.dead=true;kills++;points+=o.gunner?250:150;burst(a,b,'#ffb847');note(183,.29,.36,'sawtooth',24)}
else{note(450,.11,.14);o.blink=t+.09}
if(s.type!==2){s.dead=true;break}
}}
shots=shots.filter(s=>!s.dead&&s.y>H+8)
for(let o of objects)if(!o.dead&&abs(o.z-d)<.26&&abs(o.x-x)<(o.cell?.36:.23)){
o.dead=true
if(o.cell){fuel=min(100,fuel+32);points+=75;notify(leaking?'LEAK SEALED · FUEL +32':'FUEL +32');sealTank();note(660,.25,.3);note(990,.45,.26,'sine',990,ac?.currentTime+.09);burst(X+x*.42*min(214,w*.37),jetY(),'#41ffff')}
else hit()
}
if(m!=='play')return
objects=objects.filter(o=>!o.dead&&o.z>d-.7)
enemyFire(dt);if(m!=='play')return
$('route').textContent='LVL '+(stage+1)+'/5 · '+stages[stage].toUpperCase()+' · '+levels[difficulty].toUpperCase()
$('progress').style.width=(d-stage*40)*2.5+'%'
$('switch').textContent=(weapon+1)+' · '+weapons[weapon].toUpperCase()+(weapon===2&&reload>0?' '+reload.toFixed(1)+'s':'  ⇄')

$('health').textContent='♥ '.repeat(max(0,hp))+(shield?' ◆'+shield:'');$('score').textContent=pad(points);$('distance').textContent=floor(d*50)+' M';$('bar').style.width=fuel+'%';$('bar').style.background=fuel<=25?'#ff4669':'#57fbff'
}
function draw(dt){
if(realistic)mountainRun();else{
ctx.drawImage(backdrop,0,0,w,h)
for(let i=0;i<32;i++){ctx.globalAlpha=.5+.5*sin(t*3+i);rect(rng(i)*w,rng(i+563)*130,1,1,'white')}
ctx.globalAlpha=1;river()}
if(m=='play'){
flightStatus();if(!tvMode)slipstream()
for(let o of [...objects].reverse()){
if(o.z-d>=12)continue
let [a,b]=targetPosition(o),scale=objectWidth(o)*(o.cell?.54/54:1/88)
if(o.aim!=null&&!o.fired){
ctx.save();ctx.setLineDash([6,5]);ctx.strokeStyle='#ffae73';ctx.lineWidth=1.6
ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(o.aim*w,o.aimY);ctx.stroke();ctx.setLineDash([])
ctx.beginPath();ctx.arc(o.aim*w,o.aimY,10+o.wait*18,0,Math.PI*2);ctx.stroke();ctx.restore()
}
ctx.save();ctx.globalAlpha=min(1,(12-o.z+d)/2);ctx.translate(a,b);if(o.bank)ctx.rotate(o.bank);ctx.scale(scale,scale)
if(realistic)realTarget(o)
else if(o.cell){glow(0,0,66,'#00fffc');poly('#61ffff',0,-32,27,-16,27,16,0,32,-27,16,-27,-16);poly('#005277',0,-26,22,-13,22,13,0,26,-22,13,-22,-13);poly('white',5,-20,-12,4,-2,4,-6,20,13,-4,3,-4)}
else{glow(0,0,53,'#ff204dcc');poly('#280c42',-44,-21,-28,16,0,25,28,16,44,-21,14,-7,0,-18,-14,-7)
for(let i of [-1,1]){poly(o.gunner?'#ff9b24':'#ff4862',i*44,-21,i*30,10,i*8,15,i*16,-4);rect(30*i-3,-20,6,28,'#ff9732')}
if(o.gunner){rect(-6,4,12,24,'#531336');rect(-3,6,6,22,'#fff37c')}
if(o.life>1)for(let k=0;k<o.life;k++)rect(-o.life*7+k*14,-28,11,5,'#dfafff')
if(o.blink>t)glow(0,0,45,'#ffffff')
rect(-10,-4,20,10,'#ff391c');rect(-7,-3,14,5,'#fff69c')}
ctx.restore()
}
for(let s of shots){
let a=s.x*w,b=s.y,color=['#fff844','#48ffff','#db74ff'][s.type]
glow(a,b,13,color);rect(a-2,b-9,4,s.type===2?35:18,color);rect(a-1,b-8,2,13,'white')
}
for(let b of hostile){
glow(b.x,b.y,23,'#ff1000');rect(b.x-5,b.y-8,10,16,'#ff3222');rect(b.x-2,b.y-4,4,8,'#fff3aa')
}
if(shield>0){ctx.strokeStyle='#8effff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(gunX(),jetY(),jetWidth()*.63,0,Math.PI*2);ctx.stroke()
}
for(let p of sparks){p.life-=dt;p.a+=dt*p.dx;p.b+=dt*p.dy;p.dy+=380*dt;rect(p.a,p.b,4,4,p.color)}
sparks=sparks.filter(p=>p.life>0)
speedFX();spillFX(dt)
if(lock<=0||floor(t*12)%2)jet(jetWidth()/200)
muzzleFX()
if(flash>0)rect(0,0,w,h,'#ff315644')
}else jet(min(1.05,w/430))
}
function askExit(){
 if(m==='paused'||m==='upgrade')$('exitBox').showModal()
}
$('quit').onclick=askExit
$('stay').onclick=()=>$('exitBox').close()
$('leave').onclick=()=>{
 $('exitBox').close()
 if(panel.open)panel.close()
 stage=shield=kills=reload=0
 d=x=v=points=lock=flash=throttle=vertical=0
 objects=[];shots=[];sparks=[];flashes=[];hostile=[]
 sealTank();mode('intro');cacheSky();frozen=false
 if(!document.body.classList.contains('touch-play'))$('start').focus({preventScroll:true})
}
$('start').onclick=begin
function pause(){if(m=='play')mode('paused');else if(m=='paused')begin()}
$('pause').onclick=pause;onblur=()=>{if(m=='play')pause()}
$('sound').onclick=()=>{muted=!muted;audio();$('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14')}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function control(e){
 const arrows={37:'ArrowLeft',39:'ArrowRight',38:'ArrowUp',40:'ArrowDown'}
 return arrows[e.keyCode]||({ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',w:'KeyW',W:'KeyW',s:'KeyS',S:'KeyS',ArrowLeft:'ArrowLeft',Left:'ArrowLeft',ArrowRight:'ArrowRight',Right:'ArrowRight',a:'KeyA',A:'KeyA',d:'KeyD',D:'KeyD'})[e.key]||e.code
}
window.addEventListener('keydown',e=>{
const code=control(e)
if($('exitBox').open)return
if(panel.open){
if(m==='upgrade'&&!e.repeat&&/^Digit[1-4]$/.test(code))panel.querySelectorAll('.pick')[+code.slice(-1)-1]?.click()
return
}
if(code==='KeyG'&&!e.repeat){toggleGraphics();return}
if(m==='play'&&!e.repeat){
if(code==='KeyQ')selectWeapon((weapon+1)%3)
if(/^Digit[1-3]$/.test(code))selectWeapon(+code.slice(-1)-1)
}
if(m!=='play'&&e.target.tagName==='BUTTON'&&['Enter','Space'].includes(code))return
if(['ArrowUp','ArrowDown','KeyW','KeyS','ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)){e.preventDefault();e.stopPropagation()}
if(['Space','ArrowLeft','ArrowRight','Enter'].includes(code))e.preventDefault()
if(code=='Space'){
if(!e.repeat&&!keys.Space){if(m=='play')fire();else if(m!=='over')begin()}
keys.Space=true;return
}
if(!e.repeat){if(code=='KeyP'||code=='Escape')pause();else if(m!='play'&&code=='Enter')begin()}
if(!e.repeat&&m=='play'&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)){x+=['ArrowLeft','KeyA'].includes(code)?-.045:.045;touch=null}
keys[code]=true
},true)
window.addEventListener('keyup',e=>{keys[control(e)]=false},true)
// Keep the steering finger independent of the trigger and weapon selector.
const canvas=$('c'),trigger=$('trigger')
// These surfaces act on pointerdown. Suppress the browser's separate
// tap/zoom recognizer without delaying or debouncing any shots.
function suppressPlayGesture(e){
  if(m==='play'&&e.cancelable)e.preventDefault()
}
for(const surface of [trigger,canvas]){
  for(const event of ['touchstart','touchend','dblclick']){
    surface.addEventListener(event,suppressPlayGesture,{passive:false})
  }
}
// WebKit can start a page gesture with one thumb on each surface.
for(const event of ['gesturestart','gesturechange']){
  document.addEventListener(event,suppressPlayGesture,{passive:false,capture:true})
}
let anchor,originY,steeringId=null,triggerId=null
const touchDevice=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0
if(!tvMode&&touchDevice)document.body.classList.add('touch-play')
function clearPointers(){
  steeringId=triggerId=touch=null
  gesture=0
  trigger.classList.remove('pressed')
}
function focusFlight(){
  if(!document.body.classList.contains('touch-play'))canvas.focus({preventScroll:true})
}
document.addEventListener('pointerdown',e=>{
  if(!tvMode&&(e.pointerType==='touch'||e.pointerType==='pen'))document.body.classList.add('touch-play')
  if(e.target.closest('input'))return
  if(document.activeElement?.id==='pilot')document.activeElement.blur()
  if(e.target.closest('button')&&document.body.classList.contains('touch-play'))e.preventDefault()
},true)
if(tvMode){
  $('guide').textContent='TV MODE · MOVE POINTER TO STEER · AUTO FIRE'
  canvas.style.cursor='default'
  // Map the middle half of the screen to the safe width of the river.
  function steerTV(e){
    if(m!=='play')return
    touch=max(-.87,min(.87,(e.clientX/innerWidth-.5)*3.48))
  }
  canvas.addEventListener('mousemove',steerTV)
  canvas.addEventListener('pointermove',steerTV)
  canvas.addEventListener('click',steerTV)
}
canvas.onpointerdown=e=>{
  if(tvMode)return steerTV(e)
  if(m!=='play'||e.button!==0||steeringId!==null)return
  e.preventDefault()
  if(e.pointerType==='mouse'&&!document.body.classList.contains('touch-play'))fire()
  steeringId=e.pointerId
  originY=e.clientY;anchor=e.clientX;touch=x
  canvas.setPointerCapture(steeringId)
}
canvas.onpointermove=e=>{
  if(e.pointerId!==steeringId||touch===null)return
  let dy=originY-e.clientY
  gesture=abs(dy)>22?Math.sign(dy):0
  touch=max(-.95,min(.95,touch+(e.clientX-anchor)*3/min(innerWidth,innerHeight)))
  anchor=e.clientX
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.pointerId===steeringId){steeringId=touch=null;gesture=0}
}
trigger.onpointerdown=e=>{
  if(m!=='play'||triggerId!==null||e.button!==0)return
  e.preventDefault()
  triggerId=e.pointerId
  trigger.setPointerCapture(triggerId)
  trigger.classList.add('pressed')
  fire()
}
trigger.onpointerup=trigger.onpointercancel=trigger.onlostpointercapture=e=>{
  if(e.pointerId===triggerId){triggerId=null;trigger.classList.remove('pressed')}
}
trigger.onclick=e=>{if(e.detail===0&&!e.pointerType&&m==='play')fire()}
trigger.oncontextmenu=canvas.oncontextmenu=e=>e.preventDefault()
let frozen=false,last=0;size()
function frame(now){
let dt=min(.1,(now-last)/1000);last=now
if((m=='paused'||m=='upgrade')&&frozen){requestAnimationFrame(frame);return}
frozen=m=='paused'||m=='upgrade';t+=dt
if(m=='play'){
if(tvMode&&t-fireTime>=.22)fire()
for(let i=0;i<3&&m=='play';i++)update(dt/3)}
else if(m=='intro'){d+=dt*.15;x=-center(d)*.25}
draw(dt);requestAnimationFrame(frame)}
requestAnimationFrame(frame)

modeSwitch.onclick=()=>toggleGraphics()
try{if(!tvMode&&localStorage.skywakeGraphics==='realistic')toggleGraphics(true)}catch{}
