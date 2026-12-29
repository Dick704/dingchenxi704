'use strict';
// Shared by the two packed galleries. Track one visible original, never a
// thumbnail or a speculative download. A failed request alone cannot start I/O.
function artworkRecovery(beforeRetry, afterRetry) {
  let active = null;
  return function watch(image, host = document.body, placement = 'stage', returnFocus) {
    if (active?.image === image && active?.host === host) return;
    active?.detach();
    active = null;
    if (!image || !image.getAttribute('src')) return;

    let button, pending = false;
    const clear = () => {
      if (!button) return;
      host.classList.remove('artwork-missing');
      button.remove();
      button = null;
    };
    const detach = () => {
      image.removeEventListener('error', failed);
      image.removeEventListener('load', loaded);
      clear();
    };
    const failed = () => {
      if (!image.isConnected || active?.image !== image) return;
      pending = false;
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.title = '原图加载失败';
        button.className = 'retry-artwork';
        button.setAttribute('aria-live', 'polite');
        const y = placement === 'detail' ? 'calc(var(--head) + var(--frame) / 2)' :
                  placement === 'preview' ? '50%' : '73%';
        button.style.cssText = 'position:' + (placement === 'stage' ? 'fixed' : 'absolute') +
          ';left:var(--retry-x,50%);top:var(--retry-y,' + y + ');transform:translate(-50%,-50%);z-index:5;pointer-events:auto;' +
          'white-space:nowrap;background:#242429;color:white;border:1px solid #fff7;' +
          'border-radius:24px;box-shadow:0 3px 16px #0004;font:500 14px/1.3 system-ui,sans-serif;' +
          'min-height:44px;padding:10px 19px;cursor:pointer;touch-action:manipulation';
        button.onkeydown = e => {
          if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
        };
        button.onclick = e => {
          e.stopPropagation();
          if (pending || active?.image !== image || !image.isConnected) return;
          pending = true;
          button.setAttribute('aria-disabled', 'true');
          button.textContent = '正在载入原图…';
          beforeRetry?.(image);
          // Reuse the same URL and cache key. Do not reload the page or poll.
          image.src = image.getAttribute('src');
        };
        host.classList.add('artwork-missing');
        host.append(button);
      }
      button.removeAttribute('aria-disabled');
      button.textContent = '重试原图';
    };
    const loaded = () => {
      if (active?.image !== image || !image.naturalWidth) return;
      const restore = button && document.activeElement === button;
      clear();
      if (restore && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
      if (pending) afterRetry?.(image);
      pending = false;
    };
    active = {image, host, detach};
    image.addEventListener('error', failed);
    image.addEventListener('load', loaded);
    // Preload and HTML images can fail before the application starts.
    if (image.complete && !image.naturalWidth) failed();
  };
}
