import{n as e,r as t,t as n}from"./index-Dhbig1Pl.js";var r=9,i=1.5,a=(e,t,n)=>Math.min(n,Math.max(t,e));function o(e,t){let n=document.createElement(`canvas`);return n.width=Math.max(1,Math.round(e)),n.height=Math.max(1,Math.round(t)),n}function s(e,t,n,r,i){let a=e+.5-n/2,o=t+.5-r/2,s=Math.abs(a)-(n/2-i),c=Math.abs(o)-(r/2-i),l=Math.sign(a),u=Math.sign(o);if(s>0&&c>0){let e=Math.hypot(s,c);return{inside:i-e,nx:l*s/e,ny:u*c/e}}return s>c?{inside:i-s,nx:l,ny:0}:{inside:i-c,nx:0,ny:u}}var c=e=>a(Number.parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,0,Math.min(e.offsetWidth,e.offsetHeight)/2);function l(e,t){let n=0,r=0,i=t;for(;i&&i!==e;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}}async function u(e,t=null){let n=new Image;return n.src=/url\("(.+?)"\)/.exec(getComputedStyle(e,t).backgroundImage)?.[1]??``,await n.decode(),n}function d(e,t){let n=e.offsetWidth,r=e.offsetHeight,[i=50,a=50]=getComputedStyle(e).backgroundPosition.split(` `).map(Number.parseFloat),s=Math.max(n/t.naturalWidth,r/t.naturalHeight),c=t.naturalWidth*s,l=t.naturalHeight*s,u=o(n,r),d=u.getContext(`2d`);return d?(d.drawImage(t,(n-c)*(i/100),(r-l)*(a/100),c,l),u):null}function f(e){let t=e;for(let n of[2,4,r]){let r=o(e.width/n,e.height/n),i=r.getContext(`2d`);if(!i)return e;i.imageSmoothingQuality=`high`,i.drawImage(t,0,0,r.width,r.height),t=r}for(let n of[6,3,1]){let r=o(e.width/n,e.height/n),i=r.getContext(`2d`);if(!i)return e;i.imageSmoothingQuality=`high`,i.drawImage(t,0,0,r.width,r.height),t=r}return t}var p=`#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`,m=`#version 300 es
precision highp float;
uniform sampler2D uSharp, uSoft;
uniform vec2 uSize;     // pane, px
uniform vec2 uOrigin;   // pane's corner in the section, px
uniform vec2 uField;    // section, px
uniform float uDpr, uRadius, uCorner, uIndex;
uniform vec2 uTilt;     // -1 to 1 on each axis
uniform vec2 uPoint;    // where the glass is pressed, px
uniform float uPress;   // how deeply
uniform float uSwell;   // 0 at rest, about 1 while lifted, and it overshoots
out vec4 color;

vec3 look(sampler2D map, vec2 px) { return texture(map, px / uField).rgb; }

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 p = px - uSize * 0.5;

  // Distance to the edge of a rounded slab, and the way its rim faces.
  vec2 q = abs(p) - (uSize * 0.5 - uRadius);
  float sd;
  vec2 normal;
  if (q.x > 0.0 && q.y > 0.0) {
    vec2 c = q / uRadius;
    float reach = pow(pow(c.x, uCorner) + pow(c.y, uCorner), 1.0 / uCorner);
    sd = (reach - 1.0) * uRadius;
    normal = normalize(pow(c, vec2(uCorner - 1.0)) + 1e-5) * sign(p);
  } else if (q.x > q.y) {
    sd = q.x - uRadius;
    normal = vec2(sign(p.x), 0.0);
  } else {
    sd = q.y - uRadius;
    normal = vec2(0.0, sign(p.y));
  }
  float inside = max(-sd, 0.0);

  // The rim is a quarter-round. Light meets it at thetaI and leaves bent to thetaT (Snell).
  float rim = min(44.0, min(uSize.x, uSize.y) * 0.42) * (1.0 + 0.22 * uSwell);
  float across = clamp(1.0 - inside / rim, 0.0, 1.0);
  float thetaI = asin(across * across);
  float thetaT = asin(sin(thetaI) / uIndex);
  float bend = tan(thetaI - thetaT);
  float depth = rim * (0.6 + 0.12 * uSwell);

  // Raised side of a tilted slab is thicker, so it bends more.
  float side = 1.0 + 0.2 * dot(uTilt, normal);
  vec2 shift = -normal * bend * depth * side;

  // A tilted slab moves the whole picture behind it.
  shift += uTilt * 8.0;

  // Pressing the glass leaves a broad, soft dip that follows the pointer late.
  vec2 away = px - uPoint;
  float spread = 0.32 * min(uSize.x, 520.0);
  shift -= away / spread * exp(-dot(away, away) / (2.0 * spread * spread)) * 30.0 * uPress;

  vec2 at = uOrigin + px;
  float clear = smoothstep(0.0, 0.75, across);
  float prism = 0.05;
  vec3 sharp = vec3(
    look(uSharp, at + shift * (1.0 - prism)).r,
    look(uSharp, at + shift).g,
    look(uSharp, at + shift * (1.0 + prism)).b);
  vec3 soft = look(uSoft, at + shift);
  vec3 glass = mix(soft, sharp, clear);

  // A thin cream tint, stronger in the middle where the words are.
  // Small panes have words close to the rim, so they carry more of it.
  float small = 1.0 - smoothstep(110.0, 200.0, uSize.y);
  glass = mix(glass, vec3(1.0, 0.985, 0.955), mix(0.68 + 0.08 * small, 0.10 + 0.36 * small, clear));

  // Fresnel: glass seen edge-on reflects more light.
  float fresnel = pow(across, 5.0);
  glass = mix(glass, vec3(1.0), fresnel * 0.16);

  // Glare: a bright streak where the rim faces the light, a weaker one opposite.
  vec2 light = normalize(vec2(-0.6, -0.8) - uTilt * 0.9);
  float facing = dot(normal, light);
  float glare = pow(max(facing, 0.0), 2.5) + 0.55 * pow(max(-facing, 0.0), 3.0);
  float streak = smoothstep(2.6, 0.8, inside) + 0.12 * smoothstep(11.0, 2.0, inside);
  glass += glare * streak * (0.6 + 0.2 * uSwell);

  // A fine dark line holds the edge against a pale page.
  glass *= 1.0 - 0.34 * smoothstep(1.2, 0.2, inside);
  color = vec4(clamp(glass, 0.0, 1.0), 1.0);
}`,h=[`uSharp`,`uSoft`,`uSize`,`uOrigin`,`uField`,`uDpr`,`uRadius`,`uCorner`,`uIndex`,`uTilt`,`uPoint`,`uPress`,`uSwell`];function g(){let e=document.createElement(`canvas`),t=e.getContext(`webgl2`,{alpha:!1,antialias:!1,failIfMajorPerformanceCaveat:!0});if(!t)return null;let n=t.createProgram();for(let[e,r]of[[t.VERTEX_SHADER,p],[t.FRAGMENT_SHADER,m]]){let i=t.createShader(e);if(!i)return null;t.shaderSource(i,r),t.compileShader(i),t.attachShader(n,i)}if(t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))return console.warn(`Liquid glass is off:`,t.getProgramInfoLog(n)),null;t.useProgram(n),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let r=t.getAttribLocation(n,`at`);t.enableVertexAttribArray(r),t.vertexAttribPointer(r,2,t.FLOAT,!1,0,0);let a=Object.fromEntries(h.map(e=>[e,t.getUniformLocation(n,e)]));return t.uniform1i(a.uSharp,0),t.uniform1i(a.uSoft,1),t.uniform1f(a.uIndex,i),t.uniform1f(a.uCorner,CSS.supports(`corner-shape`,`squircle`)?4:2),{gl:t,tallest:Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE)),texture(e,n=!1){let r=t.createTexture();t.bindTexture(t.TEXTURE_2D,r),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e);for(let[e,r]of[[t.TEXTURE_MIN_FILTER,t.LINEAR],[t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE],[t.TEXTURE_WRAP_T,n?t.REPEAT:t.CLAMP_TO_EDGE]])t.texParameteri(t.TEXTURE_2D,e,r);return r},draw(n,r){let{scene:i,face:o,width:s,height:c,radius:l,left:u,top:d}=n;if(!i?.sharp||!o||t.isContextLost())return;let{currentCSSZoom:f=1}=n.element,p=Math.min((window.devicePixelRatio||1)*f,2.5),m=Math.round(s*p),h=Math.round(c*p);e.width<m&&(e.width=m),e.height<h&&(e.height=h),t.viewport(0,0,m,h),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,i.sharp),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,i.soft),t.uniform2f(a.uSize,s,c),t.uniform2f(a.uOrigin,u,d),t.uniform2f(a.uField,i.width,i.height),t.uniform1f(a.uDpr,p),t.uniform1f(a.uRadius,Math.max(l,1)),t.uniform2f(a.uTilt,r.x,r.y),t.uniform2f(a.uPoint,r.pointX,r.pointY),t.uniform1f(a.uPress,r.press),t.uniform1f(a.uSwell,r.lift),t.drawArrays(t.TRIANGLES,0,3);let g=o.getContext(`2d`,{alpha:!1});g&&((o.width!==m||o.height!==h)&&(o.width=m,o.height=h),g.drawImage(e,0,e.height-h,m,h,0,0,m,h))}}}var _={x:[95,14],y:[95,14],lift:[120,13],pointX:[60,13],pointY:[60,13],press:[80,14]},v={x:0,y:0,lift:0,pointX:0,pointY:0,press:0},y=Object.keys(v);function b(e){let t={...v},n={...v},r={...v},i=0,o=0,s=c=>{let l=a((c-o)/1e3,.001,.05);o=c;let u=!1;for(;l>0;){let e=Math.min(l,.008);l-=e;for(let i of y){let[a,o]=_[i];r[i]+=((n[i]-t[i])*a-r[i]*o)*e,t[i]+=r[i]*e}}for(let e of y){let i=e===`pointX`||e===`pointY`?.5:.002;(Math.abs(n[e]-t[e])>i||Math.abs(r[e])>i*5)&&(u=!0)}u||Object.assign(t,n),e(t),i=u?requestAnimationFrame(s):0};return{now:t,to(e){Object.assign(n,e),!i&&(o=performance.now(),i=requestAnimationFrame(s))},stop:()=>cancelAnimationFrame(i)}}function ee(e,t,n){let{element:r}=e,i=Number(r.getAttribute(`data-tilt`))||3.4,o=b(n=>{let a=Math.hypot(n.x,n.y)*i,o=a<.01&&Math.abs(n.lift)<.002;r.style.rotate=o?``:`${-n.y} ${n.x} 0 ${a.toFixed(3)}deg`,r.style.translate=o?``:`0 ${(-9*n.lift).toFixed(2)}px ${(26*n.lift).toFixed(2)}px`,e.motion=n,e.face&&t?.draw(e,n)}),s={passive:!0,signal:n},c,l=e=>(c??=r.getBoundingClientRect(),{x:a((e.clientX-c.left)/c.width,0,1),y:a((e.clientY-c.top)/c.height,0,1)});return r.addEventListener(`pointerenter`,t=>{if(t.pointerType!==`mouse`)return;c=r.getBoundingClientRect();let{x:n,y:i}=l(t);o.now.press<.05&&(o.now.pointX=n*e.width,o.now.pointY=i*e.height),o.to({lift:1,press:1})},s),r.addEventListener(`pointermove`,t=>{if(t.pointerType!==`mouse`)return;let{x:n,y:r}=l(t);o.to({x:n*2-1,y:r*2-1,pointX:n*e.width,pointY:r*e.height})},s),r.addEventListener(`pointerleave`,()=>o.to({x:0,y:0,lift:0,press:0}),s),o}function x(e){e.face||(e.face=document.createElement(`canvas`),e.face.className=`glass-face`,e.face.setAttribute(`aria-hidden`,`true`),e.element.prepend(e.face))}function S(e,t,n){let{gl:i}=n,a={width:0,height:0,sharp:null,soft:null},s=0,d=!0,f=()=>{if(!a.sharp)return;let r=Math.max(e.offsetWidth,1100),i=Number.parseFloat(getComputedStyle(e,`::before`).top)||0,o=a.width!==r;a.width=r,a.height=r*s;for(let s of t){let{element:t}=s;o&&delete s.scene;let u=t.getBoundingClientRect();if(u.bottom<-window.innerHeight||u.top>window.innerHeight*2)continue;let d=l(e,t),f={left:d.left+(r-e.offsetWidth)/2,top:d.top-i,width:t.offsetWidth,height:t.offsetHeight,radius:c(t)};s.scene&&Object.keys(f).every(e=>s[e]===f[e])||(Object.assign(s,f,{scene:a}),x(s),n.draw(s,s.motion??v),t.dataset.glassReady=``)}},p=new ResizeObserver(f),m=new IntersectionObserver(f,{rootMargin:`90% 0px`});return(async()=>{let i=await u(e,`::before`);s=i.naturalHeight/i.naturalWidth;let c=Math.min(i.naturalHeight,n.tallest),l=Math.round(c/s),h=e=>({resizeWidth:Math.round(l/e),resizeHeight:Math.round(c/e),resizeQuality:`high`}),[g,_]=await Promise.all([createImageBitmap(i,h(1)),createImageBitmap(i,h(r*1.4))]);if(!d)return;let v=o(_.width,_.height);v.getContext(`2d`)?.drawImage(_,0,0);for(let e=0;e<2;e++){let e=o(v.width*2,v.height*2),t=e.getContext(`2d`);t&&(t.imageSmoothingQuality=`high`),t?.drawImage(v,0,0,e.width,e.height),v=e}a.sharp=n.texture(g,!0),a.soft=n.texture(v,!0),g.close(),_.close(),f(),p.observe(e);for(let{element:e}of t)p.observe(e),m.observe(e)})().catch(()=>{}),()=>{d=!1,p.disconnect(),m.disconnect(),i.deleteTexture(a.sharp),i.deleteTexture(a.soft);for(let e of t)e.face?.remove(),delete e.element.dataset.glassReady}}function C(e,t,n,r){let{gl:i}=n,a={width:0,height:0,sharp:null,soft:null},s=0,u=!0,p=async()=>{let s=await r;if(!u)return;let p=d(e,s);if(!p)return;let m=f(p),h=o(p.width/3,p.height/3);h.getContext(`2d`)?.drawImage(m,0,0,h.width,h.height),i.deleteTexture(a.sharp),i.deleteTexture(a.soft),a.sharp=n.texture(p),a.soft=n.texture(h),a.width=e.offsetWidth,a.height=e.offsetHeight;for(let r of t){let{element:t}=r;Object.assign(r,l(e,t),{scene:a,width:t.offsetWidth,height:t.offsetHeight,radius:c(t)}),x(r),n.draw(r,r.motion??v),t.dataset.glassReady=``}},m=new ResizeObserver(()=>{window.clearTimeout(s),s=window.setTimeout(()=>void p().catch(()=>{}),a.sharp?160:0)});return m.observe(e),()=>{u=!1,window.clearTimeout(s),m.disconnect();for(let e of t)e.face?.remove(),delete e.element.dataset.glassReady}}var w=`http://www.w3.org/2000/svg`;function T(e,t,n){let r=document.createElementNS(w,e);for(let[e,n]of Object.entries(t))r.setAttribute(e,String(n));return n?.appendChild(r),r}function te(){if(!window.matchMedia(`(hover: hover)`).matches)return!1;let{userAgentData:e}=navigator;return e?e.brands.some(({brand:e})=>e===`Chromium`):/Chrome\//.test(navigator.userAgent)}function E(e){let t=T(`svg`,{width:0,height:0,"aria-hidden":`true`});t.setAttribute(`style`,`position:absolute;pointer-events:none`);let n=T(`filter`,{id:`live-glass`,x:0,y:0,filterUnits:`userSpaceOnUse`,primitiveUnits:`userSpaceOnUse`,"color-interpolation-filters":`sRGB`},t),r=T(`feImage`,{x:0,y:0,preserveAspectRatio:`none`,result:`map`},n);T(`feDisplacementMap`,{in:`SourceGraphic`,in2:`map`,xChannelSelector:`R`,yChannelSelector:`G`,scale:36,result:`bent`},n),T(`feGaussianBlur`,{in:`bent`,stdDeviation:8,result:`soft`},n),T(`feColorMatrix`,{in:`map`,values:`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0`,result:`rim`},n),T(`feComposite`,{in:`bent`,in2:`rim`,operator:`in`,result:`clear`},n),T(`feComposite`,{in:`clear`,in2:`soft`,operator:`over`},n),document.body.appendChild(t);let l=new ResizeObserver(()=>{let t=e.offsetWidth,l=e.offsetHeight,u=o(t,l),d=u.getContext(`2d`);if(!t||!l||!d)return;let f=d.createImageData(t,l),p=c(e),m=l*.36;for(let e=0,n=0;e<l;e++)for(let r=0;r<t;r++,n+=4){let{inside:o,nx:c,ny:u}=s(r,e,t,l,p),d=a(1-o/m,0,1),h=Math.asin(d**2),g=a(Math.tan(h-Math.asin(Math.sin(h)/i))*m*.75/18,0,1)*127.5;f.data[n]=127.5-c*g,f.data[n+1]=127.5-u*g,f.data[n+2]=255*a(d*1.5,0,1),f.data[n+3]=255}d.putImageData(f,0,0);for(let e of[n,r])e.setAttribute(`width`,String(t)),e.setAttribute(`height`,String(l));r.setAttribute(`href`,u.toDataURL())});return l.observe(e),e.style.setProperty(`backdrop-filter`,`url(#live-glass) saturate(1.5)`),()=>{l.disconnect(),t.remove(),e.style.removeProperty(`backdrop-filter`)}}function ne(){let e=new AbortController,t=[()=>e.abort()],n=g(),r={width:0,height:0,radius:0,left:0,top:0},i=[...document.querySelectorAll(`[data-glass=pane],[data-tilt]`)].map(e=>({element:e,...r}));if(window.matchMedia(`(hover: hover) and (prefers-reduced-motion: no-preference)`).matches)for(let r of i)t.push(ee(r,n,e.signal).stop);if(n){let e=new Map;for(let t of i){if(t.element.dataset.glass!==`pane`)continue;let n=t.element.closest(`[data-painting],.scenery`);n&&e.set(n,[...e.get(n)??[],t])}for(let[r,i]of e)t.push(r.matches(`.scenery`)?S(r,i,n):C(r,i,n,u(r)));t.push(()=>n.gl.getExtension(`WEBGL_lose_context`)?.loseContext())}let a=document.querySelector(`[data-glass=live]`);return a&&te()&&t.push(E(a)),()=>t.forEach(e=>e())}function re(e){let t=[],n=0,r=0,i=0,a=0,o=a=>{if(r&&(t.push(a-r),n+=a-r),r=a,t.length>=50||t.length>=6&&n>1200){c(),(t.sort((e,t)=>e-t)[t.length>>1]??0)>36&&e();return}i=requestAnimationFrame(o)},s=()=>{i||=requestAnimationFrame(o),window.clearTimeout(a),a=window.setTimeout(()=>{cancelAnimationFrame(i),i=r=0},120)},c=()=>{window.removeEventListener(`scroll`,s),window.clearTimeout(a),cancelAnimationFrame(i)};return window.addEventListener(`scroll`,s,{passive:!0}),c}function D(){let e=document.documentElement;if(e.classList.contains(`lite`))return()=>{};let t=()=>{},n=0,r=()=>{n=window.setTimeout(()=>{let n=ne(),r=re(()=>{n(),e.classList.add(`lite`)});t=()=>{r(),n()}},60)};return document.readyState===`complete`?r():window.addEventListener(`load`,r,{once:!0}),()=>{window.removeEventListener(`load`,r),window.clearTimeout(n),t()}}function O(){let e=e=>{let t=e.target?.closest(`a[href]`);if(!t||t.origin!==location.origin||t.pathname===location.pathname)return;let n=t.closest(`[data-glass=pane],.shot`);n&&(n.style.viewTransitionName=`opened`)},t=()=>{for(let e of document.querySelectorAll(`[data-glass=pane],.shot`))e.style.viewTransitionName=``};return document.addEventListener(`click`,e),window.addEventListener(`pageshow`,t),()=>{document.removeEventListener(`click`,e),window.removeEventListener(`pageshow`,t)}}function k(e,t){let n=document.referrer&&new URL(document.referrer);!n||n.origin!==location.origin||n.pathname!==new URL(t,location.href).pathname||(e.preventDefault(),history.back())}var A=t(e(),1),j={firstName:`HARJAP`,lastName:`SINGH BHATTI`,displayName:`Harjap Singh Bhatti`,tagline:`Business student. Curious about data, people and how businesses grow.`,subTagline:`I study business at MAHE. For one project, I analyzed 2,154 job postings to see which skills aspiring analysts should learn first.`},M={eyebrow:`About`,heading:`A bit about how I got here.`,paragraphs:[`I’m a business student who got interested in data almost by accident — a spreadsheet exercise that turned into a genuine habit of asking “why does this number look like that?”. I’m still early in figuring out exactly where that curiosity leads, and I’m fine with that.`,`Most of what I know so far, I’ve learned by actually doing it: internships, course projects, a dataset I didn’t fully understand until I’d spent a weekend inside it. I’d rather try something and get it half-right than wait until I feel ready.`,`Outside of coursework, I like understanding how businesses actually make decisions — not the textbook version, the real one, with incomplete data and people involved. That’s the thread running through most of what’s on this page.`]},ie={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_INTERNSHIPS_PAGE??`/internships/`,ae=[{id:`bba`,period:`Ongoing`,role:`Bachelor of Business Administration`,org:`Manipal School of Commerce & Economics, Manipal Academy of Higher Education`,kind:`education`,note:`Working through the fundamentals of business — strategy, finance, marketing, operations — while looking for where data and analytics fit in.`},{id:`jv-shetty`,period:`One month`,role:`Retail Business Analytics Intern`,org:`J.V. Shetty Mart`,mode:`Remote`,kind:`internship`,note:`A short, focused internship looking at retail sales patterns and putting together basic reporting from real store data.`},{id:`sewak`,period:`May – June 2026`,role:`Business & Financial Analytics Intern`,org:`Sewak Financial Advisor`,kind:`internship`,note:`Worked with financial data and advisory processes, and saw first-hand how analysis feeds into decisions made for real clients.`},{id:`ifb`,period:`December 2026 — Ongoing`,role:`Digital Marketing Intern`,org:`IFB Industries Ltd.`,kind:`internship`,note:`Currently learning how digital marketing runs inside a large manufacturing company — from the inside, day to day.`}],oe=[{id:`skill-gap`,kind:`analysis`,title:`Job Market Skill-Gap Analysis`,meta:`Academic project · 2,154 postings analyzed`,description:`Looked through a dataset of 2,154 job postings to see which skills came up most often, and where the gaps between what employers ask for and typical coursework seemed widest.`},{id:`netflix`,kind:`analysis`,title:`Netflix Movies Analysis`,meta:`Excel · Academic project`,description:`An Excel-based academic project exploring a Netflix movies dataset — patterns across genres, ratings and release years.`},{id:`digital-payments`,kind:`proposal`,title:`Digital Payment Convenience & Unplanned Purchases`,meta:`Research proposal`,description:`A research proposal looking at whether the convenience of digital payments influences unplanned purchases among college students.`,status:`Proposal — not yet conducted`},{id:`quick-commerce`,kind:`proposal`,title:`Scarcity Cues in Quick-Commerce & Gen Z Impulse Buying`,meta:`Research proposal`,description:`A proposed study on how scarcity cues used by quick-commerce apps (“only 2 left”, countdown timers) might influence impulse buying among Gen Z shoppers.`,status:`Proposal — not yet conducted`}],se=[`Excel`,`Tableau`,`GA4`,`Adobe Analytics`],N={now:{label:`Right now`,items:[`Working through the Google Data Analytics Professional Certificate`,`Starting out in cybersecurity with courses from Google, IBM and Microsoft`,`Getting hands-on with Excel, Tableau, GA4 and Adobe Analytics`,`Learning digital marketing day-to-day at IFB Industries`]},next:{label:`Next`,items:[`Build more practical analytics and reporting skills, not just theory`,`Put together stronger, more complete projects`,`Learn the basics of networks, risk and security tools`]},later:{label:`Longer term`,items:[`Move toward roles in business analytics, business operations or cybersecurity`,`Get better at turning data into decisions a business can actually use`]}},P=[{id:`ai-experiments`,title:`Local AI experiments`,description:`Small, personal experiments running AI tools on my own machine — mostly to understand how the pieces fit together, not to ship a product.`},{id:`productivity-tools`,title:`Personal productivity tools`,description:`Small versions of my tools for internship logs, tasks and skill planning. Try them and read the code.`}],F={email:`bharjapsinghbhatti@gmail.com`};function I(e){var t,n,r=``;if(typeof e==`string`||typeof e==`number`)r+=e;else if(typeof e==`object`)if(Array.isArray(e)){var i=e.length;for(t=0;t<i;t++)e[t]&&(n=I(e[t]))&&(r&&(r+=` `),r+=n)}else for(n in e)e[n]&&(r&&(r+=` `),r+=n);return r}function L(){for(var e,t,n=0,r=``,i=arguments.length;n<i;n++)(e=arguments[n])&&(t=I(e))&&(r&&(r+=` `),r+=t);return r}var ce=(e,t)=>{let n=Array(e.length+t.length);for(let t=0;t<e.length;t++)n[t]=e[t];for(let r=0;r<t.length;r++)n[e.length+r]=t[r];return n},R=(e,t)=>({classGroupId:e,validator:t}),z=(e=new Map,t=null,n)=>({nextPart:e,validators:t,classGroupId:n}),B=`-`,V=[],le=`arbitrary..`,ue=e=>{let t=pe(e),{conflictingClassGroups:n,conflictingClassGroupModifiers:r}=e;return{getClassGroupId:e=>{if(e.startsWith(`[`)&&e.endsWith(`]`))return fe(e);let n=e.split(B);return de(n,+(n[0]===``&&n.length>1),t)},getConflictingClassGroupIds:(e,t)=>{if(t){let t=r[e],i=n[e];return t?i?ce(i,t):t:i||V}return n[e]||V}}},de=(e,t,n)=>{if(e.length-t===0)return n.classGroupId;let r=e[t],i=n.nextPart.get(r);if(i){let n=de(e,t+1,i);if(n)return n}let a=n.validators;if(a===null)return;let o=t===0?e.join(B):e.slice(t).join(B),s=a.length;for(let e=0;e<s;e++){let t=a[e];if(t.validator(o))return t.classGroupId}},fe=e=>e.slice(1,-1).indexOf(`:`)===-1?void 0:(()=>{let t=e.slice(1,-1),n=t.indexOf(`:`),r=t.slice(0,n);return r?le+r:void 0})(),pe=e=>{let{theme:t,classGroups:n}=e;return me(n,t)},me=(e,t)=>{let n=z();for(let r in e){let i=e[r];he(i,n,r,t)}return n},he=(e,t,n,r)=>{let i=e.length;for(let a=0;a<i;a++){let i=e[a];ge(i,t,n,r)}},ge=(e,t,n,r)=>{if(typeof e==`string`){_e(e,t,n);return}if(typeof e==`function`){ve(e,t,n,r);return}ye(e,t,n,r)},_e=(e,t,n)=>{let r=e===``?t:be(t,e);r.classGroupId=n},ve=(e,t,n,r)=>{if(xe(e)){he(e(r),t,n,r);return}t.validators===null&&(t.validators=[]),t.validators.push(R(n,e))},ye=(e,t,n,r)=>{let i=Object.entries(e),a=i.length;for(let e=0;e<a;e++){let[a,o]=i[e];he(o,be(t,a),n,r)}},be=(e,t)=>{let n=e,r=t.split(B),i=r.length;for(let e=0;e<i;e++){let t=r[e],i=n.nextPart.get(t);i||(i=z(),n.nextPart.set(t,i)),n=i}return n},xe=e=>`isThemeGetter`in e&&e.isThemeGetter===!0,Se=e=>{if(e<1)return{get:()=>void 0,set:()=>{}};let t=0,n=Object.create(null),r=Object.create(null),i=(i,a)=>{n[i]=a,t++,t>e&&(t=0,r=n,n=Object.create(null))};return{get(e){let t=n[e];if(t!==void 0)return t;if((t=r[e])!==void 0)return i(e,t),t},set(e,t){e in n?n[e]=t:i(e,t)}}},Ce=`!`,we=`:`,Te=[],Ee=(e,t,n,r,i)=>({modifiers:e,hasImportantModifier:t,baseClassName:n,maybePostfixModifierPosition:r,isExternal:i}),De=e=>{let{prefix:t,experimentalParseClassName:n}=e,r=e=>{let t=[],n=0,r=0,i=0,a,o=e.length;for(let s=0;s<o;s++){let o=e[s];if(n===0&&r===0){if(o===we){t.push(e.slice(i,s)),i=s+1;continue}if(o===`/`){a=s;continue}}o===`[`?n++:o===`]`?n--:o===`(`?r++:o===`)`&&r--}let s=t.length===0?e:e.slice(i),c=s,l=!1;s.endsWith(Ce)?(c=s.slice(0,-1),l=!0):s.startsWith(Ce)&&(c=s.slice(1),l=!0);let u=a&&a>i?a-i:void 0;return Ee(t,l,c,u)};if(t){let e=t+we,n=r;r=t=>t.startsWith(e)?n(t.slice(e.length)):Ee(Te,!1,t,void 0,!0)}if(n){let e=r;r=t=>n({className:t,parseClassName:e})}return r},Oe=e=>{let t=new Map;return e.orderSensitiveModifiers.forEach((e,n)=>{t.set(e,1e6+n)}),e=>{let n=[],r=[];for(let i=0;i<e.length;i++){let a=e[i],o=a[0]===`[`,s=t.has(a);o||s?(r.length>0&&(r.sort(),n.push(...r),r=[]),n.push(a)):r.push(a)}return r.length>0&&(r.sort(),n.push(...r)),n}},ke=e=>({cache:Se(e.cacheSize),parseClassName:De(e),sortModifiers:Oe(e),postfixLookupClassGroupIds:Ae(e),...ue(e)}),Ae=e=>{let t=Object.create(null),n=e.postfixLookupClassGroups;if(n)for(let e=0;e<n.length;e++)t[n[e]]=!0;return t},je=/\s+/,Me=(e,t)=>{let{parseClassName:n,getClassGroupId:r,getConflictingClassGroupIds:i,sortModifiers:a,postfixLookupClassGroupIds:o}=t,s=[],c=e.trim().split(je),l=``;for(let e=c.length-1;e>=0;--e){let t=c[e],{isExternal:u,modifiers:d,hasImportantModifier:f,baseClassName:p,maybePostfixModifierPosition:m}=n(t);if(u){l=t+(l.length>0?` `+l:l);continue}let h=!!m,g;if(h){g=r(p.substring(0,m));let e=g&&o[g]?r(p):void 0;e&&e!==g&&(g=e,h=!1)}else g=r(p);if(!g){if(!h){l=t+(l.length>0?` `+l:l);continue}if(g=r(p),!g){l=t+(l.length>0?` `+l:l);continue}h=!1}let _=d.length===0?``:d.length===1?d[0]:a(d).join(`:`),v=f?_+Ce:_,y=v+g;if(s.indexOf(y)>-1)continue;s.push(y);let b=i(g,h);for(let e=0;e<b.length;++e){let t=b[e];s.push(v+t)}l=t+(l.length>0?` `+l:l)}return l},Ne=(...e)=>{let t=0,n,r,i=``;for(;t<e.length;)(n=e[t++])&&(r=Pe(n))&&(i&&(i+=` `),i+=r);return i},Pe=e=>{if(typeof e==`string`)return e;let t,n=``;for(let r=0;r<e.length;r++)e[r]&&(t=Pe(e[r]))&&(n&&(n+=` `),n+=t);return n},Fe=(e,...t)=>{let n,r,i,a,o=o=>(n=ke(t.reduce((e,t)=>t(e),e())),r=n.cache.get,i=n.cache.set,a=s,s(o)),s=e=>{let t=r(e);if(t)return t;let a=Me(e,n);return i(e,a),a};return a=o,(...e)=>a(Ne(...e))},Ie=[],H=e=>{let t=t=>t[e]||Ie;return t.isThemeGetter=!0,t},Le=/^\[(?:(\w[\w-]*):)?(.+)\]$/i,Re=/^\((?:(\w[\w-]*):)?(.+)\)$/i,ze=/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/,Be=/^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/,Ve=/\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/,He=/^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/,Ue=/^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/,We=/^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/,U=e=>ze.test(e),W=e=>!!e&&!Number.isNaN(Number(e)),G=e=>!!e&&Number.isInteger(Number(e)),Ge=e=>e.endsWith(`%`)&&W(e.slice(0,-1)),K=e=>Be.test(e),Ke=()=>!0,qe=e=>Ve.test(e)&&!He.test(e),Je=()=>!1,Ye=e=>Ue.test(e),Xe=e=>We.test(e),Ze=e=>!q(e)&&!Y(e),Qe=e=>e.startsWith(`@container`)&&(e[10]===`/`&&e[11]!==void 0||e[11]===`s`&&e[16]!==void 0&&e.startsWith(`-size/`,10)||e[11]===`n`&&e[18]!==void 0&&e.startsWith(`-normal/`,10)),$e=e=>Z(e,mt,Je),q=e=>Le.test(e),J=e=>Z(e,ht,qe),et=e=>Z(e,gt,W),tt=e=>Z(e,vt,Ke),nt=e=>Z(e,_t,Je),rt=e=>Z(e,ft,Je),it=e=>Z(e,pt,Xe),at=e=>Z(e,yt,Ye),Y=e=>Re.test(e),X=e=>Q(e,ht),ot=e=>Q(e,_t),st=e=>Q(e,ft),ct=e=>Q(e,mt),lt=e=>Q(e,pt),ut=e=>Q(e,yt,!0),dt=e=>Q(e,vt,!0),Z=(e,t,n)=>{let r=Le.exec(e);return r?r[1]?t(r[1]):n(r[2]):!1},Q=(e,t,n=!1)=>{let r=Re.exec(e);return r?r[1]?t(r[1]):n:!1},ft=e=>e===`position`||e===`percentage`,pt=e=>e===`image`||e===`url`,mt=e=>e===`length`||e===`size`||e===`bg-size`,ht=e=>e===`length`,gt=e=>e===`number`,_t=e=>e===`family-name`,vt=e=>e===`number`||e===`weight`,yt=e=>e===`shadow`,bt=Fe(()=>{let e=H(`color`),t=H(`font`),n=H(`text`),r=H(`font-weight`),i=H(`tracking`),a=H(`leading`),o=H(`breakpoint`),s=H(`container`),c=H(`spacing`),l=H(`radius`),u=H(`shadow`),d=H(`inset-shadow`),f=H(`text-shadow`),p=H(`drop-shadow`),m=H(`blur`),h=H(`perspective`),g=H(`aspect`),_=H(`ease`),v=H(`animate`),y=()=>[`auto`,`avoid`,`all`,`avoid-page`,`page`,`left`,`right`,`column`],b=()=>[`center`,`top`,`bottom`,`left`,`right`,`top-left`,`left-top`,`top-right`,`right-top`,`bottom-right`,`right-bottom`,`bottom-left`,`left-bottom`],ee=()=>[...b(),Y,q],x=()=>[`auto`,`hidden`,`clip`,`visible`,`scroll`],S=()=>[`auto`,`contain`,`none`],C=()=>[Y,q,c],w=()=>[U,`full`,`auto`,...C()],T=()=>[G,`none`,`subgrid`,Y,q],te=()=>[`auto`,{span:[`full`,G,Y,q]},G,Y,q],E=()=>[G,`auto`,Y,q],ne=()=>[`auto`,`min`,`max`,`fr`,Y,q],re=()=>[`start`,`end`,`center`,`between`,`around`,`evenly`,`stretch`,`baseline`,`center-safe`,`end-safe`],D=()=>[`start`,`end`,`center`,`stretch`,`center-safe`,`end-safe`],O=()=>[`auto`,...C()],k=()=>[U,`auto`,`full`,`dvw`,`dvh`,`lvw`,`lvh`,`svw`,`svh`,`min`,`max`,`fit`,...C()],A=()=>[U,`screen`,`full`,`dvw`,`lvw`,`svw`,`min`,`max`,`fit`,...C()],j=()=>[U,`screen`,`full`,`lh`,`dvh`,`lvh`,`svh`,`min`,`max`,`fit`,...C()],M=()=>[e,Y,q],ie=()=>[...b(),st,rt,{position:[Y,q]}],ae=()=>[`no-repeat`,{repeat:[``,`x`,`y`,`space`,`round`]}],oe=()=>[`auto`,`cover`,`contain`,ct,$e,{size:[Y,q]}],se=()=>[Ge,X,J],N=()=>[``,`none`,`full`,l,Y,q],P=()=>[``,W,X,J],F=()=>[`solid`,`dashed`,`dotted`,`double`],I=()=>[`normal`,`multiply`,`screen`,`overlay`,`darken`,`lighten`,`color-dodge`,`color-burn`,`hard-light`,`soft-light`,`difference`,`exclusion`,`hue`,`saturation`,`color`,`luminosity`],L=()=>[W,Ge,st,rt],ce=()=>[``,`none`,m,Y,q],R=()=>[`none`,W,Y,q],z=()=>[`none`,W,Y,q],B=()=>[W,Y,q],V=()=>[U,`full`,...C()];return{cacheSize:500,theme:{animate:[`spin`,`ping`,`pulse`,`bounce`],aspect:[`video`],blur:[K],breakpoint:[K],color:[Ke],container:[K],"drop-shadow":[K],ease:[`in`,`out`,`in-out`],font:[Ze],"font-weight":[`thin`,`extralight`,`light`,`normal`,`medium`,`semibold`,`bold`,`extrabold`,`black`],"inset-shadow":[K],leading:[`none`,`tight`,`snug`,`normal`,`relaxed`,`loose`],perspective:[`dramatic`,`near`,`normal`,`midrange`,`distant`,`none`],radius:[K],shadow:[K],spacing:[`px`,W],text:[K],"text-shadow":[K],tracking:[`tighter`,`tight`,`normal`,`wide`,`wider`,`widest`]},classGroups:{aspect:[{aspect:[`auto`,`square`,U,q,Y,g]}],container:[`container`],"container-type":[{"@container":[``,`normal`,`size`,Y,q]}],"container-named":[Qe],columns:[{columns:[W,q,Y,s]}],"break-after":[{"break-after":y()}],"break-before":[{"break-before":y()}],"break-inside":[{"break-inside":[`auto`,`avoid`,`avoid-page`,`avoid-column`]}],"box-decoration":[{"box-decoration":[`slice`,`clone`]}],box:[{box:[`border`,`content`]}],display:[`block`,`inline-block`,`inline`,`flex`,`inline-flex`,`table`,`inline-table`,`table-caption`,`table-cell`,`table-column`,`table-column-group`,`table-footer-group`,`table-header-group`,`table-row-group`,`table-row`,`flow-root`,`grid`,`inline-grid`,`contents`,`list-item`,`hidden`],sr:[`sr-only`,`not-sr-only`],float:[{float:[`right`,`left`,`none`,`start`,`end`]}],clear:[{clear:[`left`,`right`,`both`,`none`,`start`,`end`]}],isolation:[`isolate`,`isolation-auto`],"object-fit":[{object:[`contain`,`cover`,`fill`,`none`,`scale-down`]}],"object-position":[{object:ee()}],overflow:[{overflow:x()}],"overflow-x":[{"overflow-x":x()}],"overflow-y":[{"overflow-y":x()}],overscroll:[{overscroll:S()}],"overscroll-x":[{"overscroll-x":S()}],"overscroll-y":[{"overscroll-y":S()}],position:[`static`,`fixed`,`absolute`,`relative`,`sticky`],inset:[{inset:w()}],"inset-x":[{"inset-x":w()}],"inset-y":[{"inset-y":w()}],start:[{"inset-s":w(),start:w()}],end:[{"inset-e":w(),end:w()}],"inset-bs":[{"inset-bs":w()}],"inset-be":[{"inset-be":w()}],top:[{top:w()}],right:[{right:w()}],bottom:[{bottom:w()}],left:[{left:w()}],visibility:[`visible`,`invisible`,`collapse`],z:[{z:[G,`auto`,Y,q]}],basis:[{basis:[U,`full`,`auto`,s,...C()]}],"flex-direction":[{flex:[`row`,`row-reverse`,`col`,`col-reverse`]}],"flex-wrap":[{flex:[`nowrap`,`wrap`,`wrap-reverse`]}],flex:[{flex:[W,U,`auto`,`initial`,`none`,q]}],grow:[{grow:[``,W,Y,q]}],shrink:[{shrink:[``,W,Y,q]}],order:[{order:[G,`first`,`last`,`none`,Y,q]}],"grid-cols":[{"grid-cols":T()}],"col-start-end":[{col:te()}],"col-start":[{"col-start":E()}],"col-end":[{"col-end":E()}],"grid-rows":[{"grid-rows":T()}],"row-start-end":[{row:te()}],"row-start":[{"row-start":E()}],"row-end":[{"row-end":E()}],"grid-flow":[{"grid-flow":[`row`,`col`,`dense`,`row-dense`,`col-dense`]}],"auto-cols":[{"auto-cols":ne()}],"auto-rows":[{"auto-rows":ne()}],gap:[{gap:C()}],"gap-x":[{"gap-x":C()}],"gap-y":[{"gap-y":C()}],"justify-content":[{justify:[...re(),`normal`]}],"justify-items":[{"justify-items":[...D(),`normal`]}],"justify-self":[{"justify-self":[`auto`,...D()]}],"align-content":[{content:[`normal`,...re()]}],"align-items":[{items:[...D(),{baseline:[``,`last`]}]}],"align-self":[{self:[`auto`,...D(),{baseline:[``,`last`]}]}],"place-content":[{"place-content":re()}],"place-items":[{"place-items":[...D(),`baseline`]}],"place-self":[{"place-self":[`auto`,...D()]}],p:[{p:C()}],px:[{px:C()}],py:[{py:C()}],ps:[{ps:C()}],pe:[{pe:C()}],pbs:[{pbs:C()}],pbe:[{pbe:C()}],pt:[{pt:C()}],pr:[{pr:C()}],pb:[{pb:C()}],pl:[{pl:C()}],m:[{m:O()}],mx:[{mx:O()}],my:[{my:O()}],ms:[{ms:O()}],me:[{me:O()}],mbs:[{mbs:O()}],mbe:[{mbe:O()}],mt:[{mt:O()}],mr:[{mr:O()}],mb:[{mb:O()}],ml:[{ml:O()}],"space-x":[{"space-x":C()}],"space-x-reverse":[`space-x-reverse`],"space-y":[{"space-y":C()}],"space-y-reverse":[`space-y-reverse`],size:[{size:k()}],"inline-size":[{inline:[`auto`,...A()]}],"min-inline-size":[{"min-inline":[`auto`,...A()]}],"max-inline-size":[{"max-inline":[`none`,...A()]}],"block-size":[{block:[`auto`,...j()]}],"min-block-size":[{"min-block":[`auto`,...j()]}],"max-block-size":[{"max-block":[`none`,...j()]}],w:[{w:[s,`screen`,...k()]}],"min-w":[{"min-w":[s,`screen`,`none`,...k()]}],"max-w":[{"max-w":[s,`screen`,`none`,`prose`,{screen:[o]},...k()]}],h:[{h:[`screen`,`lh`,...k()]}],"min-h":[{"min-h":[`screen`,`lh`,`none`,...k()]}],"max-h":[{"max-h":[`screen`,`lh`,...k()]}],"font-size":[{text:[`base`,n,X,J]}],"font-smoothing":[`antialiased`,`subpixel-antialiased`],"font-style":[`italic`,`not-italic`],"font-weight":[{font:[r,dt,tt]}],"font-stretch":[{"font-stretch":[`ultra-condensed`,`extra-condensed`,`condensed`,`semi-condensed`,`normal`,`semi-expanded`,`expanded`,`extra-expanded`,`ultra-expanded`,Ge,q]}],"font-family":[{font:[ot,nt,t]}],"font-features":[{"font-features":[q]}],"fvn-normal":[`normal-nums`],"fvn-ordinal":[`ordinal`],"fvn-slashed-zero":[`slashed-zero`],"fvn-figure":[`lining-nums`,`oldstyle-nums`],"fvn-spacing":[`proportional-nums`,`tabular-nums`],"fvn-fraction":[`diagonal-fractions`,`stacked-fractions`],tracking:[{tracking:[i,Y,q]}],"line-clamp":[{"line-clamp":[W,`none`,Y,et]}],leading:[{leading:[a,...C()]}],"list-image":[{"list-image":[`none`,Y,q]}],"list-style-position":[{list:[`inside`,`outside`]}],"list-style-type":[{list:[`disc`,`decimal`,`none`,Y,q]}],"text-alignment":[{text:[`left`,`center`,`right`,`justify`,`start`,`end`]}],"placeholder-color":[{placeholder:M()}],"text-color":[{text:M()}],"text-decoration":[`underline`,`overline`,`line-through`,`no-underline`],"text-decoration-style":[{decoration:[...F(),`wavy`]}],"text-decoration-thickness":[{decoration:[W,`from-font`,`auto`,Y,J]}],"text-decoration-color":[{decoration:M()}],"underline-offset":[{"underline-offset":[W,`auto`,Y,q]}],"text-transform":[`uppercase`,`lowercase`,`capitalize`,`normal-case`],"text-overflow":[`truncate`,`text-ellipsis`,`text-clip`],"text-wrap":[{text:[`wrap`,`nowrap`,`balance`,`pretty`]}],indent:[{indent:C()}],"tab-size":[{tab:[G,Y,q]}],"vertical-align":[{align:[`baseline`,`top`,`middle`,`bottom`,`text-top`,`text-bottom`,`sub`,`super`,Y,q]}],whitespace:[{whitespace:[`normal`,`nowrap`,`pre`,`pre-line`,`pre-wrap`,`break-spaces`]}],break:[{break:[`normal`,`words`,`all`,`keep`]}],wrap:[{wrap:[`break-word`,`anywhere`,`normal`]}],hyphens:[{hyphens:[`none`,`manual`,`auto`]}],content:[{content:[`none`,Y,q]}],"bg-attachment":[{bg:[`fixed`,`local`,`scroll`]}],"bg-clip":[{"bg-clip":[`border`,`padding`,`content`,`text`]}],"bg-origin":[{"bg-origin":[`border`,`padding`,`content`]}],"bg-position":[{bg:ie()}],"bg-repeat":[{bg:ae()}],"bg-size":[{bg:oe()}],"bg-image":[{bg:[`none`,{linear:[{to:[`t`,`tr`,`r`,`br`,`b`,`bl`,`l`,`tl`]},G,Y,q],radial:[``,Y,q],conic:[G,Y,q]},lt,it]}],"bg-color":[{bg:M()}],"gradient-from-pos":[{from:se()}],"gradient-via-pos":[{via:se()}],"gradient-to-pos":[{to:se()}],"gradient-from":[{from:M()}],"gradient-via":[{via:M()}],"gradient-to":[{to:M()}],rounded:[{rounded:N()}],"rounded-s":[{"rounded-s":N()}],"rounded-e":[{"rounded-e":N()}],"rounded-t":[{"rounded-t":N()}],"rounded-r":[{"rounded-r":N()}],"rounded-b":[{"rounded-b":N()}],"rounded-l":[{"rounded-l":N()}],"rounded-ss":[{"rounded-ss":N()}],"rounded-se":[{"rounded-se":N()}],"rounded-ee":[{"rounded-ee":N()}],"rounded-es":[{"rounded-es":N()}],"rounded-tl":[{"rounded-tl":N()}],"rounded-tr":[{"rounded-tr":N()}],"rounded-br":[{"rounded-br":N()}],"rounded-bl":[{"rounded-bl":N()}],"border-w":[{border:P()}],"border-w-x":[{"border-x":P()}],"border-w-y":[{"border-y":P()}],"border-w-s":[{"border-s":P()}],"border-w-e":[{"border-e":P()}],"border-w-bs":[{"border-bs":P()}],"border-w-be":[{"border-be":P()}],"border-w-t":[{"border-t":P()}],"border-w-r":[{"border-r":P()}],"border-w-b":[{"border-b":P()}],"border-w-l":[{"border-l":P()}],"divide-x":[{"divide-x":P()}],"divide-x-reverse":[`divide-x-reverse`],"divide-y":[{"divide-y":P()}],"divide-y-reverse":[`divide-y-reverse`],"border-style":[{border:[...F(),`hidden`,`none`]}],"divide-style":[{divide:[...F(),`hidden`,`none`]}],"border-color":[{border:M()}],"border-color-x":[{"border-x":M()}],"border-color-y":[{"border-y":M()}],"border-color-s":[{"border-s":M()}],"border-color-e":[{"border-e":M()}],"border-color-bs":[{"border-bs":M()}],"border-color-be":[{"border-be":M()}],"border-color-t":[{"border-t":M()}],"border-color-r":[{"border-r":M()}],"border-color-b":[{"border-b":M()}],"border-color-l":[{"border-l":M()}],"divide-color":[{divide:M()}],"outline-style":[{outline:[...F(),`none`,`hidden`]}],"outline-offset":[{"outline-offset":[W,Y,q]}],"outline-w":[{outline:[``,W,X,J]}],"outline-color":[{outline:M()}],shadow:[{shadow:[``,`none`,u,ut,at]}],"shadow-color":[{shadow:M()}],"inset-shadow":[{"inset-shadow":[`none`,d,ut,at]}],"inset-shadow-color":[{"inset-shadow":M()}],"ring-w":[{ring:P()}],"ring-w-inset":[`ring-inset`],"ring-color":[{ring:M()}],"ring-offset-w":[{"ring-offset":[W,J]}],"ring-offset-color":[{"ring-offset":M()}],"inset-ring-w":[{"inset-ring":P()}],"inset-ring-color":[{"inset-ring":M()}],"text-shadow":[{"text-shadow":[`none`,f,ut,at]}],"text-shadow-color":[{"text-shadow":M()}],opacity:[{opacity:[W,Y,q]}],"mix-blend":[{"mix-blend":[...I(),`plus-darker`,`plus-lighter`]}],"bg-blend":[{"bg-blend":I()}],"mask-clip":[{"mask-clip":[`border`,`padding`,`content`,`fill`,`stroke`,`view`]},`mask-no-clip`],"mask-composite":[{mask:[`add`,`subtract`,`intersect`,`exclude`]}],"mask-image-linear-pos":[{"mask-linear":[W]}],"mask-image-linear-from-pos":[{"mask-linear-from":L()}],"mask-image-linear-to-pos":[{"mask-linear-to":L()}],"mask-image-linear-from-color":[{"mask-linear-from":M()}],"mask-image-linear-to-color":[{"mask-linear-to":M()}],"mask-image-t-from-pos":[{"mask-t-from":L()}],"mask-image-t-to-pos":[{"mask-t-to":L()}],"mask-image-t-from-color":[{"mask-t-from":M()}],"mask-image-t-to-color":[{"mask-t-to":M()}],"mask-image-r-from-pos":[{"mask-r-from":L()}],"mask-image-r-to-pos":[{"mask-r-to":L()}],"mask-image-r-from-color":[{"mask-r-from":M()}],"mask-image-r-to-color":[{"mask-r-to":M()}],"mask-image-b-from-pos":[{"mask-b-from":L()}],"mask-image-b-to-pos":[{"mask-b-to":L()}],"mask-image-b-from-color":[{"mask-b-from":M()}],"mask-image-b-to-color":[{"mask-b-to":M()}],"mask-image-l-from-pos":[{"mask-l-from":L()}],"mask-image-l-to-pos":[{"mask-l-to":L()}],"mask-image-l-from-color":[{"mask-l-from":M()}],"mask-image-l-to-color":[{"mask-l-to":M()}],"mask-image-x-from-pos":[{"mask-x-from":L()}],"mask-image-x-to-pos":[{"mask-x-to":L()}],"mask-image-x-from-color":[{"mask-x-from":M()}],"mask-image-x-to-color":[{"mask-x-to":M()}],"mask-image-y-from-pos":[{"mask-y-from":L()}],"mask-image-y-to-pos":[{"mask-y-to":L()}],"mask-image-y-from-color":[{"mask-y-from":M()}],"mask-image-y-to-color":[{"mask-y-to":M()}],"mask-image-radial":[{"mask-radial":[Y,q]}],"mask-image-radial-from-pos":[{"mask-radial-from":L()}],"mask-image-radial-to-pos":[{"mask-radial-to":L()}],"mask-image-radial-from-color":[{"mask-radial-from":M()}],"mask-image-radial-to-color":[{"mask-radial-to":M()}],"mask-image-radial-shape":[{"mask-radial":[`circle`,`ellipse`]}],"mask-image-radial-size":[{"mask-radial":[{closest:[`side`,`corner`],farthest:[`side`,`corner`]}]}],"mask-image-radial-pos":[{"mask-radial-at":b()}],"mask-image-conic-pos":[{"mask-conic":[W]}],"mask-image-conic-from-pos":[{"mask-conic-from":L()}],"mask-image-conic-to-pos":[{"mask-conic-to":L()}],"mask-image-conic-from-color":[{"mask-conic-from":M()}],"mask-image-conic-to-color":[{"mask-conic-to":M()}],"mask-mode":[{mask:[`alpha`,`luminance`,`match`]}],"mask-origin":[{"mask-origin":[`border`,`padding`,`content`,`fill`,`stroke`,`view`]}],"mask-position":[{mask:ie()}],"mask-repeat":[{mask:ae()}],"mask-size":[{mask:oe()}],"mask-type":[{"mask-type":[`alpha`,`luminance`]}],"mask-image":[{mask:[`none`,Y,q]}],filter:[{filter:[``,`none`,Y,q]}],blur:[{blur:ce()}],brightness:[{brightness:[W,Y,q]}],contrast:[{contrast:[W,Y,q]}],"drop-shadow":[{"drop-shadow":[``,`none`,p,ut,at]}],"drop-shadow-color":[{"drop-shadow":M()}],grayscale:[{grayscale:[``,W,Y,q]}],"hue-rotate":[{"hue-rotate":[W,Y,q]}],invert:[{invert:[``,W,Y,q]}],saturate:[{saturate:[W,Y,q]}],sepia:[{sepia:[``,W,Y,q]}],"backdrop-filter":[{"backdrop-filter":[``,`none`,Y,q]}],"backdrop-blur":[{"backdrop-blur":ce()}],"backdrop-brightness":[{"backdrop-brightness":[W,Y,q]}],"backdrop-contrast":[{"backdrop-contrast":[W,Y,q]}],"backdrop-grayscale":[{"backdrop-grayscale":[``,W,Y,q]}],"backdrop-hue-rotate":[{"backdrop-hue-rotate":[W,Y,q]}],"backdrop-invert":[{"backdrop-invert":[``,W,Y,q]}],"backdrop-opacity":[{"backdrop-opacity":[W,Y,q]}],"backdrop-saturate":[{"backdrop-saturate":[W,Y,q]}],"backdrop-sepia":[{"backdrop-sepia":[``,W,Y,q]}],"border-collapse":[{border:[`collapse`,`separate`]}],"border-spacing":[{"border-spacing":C()}],"border-spacing-x":[{"border-spacing-x":C()}],"border-spacing-y":[{"border-spacing-y":C()}],"table-layout":[{table:[`auto`,`fixed`]}],caption:[{caption:[`top`,`bottom`]}],transition:[{transition:[``,`all`,`colors`,`opacity`,`shadow`,`transform`,`none`,Y,q]}],"transition-behavior":[{transition:[`normal`,`discrete`]}],duration:[{duration:[W,`initial`,Y,q]}],ease:[{ease:[`linear`,`initial`,_,Y,q]}],delay:[{delay:[W,Y,q]}],animate:[{animate:[`none`,v,Y,q]}],backface:[{backface:[`hidden`,`visible`]}],perspective:[{perspective:[h,Y,q]}],"perspective-origin":[{"perspective-origin":ee()}],rotate:[{rotate:R()}],"rotate-x":[{"rotate-x":R()}],"rotate-y":[{"rotate-y":R()}],"rotate-z":[{"rotate-z":R()}],scale:[{scale:z()}],"scale-x":[{"scale-x":z()}],"scale-y":[{"scale-y":z()}],"scale-z":[{"scale-z":z()}],"scale-3d":[`scale-3d`],skew:[{skew:B()}],"skew-x":[{"skew-x":B()}],"skew-y":[{"skew-y":B()}],transform:[{transform:[Y,q,``,`none`,`gpu`,`cpu`]}],"transform-origin":[{origin:ee()}],"transform-style":[{transform:[`3d`,`flat`]}],translate:[{translate:V()}],"translate-x":[{"translate-x":V()}],"translate-y":[{"translate-y":V()}],"translate-z":[{"translate-z":V()}],"translate-none":[`translate-none`],zoom:[{zoom:[G,Y,q]}],accent:[{accent:M()}],appearance:[{appearance:[`none`,`auto`]}],"caret-color":[{caret:M()}],"color-scheme":[{scheme:[`normal`,`dark`,`light`,`light-dark`,`only-dark`,`only-light`]}],cursor:[{cursor:[`auto`,`default`,`pointer`,`wait`,`text`,`move`,`help`,`not-allowed`,`none`,`context-menu`,`progress`,`cell`,`crosshair`,`vertical-text`,`alias`,`copy`,`no-drop`,`grab`,`grabbing`,`all-scroll`,`col-resize`,`row-resize`,`n-resize`,`e-resize`,`s-resize`,`w-resize`,`ne-resize`,`nw-resize`,`se-resize`,`sw-resize`,`ew-resize`,`ns-resize`,`nesw-resize`,`nwse-resize`,`zoom-in`,`zoom-out`,Y,q]}],"field-sizing":[{"field-sizing":[`fixed`,`content`]}],"pointer-events":[{"pointer-events":[`auto`,`none`]}],resize:[{resize:[`none`,``,`y`,`x`]}],"scroll-behavior":[{scroll:[`auto`,`smooth`]}],"scrollbar-thumb-color":[{"scrollbar-thumb":M()}],"scrollbar-track-color":[{"scrollbar-track":M()}],"scrollbar-gutter":[{"scrollbar-gutter":[`auto`,`stable`,`both`]}],"scrollbar-w":[{scrollbar:[`auto`,`thin`,`none`]}],"scroll-m":[{"scroll-m":C()}],"scroll-mx":[{"scroll-mx":C()}],"scroll-my":[{"scroll-my":C()}],"scroll-ms":[{"scroll-ms":C()}],"scroll-me":[{"scroll-me":C()}],"scroll-mbs":[{"scroll-mbs":C()}],"scroll-mbe":[{"scroll-mbe":C()}],"scroll-mt":[{"scroll-mt":C()}],"scroll-mr":[{"scroll-mr":C()}],"scroll-mb":[{"scroll-mb":C()}],"scroll-ml":[{"scroll-ml":C()}],"scroll-p":[{"scroll-p":C()}],"scroll-px":[{"scroll-px":C()}],"scroll-py":[{"scroll-py":C()}],"scroll-ps":[{"scroll-ps":C()}],"scroll-pe":[{"scroll-pe":C()}],"scroll-pbs":[{"scroll-pbs":C()}],"scroll-pbe":[{"scroll-pbe":C()}],"scroll-pt":[{"scroll-pt":C()}],"scroll-pr":[{"scroll-pr":C()}],"scroll-pb":[{"scroll-pb":C()}],"scroll-pl":[{"scroll-pl":C()}],"snap-align":[{snap:[`start`,`end`,`center`,`align-none`]}],"snap-stop":[{snap:[`normal`,`always`]}],"snap-type":[{snap:[`none`,`x`,`y`,`both`]}],"snap-strictness":[{snap:[`mandatory`,`proximity`]}],touch:[{touch:[`auto`,`none`,`manipulation`]}],"touch-x":[{"touch-pan":[`x`,`left`,`right`]}],"touch-y":[{"touch-pan":[`y`,`up`,`down`]}],"touch-pz":[`touch-pinch-zoom`],select:[{select:[`none`,`text`,`all`,`auto`]}],"will-change":[{"will-change":[`auto`,`scroll`,`contents`,`transform`,Y,q]}],fill:[{fill:[`none`,...M()]}],"stroke-w":[{stroke:[W,X,J,et]}],stroke:[{stroke:[`none`,...M()]}],"forced-color-adjust":[{"forced-color-adjust":[`auto`,`none`]}]},conflictingClassGroups:{"container-named":[`container-type`],overflow:[`overflow-x`,`overflow-y`],overscroll:[`overscroll-x`,`overscroll-y`],inset:[`inset-x`,`inset-y`,`inset-bs`,`inset-be`,`start`,`end`,`top`,`right`,`bottom`,`left`],"inset-x":[`right`,`left`],"inset-y":[`top`,`bottom`],flex:[`basis`,`grow`,`shrink`],gap:[`gap-x`,`gap-y`],p:[`px`,`py`,`ps`,`pe`,`pbs`,`pbe`,`pt`,`pr`,`pb`,`pl`],px:[`pr`,`pl`],py:[`pt`,`pb`],m:[`mx`,`my`,`ms`,`me`,`mbs`,`mbe`,`mt`,`mr`,`mb`,`ml`],mx:[`mr`,`ml`],my:[`mt`,`mb`],size:[`w`,`h`],"font-size":[`leading`],"fvn-normal":[`fvn-ordinal`,`fvn-slashed-zero`,`fvn-figure`,`fvn-spacing`,`fvn-fraction`],"fvn-ordinal":[`fvn-normal`],"fvn-slashed-zero":[`fvn-normal`],"fvn-figure":[`fvn-normal`],"fvn-spacing":[`fvn-normal`],"fvn-fraction":[`fvn-normal`],"line-clamp":[`display`,`overflow`],rounded:[`rounded-s`,`rounded-e`,`rounded-t`,`rounded-r`,`rounded-b`,`rounded-l`,`rounded-ss`,`rounded-se`,`rounded-ee`,`rounded-es`,`rounded-tl`,`rounded-tr`,`rounded-br`,`rounded-bl`],"rounded-s":[`rounded-ss`,`rounded-es`],"rounded-e":[`rounded-se`,`rounded-ee`],"rounded-t":[`rounded-tl`,`rounded-tr`],"rounded-r":[`rounded-tr`,`rounded-br`],"rounded-b":[`rounded-br`,`rounded-bl`],"rounded-l":[`rounded-tl`,`rounded-bl`],"border-spacing":[`border-spacing-x`,`border-spacing-y`],"border-w":[`border-w-x`,`border-w-y`,`border-w-s`,`border-w-e`,`border-w-bs`,`border-w-be`,`border-w-t`,`border-w-r`,`border-w-b`,`border-w-l`],"border-w-x":[`border-w-r`,`border-w-l`],"border-w-y":[`border-w-t`,`border-w-b`],"border-color":[`border-color-x`,`border-color-y`,`border-color-s`,`border-color-e`,`border-color-bs`,`border-color-be`,`border-color-t`,`border-color-r`,`border-color-b`,`border-color-l`],"border-color-x":[`border-color-r`,`border-color-l`],"border-color-y":[`border-color-t`,`border-color-b`],translate:[`translate-x`,`translate-y`,`translate-none`],"translate-none":[`translate`,`translate-x`,`translate-y`,`translate-z`],"scroll-m":[`scroll-mx`,`scroll-my`,`scroll-ms`,`scroll-me`,`scroll-mbs`,`scroll-mbe`,`scroll-mt`,`scroll-mr`,`scroll-mb`,`scroll-ml`],"scroll-mx":[`scroll-mr`,`scroll-ml`],"scroll-my":[`scroll-mt`,`scroll-mb`],"scroll-p":[`scroll-px`,`scroll-py`,`scroll-ps`,`scroll-pe`,`scroll-pbs`,`scroll-pbe`,`scroll-pt`,`scroll-pr`,`scroll-pb`,`scroll-pl`],"scroll-px":[`scroll-pr`,`scroll-pl`],"scroll-py":[`scroll-pt`,`scroll-pb`],touch:[`touch-x`,`touch-y`,`touch-pz`],"touch-x":[`touch`],"touch-y":[`touch`],"touch-pz":[`touch`]},conflictingClassGroupModifiers:{"font-size":[`leading`]},postfixLookupClassGroups:[`container-type`],orderSensitiveModifiers:[`*`,`**`,`after`,`backdrop`,`before`,`details-content`,`file`,`first-letter`,`first-line`,`marker`,`placeholder`,`selection`]}});function xt(...e){return bt(L(e))}var $=n();function St({className:e}){return(0,$.jsx)(`span`,{className:xt(`font-display text-xl font-semibold tracking-tight text-ink`,e),"aria-hidden":`true`,children:`HB`})}function Ct(){let e=(0,A.useRef)(null),t=(0,A.useRef)(0),[n,r]=(0,A.useState)(!1),[i,a]=(0,A.useState)(``),o=()=>{window.clearTimeout(t.current),r(!0)},s=(e=0)=>{window.clearTimeout(t.current),t.current=window.setTimeout(()=>{r(!1),a(``)},e)};return(0,A.useEffect)(()=>()=>window.clearTimeout(t.current),[]),(0,A.useEffect)(()=>{if(!n)return;let t=e=>{e.key===`Escape`&&r(!1)},i=t=>{e.current?.contains(t.target)||r(!1)};return document.addEventListener(`keydown`,t),document.addEventListener(`pointerdown`,i),()=>{document.removeEventListener(`keydown`,t),document.removeEventListener(`pointerdown`,i)}},[n]),(0,$.jsxs)(`div`,{ref:e,className:`id-holder`,"data-open":n||void 0,onPointerEnter:e=>e.pointerType===`mouse`&&o(),onPointerLeave:e=>e.pointerType===`mouse`&&s(160),onBlur:e=>{e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget)&&s()},children:[(0,$.jsx)(`button`,{type:`button`,className:`id-logo`,"aria-expanded":n,"aria-controls":`id-card`,"aria-label":`Contact Harjap Singh Bhatti`,onFocus:e=>e.currentTarget.matches(`:focus-visible`)&&o(),onClick:e=>{let{pointerType:t}=e.nativeEvent;t===`mouse`||!n?o():s()},children:(0,$.jsx)(St,{})}),(0,$.jsx)(`div`,{id:`id-card`,className:`id-card`,role:`group`,"aria-label":`Contact card`,inert:!n,children:(0,$.jsxs)(`div`,{className:`id-face`,children:[(0,$.jsxs)(`div`,{className:`id-top`,children:[(0,$.jsx)(St,{}),(0,$.jsx)(`span`,{children:F.email?`Say hello`:`Contact`})]}),(0,$.jsxs)(`div`,{className:`id-body`,children:[(0,$.jsx)(`span`,{className:`id-photo`,"aria-hidden":`true`}),(0,$.jsxs)(`div`,{children:[(0,$.jsx)(`p`,{className:`id-name`,children:j.displayName}),(0,$.jsx)(`p`,{className:`id-role`,children:`Business analytics · MAHE`})]})]}),F.email?(0,$.jsxs)(`div`,{className:`id-mail`,children:[(0,$.jsxs)(`a`,{href:`mailto:${F.email}`,children:[F.email.split(`@`)[0],(0,$.jsx)(`wbr`,{}),`@`,F.email.split(`@`)[1]]}),(0,$.jsx)(`button`,{type:`button`,onClick:async()=>{if(F.email)try{await navigator.clipboard.writeText(F.email),a(`Copied`)}catch{a(`Select the address to copy it`)}},children:i===`Copied`?`Copied ✓`:`Copy`})]}):(0,$.jsx)(`p`,{className:`id-mail id-empty`,children:`Email address to be added`}),(0,$.jsx)(`span`,{className:`sr-only`,role:`status`,children:i})]})})]})}var wt=[{id:`intern-log`,title:`Intern.Log`,seal:`記`,what:`Log a day’s work, then draft a weekly report from your own notes.`,why:`My college needs reports on my internship. I wanted daily notes that I could turn into a draft.`,full:`The full app is still in progress and private.`,source:`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Intern.Log, small version</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 18px; font: 16px/1.45 system-ui, sans-serif; color: #2b211b; background: linear-gradient(160deg, #f8ecd8, #efd3b0) fixed; }
  input, textarea, select, button { font: inherit; color: inherit; }
  input, textarea, select { width: 100%; padding: 11px 15px; border: 1px solid #cdb595; border-radius: 14px; background: #fff; }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: linear-gradient(180deg, #ffffff66, #ffffff0d 44%, #ffffff33); box-shadow: inset 0 1px 1px #fff, inset 0 0 0 1px #ffffff80, inset 0 -6px 10px -7px #3a2a1880, 0 0 0 0.5px #3a2a1866, 0 4px 12px -5px #2b1f1266; cursor: pointer; }
  button.main { font-weight: 600; color: #7c3818; }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    button { transition: translate .3s, filter .3s; }
    button:hover { translate: 0 -2px; filter: brightness(1.04); }
  }
  :focus-visible { outline: 2px solid #96481f; outline-offset: 2px; }
  form { display: grid; gap: 8px; }
  textarea { height: 64px; resize: none; }
  .row { display: flex; gap: 8px; justify-content: space-between; align-items: center; }
  .tick { display: flex; gap: 10px; align-items: center; min-height: 44px; }
  .tick input { width: 20px; height: 20px; accent-color: #96481f; }
  h2 { margin: 18px 0 4px; font-size: 16px; }
  li { display: flex; gap: 10px; justify-content: space-between; align-items: center; padding: 6px 0; border-bottom: 1px solid #3a2a1826; }
  ul { margin-bottom: 12px; padding: 0; list-style: none; }
  li span { min-width: 0; overflow-wrap: anywhere; }
  small { display: block; color: #5f5043; }
  pre { margin-top: 12px; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
</style>

<form id="form">
  <input id="date" type="date" aria-label="Date" required>
  <input id="focus" aria-label="Focus" placeholder="What was the focus today?" maxlength="80" required>
  <textarea id="done" aria-label="Work completed" placeholder="Work completed" maxlength="400"></textarea>
  <textarea id="learned" aria-label="Learning" placeholder="What did you learn?" maxlength="400"></textarea>
  <div class="row">
    <label class="tick"><input id="secret" type="checkbox" checked> Keep private</label>
    <button class="main">Save log</button>
  </div>
</form>
<h2>Logs</h2>
<ul id="list"></ul>
<button id="draft">Draft a weekly report</button>
<pre id="report" role="status"></pre>

<script>
  const KEY = "intern-log-small";
  const $ = (id) => document.getElementById(id);
  // Everything stays in this browser. Nothing is sent anywhere.
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(logs)) } catch {} };
  const dayOf = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0")).join("-");
  const today = dayOf(new Date());
  let logs = load() ?? [
    { date: today, focus: "Example log", done: "Reviewed a web page as a customer", learned: "Small details build trust", secret: false },
  ];

  function draw() {
    logs.sort((a, b) => b.date.localeCompare(a.date));
    $("list").replaceChildren(...logs.map((log) => {
      const row = document.createElement("li");
      const words = document.createElement("span");
      const note = document.createElement("small");
      const remove = document.createElement("button");
      words.textContent = log.focus;
      note.textContent = \`\${log.date}\${log.secret ? ", private" : ""}\`;
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", \`Delete log: \${log.focus}\`);
      remove.onclick = () => { logs = logs.filter((other) => other !== log); draw(); };
      words.append(note);
      row.append(words, remove);
      return row;
    }));
    $("report").textContent = "";
    save();
  }

  $("form").onsubmit = (event) => {
    event.preventDefault();
    const text = (id) => $(id).value.trim();
    if (!text("focus")) return;
    logs.push({ date: $("date").value, focus: text("focus"), done: text("done"), learned: text("learned"), secret: $("secret").checked });
    $("form").reset();
    $("date").value = today;
    draw();
  };

  // Uses only what was written in the last seven days, and leaves private logs out.
  $("draft").onclick = () => {
    const start = new Date();
    start.setDate(start.getDate() - 6);
    const week = logs.filter((log) => !log.secret && log.date >= dayOf(start) && log.date <= today).reverse();
    const list = (title, key) => {
      const lines = week.filter((log) => log[key]).map((log) => \`• \${log[key]}\`);
      return lines.length ? \`\\n\\n\${title}\\n\${lines.join("\\n")}\` : "";
    };
    $("report").textContent = week.length
      ? \`Weekly report, \${dayOf(start)} to \${today}\${list("Focus", "focus")}\${list("Work completed", "done")}\${list("Learning", "learned")}\`
      : "Nothing to report yet. Private logs are left out.";
    $("report").scrollIntoView({ block: "nearest" });
  };

  $("date").value = today;
  draw();
<\/script>
</html>
`},{id:`hq-tasks`,title:`HQ Tasks`,seal:`務`,what:`Keep every task in one list, each with an area, a priority and a status.`,why:`I wanted one place for university, career and personal tasks, so I only update each one once.`,full:`The full version is part of my private Notion workspace.`,source:`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>HQ Tasks, small version</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 18px; font: 16px/1.45 system-ui, sans-serif; color: #2b211b; background: linear-gradient(160deg, #f8ecd8, #efd3b0) fixed; }
  input, textarea, select, button { font: inherit; color: inherit; }
  input, textarea, select { width: 100%; padding: 11px 15px; border: 1px solid #cdb595; border-radius: 14px; background: #fff; }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: linear-gradient(180deg, #ffffff66, #ffffff0d 44%, #ffffff33); box-shadow: inset 0 1px 1px #fff, inset 0 0 0 1px #ffffff80, inset 0 -6px 10px -7px #3a2a1880, 0 0 0 0.5px #3a2a1866, 0 4px 12px -5px #2b1f1266; cursor: pointer; }
  button.main { font-weight: 600; color: #7c3818; }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    button { transition: translate .3s, filter .3s; }
    button:hover { translate: 0 -2px; filter: brightness(1.04); }
  }
  :focus-visible { outline: 2px solid #96481f; outline-offset: 2px; }
  form { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) auto; gap: 6px; }
  form select { padding: 8px 4px 8px 10px; }
  #text { grid-column: 1 / -1; }
  #show { display: flex; flex-wrap: wrap; gap: 6px; margin: 14px 0 6px; }
  #show button { padding: 0 12px; font-size: 14px; }
  #show [aria-pressed="true"] { font-weight: 600; color: #7c3818; background-color: #c4683a33; }
  ul { padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: minmax(0, 1fr) 128px; gap: 12px; align-items: center; padding: 8px 0; border-bottom: 1px solid #3a2a1826; overflow-wrap: anywhere; }
  li select { min-height: 44px; padding: 6px 4px 6px 10px; }
  small { display: block; color: #5f5043; }
  .done b { font-weight: 400; color: #66584b; text-decoration: line-through; }
  #foot { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; }
</style>

<form id="form">
  <input id="text" aria-label="New task" placeholder="Add a task" maxlength="100" required>
  <select id="area" aria-label="Area"></select>
  <select id="priority" aria-label="Priority"></select>
  <button class="main">Add</button>
</form>
<div id="show" role="group" aria-label="Show"></div>
<ul id="list"></ul>
<div id="foot"><span id="count" role="status"></span><button id="clear">Clear done</button></div>

<script>
  const KEY = "hq-tasks-small";
  const $ = (id) => document.getElementById(id);
  // Everything stays in this browser. Nothing is sent anywhere.
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tasks)) } catch {} };
  const AREAS = ["University", "Career", "Personal"];
  const PRIORITIES = ["High", "Normal", "Low"];
  const STATUSES = ["To do", "In progress", "Waiting", "Done"];
  let shown = "All";
  let tasks = load() ?? [
    { text: "Read one chapter", area: "University", priority: "High", status: "To do" },
    { text: "Update my resume", area: "Career", priority: "Normal", status: "In progress" },
    { text: "Plan the week", area: "Personal", priority: "Low", status: "To do" },
  ];

  const options = (names, picked) => names.map((name) => new Option(name, name, false, name === picked));

  function draw() {
    $("show").replaceChildren(...["All", ...AREAS].map((area) => {
      const button = document.createElement("button");
      button.textContent = area;
      button.setAttribute("aria-pressed", area === shown);
      button.onclick = () => {
        shown = area;
        draw();
        $("show").querySelector("[aria-pressed=true]").focus();
      };
      return button;
    }));

    // Finished tasks sink to the bottom. The rest sort by priority.
    const order = (task) => (task.status === "Done" ? 10 : 0) + PRIORITIES.indexOf(task.priority);
    const visible = tasks.filter((task) => shown === "All" || task.area === shown).sort((a, b) => order(a) - order(b));
    $("list").replaceChildren(...visible.map((task) => {
      const row = document.createElement("li");
      const words = document.createElement("div");
      const name = document.createElement("b");
      const note = document.createElement("small");
      const status = document.createElement("select");
      name.textContent = task.text;
      note.textContent = \`\${task.area}, \${task.priority.toLowerCase()} priority\`;
      row.className = task.status === "Done" ? "done" : "";
      status.append(...options(STATUSES, task.status));
      status.setAttribute("aria-label", \`Status of \${task.text}\`);
      status.onchange = () => { task.status = status.value; draw(); };
      words.append(name, note);
      row.append(words, status);
      return row;
    }));
    const open = visible.filter((task) => task.status !== "Done").length;
    $("count").textContent = open ? \`\${open} open\` : "Nothing open";
    save();
  }

  $("form").onsubmit = (event) => {
    event.preventDefault();
    const text = $("text").value.trim();
    if (!text) return;
    tasks.push({ text, area: $("area").value, priority: $("priority").value, status: "To do" });
    $("text").value = "";
    shown = "All";
    draw();
  };
  $("clear").onclick = () => { tasks = tasks.filter((task) => task.status !== "Done"); draw(); };
  $("area").append(...options(AREAS));
  $("priority").append(...options(PRIORITIES, "Normal"));
  draw();
<\/script>
</html>
`},{id:`skillgap`,title:`SkillGap engine`,seal:`学`,what:`Pick a role, set your level in each skill and see what to learn first.`,why:`A list of required skills doesn’t tell you where to start. I wanted one that puts them in order.`,full:`The scoring is the same as in my full project, for a move from entry to senior level.`,link:{label:`Full code on GitHub`,href:`https://github.com/bharjapsinghbhatti-code/skillgap`},source:`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>SkillGap, small version</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 18px; font: 16px/1.45 system-ui, sans-serif; color: #2b211b; background: linear-gradient(160deg, #f8ecd8, #efd3b0) fixed; }
  input, textarea, select, button { font: inherit; color: inherit; }
  input, textarea, select { width: 100%; padding: 11px 15px; border: 1px solid #cdb595; border-radius: 14px; background: #fff; }
  :focus-visible { outline: 2px solid #96481f; outline-offset: 2px; }
  ol { margin: 12px 0 0; padding: 0; list-style: none; }
  li { display: grid; grid-template-columns: minmax(0, 1fr) 100px; gap: 2px 12px; align-items: center; padding: 9px 0; border-bottom: 1px solid #3a2a1826; }
  li select { grid-row: span 2; min-height: 44px; padding: 6px 4px 6px 10px; }
  b, small { overflow-wrap: anywhere; }
  small { color: #5f5043; }
  .known { color: #66584b; }
</style>

<label for="role">I want to be a</label>
<select id="role"></select>
<ol id="list"></ol>

<script>
  const KEY = "skillgap-small";
  const $ = (id) => document.getElementById(id);
  // Everything stays in this browser. Nothing is sent anywhere.
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} };
  // Skill, share of job postings that ask for it, and how much more often senior jobs ask than entry jobs.
  const SKILLS = [
    ["SQL", 60.26, 29.49],
    ["Excel", 38.30, -32.54],
    ["Python", 35.28, 18.28],
    ["Tableau", 31.80, 15.38],
    ["Power BI", 26.83, 10.85],
    ["R", 18.34, 15.96],
    ["Data Visualization", 12.07, 4.80],
    ["Data Analysis", 9.84, 1.34],
    ["Statistics", 8.36, 6.85],
    ["Data Modeling", 7.71, 8.46],
    ["Looker", 6.73, 10.27],
    ["ETL", 5.11, 9.09],
    ["Reporting", 4.74, 0.53],
    ["Snowflake", 5.90, 8.55],
    ["AWS", 5.15, 6.96],
    ["Machine Learning", 3.44, 5.29],
    ["Data Mining", 3.11, 4.54],
    ["Data Quality", 2.88, 2.43],
    ["Data Warehousing", 2.74, 5.65],
  ];
  // How much each skill matters for a role, from 0 to 1, in the same order as SKILLS.
  const ROLES = {
    "Data Analyst": [1, 0.9, 0.8, 0.8, 0.85, 0.35, 0.9, 1, 0.75, 0.65, 0.5, 0.55, 0.3, 0.45, 0.25, 0.3, 0.35, 0.6, 0.45],
    "Business Analyst": [0.8, 1, 0.55, 0.75, 0.85, 0.25, 0.8, 0.95, 0.65, 0.55, 0.4, 0.4, 0.3, 0.25, 0.15, 0.15, 0.2, 0.45, 0.3],
    "BI Analyst": [0.9, 0.85, 0.6, 0.95, 1, 0.25, 1, 0.9, 0.6, 0.8, 0.65, 0.7, 0.3, 0.55, 0.3, 0.2, 0.25, 0.55, 0.65],
    "Data Scientist": [0.85, 0.35, 1, 0.45, 0.4, 0.7, 0.7, 0.95, 1, 0.8, 0.3, 0.55, 0.3, 0.5, 0.6, 1, 0.85, 0.55, 0.55],
    "Marketing Analyst": [0.7, 0.95, 0.55, 0.7, 0.65, 0.25, 0.85, 1, 0.75, 0.35, 0.45, 0.3, 0.3, 0.2, 0.1, 0.35, 0.55, 0.4, 0.2],
    "Financial Analyst": [0.7, 1, 0.55, 0.6, 0.7, 0.3, 0.75, 0.95, 0.8, 0.5, 0.25, 0.3, 0.3, 0.2, 0.1, 0.2, 0.35, 0.45, 0.25],
  };
  const LEVELS = ["None", "Basic", "Good", "Strong"];
  const state = load() ?? { role: "Data Analyst", levels: {} };

  // Put a value on a 0 to 1 scale between the lowest and highest in the list.
  const scale = (value, all) => {
    const low = Math.min(...all), high = Math.max(...all);
    return high === low ? 0.5 : (value - low) / (high - low);
  };

  function rank(role, levels) {
    const skills = SKILLS.map(([name, demand, growth], i) =>
      ({ name, demand, growth, fit: ROLES[role][i], level: levels[name] ?? 0 }));
    const open = skills.filter((skill) => skill.level < 3 && skill.growth > 0);
    for (const skill of open) {
      skill.score = 100 * (
        0.3 * (3 - skill.level) / 3 +
        0.2 * scale(skill.demand, open.map((other) => other.demand)) +
        0.2 * scale(skill.growth, open.map((other) => other.growth)) +
        0.3 * skill.fit);
    }
    open.sort((a, b) => b.score - a.score);
    return [...open, ...skills.filter((skill) => !open.includes(skill))];
  }

  function label(skill) {
    if (skill.level === 3) return "You have this";
    if (skill.score === undefined) return "Mostly an entry-level skill";
    const word = skill.score >= 75 ? "Learn first" : skill.score >= 50 ? "High" : skill.score >= 25 ? "Medium" : "Low";
    return \`\${word}, score \${Math.round(skill.score)}\`;
  }

  function draw() {
    $("list").replaceChildren(...rank(state.role, state.levels).map((skill) => {
      const row = document.createElement("li");
      const name = document.createElement("b");
      const note = document.createElement("small");
      const pick = document.createElement("select");
      name.textContent = skill.name;
      note.textContent = label(skill);
      row.className = skill.score === undefined ? "known" : "";
      pick.setAttribute("aria-label", \`Your level in \${skill.name}\`);
      pick.append(...LEVELS.map((level, i) => new Option(level, i, false, i === skill.level)));
      pick.onchange = () => {
        state.levels[skill.name] = Number(pick.value);
        draw();
        document.querySelector(\`[aria-label="Your level in \${skill.name}"]\`).focus({ preventScroll: true });
      };
      row.append(name, pick, note);
      return row;
    }));
    save();
  }

  $("role").append(...Object.keys(ROLES).map((role) => new Option(role, role, false, role === state.role)));
  $("role").onchange = () => { state.role = $("role").value; draw(); };
  draw();
<\/script>
</html>
`}],Tt={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_TOOLS_PAGE??`/tools/`,Et={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_HOME_PAGE??`/`;function Dt(){return(0,$.jsxs)(`footer`,{className:`relative bg-ink px-6 py-16 text-paper md:px-10`,children:[(0,$.jsxs)(`div`,{className:`mx-auto flex max-w-[1400px] flex-col gap-10 md:flex-row md:items-end md:justify-between`,children:[(0,$.jsxs)(`div`,{children:[(0,$.jsx)(St,{className:`text-paper`}),(0,$.jsx)(`p`,{className:`mt-6 max-w-sm font-sans text-base leading-relaxed text-paper/70`,children:`Still figuring plenty of this out — thanks for reading this far.`}),F.email&&(0,$.jsx)(`a`,{href:`mailto:${F.email}`,className:`link-underline mt-4 inline-block font-sans text-sm text-paper`,children:F.email}),F.links&&F.links.length>0&&(0,$.jsx)(`ul`,{className:`mt-4 flex flex-wrap gap-4`,children:F.links.map(e=>(0,$.jsx)(`li`,{children:(0,$.jsx)(`a`,{href:e.href,className:`link-underline font-sans text-sm text-paper`,children:e.label})},e.href))})]}),(0,$.jsx)(`a`,{href:`#top`,className:`link-underline font-sans text-sm tracking-[0.12em] text-paper/80 uppercase`,children:`Back to top`})]}),(0,$.jsx)(`p`,{className:`mx-auto mt-16 max-w-[1400px] font-sans text-xs tracking-[0.15em] text-paper/65 uppercase`,children:`Harjap Singh Bhatti — Portfolio`}),(0,$.jsx)(`p`,{className:`art-credit mx-auto mt-3 max-w-[1400px] font-sans text-paper`,children:`Artwork: the pines are from “Pine Trees” by Hasegawa Tōhaku, 16th century, Tokyo National Museum. They were recolored and arranged into a new scene digitally.`})]})}export{D as _,Ct as a,N as c,j as d,ae as f,O as g,k as h,wt as i,P as l,oe as m,Et as n,xt as o,se as p,Tt as r,ie as s,Dt as t,M as u};