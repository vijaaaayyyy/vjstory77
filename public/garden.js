/* VJ Story garden — standalone public script, no Vite imports or dependencies. */
(() => {
  "use strict";
  const boot = () => {
    const landing = document.getElementById("landing");
    if (!landing || landing.dataset.gardenState) return;
    landing.dataset.gardenState = "starting";
    const desktop = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 760px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const css = document.createElement("style");
    css.id = "vj-garden-styles";
    css.textContent = `
      #landing { position: relative; isolation: isolate; }
      #landing .vj-garden { position: fixed; inset: -10px; width: calc(100% + 20px); height: calc(100% + 20px); z-index: -1; pointer-events: none; display: none; }
      #landing.vj-garden-on .vj-garden { display: block; }
      #landing.vj-garden-on { background-color: #dae5cc; }
      #landing.vj-garden-on header.head { background-color:transparent; }
      #landing header.head { position: relative; isolation: isolate; overflow: hidden; }
      #landing header.head > .vj-hero-bits { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; display: block; pointer-events: none; }
      #landing header.head > .prompt { position: relative; z-index: 1; }
      #landing header.head > .prompt-art-row { position: relative; z-index: 2; }
      #landing .vj-footer-art { display: inline-block; justify-content: center; align-items: flex-end; margin: 0; padding: 0; position: relative; z-index: 1; }
      #landing .vj-footer-art img { display: block; height: clamp(130px, 22svh, 200px); width: auto; margin: 0 0 -4px; }
      #landing .vj-footer-art + .deep { margin-top: 0 !important; }
      #landing .vj-footer-art + .deep > footer { margin-top: 0 !important; }
      @media (min-width: 760px) {F
        #landing section.lab-section { grid-template-columns: minmax(0,.85fr) minmax(0,1.15fr); }
        #landing section#behind-book.lab-section { grid-template-columns: minmax(0,1.15fr) minmax(0,.85fr); }
        #landing section#behind-book.lab-section > h2,
        #landing section#behind-book.lab-section > p { grid-column: 2; }
        #landing section#behind-book.lab-section > .lab-board { grid-column: 1; grid-row: 1 / span 2; }
      }
      @media (prefers-reduced-motion: no-preference) {
        #landing.vj-garden-on .vj-garden { animation: none; }
        @keyframes vj-garden-breeze { from { transform: translate(-2px,0) scale(1.012) skewX(-.22deg); } to { transform: translate(2px,-2px) scale(1.025) skewX(.22deg); } }
      }
      body.reading #landing .vj-garden, body.reading #landing .vj-hero-bits { display: none !important; }
      body.reading #landing.vj-garden-on { background-color: transparent; }
    `;
    document.head.append(css);

    // The illustration sits against the footer's top border.
    const footer = landing.querySelector(".deep");
    if (footer && !landing.querySelector(".vj-footer-art")) {
      const art = document.createElement("div");
      art.className = "vj-footer-art";
      const img = new Image();
      img.src = "/img/landing/greeter.webp";
      img.alt = "";
      img.loading = "lazy";
      art.append(img);
      footer.before(art);
    }

    // Individual anchored sprites, pre-scaled once per resize.
    const garden = document.createElement("canvas");
    garden.className = "vj-garden";
    garden.setAttribute("aria-hidden", "true");
    landing.prepend(garden);
    const ctx = garden.getContext("2d");
    const bush = new Image(), flowers = new Image();
    let ready = false, flowerReady = false, timer = 0, scale = 1,zoom = 1,seenW = 0,seenH = 0;
    let plants = [], last = null, lastPointer = 0;
    const enabled = () => !document.hidden &&
      !document.body.classList.contains("reading") && ready;
    const hash = n => { const a = Math.sin(n*127.1+311.7)*43758.5453; return a-Math.floor(a); };
    const render = () => {
      if (!enabled()) return;
      const now = performance.now(), t = now/6500;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,garden.width,garden.height);
      for (const p of plants) {
        const growth = Math.min(1, Math.max(0,(now-p.until)/850));
        if (!growth) continue;
        const g = growth*growth*(3-2*growth);
        const wind = reduced.matches ? 0 : .11*Math.sin(t*2.2+p.phase)+.075*Math.sin(t*3.7+p.x*.008);
        ctx.setTransform(scale*p.flip*g,0,scale*wind*g,scale*g,scale*p.x,scale*p.y);
        ctx.drawImage(p.sprite,-p.sprite.width/2,-p.sprite.height);
      }
      ctx.setTransform(1,0,0,1,0,0);
    };
    const tick = () => {
      timer = 0;
      if (!enabled()) return;
      render();
      if (!reduced.matches) timer = setTimeout(tick,50);
    };
    const schedule = () => { if (!timer && enabled()) timer=setTimeout(tick,0); };
    const resize = () => {
      if (!enabled() || !ctx) return;
      zoom=innerWidth<760?.6:1; seenW=innerWidth; seenH=innerHeight;
      const vw=(innerWidth+20)/zoom, vh=(innerHeight+20)/zoom;
      scale=Math.min(1,1100/vw,850/vh);
      garden.width=Math.ceil(vw*scale); garden.height=Math.ceil(vh*scale);
      plants=[]; last=null;
      const sprites=new Map();
      const add=(img,x,y,w,n,flip=1)=>{
        w=Math.round(w/16)*16;
        const key=(img===bush?'b':'f')+w;
        let sprite=sprites.get(key);
        if (!sprite) {
          sprite=document.createElement('canvas'); sprite.width=w;
          sprite.height=Math.max(1,Math.round(w*img.naturalHeight/img.naturalWidth));
          sprite.getContext('2d').drawImage(img,0,0,sprite.width,sprite.height);
          sprites.set(key,sprite);
        }
        plants.push({x,y,sprite,flip,phase:hash(n+91)*6.28,until:-Infinity});
      };
      let n=0;
      for(let y=0;y<vh+105;y+=89) for(let x=-60;x<vw+100;x+=108){
        const a=hash(++n), b=hash(n+40), w=190+a*95;
        add(bush,x+(a-.5)*85,y+(b-.5)*56+w*bush.naturalHeight/bush.naturalWidth*.46,w,n,a>.5?-1:1);
      }
      if(flowerReady) for(let y=65,i=0;y<vh;y+=270,i++) for(let x=-55+(i%2)*180;x<vw;x+=410){
        add(flowers,x+135,y+270*flowers.naturalHeight/flowers.naturalWidth,270,++n);
      }
      render(); schedule();
    };
    const sync=()=>{
      const active=enabled(); landing.classList.toggle('vj-garden-on',active);
      if(ready) landing.dataset.gardenState=active?'ready':'paused';
      if(!active){clearTimeout(timer);timer=0;last=null;}
      else if(!plants.length || !garden.width) resize(); else schedule();
    };
    if(ctx){
      bush.onload=()=>{ready=true;sync();};
      bush.onerror=()=>{landing.dataset.gardenState='image-error';};
      flowers.onload=()=>{flowerReady=true;if(enabled())resize();};
      bush.src='/bush.webp'; flowers.src='/img/landing-blossoms.png';
      const brush=(px,py)=>{
        if(!enabled()||reduced.matches)return;
        const now=performance.now(); if(now-lastPointer<35)return;
        const x=(px+10)/zoom, y=(py+10)/zoom;
        const a=last&&now-lastPointer<150?last:{x,y};
        const dx=x-a.x,dy=y-a.y,len=dx*dx+dy*dy;
        for(const p of plants){
          const cy=p.y-p.sprite.height*.5;
          const u=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(cy-a.y)*dy)/len)):0;
          if(Math.hypot(p.x-a.x-u*dx,cy-a.y-u*dy)<95) p.until=now+3500;
        }
        last={x,y};lastPointer=now;schedule();
      };
      addEventListener('pointermove',e=>{if(e.pointerType==='mouse')brush(e.clientX,e.clientY);},{passive:true});
      const touch=e=>brush(e.touches[0].clientX,e.touches[0].clientY);
      addEventListener('touchstart',e=>{last=null;touch(e);},{passive:true});
      addEventListener('touchmove',touch,{passive:true});
      addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!e.relatedTarget)last=null;});{passive:true};
      let resizeTimer;
      addEventListener('resize',()=>{
        if(matchMedia('(pointer: coarse)').matches&&innerWidth===seenW&&Math.abs(innerHeight-seenH)<150)return;
        clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{plants=[];resize();},140);
      },{passive:true});
      reduced.addEventListener('change',()=>{clearTimeout(timer);timer=0;schedule();});
      document.addEventListener('visibilitychange',sync);
      new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
    } else landing.dataset.gardenState='canvas-unavailable';
    // A separate, subtle bottom-left to top-right binary current in the HERO,
    // never over the prompt card. It continues while scroll is idle.
    const hero = landing.querySelector("header.head");
    if (hero) {
      const bits = document.createElement("canvas");
      bits.className = "vj-hero-bits";
      bits.setAttribute("aria-hidden", "true");
      hero.prepend(bits);
      const b = bits.getContext("2d");
      if (!b) return;
      let inView = false, bitTimer = 0, bw = 0, bh = 0;
      const pattern = "01001101011010010110101001100001";
      const paint = () => {
        const w = hero.clientWidth, h = hero.clientHeight;
        if (!w || !h) return;
        if (w !== bw || h !== bh) {
          bw = w; bh = h;
          bits.width = Math.ceil(w * Math.min(1, 1200/w));
          bits.height = Math.ceil(h * Math.min(1, 1200/w));
        }
        const sx = bits.width/bw, sy = bits.height/bh;
        b.setTransform(sx,0,0,sy,0,0);
        b.clearRect(0,0,bw,bh);
        b.font = "500 15px monospace";
        b.textAlign = "center"; b.textBaseline = "middle";
        const phase = reduced.matches ? 0 : performance.now()/2000;
        const n = Math.ceil(Math.hypot(bw,bh)/18);
        const advance = phase*12;
        for (let i=-2; i<n+2; i++) {
          const u = (i + advance%1)/n;
          const x = bw*(-.04 + 1.08*u);
          const y = bh*(.94 - .87*u + .15*Math.sin(u*Math.PI*4));
          const angle = Math.atan2(bh*(-.87 + .15*4*Math.PI*Math.cos(u*Math.PI*4)), bw*1.08);
          const index = ((i-Math.floor(advance))%pattern.length+pattern.length)%pattern.length;
          b.save(); b.translate(x,y); b.rotate(angle);
          b.fillStyle = i%5 ? "#b6d8d8" : "#e5f6c3";
          b.globalAlpha = i%5 ? .68 : .95;
          b.fillText(pattern[index],0,0); b.restore();
        }
      };
      const syncBits = () => {
        clearInterval(bitTimer); bitTimer=0;
        if (!inView || document.hidden || document.body.classList.contains("reading")) return;
        paint();
        if (!reduced.matches) bitTimer=setInterval(paint, 66);
      };
      new IntersectionObserver(([e]) => { inView=e.isIntersecting; syncBits(); }).observe(hero);
      new ResizeObserver(() => { if (inView) paint(); }).observe(hero);
      reduced.addEventListener("change",syncBits);
      document.addEventListener("visibilitychange",syncBits);
      new MutationObserver(syncBits).observe(document.body,{attributes:true,attributeFilter:["class"]});
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, {once:true});
  else boot();
})();
