'use strict';
const logo = "                              \n          ⢤⡀     ⣀⢀           \n       ⢤⠤⠤⠬⠿⠤⠤⠶⠄⢰⡟ ⠹⣦         \n        ⣶⠔⢦⣴⠟⢸⡖ ⣾⠥⠤⢤⡭⠴⠷       \n        ⣿⢀⠜⠙⣷⢸⡇⣸⢿  ⢸⡇⢀        \n        ⡿⠒⠒⣶⠚⠺⢣⠇⢸⠓⠒⢻⡗⠛⠓       \n       ⢾⡿⠶⠶⣿⡶⠶⣷ ⢸⣀⣀⣸⣇⣠⡄       \n       ⢸⡇⣤⣤⡿⠼⣦⣿ ⢸⠉⠉⢹⡏⠉⠁       \n       ⢸⡇⠈ ⢀⡀⠁⣿ ⣸⣀⣀⣸⣇⣀⣤⡀      \n       ⠘⠃   ⠉⠛⠋ ⠿⠁            \n                              \n         ⢠⣄  ⢀⡀     ⣀         \n         ⢸⡇  ⢸⡏⠉⠉⠉⠉⠉⣿⠁        \n        ⡄⢸⡷⣦⡀⢸⡧⠤⠤⠤⠤⠤⣿         \n       ⣰⡇⢸⡇⠈⠁⢸⡇     ⣿         \n      ⠈⠉ ⢸⡇  ⢸⡟⠛⣟⠛⠛⠛⠟⣄        \n         ⢸⡇  ⢸⡇ ⠸⣄ ⣠⠞⠋⠁       \n         ⢸⡇  ⢸⡇  ⠙⣯⡀          \n         ⢸⡇  ⢸⣇⡤⠖⠁⠈⠻⣶⣤⣄       \n         ⠸⠃  ⠛⠋      ⠁        \n                              \n         ⠐⣶  ⣀⣀⣀⣀⣀⣀⣀⣀⣠⣄       \n          ⣿  ⢀  ⣿ ⢸⡇ ⢀        \n        ⣠ ⣿⣰⠟⢸⡏⢉⡿⠉⢹⡏⠉⣿⠃       \n       ⢀⡿⢸⡿⠁ ⢸⡧⠞⠁ ⠘⠷⠶⣿        \n       ⠛⠁⢸⡇  ⠸⠛⠛⠛⣿⡛⠛⠛⠿        \n         ⢸⡷⣄⡀⢀⣀⣀⣀⣿⣁⣀⣠⣄        \n        ⢀⡟ ⠸⡷⠈⠁  ⣿⠁           \n       ⢠⠞   ⢀⣀⣀⣀⣀⣿⣄⣀⣀⣠⣦⡀      \n       ⠁                      \n";
function mountTerminal(host, wallpaperURL, ansiLogo) {
  const root = host.shadowRoot || host.attachShadow({mode: 'open'});
  root.innerHTML = `
    <style>
      * { box-sizing: border-box }
      .space {
        position: absolute;
        inset: max(70px, calc(env(safe-area-inset-top) + 48px)) clamp(14px, 4vw, 84px)
               max(5vh, env(safe-area-inset-bottom)) clamp(14px, 4vw, 84px);
        display: grid;
        place-items: center;
        container: stage / size;
        color: #d8e0dc;
        font: normal 400 16px/1.25 Menlo, "JetBrains Mono", "Maple Mono NF CN",
          "PingFang SC", "Microsoft Yahei", monospace;
        letter-spacing: normal;
        text-align: left;
        text-transform: none;
        user-select: none;
      }
      .window {
        width: min(100cqw, 171.58cqh, 1830px);
        aspect-ratio: 1280 / 746;
        container: terminal / inline-size;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-radius: clamp(9px, 1.1vw, 18px);
        background: #0b090a;
        box-shadow: 0 0 0 1px #c7d8d23d, 0 3px 12px #0005, 0 24px 62px #0009;
      }
      .bar {
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        height: clamp(24px, 2.75cqw, 46px);
        font: 500 clamp(10px, 1cqw, 16px)/1.1 -apple-system, "PingFang SC", sans-serif;
        color: #bac2be;
        background: linear-gradient(#161717, #0e1010);
        border-bottom: 1px solid #2f3735;
      }
      .lights {
        position: absolute;
        left: max(10px, 1.1cqw);
        width: clamp(8px, 1cqw, 15px);
        aspect-ratio: 1;
        border-radius: 50%;
        background: #ff6058;
        box-shadow: clamp(14px, 1.6cqw, 24px) 0 #ffbc32, clamp(28px, 3.2cqw, 48px) 0 #2fc840;
      }
      .pane {
        position: relative;
        flex: 1;
        isolation: isolate;
        font-size: max(10px, 1.22cqw);
        line-height: 1.3;
        overflow: hidden;
      }
      .art, .pane::before {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        z-index: -2;
      }
      .pane::before {
        content: "";
        z-index: -1;
        background: radial-gradient(ellipse 36% 38% at 38% 5%, #060b0cf0 -40%, transparent 95%),
                    linear-gradient(0deg, #07090aa8, transparent 16%);
      }
      .seal {
        position: absolute;
        top: 3.6%;
        left: 1.7%;
        width: 24.2%;
        height: 80%;
        fill: #c7d8d2;
      }
      .info {
        position: absolute;
        top: 2.6%;
        left: 28.25%;
        text-shadow: 0 1px 3px #000c;
        white-space: nowrap;
      }
      .name { color: #c7d8d2; font-weight: 600; letter-spacing: .035em }
      dl {
        display: grid;
        grid-template-columns: 5.5em auto;
        margin: .3em 0 0;
      }
      dt { color: #93b3ad; font-weight: 600; letter-spacing: .18em }
      dd { margin: 0; padding-left: 1em; border-left: 1px solid #526661 }
      .prompt {
        position: absolute;
        left: 1.7%;
        bottom: 3.5%;
        color: #93b3ad;
        font-weight: 500;
        text-shadow: 0 1px 2px #000;
      }
      .prompt b { color: #c7d8d2; font-weight: 600 }
      .prompt span { color: #d9c08a }
      .prompt::after {
        content: "";
        display: inline-block;
        width: max(1px, .085em);
        height: 1.04em;
        margin-left: .7em;
        background: #7fa8b8;
        vertical-align: -.14em;
      }
      @container stage (max-aspect-ratio: 6/5) {
        .window { width: min(100cqw, 79cqh); aspect-ratio: .79 }
        .art { object-position: 84% center }
        .pane { font-size: clamp(11px, 3.08cqw, 19px) }
        .pane::before {
          background: linear-gradient(0deg, #080a0b 0%, #080a0bcb 21%, transparent 55%),
                      linear-gradient(90deg, #07090ae8 0%, #07090a9c 21%, transparent 65%);
        }
        .seal { top: 4%; left: 0; width: 34%; height: 45% }
        .info { left: 7%; top: auto; bottom: 12%; line-height: 1.45 }
        .prompt { left: 7%; bottom: 4% }
      }
      @container stage (max-aspect-ratio: 2/3) {
        .window { width: min(100cqw, 62cqh); aspect-ratio: .62 }
        .seal { height: 39% }
        .info { bottom: 13%; line-height: 1.58 }
      }
    </style>
    <div class="space">
      <div class="window" role="img" aria-label="离恨烟终端主题预览，左侧是離恨煙点阵标志和主题信息，右侧是公孙离水墨画。">
        <div class="bar"><span class="lights"></span>离恨烟 · 终端主题预览</div>
        <div class="pane">
          <img class="art" alt="" draggable="false">
          <svg class="seal" viewBox="0 0 60 120" preserveAspectRatio="none" aria-hidden="true"><path/></svg>
          <div class="info">
            <div class="name">離恨煙 / LI HEN YAN</div>
            <dl>
              <dt>终端</dt><dd>Ghostty</dd>
              <dt>主题引擎</dt><dd>Kiseki</dd>
              <dt>版本</dt><dd>2.0.0</dd>
              <dt>字体</dt><dd>Menlo · Maple Mono</dd>
              <dt>配色</dt><dd>水墨 · 灰青 · 暖金</dd>
              <dt>光效</dt><dd>墨雾 · 金饰微光</dd>
            </dl>
          </div>
          <div class="prompt"><b>離恨煙</b>&nbsp; ~ &nbsp;<span>❯</span></div>
        </div>
      </div>
    </div>`;
  root.querySelector('.art').src = wallpaperURL;

  // Braille dots are numbered down the two columns, with dots 7 and 8 on row four.
  // Draw one SVG path so the seal has the same proportions on systems without Menlo.
  const rows = String(ansiLogo).replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/);
  const masks = [1, 8, 2, 16, 4, 32, 64, 128];
  const dots = [];
  rows.slice(0, 30).forEach((row, y) => {
    Array.from(row).slice(0, 30).forEach((cell, x) => {
      const value = cell.codePointAt(0) - 0x2800;
      if (value <= 0 || value > 255) return;
      masks.forEach((mask, i) => {
        if (!(value & mask)) return;
        const cx = x * 2 + (i % 2) + .25;
        const cy = y * 4 + (i >> 1) + .5;
        dots.push('M' + cx + ' ' + cy + 'a.25.25 0 1 0 .5 0a.25.25 0 1 0 -.5 0Z');
      });
    });
  });
  root.querySelector('.seal path').setAttribute('d', dots.join(''));
}
