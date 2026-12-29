import {collections,collectionFor} from './catalog.js';
import {setupGallery} from './wall.js';
import {bindGestures} from './gesture.js';

document.head.append(document.getElementById('gallery-style').content);
const $=s=>document.querySelector(s);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=$('#scene'),viewport=$('.viewport');
const total=collections.length;
// Use clean frames of each work for the stage. Keep gallery thumbnails untouched.
const network=navigator.connection;
const save=network?.saveData;
let constrained=save||['slow-2g','2g','3g'].includes(network?.effectiveType);
const shots={
  terminal:['assets/wallpaper.webp',.91,.17],
  commercial:['art/sony-4.webp',.5,.5],
  film:['art/echo-5.webp',.5,.5],
  mv:['art/moon-1.webp',.83,.5],
  interaction:['art/abyss.webp',.5,.29]
};
const stills=[{image:$('#stills img'),src:$('#poster-preload').href,x:.5,y:.5},...collections.map(group=>{
  const [src,x,y]=shots[group.id];
  const image=new Image();
  image.alt='';image.decoding='async';image.addEventListener('load',queue);
  image.style.objectPosition=(100*x)+'% '+(100*y)+'%';
  $('#stills').append(image);
  return {image,x,y,src};
})];
const pigment=new Image();
// The first paint and the gallery should never wait for shader textures.
function warm(i,priority='low'){
  const shot=stills[i];
  if(!shot?.src)return;
  if(!shot.image.hasAttribute('src')){
    if(i===0)heroStart=performance.now();
    shot.image.fetchPriority=priority;
    shot.image.src=shot.src;
  }else if(priority==='high')shot.image.fetchPriority=priority;
}
// Wait for the visible artwork before spending bandwidth on the next scene.
// A gesture can still request its own destination while the hero is in flight.
let started=false,interested=false;
// A retry should restore the picture without waking optional texture preloads.
const watchArtwork=artworkRecovery(()=>{interested=false});
function watchStage(){
  watchArtwork(stills[goal].image,document.body,'stage',copies[goal].el);
}
let heroStart=performance.now();
function prepareStage(event){
  if(modal()||save||reduce.matches||(event&&constrained))return;
  interested=true;
  loadStage();
}
function loadStage(){
  if(started||!interested||save||reduce.matches||document.hidden||modal())return;
  const current=stills[goal].image;
  // A visitor can arrive on any scene. Never require an unseen first frame.
  if(!current.complete||!current.naturalWidth||(constrained&&!goal))return;
  if(!constrained)warm(goal+1);
  started=true;
  pigment.fetchPriority='low';
  pigment.src='assets/ink.webp';
  initialize();
}
for(const group of collections){
  const link=document.createElement('a'),title=document.createElement('h2');
  link.className='copy station';
  link.href='#'+group.id;
  link.inert=true;
  link.setAttribute('aria-label',group.name);
  title.textContent=group.name;
  if(group.id==='mv')title.lang='en';
  link.append(title);
  $('#stations').append(link);
}
const copies=[...document.querySelectorAll('.copy')].map(el=>{
  const title=el.querySelector('h1,h2'),word=title.textContent;
  title.setAttribute('aria-label',word);title.textContent='';
  const letters=Array.from(word,char=>{
    const span=document.createElement('span');span.textContent=char;
    span.className='letter';span.setAttribute('aria-hidden','true');title.append(span);
    return span;
  });
  return {el,letters,prev:null};
});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>t*t*(3-2*t);
let engine,frame=0,last=0;
let step=0,goal=0,travel=null,pending=0,restoreFocus=false;
const modal=()=>document.querySelector('dialog[open]');
function draw(){
  copies.forEach(({el,letters,prev},i)=>{
    const d=clamp(step-i,-.48,.48);
    if(d===prev)return;
    copies[i].prev=d;
    const opacity=1-smooth(clamp((Math.abs(d)-.10)/.37));
    el.style.opacity=opacity;
    el.inert=opacity<.6;
    if(!opacity)return;
    letters.forEach((ch,k)=>{
      const delay=.06*(letters.length-1-k)/Math.max(1,letters.length-1);
      const off=smooth(clamp((Math.abs(d)-.095-delay)/.32));
      ch.style.transform='translateY('+(110*Math.sign(d)*off)+'%)';
    });
  });
  if(engine&&!travel?.dissolve){
    try{
      if(engine.render(step)){
        canvas.style.opacity='1';
        return;
      }
    }catch(error){
      console.warn('已切换为静态作品浏览',error);engine=null;
    }
    if(travel)travel.dissolve=true;
  }
  {
    // The same pictures crossfade on slow connections or without WebGL.
    const base=Math.min(total-1,Math.floor(step));
    const mix=smooth(clamp((step-base-.18)/.64));
    const ready=i=>!i||(stills[i].image.complete&&stills[i].image.naturalWidth>0);
    // Hold a loaded poster if its successor is still in flight.
    if(ready(base)||(mix===1&&ready(base+1))){
      canvas.style.opacity='0';
      stills.forEach(({image},i)=>{image.style.opacity=i===base?1:i===base+1?mix:0});
    }
  }
}
function queue(){
  if(!frame&&!document.hidden&&!modal())frame=requestAnimationFrame(tick);
}
function tick(now){
  frame=0;
  if(modal())return;
  const dt=last?Math.min(60,now-last):16.67;
  if(last&&travel)engine?.quality(dt);
  last=now;
  if(travel){
    const progress=reduce.matches?1:clamp((now-travel.start)/travel.duration);
    // The ink field and the title share one reversible playhead.
    step=travel.from+(goal-travel.from)*progress;
    if(progress>=1){step=goal;travel=null}
  }
  draw();
  if(!travel&&pending){
    const direction=pending;pending=0;move(direction);
  }
  if(!travel&&restoreFocus){
    restoreFocus=false;copies[goal].el.focus({preventScroll:true});
  }
  if(travel)queue();else last=0;
}
function jump(i,animate=true,visible=true){
  pending=0;
  goal=clamp(i,0,total);
  if(visible){warm(goal,'high');watchStage()}
  else watchArtwork(null);
  if(visible&&animate&&!constrained&&!reduce.matches&&stills[0].image.complete&&stills[0].image.naturalWidth){
    warm(goal+1);
    if(Math.abs(step-goal)>1){
      for(let k=Math.ceil(Math.min(step,goal));k<=Math.max(step,goal);k++)warm(k);
    }
  }
  const distance=Math.abs(goal-step);
  if(!animate||reduce.matches||distance<.001){
    step=goal;travel=null;
  }else{
    travel={from:step,start:performance.now(),duration:Math.max(310,1120*Math.sqrt(distance))};
  }
  if(visible&&animate)prepareStage();
  queue();
}
function move(direction){
  if(modal())return;
  if(travel&&direction===Math.sign(goal-travel.from)){
    if(goal+direction>=0&&goal+direction<=total)pending=direction;
    return;
  }
  jump(goal+direction);
}
// Keep the poster aligned with the shader even on portrait screens before decoding.
function framePoster(){
  const mobile=1-smooth(clamp((viewport.clientWidth/viewport.clientHeight-.48)/.54));
  stills[0].image.style.top=(50-10.1*mobile)+'%';
}
framePoster();
stills[0].image.addEventListener('load',()=>{
  if(performance.now()-heroStart>2000)constrained=true;
  engine?.resize();queue();
});
for(const {image} of stills)image.addEventListener('load',loadStage);
document.addEventListener('close',loadStage,true);
window.addEventListener('resize',()=>{framePoster();engine?.resize();queue()});
const gallery=setupGallery(()=>{
  warm(goal,'high');
  watchStage();
  last=0;queue();
},fragment,watchArtwork);
bindGestures(viewport,move,gallery.scroll);
for(const event of ['pointermove','touchstart']){
  viewport.addEventListener(event,prepareStage,{once:true,passive:true});
}
for(const {el} of copies)el.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  gallery.open(el.hash.slice(1));
});
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||modal())return;
  const key=event.key;
  if(key==='Enter'&&!event.target.closest('a')){
    if(!travel)copies[goal].el.click();
  }else if(key==='Home'||key==='Escape')jump(0);
  else if(key==='End')jump(total);
  else if(['ArrowDown','ArrowRight','PageDown',' '].includes(key))move(key===' '&&event.shiftKey?-1:1);
  else if(['ArrowUp','ArrowLeft','PageUp'].includes(key))move(-1);
  else return;
  event.preventDefault();
  if(!modal())restoreFocus=document.activeElement?.matches('.copy');
});
function fragment(){
  const [id,preview]=location.hash.slice(1).split('/');
  const group=collectionFor(id);
  // Keep the section from which the visitor opened the gallery, even if
  // they browse to another collection inside it.
  if(!modal()){
    let destination=goal;
    if(group)destination=collections.indexOf(group)+1;
    if(id==='home'||id==='index')destination=0;
    if(id==='work')destination=1;
    // Shared detail and collection URLs cover the stage. #work starts on
    // the wallpaper, so it needs neither the coffee poster nor ink yet.
    jump(destination,false,!group&&id!=='index'&&id!=='about');
    draw();
  }
  gallery.sync(id,preview);
}
window.addEventListener('hashchange',fragment);
document.addEventListener('visibilitychange',()=>{last=0;loadStage();queue()});
if(reduce.addEventListener)reduce.addEventListener('change',queue);else if(reduce.addListener)reduce.addListener(queue);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.style.opacity=0;engine=null;draw()});
canvas.addEventListener('webglcontextrestored',initialize);
async function initialize(){
  try{
    const [{createExhibit}]=await Promise.all([import('./cinema.js'),
      pigment.decode(),stills[goal].image.decode()]);
    // Never swap the fallback dissolve for ink in the middle of a gesture.
    if(travel&&!modal())await new Promise(resolve=>{
      const settled=()=>{if(!travel||modal()||document.hidden)resolve();else requestAnimationFrame(settled)};
      settled();
    });
    engine=createExhibit(canvas,stills,pigment);
    draw();
  }catch(error){
    console.warn('已切换为静态作品浏览',error);engine=null;canvas.style.opacity=0;draw();
  }
}
fragment();loadStage();
document.dispatchEvent(new Event('page-ready'));
