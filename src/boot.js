// This runs before the main artwork or tutorial has finished transferring.
// A manual retry keeps the current query and fragment. Never poll or auto-reload.
(()=>{
 const retry=document.createElement('button');
 retry.type='button';
 retry.textContent='加载较慢，点此重试';
 retry.style.cssText='position:fixed;z-index:999;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translateX(-50%);white-space:nowrap;background:#242429;color:#fff;border:1px solid #fff6;border-radius:24px;box-shadow:0 3px 16px #0003;font:500 14px/1.3 system-ui,sans-serif;padding:12px 18px;cursor:pointer';
 retry.onclick=()=>location.reload();
 const timer=setTimeout(()=>{(document.body||document.documentElement).append(retry)},8000);
 document.addEventListener('page-ready',()=>{clearTimeout(timer);retry.remove()},{once:true});
})();
