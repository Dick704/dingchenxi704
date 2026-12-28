// A trackpad keeps emitting smaller deltas after the fingers leave the pad.
// Consume one vertical gesture and ignore its tail. Separate mouse detents
// may arrive before the end of that window with the same fixed delta.
export function wheelGesture(){
  let time=-Infinity, started=0, direction=0, sum=0, fired=false, last=0, count=0;
  return (dy,mode,now)=>{
    const gap=now-time, amount=Math.abs(dy), sign=Math.sign(dy);
    if(!sign)return 0;
    const notch=mode!==0||amount===100||amount===120||amount===40;
    const distinct=gap>=75&&((count===1&&amount===last&&notch)||
      (amount>=8&&amount>=last*.85));
    const reverse=direction!==sign&&amount>=2;
    const freshSwipe=fired&&now-started>300&&last<3&&amount>12;
    if(gap>=200||distinct||reverse||freshSwipe){
      started=now;direction=sign;sum=0;fired=false;count=0;
    }
    time=now;last=amount;count++;
    if(fired||sign!==direction)return 0;
    sum+=amount;
    if(mode===0&&sum<5)return 0;
    fired=true;
    return sign;
  };
}

export function bindGestures(viewport,move,inside){
  const wheel=wheelGesture();
  let captured=false,previous=-Infinity;
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
    if(Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return;
    const now=performance.now();
    if(now-previous>=200)captured=false;
    previous=now;
    const direction=wheel(event.deltaY,event.deltaMode,now);
    if(document.querySelector('dialog[open]')){
      if(direction)captured=inside(direction,event.target);
      if(captured)event.preventDefault();
      return;
    }
    captured=false;
    event.preventDefault();
    if(direction)move(direction);
  },{passive:false});
  let start=null;
  viewport.addEventListener('touchstart',event=>{
    start=event.touches.length===1?event.touches[0]:null;
  },{passive:true});
  viewport.addEventListener('touchmove',event=>{
    if(!start||event.touches.length!==1){start=null;return}
    const dy=start.clientY-event.touches[0].clientY;
    const dx=start.clientX-event.touches[0].clientX;
    if(Math.abs(dy)<28||Math.abs(dy)<Math.abs(dx)*1.2)return;
    start=null;
    if(event.cancelable)event.preventDefault();
    move(Math.sign(dy));
  },{passive:false});
  for(const name of ['touchend','touchcancel'])viewport.addEventListener(name,()=>{start=null},{passive:true});
}
