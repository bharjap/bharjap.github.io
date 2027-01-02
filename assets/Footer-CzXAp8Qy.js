import{n as e,r as t,t as n}from"./index-CHJJQuhA.js";var r=9,i=1.5,a=(e,t,n)=>Math.min(n,Math.max(t,e));function o(e,t){let n=document.createElement(`canvas`);return n.width=Math.max(1,Math.round(e)),n.height=Math.max(1,Math.round(t)),n}function s(e,t,n,r,i){let a=e+.5-n/2,o=t+.5-r/2,s=Math.abs(a)-(n/2-i),c=Math.abs(o)-(r/2-i),l=Math.sign(a),u=Math.sign(o);if(s>0&&c>0){let e=Math.hypot(s,c);return{inside:i-e,nx:l*s/e,ny:u*c/e}}return s>c?{inside:i-s,nx:l,ny:0}:{inside:i-c,nx:0,ny:u}}var c=e=>a(Number.parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,0,Math.min(e.offsetWidth,e.offsetHeight)/2);function l(e,t){let n=0,r=0,i=t;for(;i&&i!==e;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}}async function u(e,t=null){let n=new Image;return n.src=/url\("(.+?)"\)/.exec(getComputedStyle(e,t).backgroundImage)?.[1]??``,await n.decode(),n}function d(e,t){let n=e.offsetWidth,r=e.offsetHeight,[i=50,a=50]=getComputedStyle(e).backgroundPosition.split(` `).map(Number.parseFloat),s=Math.max(n/t.naturalWidth,r/t.naturalHeight),c=t.naturalWidth*s,l=t.naturalHeight*s,u=o(n,r),d=u.getContext(`2d`);return d?(d.drawImage(t,(n-c)*(i/100),(r-l)*(a/100),c,l),u):null}function f(e){let t=e;for(let n of[2,4,r]){let r=o(e.width/n,e.height/n),i=r.getContext(`2d`);if(!i)return e;i.imageSmoothingQuality=`high`,i.drawImage(t,0,0,r.width,r.height),t=r}for(let n of[6,3,1]){let r=o(e.width/n,e.height/n),i=r.getContext(`2d`);if(!i)return e;i.imageSmoothingQuality=`high`,i.drawImage(t,0,0,r.width,r.height),t=r}return t}var p=`#version 300 es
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
}`,h=[`uSharp`,`uSoft`,`uSize`,`uOrigin`,`uField`,`uDpr`,`uRadius`,`uCorner`,`uIndex`,`uTilt`,`uPoint`,`uPress`,`uSwell`];function g(){let e=document.createElement(`canvas`),t=e.getContext(`webgl2`,{alpha:!1,antialias:!1,failIfMajorPerformanceCaveat:!0});if(!t)return null;let n=t.createProgram();for(let[e,r]of[[t.VERTEX_SHADER,p],[t.FRAGMENT_SHADER,m]]){let i=t.createShader(e);if(!i)return null;t.shaderSource(i,r),t.compileShader(i),t.attachShader(n,i)}if(t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))return console.warn(`Liquid glass is off:`,t.getProgramInfoLog(n)),null;t.useProgram(n),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let r=t.getAttribLocation(n,`at`);t.enableVertexAttribArray(r),t.vertexAttribPointer(r,2,t.FLOAT,!1,0,0);let a=Object.fromEntries(h.map(e=>[e,t.getUniformLocation(n,e)]));return t.uniform1i(a.uSharp,0),t.uniform1i(a.uSoft,1),t.uniform1f(a.uIndex,i),t.uniform1f(a.uCorner,CSS.supports(`corner-shape`,`squircle`)?4:2),{gl:t,tallest:Math.min(4096,t.getParameter(t.MAX_TEXTURE_SIZE)),texture(e,n=!1){let r=t.createTexture();t.bindTexture(t.TEXTURE_2D,r),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e);for(let[e,r]of[[t.TEXTURE_MIN_FILTER,t.LINEAR],[t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE],[t.TEXTURE_WRAP_T,n?t.REPEAT:t.CLAMP_TO_EDGE]])t.texParameteri(t.TEXTURE_2D,e,r);return r},draw(n,r){let{scene:i,face:o,width:s,height:c,radius:l,left:u,top:d}=n;if(!i?.sharp||!o||t.isContextLost())return;let{currentCSSZoom:f=1}=n.element,p=Math.min((window.devicePixelRatio||1)*f,2.5),m=Math.round(s*p),h=Math.round(c*p);e.width<m&&(e.width=m),e.height<h&&(e.height=h),t.viewport(0,0,m,h),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,i.sharp),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,i.soft),t.uniform2f(a.uSize,s,c),t.uniform2f(a.uOrigin,u,d),t.uniform2f(a.uField,i.width,i.height),t.uniform1f(a.uDpr,p),t.uniform1f(a.uRadius,Math.max(l,1)),t.uniform2f(a.uTilt,r.x,r.y),t.uniform2f(a.uPoint,r.pointX,r.pointY),t.uniform1f(a.uPress,r.press),t.uniform1f(a.uSwell,r.lift),t.drawArrays(t.TRIANGLES,0,3);let g=o.getContext(`2d`,{alpha:!1});g&&((o.width!==m||o.height!==h)&&(o.width=m,o.height=h),g.drawImage(e,0,e.height-h,m,h,0,0,m,h))}}}var _={x:[95,14],y:[95,14],lift:[120,13],pointX:[60,13],pointY:[60,13],press:[80,14]},v={x:0,y:0,lift:0,pointX:0,pointY:0,press:0},y=Object.keys(v);function b(e){let t={...v},n={...v},r={...v},i=0,o=0,s=c=>{let l=a((c-o)/1e3,.001,.05);o=c;let u=!1;for(;l>0;){let e=Math.min(l,.008);l-=e;for(let i of y){let[a,o]=_[i];r[i]+=((n[i]-t[i])*a-r[i]*o)*e,t[i]+=r[i]*e}}for(let e of y){let i=e===`pointX`||e===`pointY`?.5:.002;(Math.abs(n[e]-t[e])>i||Math.abs(r[e])>i*5)&&(u=!0)}u||Object.assign(t,n),e(t),i=u?requestAnimationFrame(s):0};return{now:t,to(e){Object.assign(n,e),!i&&(o=performance.now(),i=requestAnimationFrame(s))},stop:()=>cancelAnimationFrame(i)}}function ee(e,t,n){let{element:r}=e,i=Number(r.getAttribute(`data-tilt`))||3.4,o=b(n=>{let a=Math.hypot(n.x,n.y)*i,o=a<.01&&Math.abs(n.lift)<.002;r.style.rotate=o?``:`${-n.y} ${n.x} 0 ${a.toFixed(3)}deg`,r.style.translate=o?``:`0 ${(-9*n.lift).toFixed(2)}px ${(26*n.lift).toFixed(2)}px`,e.motion=n,e.face&&t?.draw(e,n)}),s={passive:!0,signal:n},c,l=e=>(c??=r.getBoundingClientRect(),{x:a((e.clientX-c.left)/c.width,0,1),y:a((e.clientY-c.top)/c.height,0,1)});return r.addEventListener(`pointerenter`,t=>{if(t.pointerType!==`mouse`)return;c=r.getBoundingClientRect();let{x:n,y:i}=l(t);o.now.press<.05&&(o.now.pointX=n*e.width,o.now.pointY=i*e.height),o.to({lift:1,press:1})},s),r.addEventListener(`pointermove`,t=>{if(t.pointerType!==`mouse`)return;let{x:n,y:r}=l(t);o.to({x:n*2-1,y:r*2-1,pointX:n*e.width,pointY:r*e.height})},s),r.addEventListener(`pointerleave`,()=>o.to({x:0,y:0,lift:0,press:0}),s),o}function x(e){e.face||(e.face=document.createElement(`canvas`),e.face.className=`glass-face`,e.face.setAttribute(`aria-hidden`,`true`),e.element.prepend(e.face))}function te(e,t,n){let{gl:i}=n,a={width:0,height:0,sharp:null,soft:null},s=0,d=!0,f=()=>{if(!a.sharp)return;let r=Math.max(e.offsetWidth,1100),i=Number.parseFloat(getComputedStyle(e,`::before`).top)||0,o=a.width!==r;a.width=r,a.height=r*s;for(let s of t){let{element:t}=s;o&&delete s.scene;let u=t.getBoundingClientRect();if(u.bottom<-window.innerHeight||u.top>window.innerHeight*2)continue;let d=l(e,t),f={left:d.left+(r-e.offsetWidth)/2,top:d.top-i,width:t.offsetWidth,height:t.offsetHeight,radius:c(t)};s.scene&&Object.keys(f).every(e=>s[e]===f[e])||(Object.assign(s,f,{scene:a}),x(s),n.draw(s,s.motion??v),t.dataset.glassReady=``)}},p=new ResizeObserver(f),m=new IntersectionObserver(f,{rootMargin:`90% 0px`});return(async()=>{let i=await u(e,`::before`);s=i.naturalHeight/i.naturalWidth;let c=Math.min(i.naturalHeight,n.tallest),l=Math.round(c/s),h=e=>({resizeWidth:Math.round(l/e),resizeHeight:Math.round(c/e),resizeQuality:`high`}),[g,_]=await Promise.all([createImageBitmap(i,h(1)),createImageBitmap(i,h(r*1.4))]);if(!d)return;let v=o(_.width,_.height);v.getContext(`2d`)?.drawImage(_,0,0);for(let e=0;e<2;e++){let e=o(v.width*2,v.height*2),t=e.getContext(`2d`);t&&(t.imageSmoothingQuality=`high`),t?.drawImage(v,0,0,e.width,e.height),v=e}a.sharp=n.texture(g,!0),a.soft=n.texture(v,!0),g.close(),_.close(),f(),p.observe(e);for(let{element:e}of t)p.observe(e),m.observe(e)})().catch(()=>{}),()=>{d=!1,p.disconnect(),m.disconnect(),i.deleteTexture(a.sharp),i.deleteTexture(a.soft);for(let e of t)e.face?.remove(),delete e.element.dataset.glassReady}}function S(e,t,n,r){let{gl:i}=n,a={width:0,height:0,sharp:null,soft:null},s=0,u=!0,p=async()=>{let s=await r;if(!u)return;let p=d(e,s);if(!p)return;let m=f(p),h=o(p.width/3,p.height/3);h.getContext(`2d`)?.drawImage(m,0,0,h.width,h.height),i.deleteTexture(a.sharp),i.deleteTexture(a.soft),a.sharp=n.texture(p),a.soft=n.texture(h),a.width=e.offsetWidth,a.height=e.offsetHeight;for(let r of t){let{element:t}=r;Object.assign(r,l(e,t),{scene:a,width:t.offsetWidth,height:t.offsetHeight,radius:c(t)}),x(r),n.draw(r,r.motion??v),t.dataset.glassReady=``}},m=new ResizeObserver(()=>{window.clearTimeout(s),s=window.setTimeout(()=>void p().catch(()=>{}),a.sharp?160:0)});return m.observe(e),()=>{u=!1,window.clearTimeout(s),m.disconnect();for(let e of t)e.face?.remove(),delete e.element.dataset.glassReady}}var C=`http://www.w3.org/2000/svg`;function w(e,t,n){let r=document.createElementNS(C,e);for(let[e,n]of Object.entries(t))r.setAttribute(e,String(n));return n?.appendChild(r),r}function ne(){if(!window.matchMedia(`(hover: hover)`).matches)return!1;let{userAgentData:e}=navigator;return e?e.brands.some(({brand:e})=>e===`Chromium`):/Chrome\//.test(navigator.userAgent)}function T(e){let t=w(`svg`,{width:0,height:0,"aria-hidden":`true`});t.setAttribute(`style`,`position:absolute;pointer-events:none`);let n=w(`filter`,{id:`live-glass`,x:0,y:0,filterUnits:`userSpaceOnUse`,primitiveUnits:`userSpaceOnUse`,"color-interpolation-filters":`sRGB`},t),r=w(`feImage`,{x:0,y:0,preserveAspectRatio:`none`,result:`map`},n);w(`feDisplacementMap`,{in:`SourceGraphic`,in2:`map`,xChannelSelector:`R`,yChannelSelector:`G`,scale:36,result:`bent`},n),w(`feGaussianBlur`,{in:`bent`,stdDeviation:8,result:`soft`},n),w(`feColorMatrix`,{in:`map`,values:`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0`,result:`rim`},n),w(`feComposite`,{in:`bent`,in2:`rim`,operator:`in`,result:`clear`},n),w(`feComposite`,{in:`clear`,in2:`soft`,operator:`over`},n),document.body.appendChild(t);let l=new ResizeObserver(()=>{let t=e.offsetWidth,l=e.offsetHeight,u=o(t,l),d=u.getContext(`2d`);if(!t||!l||!d)return;let f=d.createImageData(t,l),p=c(e),m=l*.36;for(let e=0,n=0;e<l;e++)for(let r=0;r<t;r++,n+=4){let{inside:o,nx:c,ny:u}=s(r,e,t,l,p),d=a(1-o/m,0,1),h=Math.asin(d**2),g=a(Math.tan(h-Math.asin(Math.sin(h)/i))*m*.75/18,0,1)*127.5;f.data[n]=127.5-c*g,f.data[n+1]=127.5-u*g,f.data[n+2]=255*a(d*1.5,0,1),f.data[n+3]=255}d.putImageData(f,0,0);for(let e of[n,r])e.setAttribute(`width`,String(t)),e.setAttribute(`height`,String(l));r.setAttribute(`href`,u.toDataURL())});return l.observe(e),e.style.setProperty(`backdrop-filter`,`url(#live-glass) saturate(1.5)`),()=>{l.disconnect(),t.remove(),e.style.removeProperty(`backdrop-filter`)}}function re(){let e=new AbortController,t=[()=>e.abort()],n=g(),r={width:0,height:0,radius:0,left:0,top:0},i=[...document.querySelectorAll(`[data-glass=pane],[data-tilt]`)].map(e=>({element:e,...r}));if(window.matchMedia(`(hover: hover) and (prefers-reduced-motion: no-preference)`).matches)for(let r of i)t.push(ee(r,n,e.signal).stop);if(n){let e=new Map;for(let t of i){if(t.element.dataset.glass!==`pane`)continue;let n=t.element.closest(`[data-painting],.scenery`);n&&e.set(n,[...e.get(n)??[],t])}for(let[r,i]of e)t.push(r.matches(`.scenery`)?te(r,i,n):S(r,i,n,u(r)));t.push(()=>n.gl.getExtension(`WEBGL_lose_context`)?.loseContext())}let a=document.querySelector(`[data-glass=live]`);return a&&ne()&&t.push(T(a)),()=>t.forEach(e=>e())}function E(e){let t=[],n=0,r=0,i=0,a=0,o=a=>{if(r&&(t.push(a-r),n+=a-r),r=a,t.length>=50||t.length>=6&&n>1200){c(),(t.sort((e,t)=>e-t)[t.length>>1]??0)>36&&e();return}i=requestAnimationFrame(o)},s=()=>{i||=requestAnimationFrame(o),window.clearTimeout(a),a=window.setTimeout(()=>{cancelAnimationFrame(i),i=r=0},120)},c=()=>{window.removeEventListener(`scroll`,s),window.clearTimeout(a),cancelAnimationFrame(i)};return window.addEventListener(`scroll`,s,{passive:!0}),c}function D(){let e=document.documentElement;if(e.classList.contains(`lite`))return()=>{};let t=()=>{},n=0,r=()=>{n=window.setTimeout(()=>{let n=re(),r=E(()=>{n(),e.classList.add(`lite`)});t=()=>{r(),n()}},60)};return document.readyState===`complete`?r():window.addEventListener(`load`,r,{once:!0}),()=>{window.removeEventListener(`load`,r),window.clearTimeout(n),t()}}var O=t(e(),1),k={firstName:`HARJAP`,lastName:`SINGH BHATTI`,displayName:`Harjap Singh Bhatti`,tagline:`Business student. Curious about data, people and how businesses grow.`,subTagline:`I study business at MAHE. For one project, I analyzed 2,154 job postings to see which skills aspiring analysts should learn first.`},ie={eyebrow:`About`,heading:`A bit about how I got here.`,paragraphs:[`I’m a business student who got interested in data almost by accident — a spreadsheet exercise that turned into a genuine habit of asking “why does this number look like that?”. I’m still early in figuring out exactly where that curiosity leads, and I’m fine with that.`,`Most of what I know so far, I’ve learned by actually doing it: internships, course projects, a dataset I didn’t fully understand until I’d spent a weekend inside it. I’d rather try something and get it half-right than wait until I feel ready.`,`Outside of coursework, I like understanding how businesses actually make decisions — not the textbook version, the real one, with incomplete data and people involved. That’s the thread running through most of what’s on this page.`]},ae=[{id:`bba`,period:`Ongoing`,role:`Bachelor of Business Administration`,org:`Manipal School of Commerce & Economics, Manipal Academy of Higher Education`,kind:`education`,note:`Working through the fundamentals of business — strategy, finance, marketing, operations — while looking for where data and analytics fit in.`},{id:`jv-shetty`,period:`One month`,role:`Retail Business Analytics Intern`,org:`J.V. Shetty Mart`,mode:`Remote`,kind:`internship`,note:`A short, focused internship looking at retail sales patterns and putting together basic reporting from real store data.`},{id:`sewak`,period:`May – June 2026`,role:`Business & Financial Analytics Intern`,org:`Sewak Financial Advisor`,kind:`internship`,note:`Worked with financial data and advisory processes, and saw first-hand how analysis feeds into decisions made for real clients.`},{id:`ifb`,period:`December 2026 — Ongoing`,role:`Digital Marketing Intern`,org:`IFB Industries Ltd.`,kind:`internship`,note:`Currently learning how digital marketing runs inside a large manufacturing company — from the inside, day to day.`}],A=[{id:`skill-gap`,kind:`analysis`,title:`Job Market Skill-Gap Analysis`,meta:`Academic project · 2,154 postings analyzed`,description:`Looked through a dataset of 2,154 job postings to see which skills came up most often, and where the gaps between what employers ask for and typical coursework seemed widest.`},{id:`netflix`,kind:`analysis`,title:`Netflix Movies Analysis`,meta:`Excel · Academic project`,description:`An Excel-based academic project exploring a Netflix movies dataset — patterns across genres, ratings and release years.`},{id:`digital-payments`,kind:`proposal`,title:`Digital Payment Convenience & Unplanned Purchases`,meta:`Research proposal`,description:`A research proposal looking at whether the convenience of digital payments influences unplanned purchases among college students.`,status:`Proposal — not yet conducted`},{id:`quick-commerce`,kind:`proposal`,title:`Scarcity Cues in Quick-Commerce & Gen Z Impulse Buying`,meta:`Research proposal`,description:`A proposed study on how scarcity cues used by quick-commerce apps (“only 2 left”, countdown timers) might influence impulse buying among Gen Z shoppers.`,status:`Proposal — not yet conducted`}],oe=[`Excel`,`Tableau`,`GA4`,`Adobe Analytics`],se={now:{label:`Right now`,items:[`Working through the Google Data Analytics Professional Certificate`,`Starting out in cybersecurity with courses from Google, IBM and Microsoft`,`Getting hands-on with Excel, Tableau, GA4 and Adobe Analytics`,`Learning digital marketing day-to-day at IFB Industries`]},next:{label:`Next`,items:[`Build more practical analytics and reporting skills, not just theory`,`Put together stronger, more complete projects`,`Learn the basics of networks, risk and security tools`]},later:{label:`Longer term`,items:[`Move toward roles in business analytics, business operations or cybersecurity`,`Get better at turning data into decisions a business can actually use`]}},ce=[{id:`ai-experiments`,title:`Local AI experiments`,description:`Small, personal experiments running AI tools on my own machine — mostly to understand how the pieces fit together, not to ship a product.`},{id:`productivity-tools`,title:`Personal productivity tools`,description:`Small versions of my tools for internship logs, tasks and skill planning. Try them and read the code.`}],j={email:`bharjapsinghbhatti@gmail.com`};function M(e){var t,n,r=``;if(typeof e==`string`||typeof e==`number`)r+=e;else if(typeof e==`object`)if(Array.isArray(e)){var i=e.length;for(t=0;t<i;t++)e[t]&&(n=M(e[t]))&&(r&&(r+=` `),r+=n)}else for(n in e)e[n]&&(r&&(r+=` `),r+=n);return r}function N(){for(var e,t,n=0,r=``,i=arguments.length;n<i;n++)(e=arguments[n])&&(t=M(e))&&(r&&(r+=` `),r+=t);return r}var P=(e,t)=>{let n=Array(e.length+t.length);for(let t=0;t<e.length;t++)n[t]=e[t];for(let r=0;r<t.length;r++)n[e.length+r]=t[r];return n},le=(e,t)=>({classGroupId:e,validator:t}),F=(e=new Map,t=null,n)=>({nextPart:e,validators:t,classGroupId:n}),I=`-`,L=[],R=`arbitrary..`,z=e=>{let t=de(e),{conflictingClassGroups:n,conflictingClassGroupModifiers:r}=e;return{getClassGroupId:e=>{if(e.startsWith(`[`)&&e.endsWith(`]`))return ue(e);let n=e.split(I);return B(n,+(n[0]===``&&n.length>1),t)},getConflictingClassGroupIds:(e,t)=>{if(t){let t=r[e],i=n[e];return t?i?P(i,t):t:i||L}return n[e]||L}}},B=(e,t,n)=>{if(e.length-t===0)return n.classGroupId;let r=e[t],i=n.nextPart.get(r);if(i){let n=B(e,t+1,i);if(n)return n}let a=n.validators;if(a===null)return;let o=t===0?e.join(I):e.slice(t).join(I),s=a.length;for(let e=0;e<s;e++){let t=a[e];if(t.validator(o))return t.classGroupId}},ue=e=>e.slice(1,-1).indexOf(`:`)===-1?void 0:(()=>{let t=e.slice(1,-1),n=t.indexOf(`:`),r=t.slice(0,n);return r?R+r:void 0})(),de=e=>{let{theme:t,classGroups:n}=e;return fe(n,t)},fe=(e,t)=>{let n=F();for(let r in e){let i=e[r];pe(i,n,r,t)}return n},pe=(e,t,n,r)=>{let i=e.length;for(let a=0;a<i;a++){let i=e[a];me(i,t,n,r)}},me=(e,t,n,r)=>{if(typeof e==`string`){he(e,t,n);return}if(typeof e==`function`){ge(e,t,n,r);return}_e(e,t,n,r)},he=(e,t,n)=>{let r=e===``?t:ve(t,e);r.classGroupId=n},ge=(e,t,n,r)=>{if(ye(e)){pe(e(r),t,n,r);return}t.validators===null&&(t.validators=[]),t.validators.push(le(n,e))},_e=(e,t,n,r)=>{let i=Object.entries(e),a=i.length;for(let e=0;e<a;e++){let[a,o]=i[e];pe(o,ve(t,a),n,r)}},ve=(e,t)=>{let n=e,r=t.split(I),i=r.length;for(let e=0;e<i;e++){let t=r[e],i=n.nextPart.get(t);i||(i=F(),n.nextPart.set(t,i)),n=i}return n},ye=e=>`isThemeGetter`in e&&e.isThemeGetter===!0,be=e=>{if(e<1)return{get:()=>void 0,set:()=>{}};let t=0,n=Object.create(null),r=Object.create(null),i=(i,a)=>{n[i]=a,t++,t>e&&(t=0,r=n,n=Object.create(null))};return{get(e){let t=n[e];if(t!==void 0)return t;if((t=r[e])!==void 0)return i(e,t),t},set(e,t){e in n?n[e]=t:i(e,t)}}},xe=`!`,Se=`:`,Ce=[],we=(e,t,n,r,i)=>({modifiers:e,hasImportantModifier:t,baseClassName:n,maybePostfixModifierPosition:r,isExternal:i}),Te=e=>{let{prefix:t,experimentalParseClassName:n}=e,r=e=>{let t=[],n=0,r=0,i=0,a,o=e.length;for(let s=0;s<o;s++){let o=e[s];if(n===0&&r===0){if(o===Se){t.push(e.slice(i,s)),i=s+1;continue}if(o===`/`){a=s;continue}}o===`[`?n++:o===`]`?n--:o===`(`?r++:o===`)`&&r--}let s=t.length===0?e:e.slice(i),c=s,l=!1;s.endsWith(xe)?(c=s.slice(0,-1),l=!0):s.startsWith(xe)&&(c=s.slice(1),l=!0);let u=a&&a>i?a-i:void 0;return we(t,l,c,u)};if(t){let e=t+Se,n=r;r=t=>t.startsWith(e)?n(t.slice(e.length)):we(Ce,!1,t,void 0,!0)}if(n){let e=r;r=t=>n({className:t,parseClassName:e})}return r},Ee=e=>{let t=new Map;return e.orderSensitiveModifiers.forEach((e,n)=>{t.set(e,1e6+n)}),e=>{let n=[],r=[];for(let i=0;i<e.length;i++){let a=e[i],o=a[0]===`[`,s=t.has(a);o||s?(r.length>0&&(r.sort(),n.push(...r),r=[]),n.push(a)):r.push(a)}return r.length>0&&(r.sort(),n.push(...r)),n}},De=e=>({cache:be(e.cacheSize),parseClassName:Te(e),sortModifiers:Ee(e),postfixLookupClassGroupIds:Oe(e),...z(e)}),Oe=e=>{let t=Object.create(null),n=e.postfixLookupClassGroups;if(n)for(let e=0;e<n.length;e++)t[n[e]]=!0;return t},ke=/\s+/,Ae=(e,t)=>{let{parseClassName:n,getClassGroupId:r,getConflictingClassGroupIds:i,sortModifiers:a,postfixLookupClassGroupIds:o}=t,s=[],c=e.trim().split(ke),l=``;for(let e=c.length-1;e>=0;--e){let t=c[e],{isExternal:u,modifiers:d,hasImportantModifier:f,baseClassName:p,maybePostfixModifierPosition:m}=n(t);if(u){l=t+(l.length>0?` `+l:l);continue}let h=!!m,g;if(h){g=r(p.substring(0,m));let e=g&&o[g]?r(p):void 0;e&&e!==g&&(g=e,h=!1)}else g=r(p);if(!g){if(!h){l=t+(l.length>0?` `+l:l);continue}if(g=r(p),!g){l=t+(l.length>0?` `+l:l);continue}h=!1}let _=d.length===0?``:d.length===1?d[0]:a(d).join(`:`),v=f?_+xe:_,y=v+g;if(s.indexOf(y)>-1)continue;s.push(y);let b=i(g,h);for(let e=0;e<b.length;++e){let t=b[e];s.push(v+t)}l=t+(l.length>0?` `+l:l)}return l},je=(...e)=>{let t=0,n,r,i=``;for(;t<e.length;)(n=e[t++])&&(r=Me(n))&&(i&&(i+=` `),i+=r);return i},Me=e=>{if(typeof e==`string`)return e;let t,n=``;for(let r=0;r<e.length;r++)e[r]&&(t=Me(e[r]))&&(n&&(n+=` `),n+=t);return n},Ne=(e,...t)=>{let n,r,i,a,o=o=>(n=De(t.reduce((e,t)=>t(e),e())),r=n.cache.get,i=n.cache.set,a=s,s(o)),s=e=>{let t=r(e);if(t)return t;let a=Ae(e,n);return i(e,a),a};return a=o,(...e)=>a(je(...e))},Pe=[],V=e=>{let t=t=>t[e]||Pe;return t.isThemeGetter=!0,t},Fe=/^\[(?:(\w[\w-]*):)?(.+)\]$/i,Ie=/^\((?:(\w[\w-]*):)?(.+)\)$/i,Le=/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/,Re=/^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/,ze=/\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/,Be=/^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/,Ve=/^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/,He=/^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/,H=e=>Le.test(e),U=e=>!!e&&!Number.isNaN(Number(e)),W=e=>!!e&&Number.isInteger(Number(e)),Ue=e=>e.endsWith(`%`)&&U(e.slice(0,-1)),G=e=>Re.test(e),We=()=>!0,Ge=e=>ze.test(e)&&!Be.test(e),Ke=()=>!1,qe=e=>Ve.test(e),Je=e=>He.test(e),Ye=e=>!K(e)&&!J(e),Xe=e=>e.startsWith(`@container`)&&(e[10]===`/`&&e[11]!==void 0||e[11]===`s`&&e[16]!==void 0&&e.startsWith(`-size/`,10)||e[11]===`n`&&e[18]!==void 0&&e.startsWith(`-normal/`,10)),Ze=e=>Z(e,dt,Ke),K=e=>Fe.test(e),q=e=>Z(e,ft,Ge),Qe=e=>Z(e,pt,U),$e=e=>Z(e,ht,We),et=e=>Z(e,mt,Ke),tt=e=>Z(e,lt,Ke),nt=e=>Z(e,ut,Je),rt=e=>Z(e,gt,qe),J=e=>Ie.test(e),Y=e=>Q(e,ft),it=e=>Q(e,mt),at=e=>Q(e,lt),ot=e=>Q(e,dt),st=e=>Q(e,ut),X=e=>Q(e,gt,!0),ct=e=>Q(e,ht,!0),Z=(e,t,n)=>{let r=Fe.exec(e);return r?r[1]?t(r[1]):n(r[2]):!1},Q=(e,t,n=!1)=>{let r=Ie.exec(e);return r?r[1]?t(r[1]):n:!1},lt=e=>e===`position`||e===`percentage`,ut=e=>e===`image`||e===`url`,dt=e=>e===`length`||e===`size`||e===`bg-size`,ft=e=>e===`length`,pt=e=>e===`number`,mt=e=>e===`family-name`,ht=e=>e===`number`||e===`weight`,gt=e=>e===`shadow`,_t=Ne(()=>{let e=V(`color`),t=V(`font`),n=V(`text`),r=V(`font-weight`),i=V(`tracking`),a=V(`leading`),o=V(`breakpoint`),s=V(`container`),c=V(`spacing`),l=V(`radius`),u=V(`shadow`),d=V(`inset-shadow`),f=V(`text-shadow`),p=V(`drop-shadow`),m=V(`blur`),h=V(`perspective`),g=V(`aspect`),_=V(`ease`),v=V(`animate`),y=()=>[`auto`,`avoid`,`all`,`avoid-page`,`page`,`left`,`right`,`column`],b=()=>[`center`,`top`,`bottom`,`left`,`right`,`top-left`,`left-top`,`top-right`,`right-top`,`bottom-right`,`right-bottom`,`bottom-left`,`left-bottom`],ee=()=>[...b(),J,K],x=()=>[`auto`,`hidden`,`clip`,`visible`,`scroll`],te=()=>[`auto`,`contain`,`none`],S=()=>[J,K,c],C=()=>[H,`full`,`auto`,...S()],w=()=>[W,`none`,`subgrid`,J,K],ne=()=>[`auto`,{span:[`full`,W,J,K]},W,J,K],T=()=>[W,`auto`,J,K],re=()=>[`auto`,`min`,`max`,`fr`,J,K],E=()=>[`start`,`end`,`center`,`between`,`around`,`evenly`,`stretch`,`baseline`,`center-safe`,`end-safe`],D=()=>[`start`,`end`,`center`,`stretch`,`center-safe`,`end-safe`],O=()=>[`auto`,...S()],k=()=>[H,`auto`,`full`,`dvw`,`dvh`,`lvw`,`lvh`,`svw`,`svh`,`min`,`max`,`fit`,...S()],ie=()=>[H,`screen`,`full`,`dvw`,`lvw`,`svw`,`min`,`max`,`fit`,...S()],ae=()=>[H,`screen`,`full`,`lh`,`dvh`,`lvh`,`svh`,`min`,`max`,`fit`,...S()],A=()=>[e,J,K],oe=()=>[...b(),at,tt,{position:[J,K]}],se=()=>[`no-repeat`,{repeat:[``,`x`,`y`,`space`,`round`]}],ce=()=>[`auto`,`cover`,`contain`,ot,Ze,{size:[J,K]}],j=()=>[Ue,Y,q],M=()=>[``,`none`,`full`,l,J,K],N=()=>[``,U,Y,q],P=()=>[`solid`,`dashed`,`dotted`,`double`],le=()=>[`normal`,`multiply`,`screen`,`overlay`,`darken`,`lighten`,`color-dodge`,`color-burn`,`hard-light`,`soft-light`,`difference`,`exclusion`,`hue`,`saturation`,`color`,`luminosity`],F=()=>[U,Ue,at,tt],I=()=>[``,`none`,m,J,K],L=()=>[`none`,U,J,K],R=()=>[`none`,U,J,K],z=()=>[U,J,K],B=()=>[H,`full`,...S()];return{cacheSize:500,theme:{animate:[`spin`,`ping`,`pulse`,`bounce`],aspect:[`video`],blur:[G],breakpoint:[G],color:[We],container:[G],"drop-shadow":[G],ease:[`in`,`out`,`in-out`],font:[Ye],"font-weight":[`thin`,`extralight`,`light`,`normal`,`medium`,`semibold`,`bold`,`extrabold`,`black`],"inset-shadow":[G],leading:[`none`,`tight`,`snug`,`normal`,`relaxed`,`loose`],perspective:[`dramatic`,`near`,`normal`,`midrange`,`distant`,`none`],radius:[G],shadow:[G],spacing:[`px`,U],text:[G],"text-shadow":[G],tracking:[`tighter`,`tight`,`normal`,`wide`,`wider`,`widest`]},classGroups:{aspect:[{aspect:[`auto`,`square`,H,K,J,g]}],container:[`container`],"container-type":[{"@container":[``,`normal`,`size`,J,K]}],"container-named":[Xe],columns:[{columns:[U,K,J,s]}],"break-after":[{"break-after":y()}],"break-before":[{"break-before":y()}],"break-inside":[{"break-inside":[`auto`,`avoid`,`avoid-page`,`avoid-column`]}],"box-decoration":[{"box-decoration":[`slice`,`clone`]}],box:[{box:[`border`,`content`]}],display:[`block`,`inline-block`,`inline`,`flex`,`inline-flex`,`table`,`inline-table`,`table-caption`,`table-cell`,`table-column`,`table-column-group`,`table-footer-group`,`table-header-group`,`table-row-group`,`table-row`,`flow-root`,`grid`,`inline-grid`,`contents`,`list-item`,`hidden`],sr:[`sr-only`,`not-sr-only`],float:[{float:[`right`,`left`,`none`,`start`,`end`]}],clear:[{clear:[`left`,`right`,`both`,`none`,`start`,`end`]}],isolation:[`isolate`,`isolation-auto`],"object-fit":[{object:[`contain`,`cover`,`fill`,`none`,`scale-down`]}],"object-position":[{object:ee()}],overflow:[{overflow:x()}],"overflow-x":[{"overflow-x":x()}],"overflow-y":[{"overflow-y":x()}],overscroll:[{overscroll:te()}],"overscroll-x":[{"overscroll-x":te()}],"overscroll-y":[{"overscroll-y":te()}],position:[`static`,`fixed`,`absolute`,`relative`,`sticky`],inset:[{inset:C()}],"inset-x":[{"inset-x":C()}],"inset-y":[{"inset-y":C()}],start:[{"inset-s":C(),start:C()}],end:[{"inset-e":C(),end:C()}],"inset-bs":[{"inset-bs":C()}],"inset-be":[{"inset-be":C()}],top:[{top:C()}],right:[{right:C()}],bottom:[{bottom:C()}],left:[{left:C()}],visibility:[`visible`,`invisible`,`collapse`],z:[{z:[W,`auto`,J,K]}],basis:[{basis:[H,`full`,`auto`,s,...S()]}],"flex-direction":[{flex:[`row`,`row-reverse`,`col`,`col-reverse`]}],"flex-wrap":[{flex:[`nowrap`,`wrap`,`wrap-reverse`]}],flex:[{flex:[U,H,`auto`,`initial`,`none`,K]}],grow:[{grow:[``,U,J,K]}],shrink:[{shrink:[``,U,J,K]}],order:[{order:[W,`first`,`last`,`none`,J,K]}],"grid-cols":[{"grid-cols":w()}],"col-start-end":[{col:ne()}],"col-start":[{"col-start":T()}],"col-end":[{"col-end":T()}],"grid-rows":[{"grid-rows":w()}],"row-start-end":[{row:ne()}],"row-start":[{"row-start":T()}],"row-end":[{"row-end":T()}],"grid-flow":[{"grid-flow":[`row`,`col`,`dense`,`row-dense`,`col-dense`]}],"auto-cols":[{"auto-cols":re()}],"auto-rows":[{"auto-rows":re()}],gap:[{gap:S()}],"gap-x":[{"gap-x":S()}],"gap-y":[{"gap-y":S()}],"justify-content":[{justify:[...E(),`normal`]}],"justify-items":[{"justify-items":[...D(),`normal`]}],"justify-self":[{"justify-self":[`auto`,...D()]}],"align-content":[{content:[`normal`,...E()]}],"align-items":[{items:[...D(),{baseline:[``,`last`]}]}],"align-self":[{self:[`auto`,...D(),{baseline:[``,`last`]}]}],"place-content":[{"place-content":E()}],"place-items":[{"place-items":[...D(),`baseline`]}],"place-self":[{"place-self":[`auto`,...D()]}],p:[{p:S()}],px:[{px:S()}],py:[{py:S()}],ps:[{ps:S()}],pe:[{pe:S()}],pbs:[{pbs:S()}],pbe:[{pbe:S()}],pt:[{pt:S()}],pr:[{pr:S()}],pb:[{pb:S()}],pl:[{pl:S()}],m:[{m:O()}],mx:[{mx:O()}],my:[{my:O()}],ms:[{ms:O()}],me:[{me:O()}],mbs:[{mbs:O()}],mbe:[{mbe:O()}],mt:[{mt:O()}],mr:[{mr:O()}],mb:[{mb:O()}],ml:[{ml:O()}],"space-x":[{"space-x":S()}],"space-x-reverse":[`space-x-reverse`],"space-y":[{"space-y":S()}],"space-y-reverse":[`space-y-reverse`],size:[{size:k()}],"inline-size":[{inline:[`auto`,...ie()]}],"min-inline-size":[{"min-inline":[`auto`,...ie()]}],"max-inline-size":[{"max-inline":[`none`,...ie()]}],"block-size":[{block:[`auto`,...ae()]}],"min-block-size":[{"min-block":[`auto`,...ae()]}],"max-block-size":[{"max-block":[`none`,...ae()]}],w:[{w:[s,`screen`,...k()]}],"min-w":[{"min-w":[s,`screen`,`none`,...k()]}],"max-w":[{"max-w":[s,`screen`,`none`,`prose`,{screen:[o]},...k()]}],h:[{h:[`screen`,`lh`,...k()]}],"min-h":[{"min-h":[`screen`,`lh`,`none`,...k()]}],"max-h":[{"max-h":[`screen`,`lh`,...k()]}],"font-size":[{text:[`base`,n,Y,q]}],"font-smoothing":[`antialiased`,`subpixel-antialiased`],"font-style":[`italic`,`not-italic`],"font-weight":[{font:[r,ct,$e]}],"font-stretch":[{"font-stretch":[`ultra-condensed`,`extra-condensed`,`condensed`,`semi-condensed`,`normal`,`semi-expanded`,`expanded`,`extra-expanded`,`ultra-expanded`,Ue,K]}],"font-family":[{font:[it,et,t]}],"font-features":[{"font-features":[K]}],"fvn-normal":[`normal-nums`],"fvn-ordinal":[`ordinal`],"fvn-slashed-zero":[`slashed-zero`],"fvn-figure":[`lining-nums`,`oldstyle-nums`],"fvn-spacing":[`proportional-nums`,`tabular-nums`],"fvn-fraction":[`diagonal-fractions`,`stacked-fractions`],tracking:[{tracking:[i,J,K]}],"line-clamp":[{"line-clamp":[U,`none`,J,Qe]}],leading:[{leading:[a,...S()]}],"list-image":[{"list-image":[`none`,J,K]}],"list-style-position":[{list:[`inside`,`outside`]}],"list-style-type":[{list:[`disc`,`decimal`,`none`,J,K]}],"text-alignment":[{text:[`left`,`center`,`right`,`justify`,`start`,`end`]}],"placeholder-color":[{placeholder:A()}],"text-color":[{text:A()}],"text-decoration":[`underline`,`overline`,`line-through`,`no-underline`],"text-decoration-style":[{decoration:[...P(),`wavy`]}],"text-decoration-thickness":[{decoration:[U,`from-font`,`auto`,J,q]}],"text-decoration-color":[{decoration:A()}],"underline-offset":[{"underline-offset":[U,`auto`,J,K]}],"text-transform":[`uppercase`,`lowercase`,`capitalize`,`normal-case`],"text-overflow":[`truncate`,`text-ellipsis`,`text-clip`],"text-wrap":[{text:[`wrap`,`nowrap`,`balance`,`pretty`]}],indent:[{indent:S()}],"tab-size":[{tab:[W,J,K]}],"vertical-align":[{align:[`baseline`,`top`,`middle`,`bottom`,`text-top`,`text-bottom`,`sub`,`super`,J,K]}],whitespace:[{whitespace:[`normal`,`nowrap`,`pre`,`pre-line`,`pre-wrap`,`break-spaces`]}],break:[{break:[`normal`,`words`,`all`,`keep`]}],wrap:[{wrap:[`break-word`,`anywhere`,`normal`]}],hyphens:[{hyphens:[`none`,`manual`,`auto`]}],content:[{content:[`none`,J,K]}],"bg-attachment":[{bg:[`fixed`,`local`,`scroll`]}],"bg-clip":[{"bg-clip":[`border`,`padding`,`content`,`text`]}],"bg-origin":[{"bg-origin":[`border`,`padding`,`content`]}],"bg-position":[{bg:oe()}],"bg-repeat":[{bg:se()}],"bg-size":[{bg:ce()}],"bg-image":[{bg:[`none`,{linear:[{to:[`t`,`tr`,`r`,`br`,`b`,`bl`,`l`,`tl`]},W,J,K],radial:[``,J,K],conic:[W,J,K]},st,nt]}],"bg-color":[{bg:A()}],"gradient-from-pos":[{from:j()}],"gradient-via-pos":[{via:j()}],"gradient-to-pos":[{to:j()}],"gradient-from":[{from:A()}],"gradient-via":[{via:A()}],"gradient-to":[{to:A()}],rounded:[{rounded:M()}],"rounded-s":[{"rounded-s":M()}],"rounded-e":[{"rounded-e":M()}],"rounded-t":[{"rounded-t":M()}],"rounded-r":[{"rounded-r":M()}],"rounded-b":[{"rounded-b":M()}],"rounded-l":[{"rounded-l":M()}],"rounded-ss":[{"rounded-ss":M()}],"rounded-se":[{"rounded-se":M()}],"rounded-ee":[{"rounded-ee":M()}],"rounded-es":[{"rounded-es":M()}],"rounded-tl":[{"rounded-tl":M()}],"rounded-tr":[{"rounded-tr":M()}],"rounded-br":[{"rounded-br":M()}],"rounded-bl":[{"rounded-bl":M()}],"border-w":[{border:N()}],"border-w-x":[{"border-x":N()}],"border-w-y":[{"border-y":N()}],"border-w-s":[{"border-s":N()}],"border-w-e":[{"border-e":N()}],"border-w-bs":[{"border-bs":N()}],"border-w-be":[{"border-be":N()}],"border-w-t":[{"border-t":N()}],"border-w-r":[{"border-r":N()}],"border-w-b":[{"border-b":N()}],"border-w-l":[{"border-l":N()}],"divide-x":[{"divide-x":N()}],"divide-x-reverse":[`divide-x-reverse`],"divide-y":[{"divide-y":N()}],"divide-y-reverse":[`divide-y-reverse`],"border-style":[{border:[...P(),`hidden`,`none`]}],"divide-style":[{divide:[...P(),`hidden`,`none`]}],"border-color":[{border:A()}],"border-color-x":[{"border-x":A()}],"border-color-y":[{"border-y":A()}],"border-color-s":[{"border-s":A()}],"border-color-e":[{"border-e":A()}],"border-color-bs":[{"border-bs":A()}],"border-color-be":[{"border-be":A()}],"border-color-t":[{"border-t":A()}],"border-color-r":[{"border-r":A()}],"border-color-b":[{"border-b":A()}],"border-color-l":[{"border-l":A()}],"divide-color":[{divide:A()}],"outline-style":[{outline:[...P(),`none`,`hidden`]}],"outline-offset":[{"outline-offset":[U,J,K]}],"outline-w":[{outline:[``,U,Y,q]}],"outline-color":[{outline:A()}],shadow:[{shadow:[``,`none`,u,X,rt]}],"shadow-color":[{shadow:A()}],"inset-shadow":[{"inset-shadow":[`none`,d,X,rt]}],"inset-shadow-color":[{"inset-shadow":A()}],"ring-w":[{ring:N()}],"ring-w-inset":[`ring-inset`],"ring-color":[{ring:A()}],"ring-offset-w":[{"ring-offset":[U,q]}],"ring-offset-color":[{"ring-offset":A()}],"inset-ring-w":[{"inset-ring":N()}],"inset-ring-color":[{"inset-ring":A()}],"text-shadow":[{"text-shadow":[`none`,f,X,rt]}],"text-shadow-color":[{"text-shadow":A()}],opacity:[{opacity:[U,J,K]}],"mix-blend":[{"mix-blend":[...le(),`plus-darker`,`plus-lighter`]}],"bg-blend":[{"bg-blend":le()}],"mask-clip":[{"mask-clip":[`border`,`padding`,`content`,`fill`,`stroke`,`view`]},`mask-no-clip`],"mask-composite":[{mask:[`add`,`subtract`,`intersect`,`exclude`]}],"mask-image-linear-pos":[{"mask-linear":[U]}],"mask-image-linear-from-pos":[{"mask-linear-from":F()}],"mask-image-linear-to-pos":[{"mask-linear-to":F()}],"mask-image-linear-from-color":[{"mask-linear-from":A()}],"mask-image-linear-to-color":[{"mask-linear-to":A()}],"mask-image-t-from-pos":[{"mask-t-from":F()}],"mask-image-t-to-pos":[{"mask-t-to":F()}],"mask-image-t-from-color":[{"mask-t-from":A()}],"mask-image-t-to-color":[{"mask-t-to":A()}],"mask-image-r-from-pos":[{"mask-r-from":F()}],"mask-image-r-to-pos":[{"mask-r-to":F()}],"mask-image-r-from-color":[{"mask-r-from":A()}],"mask-image-r-to-color":[{"mask-r-to":A()}],"mask-image-b-from-pos":[{"mask-b-from":F()}],"mask-image-b-to-pos":[{"mask-b-to":F()}],"mask-image-b-from-color":[{"mask-b-from":A()}],"mask-image-b-to-color":[{"mask-b-to":A()}],"mask-image-l-from-pos":[{"mask-l-from":F()}],"mask-image-l-to-pos":[{"mask-l-to":F()}],"mask-image-l-from-color":[{"mask-l-from":A()}],"mask-image-l-to-color":[{"mask-l-to":A()}],"mask-image-x-from-pos":[{"mask-x-from":F()}],"mask-image-x-to-pos":[{"mask-x-to":F()}],"mask-image-x-from-color":[{"mask-x-from":A()}],"mask-image-x-to-color":[{"mask-x-to":A()}],"mask-image-y-from-pos":[{"mask-y-from":F()}],"mask-image-y-to-pos":[{"mask-y-to":F()}],"mask-image-y-from-color":[{"mask-y-from":A()}],"mask-image-y-to-color":[{"mask-y-to":A()}],"mask-image-radial":[{"mask-radial":[J,K]}],"mask-image-radial-from-pos":[{"mask-radial-from":F()}],"mask-image-radial-to-pos":[{"mask-radial-to":F()}],"mask-image-radial-from-color":[{"mask-radial-from":A()}],"mask-image-radial-to-color":[{"mask-radial-to":A()}],"mask-image-radial-shape":[{"mask-radial":[`circle`,`ellipse`]}],"mask-image-radial-size":[{"mask-radial":[{closest:[`side`,`corner`],farthest:[`side`,`corner`]}]}],"mask-image-radial-pos":[{"mask-radial-at":b()}],"mask-image-conic-pos":[{"mask-conic":[U]}],"mask-image-conic-from-pos":[{"mask-conic-from":F()}],"mask-image-conic-to-pos":[{"mask-conic-to":F()}],"mask-image-conic-from-color":[{"mask-conic-from":A()}],"mask-image-conic-to-color":[{"mask-conic-to":A()}],"mask-mode":[{mask:[`alpha`,`luminance`,`match`]}],"mask-origin":[{"mask-origin":[`border`,`padding`,`content`,`fill`,`stroke`,`view`]}],"mask-position":[{mask:oe()}],"mask-repeat":[{mask:se()}],"mask-size":[{mask:ce()}],"mask-type":[{"mask-type":[`alpha`,`luminance`]}],"mask-image":[{mask:[`none`,J,K]}],filter:[{filter:[``,`none`,J,K]}],blur:[{blur:I()}],brightness:[{brightness:[U,J,K]}],contrast:[{contrast:[U,J,K]}],"drop-shadow":[{"drop-shadow":[``,`none`,p,X,rt]}],"drop-shadow-color":[{"drop-shadow":A()}],grayscale:[{grayscale:[``,U,J,K]}],"hue-rotate":[{"hue-rotate":[U,J,K]}],invert:[{invert:[``,U,J,K]}],saturate:[{saturate:[U,J,K]}],sepia:[{sepia:[``,U,J,K]}],"backdrop-filter":[{"backdrop-filter":[``,`none`,J,K]}],"backdrop-blur":[{"backdrop-blur":I()}],"backdrop-brightness":[{"backdrop-brightness":[U,J,K]}],"backdrop-contrast":[{"backdrop-contrast":[U,J,K]}],"backdrop-grayscale":[{"backdrop-grayscale":[``,U,J,K]}],"backdrop-hue-rotate":[{"backdrop-hue-rotate":[U,J,K]}],"backdrop-invert":[{"backdrop-invert":[``,U,J,K]}],"backdrop-opacity":[{"backdrop-opacity":[U,J,K]}],"backdrop-saturate":[{"backdrop-saturate":[U,J,K]}],"backdrop-sepia":[{"backdrop-sepia":[``,U,J,K]}],"border-collapse":[{border:[`collapse`,`separate`]}],"border-spacing":[{"border-spacing":S()}],"border-spacing-x":[{"border-spacing-x":S()}],"border-spacing-y":[{"border-spacing-y":S()}],"table-layout":[{table:[`auto`,`fixed`]}],caption:[{caption:[`top`,`bottom`]}],transition:[{transition:[``,`all`,`colors`,`opacity`,`shadow`,`transform`,`none`,J,K]}],"transition-behavior":[{transition:[`normal`,`discrete`]}],duration:[{duration:[U,`initial`,J,K]}],ease:[{ease:[`linear`,`initial`,_,J,K]}],delay:[{delay:[U,J,K]}],animate:[{animate:[`none`,v,J,K]}],backface:[{backface:[`hidden`,`visible`]}],perspective:[{perspective:[h,J,K]}],"perspective-origin":[{"perspective-origin":ee()}],rotate:[{rotate:L()}],"rotate-x":[{"rotate-x":L()}],"rotate-y":[{"rotate-y":L()}],"rotate-z":[{"rotate-z":L()}],scale:[{scale:R()}],"scale-x":[{"scale-x":R()}],"scale-y":[{"scale-y":R()}],"scale-z":[{"scale-z":R()}],"scale-3d":[`scale-3d`],skew:[{skew:z()}],"skew-x":[{"skew-x":z()}],"skew-y":[{"skew-y":z()}],transform:[{transform:[J,K,``,`none`,`gpu`,`cpu`]}],"transform-origin":[{origin:ee()}],"transform-style":[{transform:[`3d`,`flat`]}],translate:[{translate:B()}],"translate-x":[{"translate-x":B()}],"translate-y":[{"translate-y":B()}],"translate-z":[{"translate-z":B()}],"translate-none":[`translate-none`],zoom:[{zoom:[W,J,K]}],accent:[{accent:A()}],appearance:[{appearance:[`none`,`auto`]}],"caret-color":[{caret:A()}],"color-scheme":[{scheme:[`normal`,`dark`,`light`,`light-dark`,`only-dark`,`only-light`]}],cursor:[{cursor:[`auto`,`default`,`pointer`,`wait`,`text`,`move`,`help`,`not-allowed`,`none`,`context-menu`,`progress`,`cell`,`crosshair`,`vertical-text`,`alias`,`copy`,`no-drop`,`grab`,`grabbing`,`all-scroll`,`col-resize`,`row-resize`,`n-resize`,`e-resize`,`s-resize`,`w-resize`,`ne-resize`,`nw-resize`,`se-resize`,`sw-resize`,`ew-resize`,`ns-resize`,`nesw-resize`,`nwse-resize`,`zoom-in`,`zoom-out`,J,K]}],"field-sizing":[{"field-sizing":[`fixed`,`content`]}],"pointer-events":[{"pointer-events":[`auto`,`none`]}],resize:[{resize:[`none`,``,`y`,`x`]}],"scroll-behavior":[{scroll:[`auto`,`smooth`]}],"scrollbar-thumb-color":[{"scrollbar-thumb":A()}],"scrollbar-track-color":[{"scrollbar-track":A()}],"scrollbar-gutter":[{"scrollbar-gutter":[`auto`,`stable`,`both`]}],"scrollbar-w":[{scrollbar:[`auto`,`thin`,`none`]}],"scroll-m":[{"scroll-m":S()}],"scroll-mx":[{"scroll-mx":S()}],"scroll-my":[{"scroll-my":S()}],"scroll-ms":[{"scroll-ms":S()}],"scroll-me":[{"scroll-me":S()}],"scroll-mbs":[{"scroll-mbs":S()}],"scroll-mbe":[{"scroll-mbe":S()}],"scroll-mt":[{"scroll-mt":S()}],"scroll-mr":[{"scroll-mr":S()}],"scroll-mb":[{"scroll-mb":S()}],"scroll-ml":[{"scroll-ml":S()}],"scroll-p":[{"scroll-p":S()}],"scroll-px":[{"scroll-px":S()}],"scroll-py":[{"scroll-py":S()}],"scroll-ps":[{"scroll-ps":S()}],"scroll-pe":[{"scroll-pe":S()}],"scroll-pbs":[{"scroll-pbs":S()}],"scroll-pbe":[{"scroll-pbe":S()}],"scroll-pt":[{"scroll-pt":S()}],"scroll-pr":[{"scroll-pr":S()}],"scroll-pb":[{"scroll-pb":S()}],"scroll-pl":[{"scroll-pl":S()}],"snap-align":[{snap:[`start`,`end`,`center`,`align-none`]}],"snap-stop":[{snap:[`normal`,`always`]}],"snap-type":[{snap:[`none`,`x`,`y`,`both`]}],"snap-strictness":[{snap:[`mandatory`,`proximity`]}],touch:[{touch:[`auto`,`none`,`manipulation`]}],"touch-x":[{"touch-pan":[`x`,`left`,`right`]}],"touch-y":[{"touch-pan":[`y`,`up`,`down`]}],"touch-pz":[`touch-pinch-zoom`],select:[{select:[`none`,`text`,`all`,`auto`]}],"will-change":[{"will-change":[`auto`,`scroll`,`contents`,`transform`,J,K]}],fill:[{fill:[`none`,...A()]}],"stroke-w":[{stroke:[U,Y,q,Qe]}],stroke:[{stroke:[`none`,...A()]}],"forced-color-adjust":[{"forced-color-adjust":[`auto`,`none`]}]},conflictingClassGroups:{"container-named":[`container-type`],overflow:[`overflow-x`,`overflow-y`],overscroll:[`overscroll-x`,`overscroll-y`],inset:[`inset-x`,`inset-y`,`inset-bs`,`inset-be`,`start`,`end`,`top`,`right`,`bottom`,`left`],"inset-x":[`right`,`left`],"inset-y":[`top`,`bottom`],flex:[`basis`,`grow`,`shrink`],gap:[`gap-x`,`gap-y`],p:[`px`,`py`,`ps`,`pe`,`pbs`,`pbe`,`pt`,`pr`,`pb`,`pl`],px:[`pr`,`pl`],py:[`pt`,`pb`],m:[`mx`,`my`,`ms`,`me`,`mbs`,`mbe`,`mt`,`mr`,`mb`,`ml`],mx:[`mr`,`ml`],my:[`mt`,`mb`],size:[`w`,`h`],"font-size":[`leading`],"fvn-normal":[`fvn-ordinal`,`fvn-slashed-zero`,`fvn-figure`,`fvn-spacing`,`fvn-fraction`],"fvn-ordinal":[`fvn-normal`],"fvn-slashed-zero":[`fvn-normal`],"fvn-figure":[`fvn-normal`],"fvn-spacing":[`fvn-normal`],"fvn-fraction":[`fvn-normal`],"line-clamp":[`display`,`overflow`],rounded:[`rounded-s`,`rounded-e`,`rounded-t`,`rounded-r`,`rounded-b`,`rounded-l`,`rounded-ss`,`rounded-se`,`rounded-ee`,`rounded-es`,`rounded-tl`,`rounded-tr`,`rounded-br`,`rounded-bl`],"rounded-s":[`rounded-ss`,`rounded-es`],"rounded-e":[`rounded-se`,`rounded-ee`],"rounded-t":[`rounded-tl`,`rounded-tr`],"rounded-r":[`rounded-tr`,`rounded-br`],"rounded-b":[`rounded-br`,`rounded-bl`],"rounded-l":[`rounded-tl`,`rounded-bl`],"border-spacing":[`border-spacing-x`,`border-spacing-y`],"border-w":[`border-w-x`,`border-w-y`,`border-w-s`,`border-w-e`,`border-w-bs`,`border-w-be`,`border-w-t`,`border-w-r`,`border-w-b`,`border-w-l`],"border-w-x":[`border-w-r`,`border-w-l`],"border-w-y":[`border-w-t`,`border-w-b`],"border-color":[`border-color-x`,`border-color-y`,`border-color-s`,`border-color-e`,`border-color-bs`,`border-color-be`,`border-color-t`,`border-color-r`,`border-color-b`,`border-color-l`],"border-color-x":[`border-color-r`,`border-color-l`],"border-color-y":[`border-color-t`,`border-color-b`],translate:[`translate-x`,`translate-y`,`translate-none`],"translate-none":[`translate`,`translate-x`,`translate-y`,`translate-z`],"scroll-m":[`scroll-mx`,`scroll-my`,`scroll-ms`,`scroll-me`,`scroll-mbs`,`scroll-mbe`,`scroll-mt`,`scroll-mr`,`scroll-mb`,`scroll-ml`],"scroll-mx":[`scroll-mr`,`scroll-ml`],"scroll-my":[`scroll-mt`,`scroll-mb`],"scroll-p":[`scroll-px`,`scroll-py`,`scroll-ps`,`scroll-pe`,`scroll-pbs`,`scroll-pbe`,`scroll-pt`,`scroll-pr`,`scroll-pb`,`scroll-pl`],"scroll-px":[`scroll-pr`,`scroll-pl`],"scroll-py":[`scroll-pt`,`scroll-pb`],touch:[`touch-x`,`touch-y`,`touch-pz`],"touch-x":[`touch`],"touch-y":[`touch`],"touch-pz":[`touch`]},conflictingClassGroupModifiers:{"font-size":[`leading`]},postfixLookupClassGroups:[`container-type`],orderSensitiveModifiers:[`*`,`**`,`after`,`backdrop`,`before`,`details-content`,`file`,`first-letter`,`first-line`,`marker`,`placeholder`,`selection`]}});function vt(...e){return _t(N(e))}var $=n();function yt({className:e}){return(0,$.jsx)(`span`,{className:vt(`font-display text-xl font-semibold tracking-tight text-ink`,e),"aria-hidden":`true`,children:`HB`})}function bt(){let e=(0,O.useRef)(null),t=(0,O.useRef)(0),[n,r]=(0,O.useState)(!1),[i,a]=(0,O.useState)(``),o=()=>{window.clearTimeout(t.current),r(!0)},s=(e=0)=>{window.clearTimeout(t.current),t.current=window.setTimeout(()=>{r(!1),a(``)},e)};return(0,O.useEffect)(()=>()=>window.clearTimeout(t.current),[]),(0,O.useEffect)(()=>{if(!n)return;let t=e=>{e.key===`Escape`&&r(!1)},i=t=>{e.current?.contains(t.target)||r(!1)};return document.addEventListener(`keydown`,t),document.addEventListener(`pointerdown`,i),()=>{document.removeEventListener(`keydown`,t),document.removeEventListener(`pointerdown`,i)}},[n]),(0,$.jsxs)(`div`,{ref:e,className:`id-holder`,"data-open":n||void 0,onPointerEnter:e=>e.pointerType===`mouse`&&o(),onPointerLeave:e=>e.pointerType===`mouse`&&s(160),onBlur:e=>{e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget)&&s()},children:[(0,$.jsx)(`button`,{type:`button`,className:`id-logo`,"aria-expanded":n,"aria-controls":`id-card`,"aria-label":`Contact Harjap Singh Bhatti`,onFocus:e=>e.currentTarget.matches(`:focus-visible`)&&o(),onClick:e=>{let{pointerType:t}=e.nativeEvent;t===`mouse`||!n?o():s()},children:(0,$.jsx)(yt,{})}),(0,$.jsx)(`div`,{id:`id-card`,className:`id-card`,role:`group`,"aria-label":`Contact card`,inert:!n,children:(0,$.jsxs)(`div`,{className:`id-face`,children:[(0,$.jsxs)(`div`,{className:`id-top`,children:[(0,$.jsx)(yt,{}),(0,$.jsx)(`span`,{children:j.email?`Say hello`:`Contact`})]}),(0,$.jsxs)(`div`,{className:`id-body`,children:[(0,$.jsx)(`span`,{className:`id-photo`,"aria-hidden":`true`}),(0,$.jsxs)(`div`,{children:[(0,$.jsx)(`p`,{className:`id-name`,children:k.displayName}),(0,$.jsx)(`p`,{className:`id-role`,children:`Business analytics · MAHE`})]})]}),j.email?(0,$.jsxs)(`div`,{className:`id-mail`,children:[(0,$.jsxs)(`a`,{href:`mailto:${j.email}`,children:[j.email.split(`@`)[0],(0,$.jsx)(`wbr`,{}),`@`,j.email.split(`@`)[1]]}),(0,$.jsx)(`button`,{type:`button`,onClick:async()=>{if(j.email)try{await navigator.clipboard.writeText(j.email),a(`Copied`)}catch{a(`Select the address to copy it`)}},children:i===`Copied`?`Copied ✓`:`Copy`})]}):(0,$.jsx)(`p`,{className:`id-mail id-empty`,children:`Email address to be added`}),(0,$.jsx)(`span`,{className:`sr-only`,role:`status`,children:i})]})})]})}var xt=[{id:`intern-log`,title:`Intern.Log`,seal:`記`,what:`Log a day’s work, then draft a weekly report from your own notes.`,why:`My college needs reports on my internship. I wanted daily notes that I could turn into a draft.`,full:`The full app is still in progress and private.`,source:`<!doctype html>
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
`}],St={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_TOOLS_PAGE??`/tools/`,Ct={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_HOME_PAGE??`/`;function wt(){return(0,$.jsxs)(`footer`,{className:`relative bg-ink px-6 py-16 text-paper md:px-10`,children:[(0,$.jsxs)(`div`,{className:`mx-auto flex max-w-[1400px] flex-col gap-10 md:flex-row md:items-end md:justify-between`,children:[(0,$.jsxs)(`div`,{children:[(0,$.jsx)(yt,{className:`text-paper`}),(0,$.jsx)(`p`,{className:`mt-6 max-w-sm font-sans text-base leading-relaxed text-paper/70`,children:`Still figuring plenty of this out — thanks for reading this far.`}),j.email&&(0,$.jsx)(`a`,{href:`mailto:${j.email}`,className:`link-underline mt-4 inline-block font-sans text-sm text-paper`,children:j.email}),j.links&&j.links.length>0&&(0,$.jsx)(`ul`,{className:`mt-4 flex flex-wrap gap-4`,children:j.links.map(e=>(0,$.jsx)(`li`,{children:(0,$.jsx)(`a`,{href:e.href,className:`link-underline font-sans text-sm text-paper`,children:e.label})},e.href))})]}),(0,$.jsx)(`a`,{href:`#top`,className:`link-underline font-sans text-sm tracking-[0.12em] text-paper/80 uppercase`,children:`Back to top`})]}),(0,$.jsx)(`p`,{className:`mx-auto mt-16 max-w-[1400px] font-sans text-xs tracking-[0.15em] text-paper/65 uppercase`,children:`Harjap Singh Bhatti — Portfolio`}),(0,$.jsx)(`p`,{className:`art-credit mx-auto mt-3 max-w-[1400px] font-sans text-paper`,children:`Artwork: the pines are from “Pine Trees” by Hasegawa Tōhaku, 16th century, Tokyo National Museum. They were recolored and arranged into a new scene digitally.`})]})}export{bt as a,ce as c,ae as d,oe as f,xt as i,ie as l,D as m,Ct as n,vt as o,A as p,St as r,se as s,wt as t,k as u};