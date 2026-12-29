import {collections,collectionFor,number} from './catalog.js';

const $=selector=>document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const make=(tag,cls,text)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text)node.textContent=text;
 return node;
};
const ease='cubic-bezier(.76,0,.16,1)';
function animate(node,frames,duration,delay=0){
 if(!reduced.matches)node.animate(frames,{duration,delay,fill:'backwards',easing:ease});
}
function swipe(target,action){
 let touch;
 target.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
 target.addEventListener('touchend',e=>{
   if(!touch)return;
   const dx=touch.clientX-e.changedTouches[0].clientX,dy=touch.clientY-e.changedTouches[0].clientY;
   touch=null;
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)&&action(Math.sign(dx)))e.preventDefault();
 },{passive:false});
}
export function setupGallery(onExit,route,watchArtwork){
 const collection=$('#collection'),wall=$('.wall'),board=$('.board'),headline=$('.headline');
 const parent=$('#parent'),leave=$('#leave'),pager=$('.pager'),details=$('.details'),strip=$('.strip');
 const about=$('#about'),media=$('#media'),film=$('#film'),term=$('#terminal'),experience=$('#experience');
 const focus=$('#focus-image'),lightbox=$('#lightbox');
 let group=null,tiles=[],selected=-1,work=null,current=0,mode='',active='',priorFocus=null;
 let covered=false;
 function watchSelection(){
   if(media.open){
     watchArtwork(lightbox.hidden?null:focus.querySelector('img'),lightbox,'preview',$('#exit-media'));
   }else if(collection.open){
     const tile=tiles[selected];
     watchArtwork(!covered&&work?tile.querySelector('.plate img'):null,board,'detail',tile);
   }else if(about.open)watchArtwork(null);
 }
 // Narrow layouts hide sibling tiles. Wider layouts show their edges.
 const stacked=matchMedia('(max-aspect-ratio: 1.03/1)');
 function revealCovers(){
   if(!group||covered||(work&&stacked.matches))return;
   tiles.forEach((tile,i)=>{
     if(i===selected)return;
     const plate=tile.querySelector('.plate');
     if(plate.firstElementChild?.classList.contains('cover'))return;
     const cover=visual(group.works[i].cover,true);
     cover.classList.add('cover');
     plate.replaceChildren(cover);
   });
 }
 if(stacked.addEventListener)stacked.addEventListener('change',revealCovers);
 else stacked.addListener(revealCovers);
 // The contact strip is a single small sheet. Only the chosen frame needs a large image.
 function thumbnail(frame,i){
   if(!work.strip)return visual(frame,true);
   const count=work.frames.length;
   const tile=make('div','visual');
   tile.style.backgroundImage='url("assets/fast/strip-'+work.id+'.webp")';
   tile.style.backgroundSize='100% '+(100*count)+'%';
   tile.style.backgroundPosition='center '+(100*i/(count-1))+'%';
   tile.style.backgroundRepeat='no-repeat';
   return tile;
 }
 function visual(frame,thumb=false){
   const art=make('div','visual');
   if(frame.src){
     const image=new Image();image.alt='';image.draggable=false;
     if(thumb){
       image.loading='lazy';image.fetchPriority='low';
     }
     image.decoding='async';
     if(!thumb)image.fetchPriority='high';
     // The network or viewport can change when to load, never which pixels.
     image.src=frame.src==='assets/cover.webp'?'assets/latte.webp':frame.src;
     if(frame.pos)image.style.objectPosition=image.style.transformOrigin=frame.pos;
     if(frame.zoom)image.style.transform='scale('+frame.zoom+')';
     art.append(image);
   }else if(frame.seal){
     art.classList.add('seal');art.append(make('pre','',logo));
   }else if(frame.colors){
     art.classList.add('swatches');
     for(const color of ['#0b0c0f','#343d40','#7e9c9a','#c7d8d2','#e2cb9a','#912a30']){
       const i=make('i');i.style.background=color;art.append(i);
     }
   }else{
     art.classList.add('fx'+frame.fx%3);
     const image=new Image();
     image.alt='';image.draggable=false;image.decoding='async';
     image.fetchPriority=thumb?'low':'high';
     if(thumb)image.onerror=()=>image.remove();
     else{
       image.onerror=()=>{image.style.visibility='hidden'};
       image.onload=()=>{image.style.visibility=''};
     }
     image.src='assets/fast/light-'+frame.fx+'.webp';
     art.append(image);
   }
   return art;
 }
 function open(id,replace=false){
   const last=location.hash.slice(1);
   if(id===last)return;
   const url=location.pathname+location.search+(id?'#'+id:'');
   if(replace)history.replaceState(history.state,'',url);
   else history.pushState({from:last},'',url);
   route();
 }
 function up(id){
   if(history.state?.from===id)history.back();
   else open(id,true);
 }
 function show(dialog){if(!dialog.open)dialog.showModal()}
 function closePreview(){
   film.pause();
   // Keep the recovered original when returning from its enlarged view.
   const shown=focus.querySelector('img'),behind=tiles[selected]?.querySelector('.plate img');
   if(shown?.naturalWidth&&behind?.complete&&!behind.naturalWidth&&shown.src===behind.src){
     behind.replaceWith(shown);
   }
   // The next preview starts at zero. Release the stream on dismissal.
   if(film.hasAttribute('src')){film.removeAttribute('src');film.load()}
   experience.replaceChildren();focus.replaceChildren();
   media.close();mode='';
 }
 function showPreview(type){
   mode=type;
   const isFilm=type==='play'&&work.video;
   const isTerm=type==='play'&&work.terminal;
   const isLive=type==='play'&&work.live;
   const isStill=!isFilm&&!isTerm&&!isLive;
   film.hidden=!isFilm;term.hidden=!isTerm;
   lightbox.hidden=!isStill;
   media.classList.toggle('live',!!isLive);$('#retry').hidden=true;
   media.setAttribute('aria-label',work.name+' · '+(isStill?'画面':work.action));
   show(media);
   if(isFilm){
     if(!film.poster)film.poster=film.dataset.poster;
     if(!film.hasAttribute('src')||film.error)film.src=work.video;
     film.currentTime=0;
     film.play().catch(e=>{if(media.open&&e.name!=='AbortError')$('#retry').hidden=false});
   }else if(isTerm){
     if(work.id==='lan'){
       const img=new Image();img.src='art/lan.webp';img.alt='澜 · 逐花归海社区版终端';
       (term.shadowRoot||term.attachShadow({mode:'open'})).replaceChildren(img);
       img.style.cssText='position:absolute;inset:9% 4%;object-fit:contain;width:92%;height:82%;';
     }else mountTerminal(term,work.cover.src,logo);
   }else if(isLive){
     const f=make('iframe');f.title='704 光影习作';f.src='704/?embed=1&scene='+current%3;f.allow='fullscreen';
     experience.replaceChildren(f);
   }else drawStill();
   $('#exit-media').focus({preventScroll:true});
 }
 function drawStill(){
   const frame=work.frames[current];
   focus.style.aspectRatio=frameRatio(frame);
   focus.style.width='min(98vw,'+(76*frameRatio(frame))+'vh)';
   focus.replaceChildren(visual(frame));
   $('#caption').textContent=frame.label+'　'+number(current+1)+' / '+number(work.frames.length);
 }
 function frameRatio(frame){return frame.seal||frame.zoom?1.15:frame.src==='art/lan.webp'?1600/822:frame.src==='art/lan-art.webp'?3000/1440:work.ratio||16/9}
 function choose(n,motion=true){
   current=(n+work.frames.length)%work.frames.length;
   const frame=work.frames[current],tile=tiles[selected];
   if(!lightbox.hidden&&media.open)drawStill();
   const art=visual(frame);
   tile.querySelector('.plate').replaceChildren(art);
   tile.setAttribute('aria-label','放大画面 · '+frame.label);
   if(motion)animate(art,[{opacity:.42},{opacity:1}],340);
   Array.from(strip.children).forEach((button,i)=>button.setAttribute('aria-pressed',i===current));
   const key=strip.children[current];
   if(key)strip.scrollLeft=key.offsetLeft+key.offsetWidth/2-strip.clientWidth/2;
   watchSelection();
 }
 function frameStep(dir){if(!work)return false;choose(current+dir);return true}
 function fillDetails(){
   details.hidden=false;
   $('.by').textContent=work.by;
   $('.story h3').textContent=work.name;
   $('.description').textContent=work.description;
   $('#count').textContent=number(selected+1)+' / '+number(tiles.length);
   $('#open-media').textContent=work.action||'全屏看图';
   for(const [id,url] of [['#download',work.url],['#release',work.release]]){
     const link=$(id);link.hidden=!url;
     if(url)link.href=url;else link.removeAttribute('href');
   }
   $('#download').textContent=work.download||'';
   const note=$('.note');note.textContent=work.notes||'';
   const cite=(text,url)=>{
     const link=make('a','',text);link.href=url;link.target='_blank';link.rel='noopener noreferrer';note.append(' ',link);
   };
   if(work.credit)cite(...work.credit);
   if(work.license)cite('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/');
   if(covered){current=work.start||0;return}
   strip.replaceChildren(...work.frames.map((frame,i)=>{
     const button=make('button');
     button.setAttribute('aria-label','画面 '+(i+1)+' · '+frame.label);
     button.title=frame.label;button.append(thumbnail(frame,i));
     button.onclick=()=>choose(i);return button;
   }));
   choose(work.start||0,false);
 }
 // Preserve the actual clicked cover as it travels from grid to viewer and back.
 function layout(next,instant=false){
   const previous=selected;
   const before=instant?[]:tiles.map(el=>el.getBoundingClientRect());
   for(const a of wall.getAnimations({subtree:true}))a.cancel();
   selected=next;
   work=group?.works[next]||null;
   const expanded=!!work;
   wall.classList.toggle('enlarged',expanded);
   wall.style.setProperty('--ratio',work?.ratio||16/9);
   parent.hidden=!group;
   parent.querySelector('span').textContent=expanded?group.name:'全部作品集';
   leave.title=expanded?'返回作品列表':'返回首页';
   leave.setAttribute('aria-label',leave.title);
   pager.hidden=!expanded||tiles.length<2;details.hidden=!expanded;
   headline.hidden=expanded;
   $('#feature').hidden=!!group;
   collection.setAttribute('aria-label',work?.name||group?.name||'作品集索引');
   if(expanded)collection.removeAttribute('aria-labelledby');
   else collection.setAttribute('aria-labelledby','collection-title');
   if(previous>=0&&previous!==next){
     const original=group.works[previous];
     tiles[previous].setAttribute('aria-label','查看作品 · '+original.name);
   }
   tiles.forEach((tile,i)=>{
     tile.classList.toggle('chosen',i===next);
     tile.querySelector('.label').setAttribute('aria-hidden',expanded);
     tile.inert=expanded&&next!==i;
     tile.style.setProperty('--side',i<next?-1:1);
     tile.style.zIndex=i===next?'4':i===previous?'3':'1';
   });
   if(expanded)fillDetails();
   else strip.replaceChildren();
   revealCovers();
   wall.scrollTop=0;
   if(!instant){
     const after=tiles.map(el=>el.getBoundingClientRect());
     const ms=previous>=0&&expanded?670:890;
     tiles.forEach((el,i)=>{
       const a=before[i],b=after[i],art=el.querySelector('.visual');
       if(!a.width||!b.width||!art)return;
       const dx=a.left-b.left,dy=a.top-b.top,sx=a.width/b.width,sy=a.height/b.height;
       const frames=[],inner=[];
       // Counter-scale the image as the cropped cover changes aspect ratio.
       const ratio=group.works[i].ratio||16/9;
       for(let n=0;n<=24;n++){
         const f=n/24,kx=sx+(1-sx)*f,ky=sy+(1-sy)*f;
         const k=Math.max(kx*b.width,ky*b.height*ratio)/Math.max(b.width,b.height*ratio);
         frames.push({transform:'translate3d('+dx*(1-f)+'px,'+dy*(1-f)+'px,0) scale('+kx+','+ky+')'});
         inner.push({transform:'scale('+k/kx+','+k/ky+')'});
       }
       const delay=i===next?0:40;
       animate(el,frames,ms,delay);animate(art,inner,ms,delay);
     });
     animate(expanded?details:headline,[{opacity:0,translate:'0 19px'},{opacity:1,translate:'0 0'}],465,ms*.52);
   }
   const button=!expanded&&previous>=0?tiles[previous]:leave;
   button?.focus({preventScroll:true});
 }
 function grid(nextGroup,initial){
   group=nextGroup;work=null;selected=-1;
   const items=group?group.works:collections;
   wall.dataset.count=items.length;
   wall.classList.toggle('directory',!group);
   // Keep the list-only typeface out of initial detail layout.
   headline.hidden=initial>=0;
   headline.querySelector('h2').textContent=group?.name||'作品集索引';
   headline.querySelector('p').textContent=group?group.en+'　/　'+items.length+' 件作品':'DINGCHENXI　/　COLLECTIONS';
   tiles=items.map(item=>{
     const tile=make('button','tile');
     const plate=make('div','plate');
     const label=make('span','label');
     if(!group)plate.append(visual(item.works[0].cover,true));
     label.append(make('strong','',item.name),make('span','',group?item.by:item.works.length+' 件作品'));
     tile.append(plate,label);
     tile.setAttribute('aria-label',(group?'查看作品 · ':'打开作品集 · ')+item.name);
     tile.onclick=()=>work?open(work.id+'/image'):open(item.id);
     return tile;
   });
   board.replaceChildren(...tiles);
   layout(initial,true);
   if(initial<0){
     tiles.forEach((tile,i)=>animate(tile,[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],570,i*62));
     animate(headline,[{opacity:0},{opacity:1}],580);
   }
 }
 function sync(id,preview){
   const nextGroup=collectionFor(id);
   const next=nextGroup?.works.findIndex(w=>w.id===id)??-1;
   if(media.open&&(!preview||active!==id||mode!==preview))closePreview();
   if(about.open&&id!=='about')about.close();
   if(nextGroup||id==='index'){
     const rebuild=!collection.open||nextGroup!==group;
     // A direct playback URL opens an opaque preview over the gallery.
     // Leave its posters unset until dismissal. Existing gallery frames stay intact.
     const resume=covered&&!media.open;
     if(!collection.open){
       priorFocus=document.activeElement;
       const item=nextGroup?.works[next];
       covered=preview==='play'&&!!(item?.video||item?.terminal||item?.live);
     }else if(resume)covered=false;
     show(collection);
     if(rebuild)grid(nextGroup,next);
     else if(next!==selected||resume)layout(next,next===selected);
     if(work&&preview&&!media.open)showPreview(preview);
   }else{
     covered=false;
     if(collection.open){
       collection.close();board.replaceChildren();strip.replaceChildren();group=null;work=null;selected=-1;
       if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});
     }
     if(id==='about')show(about);
     else onExit();
   }
   watchSelection();
   active=id;
   const title=work?.name||nextGroup?.name||(id==='index'?'作品集索引':'');
   document.title=title?title+' · Dingchenxi':'Dingchenxi · 个人作品集';
 }
 function change(dir){
   if(!work||tiles.length<2)return false;
   open(group.works[(selected+dir+tiles.length)%tiles.length].id,true);
   return true;
 }
 function scroll(dir,target){
   if(!work)return false;
   if(media.open)return !lightbox.hidden&&frameStep(dir);
   if(strip.contains(target))return false;
   // The main image always pages through works. Below it, leave long
   // descriptions scrollable and ignore any space left by bottom padding.
   const remaining=wall.scrollHeight-wall.clientHeight-wall.scrollTop;
   const padding=parseFloat(getComputedStyle(details).paddingBottom)||0;
   if(!board.contains(target)&&(dir>0?remaining>padding+2:wall.scrollTop>2))return false;
   if(selected+dir<0||selected+dir>=tiles.length)return false;
   return change(dir);
 }
 function back(){
   if(media.open)up(work.id);
   else if(work)up(group.id);
   else up('');
 }
 film.onerror=()=>{if(media.open&&!film.hidden)$('#retry').hidden=false};
 $('#retry').onclick=()=>showPreview('play');
 $('#exit-media').onclick=back;
 for(const dialog of [media,collection,about])dialog.oncancel=e=>{e.preventDefault();back()};
 window.addEventListener('message',e=>{
   if(e.origin===location.origin&&e.source===experience.firstElementChild?.contentWindow&&e.data==='704:close')back();
 });
 $('#open-media').onclick=()=>open(work.id+(work.action?'/play':'/image'));
 $('#prev').onclick=()=>change(-1);$('#next').onclick=()=>change(1);
 $('#prior').onclick=()=>frameStep(-1);$('#later').onclick=()=>frameStep(1);
 leave.onclick=back;
 parent.onclick=()=>work?up(group.id):up('index');
 $('#leave-about').onclick=back;
 $('#all-works').onclick=()=>open('index',true);
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||!work||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   const dir=e.key==='ArrowRight'?1:-1;
   if(media.open&&lightbox.hidden)return;
   e.preventDefault();
   if(media.open||strip.contains(e.target)||!change(dir)){
     frameStep(dir);
     if(strip.contains(e.target))strip.children[current]?.focus({preventScroll:true});
   }
 });
 swipe(board,dir=>change(dir)||frameStep(dir));swipe(focus,frameStep);
 window.addEventListener('pagehide',()=>film.pause());
 return {open,sync,scroll};
}
