'use strict'
const params=new URLSearchParams(location.search)
const initialPiece=Number(params.get('piece')==='lihenyan')

const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q))
const [stage,canvas,play,index,links,seek,viewer,film,term]=['stage','cinema','play','index','links','seek','viewer','film','term'].map($)
// The same two image downloads serve as posters, menu covers and WebGL textures.
const covers=all('#backup img')
const watchArtwork=artworkRecovery(null,()=>{if(covers.every(img=>img.naturalWidth))load()})
function watchCover(){
 watchArtwork(viewer.open||!links.hidden?null:covers[current],document.body,'stage',$(current?'inspect':'watch'))
}
const coverURL=i=>covers[i].currentSrc||covers[i].src
covers[initialPiece].fetchPriority='high'
covers[1-initialPiece].fetchPriority='low'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const goButtons=all('button[data-go]')
const symbols=['M7 4.8Q7 3 8.6 4L21 11Q22.4 12 21 13L8.6 20Q7 21 7 19.2Z','M5 4h5v16H5ZM14 4h5v16h-5Z','M17 4.8Q17 3 15.4 4L3 11Q1.6 12 3 13L15.4 20Q17 21 17 19.2Z']
let p=initialPiece,goal=p,velocity=0,auto=0,last=0,frame=0,direction=p?-1:1,renderer=null,prevStatus='',current=-1
const track=seek.parentElement
const paint=()=>{
 renderer?.draw(p,motion.matches)
 const a=1-ease(.014,.226,p),b=ease(.76,.976,p)
 for(const [node,alpha,s] of [[$('coffee'),a,-1],[$('theme'),b,1]]){
   node.style.opacity=alpha
   node.style.transform='translate3d('+((1-alpha)*s*(motion.matches?0:4))+'vw,-50%,0)'
   node.inert=alpha<.76
 }
 track.style.setProperty('--p',p)
 seek.value=Math.round(p*1000)
 seek.setAttribute('aria-valuetext',Math.round(p*100)+'%')
 const side=+(p>=.5)
 if(current!==side){
  current=side
  watchCover()
  goButtons.forEach(el=>el.setAttribute('aria-current',String(+el.dataset.go===side)))
  $('scroll').firstElementChild.textContent=side?'向上滚动':'向下滚动'
  $('scroll').lastElementChild.style.transform=side?'rotate(180deg)':''
 }
 const reverse=p===1||(p>0&&direction<0)
 const label=auto?'暂停转场':p===0?'播放转场':p===1?'反向播放':reverse?'继续倒放':'继续播放'
 if(prevStatus!==label){
  prevStatus=label
  $('action').textContent=label
  $('symbol').setAttribute('d',symbols[auto?1:reverse?2:0])
  if(p===0||p===1)$('announce').textContent=p===0?'一滴成鹿，瑞幸咖啡':'离恨烟，公孙离终端主题'
 }
}
function schedule(){
 if(!frame&&renderer&&!viewer.open&&!document.hidden)frame=requestAnimationFrame(tick)
}
function tick(t){
 frame=0
 const dt=Math.min(.05,Math.max(.001,last?(t-last)*.001:1/60))
 last=t
 if(auto){
  p=clamp(p+dt*auto/(motion.matches?.6:3.45))
  goal=p
  if((auto>0&&p===1)||(auto<0&&p===0))auto=0
 }else{
  const w=13, x=p-goal, k=velocity+w*x, decay=Math.exp(-w*dt)
  const next=goal+(x+k*dt)*decay
  velocity=(velocity-k*w*dt)*decay
  const cap=motion.matches?2.4:.525
  if(Math.abs(next-p)>cap*dt){ velocity=Math.sign(next-p)*cap;p+=velocity*dt }
  else p=next
  p=clamp(p)
  if(Math.abs(p-goal)<.00019&&Math.abs(velocity)<.003){p=goal;velocity=0}
 }
 paint()
 if(auto||p!==goal||velocity!==0)schedule()
 else last=0
}
function halt(){
 if(frame)cancelAnimationFrame(frame)
 auto=frame=last=velocity=0
 goal=p
 paint()
}
function menu(show){
 if(show)all('#links img').forEach((img,i)=>img.src=coverURL(i))
 links.hidden=!show;index.setAttribute('aria-expanded',String(show))
 watchCover()
}
function go(target){
 menu(false)
 halt()
 if(Math.abs(p-target)<.0001)return
 direction=auto=target>p?1:-1
 paint();schedule()
}
function scrub(value,manual=false){
 auto=0
 const next=clamp(value)
 if(next!==goal)direction=Math.sign(next-goal)
 goal=next
 if(manual){p=goal;velocity=0;paint()}
 schedule()
}
function toggle(){
 if(auto)halt()
 else go(p===0?1:p===1?0:direction>0?1:0)
}
index.onclick=()=>menu(links.hidden)
goButtons.forEach(el=>el.onclick=()=>{go(+el.dataset.go);if(el.closest('nav'))index.focus()})
play.onclick=toggle
$('scroll').onclick=()=>go(1-current)
seek.oninput=()=>scrub(+seek.value/1000,true)
stage.addEventListener('wheel',e=>{
 if(e.ctrlKey||viewer.open||e.target.closest('nav'))return
 e.preventDefault()
 menu(false)
 const delta=(Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode===1?18:e.deltaMode===2?innerHeight:1)
 if(Math.abs(delta)>.025)scrub(goal+delta/Math.max(710,innerHeight*1.23))
},{passive:false})
let drag=null
stage.onpointerdown=e=>{
 if(!e.target.closest('header')) menu(false)
 if(!e.isPrimary||e.button!==0||e.target.closest('a,button,input,nav,footer'))return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:p}
 stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const x=drag.x-e.clientX,y=drag.y-e.clientY
 if(Math.abs(x)+Math.abs(y)<3)return
 scrub(drag.start+(Math.abs(x)>Math.abs(y)?x/(innerWidth*.8):y/(innerHeight*.81)))
}
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null}
window.addEventListener('keydown',e=>{
 if(viewer.open||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.key==='Escape'){if(!links.hidden){menu(false);index.focus()}else halt();return}
 if(e.target===seek&&e.key!==' ')return
 if(e.key===' '&&e.target.closest('button,a'))return
 if(e.key===' ')toggle()
 else if(['End','ArrowDown','ArrowRight','PageDown'].includes(e.key))go(1)
 else if(['Home','ArrowUp','ArrowLeft','PageUp'].includes(e.key))go(0)
 else return
 e.preventDefault()
})
if(document.fullscreenEnabled){
 $('expand').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()}
 document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'退出全屏':'全屏'
  $('expand').title=label;$('expand').setAttribute('aria-label',label)
 })
}else $('expand').hidden=true
const filmError=$('film-error')
function reportFailure(){
 if(viewer.open&&!film.hidden)filmError.hidden=false
}
function startFilm(){
 if(!film.poster)film.poster=coverURL(0)
 filmError.hidden=true
 if(!film.hasAttribute('src')||film.error)film.src=film.dataset.src
 film.currentTime=0
 film.play().catch(err=>{if(err.name!=='AbortError')reportFailure()})
}
film.addEventListener('error',reportFailure)
$('retry').onclick=startFilm
$('watch').onclick=()=>{
 halt();term.hidden=true;film.hidden=false;viewer.showModal();watchCover();startFilm()
}
$('inspect').onclick=()=>{
 halt();film.hidden=true;term.hidden=false;filmError.hidden=true
 if(!term.shadowRoot) mountTerminal(term,coverURL(1),logo)
 viewer.showModal();watchCover()
}
$('close').onclick=()=>viewer.close()
viewer.addEventListener('close',()=>{
 if(viewer.open)return
 film.pause()
 if(film.hasAttribute('src')){film.removeAttribute('src');film.load()}
 filmError.hidden=true;watchCover();paint();schedule()
})
document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)schedule()})
if(motion.addEventListener)motion.addEventListener('change',paint)
else motion.addListener(paint)
window.addEventListener('resize',()=>{renderer?.size();paint()})
function fallback(){
 canvas.hidden=true;$('backup').hidden=false
 const imgs=all('#backup img')
 renderer={size(){},draw(v){imgs[1].style.opacity=ease(.12,.88,v)}}
 paint()
 if(auto||p!==goal)schedule()
}
// Reconnect the renderer after a cover retry using the existing texture.
const ink=new Image()
ink.fetchPriority='low'
ink.src='../assets/ink.webp'
async function load(){
 try{
  const imgs=[...covers,ink]
  await Promise.all(imgs.map(img=>img.decode()))
  canvas.hidden=false
  renderer=createRenderer(canvas,imgs)
  paint()
  $('backup').hidden=true
  if(auto||p!==goal)schedule()
 }catch(err){console.warn('使用静态封面转场',err);fallback()}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
canvas.addEventListener('webglcontextrestored',load)
fallback()
const ready=load()
if(params.get('play')==='1'){
 let pending=true
 for(const type of ['pointerdown','keydown','wheel']){
  window.addEventListener(type,()=>{pending=false},{once:true,passive:true})
 }
 Promise.race([ready,new Promise(resolve=>setTimeout(resolve,3500))]).then(()=>{
  setTimeout(()=>{if(pending&&!viewer.open)go(1)},motion.matches?0:650)
 })
}

document.dispatchEvent(new Event('page-ready'))
