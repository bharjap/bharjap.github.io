import{n as e,r as t,t as n}from"./index-BsInVoWk.js";var r=9,i=1.5,a=(e,t,n)=>Math.min(n,Math.max(t,e));function o(e,t){let n=document.createElement(`canvas`);return n.width=Math.max(1,Math.round(e)),n.height=Math.max(1,Math.round(t)),n}function s(e,t,n,r,i){let a=e+.5-n/2,o=t+.5-r/2,s=Math.abs(a)-(n/2-i),c=Math.abs(o)-(r/2-i),l=Math.sign(a),u=Math.sign(o);if(s>0&&c>0){let e=Math.hypot(s,c);return{inside:i-e,nx:l*s/e,ny:u*c/e}}return s>c?{inside:i-s,nx:l,ny:0}:{inside:i-c,nx:0,ny:u}}var c=e=>a(Number.parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,0,Math.min(e.offsetWidth,e.offsetHeight)/2);function l(e,t){let n=0,r=0,i=t;for(;i&&i!==e;)n+=i.offsetLeft,r+=i.offsetTop,i=i.offsetParent;return{left:n,top:r}}async function u(e){let t=e.dataset.painting===`own`,{backgroundImage:n}=getComputedStyle(e,t?null:`::before`),r=new Image;return r.src=/url\("(.+?)"\)/.exec(n)?.[1]??``,await r.decode(),r}function d(e,t){let n=e.dataset.painting===`own`,r=e.offsetWidth,i=e.offsetHeight,a=n?getComputedStyle(e):getComputedStyle(e,`::before`),s=n?{left:0,top:0,width:r,height:i}:{left:Number.parseFloat(a.left)||0,top:Number.parseFloat(a.top)||0,width:Number.parseFloat(a.width)||r,height:Number.parseFloat(a.height)||i},[c=50,l=50]=a.backgroundPosition.split(` `).map(Number.parseFloat),u=Math.max(s.width/t.naturalWidth,s.height/t.naturalHeight),d=t.naturalWidth*u,f=t.naturalHeight*u,p=Math.min(1,2048/Math.max(r,i)),m=o(r*p,i*p),h=o(r*p,i*p),g=m.getContext(`2d`),_=h.getContext(`2d`);if(!g||!_)return null;if(g.scale(p,p),g.translate(s.left,s.top),g.save(),!n&&a.transform.startsWith(`matrix(-1`)&&(g.translate(s.width,0),g.scale(-1,1)),g.beginPath(),g.rect(0,0,s.width,s.height),g.clip(),g.drawImage(t,(s.width-d)*(c/100),(s.height-f)*(l/100),d,f),g.restore(),!n){let e=[`--f0`,`--f1`,`--f2`,`--f3`].map(e=>Number.parseFloat(a.getPropertyValue(e))/100||0),t=g.createLinearGradient(0,0,0,s.height);t.addColorStop(e[0]??0,`transparent`),t.addColorStop(e[1]??0,`#000`),t.addColorStop(e[2]??1,`#000`),t.addColorStop(e[3]??1,`transparent`),g.globalCompositeOperation=`destination-in`,g.fillStyle=t,g.fillRect(-s.left,-s.top,r,i)}return _.fillStyle=getComputedStyle(e).backgroundColor,_.fillRect(0,0,h.width,h.height),_.globalAlpha=n?1:Number.parseFloat(a.opacity)||1,_.drawImage(m,0,0),h}function f(e){let t=e;for(let n of[2,4,r]){let r=o(e.width/n,e.height/n),i=r.getContext(`2d`);if(!i)return e;i.imageSmoothingQuality=`high`,i.drawImage(t,0,0,r.width,r.height),t=r}for(let n of[6,3,1]){let r=o(e.width/n,e.height/n),i=r.getContext(`2d`);if(!i)return e;i.imageSmoothingQuality=`high`,i.drawImage(t,0,0,r.width,r.height),t=r}return t}var p=`#version 300 es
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
}`,h=[`uSharp`,`uSoft`,`uSize`,`uOrigin`,`uField`,`uDpr`,`uRadius`,`uCorner`,`uIndex`,`uTilt`,`uPoint`,`uPress`,`uSwell`];function g(){let e=document.createElement(`canvas`),t=e.getContext(`webgl2`,{alpha:!1,antialias:!1});if(!t)return null;let n=t.createProgram();for(let[e,r]of[[t.VERTEX_SHADER,p],[t.FRAGMENT_SHADER,m]]){let i=t.createShader(e);if(!i)return null;t.shaderSource(i,r),t.compileShader(i),t.attachShader(n,i)}if(t.linkProgram(n),!t.getProgramParameter(n,t.LINK_STATUS))return console.warn(`Liquid glass is off:`,t.getProgramInfoLog(n)),null;t.useProgram(n),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW);let r=t.getAttribLocation(n,`at`);t.enableVertexAttribArray(r),t.vertexAttribPointer(r,2,t.FLOAT,!1,0,0);let a=Object.fromEntries(h.map(e=>[e,t.getUniformLocation(n,e)]));return t.uniform1i(a.uSharp,0),t.uniform1i(a.uSoft,1),t.uniform1f(a.uIndex,i),t.uniform1f(a.uCorner,CSS.supports(`corner-shape`,`squircle`)?4:2),{gl:t,texture(e){let n=t.createTexture();t.bindTexture(t.TEXTURE_2D,n),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e);for(let[e,n]of[[t.TEXTURE_MIN_FILTER,t.LINEAR],[t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE],[t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE]])t.texParameteri(t.TEXTURE_2D,e,n);return n},draw(n,r){let{scene:i,face:o,width:s,height:c,radius:l,left:u,top:d}=n;if(!i?.sharp||!o||t.isContextLost())return;let f=Math.min(window.devicePixelRatio||1,2),p=Math.round(s*f),m=Math.round(c*f);e.width<p&&(e.width=p),e.height<m&&(e.height=m),t.viewport(0,0,p,m),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,i.sharp),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,i.soft),t.uniform2f(a.uSize,s,c),t.uniform2f(a.uOrigin,u,d),t.uniform2f(a.uField,i.width,i.height),t.uniform1f(a.uDpr,f),t.uniform1f(a.uRadius,Math.max(l,1)),t.uniform2f(a.uTilt,r.x,r.y),t.uniform2f(a.uPoint,r.pointX,r.pointY),t.uniform1f(a.uPress,r.press),t.uniform1f(a.uSwell,r.lift),t.drawArrays(t.TRIANGLES,0,3);let h=o.getContext(`2d`,{alpha:!1});h&&((o.width!==p||o.height!==m)&&(o.width=p,o.height=m),h.drawImage(e,0,e.height-m,p,m,0,0,p,m))}}}var _={x:[95,14],y:[95,14],lift:[120,13],pointX:[60,13],pointY:[60,13],press:[80,14]},v={x:0,y:0,lift:0,pointX:0,pointY:0,press:0},y=Object.keys(v);function b(e){let t={...v},n={...v},r={...v},i=0,o=0,s=c=>{let l=a((c-o)/1e3,.001,.05);o=c;let u=!1;for(;l>0;){let e=Math.min(l,.008);l-=e;for(let i of y){let[a,o]=_[i];r[i]+=((n[i]-t[i])*a-r[i]*o)*e,t[i]+=r[i]*e}}for(let e of y){let i=e===`pointX`||e===`pointY`?.5:.002;(Math.abs(n[e]-t[e])>i||Math.abs(r[e])>i*5)&&(u=!0)}u||Object.assign(t,n),e(t),i=u?requestAnimationFrame(s):0};return{now:t,to(e){Object.assign(n,e),!i&&(o=performance.now(),i=requestAnimationFrame(s))},stop:()=>cancelAnimationFrame(i)}}function x(e,t,n){let{element:r}=e,i=Number(r.getAttribute(`data-tilt`))||3.4,o=b(n=>{let a=Math.hypot(n.x,n.y)*i,o=a<.01&&Math.abs(n.lift)<.002;r.style.rotate=o?``:`${-n.y} ${n.x} 0 ${a.toFixed(3)}deg`,r.style.translate=o?``:`0 ${(-9*n.lift).toFixed(2)}px ${(26*n.lift).toFixed(2)}px`,e.face&&t?.draw(e,n)}),s={passive:!0,signal:n},c,l=e=>(c??=r.getBoundingClientRect(),{x:a((e.clientX-c.left)/c.width,0,1),y:a((e.clientY-c.top)/c.height,0,1)});return r.addEventListener(`pointerenter`,t=>{if(t.pointerType!==`mouse`)return;c=r.getBoundingClientRect();let{x:n,y:i}=l(t);o.now.press<.05&&(o.now.pointX=n*e.width,o.now.pointY=i*e.height),o.to({lift:1,press:1})},s),r.addEventListener(`pointermove`,t=>{if(t.pointerType!==`mouse`)return;let{x:n,y:r}=l(t);o.to({x:n*2-1,y:r*2-1,pointX:n*e.width,pointY:r*e.height})},s),r.addEventListener(`pointerleave`,()=>o.to({x:0,y:0,lift:0,press:0}),s),o}function ee(e,t,n,r){let{gl:i}=n,a={width:0,height:0,sharp:null,soft:null},s=0,u=!0,p=async()=>{let s=await r;if(!u)return;let p=d(e,s);if(!p)return;let m=f(p),h=o(p.width/3,p.height/3);h.getContext(`2d`)?.drawImage(m,0,0,h.width,h.height),i.deleteTexture(a.sharp),i.deleteTexture(a.soft),a.sharp=n.texture(p),a.soft=n.texture(h),a.width=e.offsetWidth,a.height=e.offsetHeight;for(let r of t){let{element:t}=r;Object.assign(r,l(e,t),{scene:a,width:t.offsetWidth,height:t.offsetHeight,radius:c(t)}),r.face||(r.face=document.createElement(`canvas`),r.face.className=`glass-face`,r.face.setAttribute(`aria-hidden`,`true`),t.prepend(r.face)),n.draw(r,v),t.dataset.glassReady=``}},m=new ResizeObserver(()=>{window.clearTimeout(s),s=window.setTimeout(()=>void p().catch(()=>{}),a.sharp?160:0)});return m.observe(e),()=>{u=!1,window.clearTimeout(s),m.disconnect();for(let e of t)e.face?.remove(),delete e.element.dataset.glassReady}}var te=`http://www.w3.org/2000/svg`;function S(e,t,n){let r=document.createElementNS(te,e);for(let[e,n]of Object.entries(t))r.setAttribute(e,String(n));return n?.appendChild(r),r}function C(){if(!window.matchMedia(`(hover: hover)`).matches)return!1;let{userAgentData:e}=navigator;return e?e.brands.some(({brand:e})=>e===`Chromium`):/Chrome\//.test(navigator.userAgent)}function ne(e){let t=S(`svg`,{width:0,height:0,"aria-hidden":`true`});t.setAttribute(`style`,`position:absolute;pointer-events:none`);let n=S(`filter`,{id:`live-glass`,x:0,y:0,filterUnits:`userSpaceOnUse`,primitiveUnits:`userSpaceOnUse`,"color-interpolation-filters":`sRGB`},t),r=S(`feImage`,{x:0,y:0,preserveAspectRatio:`none`,result:`map`},n);S(`feDisplacementMap`,{in:`SourceGraphic`,in2:`map`,xChannelSelector:`R`,yChannelSelector:`G`,scale:36,result:`bent`},n),S(`feGaussianBlur`,{in:`bent`,stdDeviation:8,result:`soft`},n),S(`feColorMatrix`,{in:`map`,values:`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0`,result:`rim`},n),S(`feComposite`,{in:`bent`,in2:`rim`,operator:`in`,result:`clear`},n),S(`feComposite`,{in:`clear`,in2:`soft`,operator:`over`},n),document.body.appendChild(t);let l=new ResizeObserver(()=>{let t=e.offsetWidth,l=e.offsetHeight,u=o(t,l),d=u.getContext(`2d`);if(!t||!l||!d)return;let f=d.createImageData(t,l),p=c(e),m=l*.36;for(let e=0,n=0;e<l;e++)for(let r=0;r<t;r++,n+=4){let{inside:o,nx:c,ny:u}=s(r,e,t,l,p),d=a(1-o/m,0,1),h=Math.asin(d**2),g=a(Math.tan(h-Math.asin(Math.sin(h)/i))*m*.75/18,0,1)*127.5;f.data[n]=127.5-c*g,f.data[n+1]=127.5-u*g,f.data[n+2]=255*a(d*1.5,0,1),f.data[n+3]=255}d.putImageData(f,0,0);for(let e of[n,r])e.setAttribute(`width`,String(t)),e.setAttribute(`height`,String(l));r.setAttribute(`href`,u.toDataURL())});return l.observe(e),e.style.setProperty(`backdrop-filter`,`url(#live-glass) saturate(1.5)`),()=>{l.disconnect(),t.remove(),e.style.removeProperty(`backdrop-filter`)}}function re(){let e=new AbortController,t=[()=>e.abort()],n=g(),r={width:0,height:0,radius:0,left:0,top:0},i=[...document.querySelectorAll(`[data-glass=pane],[data-tilt]`)].map(e=>({element:e,...r}));if(window.matchMedia(`(hover: hover) and (prefers-reduced-motion: no-preference)`).matches)for(let r of i)t.push(x(r,n,e.signal).stop);if(n){let e=new Map;for(let t of i){if(t.element.dataset.glass!==`pane`)continue;let n=t.element.closest(`[data-painting],section`);n&&e.set(n,[...e.get(n)??[],t])}for(let[r,i]of e)t.push(ee(r,i,n,u(r)));t.push(()=>n.gl.getExtension(`WEBGL_lose_context`)?.loseContext())}let a=document.querySelector(`[data-glass=live]`);return a&&C()&&t.push(ne(a)),()=>t.forEach(e=>e())}var w=t(e(),1),T={firstName:`HARJAP`,lastName:`SINGH BHATTI`,displayName:`Harjap Singh Bhatti`,tagline:`Business student. Curious about data, people and how businesses grow.`,subTagline:`I study business at MAHE. For one project, I analyzed 2,154 job postings to see which skills aspiring analysts should learn first.`},E={eyebrow:`About`,heading:`A bit about how I got here.`,paragraphs:[`I’m a business student who got interested in data almost by accident — a spreadsheet exercise that turned into a genuine habit of asking “why does this number look like that?”. I’m still early in figuring out exactly where that curiosity leads, and I’m fine with that.`,`Most of what I know so far, I’ve learned by actually doing it: internships, course projects, a dataset I didn’t fully understand until I’d spent a weekend inside it. I’d rather try something and get it half-right than wait until I feel ready.`,`Outside of coursework, I like understanding how businesses actually make decisions — not the textbook version, the real one, with incomplete data and people involved. That’s the thread running through most of what’s on this page.`]},D=[{id:`bba`,period:`Ongoing`,role:`Bachelor of Business Administration`,org:`Manipal School of Commerce & Economics, Manipal Academy of Higher Education`,kind:`education`,note:`Working through the fundamentals of business — strategy, finance, marketing, operations — while looking for where data and analytics fit in.`},{id:`jv-shetty`,period:`One month`,role:`Retail Business Analytics Intern`,org:`J.V. Shetty Mart`,mode:`Remote`,kind:`internship`,note:`A short, focused internship looking at retail sales patterns and putting together basic reporting from real store data.`},{id:`sewak`,period:`May – June 2026`,role:`Business & Financial Analytics Intern`,org:`Sewak Financial Advisor`,kind:`internship`,note:`Worked with financial data and advisory processes, and saw first-hand how analysis feeds into decisions made for real clients.`},{id:`ifb`,period:`December 2026 — Ongoing`,role:`Digital Marketing Intern`,org:`IFB Industries Ltd.`,kind:`internship`,note:`Currently learning how digital marketing runs inside a large manufacturing company — from the inside, day to day.`}],O=[{id:`skill-gap`,kind:`analysis`,title:`Job Market Skill-Gap Analysis`,meta:`Academic project · 2,154 postings analyzed`,description:`Looked through a dataset of 2,154 job postings to see which skills came up most often, and where the gaps between what employers ask for and typical coursework seemed widest.`},{id:`netflix`,kind:`analysis`,title:`Netflix Movies Analysis`,meta:`Excel · Academic project`,description:`An Excel-based academic project exploring a Netflix movies dataset — patterns across genres, ratings and release years.`},{id:`digital-payments`,kind:`proposal`,title:`Digital Payment Convenience & Unplanned Purchases`,meta:`Research proposal`,description:`A research proposal looking at whether the convenience of digital payments influences unplanned purchases among college students.`,status:`Proposal — not yet conducted`},{id:`quick-commerce`,kind:`proposal`,title:`Scarcity Cues in Quick-Commerce & Gen Z Impulse Buying`,meta:`Research proposal`,description:`A proposed study on how scarcity cues used by quick-commerce apps (“only 2 left”, countdown timers) might influence impulse buying among Gen Z shoppers.`,status:`Proposal — not yet conducted`}],k=[`Excel`,`Tableau`,`GA4`,`Adobe Analytics`],A={now:{label:`Right now`,items:[`Working through the Google Data Analytics Professional Certificate`,`Starting out in cybersecurity with courses from Google, IBM and Microsoft`,`Getting hands-on with Excel, Tableau, GA4 and Adobe Analytics`,`Learning digital marketing day-to-day at IFB Industries`]},next:{label:`Next`,items:[`Build more practical analytics and reporting skills, not just theory`,`Put together stronger, more complete projects`,`Learn the basics of networks, risk and security tools`]},later:{label:`Longer term`,items:[`Move toward roles in business analytics, business operations or cybersecurity`,`Get better at turning data into decisions a business can actually use`]}},ie=[{id:`ai-experiments`,title:`Local AI experiments`,description:`Small, personal experiments running AI tools on my own machine — mostly to understand how the pieces fit together, not to ship a product.`},{id:`productivity-tools`,title:`Personal productivity tools`,description:`A few simple tools for tracking tasks, notes and routines. Try small versions of them and read the code.`}],j={email:`bharjapsinghbhatti@gmail.com`};function ae(e){var t,n,r=``;if(typeof e==`string`||typeof e==`number`)r+=e;else if(typeof e==`object`)if(Array.isArray(e)){var i=e.length;for(t=0;t<i;t++)e[t]&&(n=ae(e[t]))&&(r&&(r+=` `),r+=n)}else for(n in e)e[n]&&(r&&(r+=` `),r+=n);return r}function oe(){for(var e,t,n=0,r=``,i=arguments.length;n<i;n++)(e=arguments[n])&&(t=ae(e))&&(r&&(r+=` `),r+=t);return r}var se=(e,t)=>{let n=Array(e.length+t.length);for(let t=0;t<e.length;t++)n[t]=e[t];for(let r=0;r<t.length;r++)n[e.length+r]=t[r];return n},M=(e,t)=>({classGroupId:e,validator:t}),N=(e=new Map,t=null,n)=>({nextPart:e,validators:t,classGroupId:n}),P=`-`,F=[],ce=`arbitrary..`,I=e=>{let t=R(e),{conflictingClassGroups:n,conflictingClassGroupModifiers:r}=e;return{getClassGroupId:e=>{if(e.startsWith(`[`)&&e.endsWith(`]`))return L(e);let n=e.split(P);return le(n,+(n[0]===``&&n.length>1),t)},getConflictingClassGroupIds:(e,t)=>{if(t){let t=r[e],i=n[e];return t?i?se(i,t):t:i||F}return n[e]||F}}},le=(e,t,n)=>{if(e.length-t===0)return n.classGroupId;let r=e[t],i=n.nextPart.get(r);if(i){let n=le(e,t+1,i);if(n)return n}let a=n.validators;if(a===null)return;let o=t===0?e.join(P):e.slice(t).join(P),s=a.length;for(let e=0;e<s;e++){let t=a[e];if(t.validator(o))return t.classGroupId}},L=e=>e.slice(1,-1).indexOf(`:`)===-1?void 0:(()=>{let t=e.slice(1,-1),n=t.indexOf(`:`),r=t.slice(0,n);return r?ce+r:void 0})(),R=e=>{let{theme:t,classGroups:n}=e;return z(n,t)},z=(e,t)=>{let n=N();for(let r in e){let i=e[r];B(i,n,r,t)}return n},B=(e,t,n,r)=>{let i=e.length;for(let a=0;a<i;a++){let i=e[a];ue(i,t,n,r)}},ue=(e,t,n,r)=>{if(typeof e==`string`){de(e,t,n);return}if(typeof e==`function`){fe(e,t,n,r);return}pe(e,t,n,r)},de=(e,t,n)=>{let r=e===``?t:me(t,e);r.classGroupId=n},fe=(e,t,n,r)=>{if(he(e)){B(e(r),t,n,r);return}t.validators===null&&(t.validators=[]),t.validators.push(M(n,e))},pe=(e,t,n,r)=>{let i=Object.entries(e),a=i.length;for(let e=0;e<a;e++){let[a,o]=i[e];B(o,me(t,a),n,r)}},me=(e,t)=>{let n=e,r=t.split(P),i=r.length;for(let e=0;e<i;e++){let t=r[e],i=n.nextPart.get(t);i||(i=N(),n.nextPart.set(t,i)),n=i}return n},he=e=>`isThemeGetter`in e&&e.isThemeGetter===!0,ge=e=>{if(e<1)return{get:()=>void 0,set:()=>{}};let t=0,n=Object.create(null),r=Object.create(null),i=(i,a)=>{n[i]=a,t++,t>e&&(t=0,r=n,n=Object.create(null))};return{get(e){let t=n[e];if(t!==void 0)return t;if((t=r[e])!==void 0)return i(e,t),t},set(e,t){e in n?n[e]=t:i(e,t)}}},_e=`!`,ve=`:`,ye=[],be=(e,t,n,r,i)=>({modifiers:e,hasImportantModifier:t,baseClassName:n,maybePostfixModifierPosition:r,isExternal:i}),xe=e=>{let{prefix:t,experimentalParseClassName:n}=e,r=e=>{let t=[],n=0,r=0,i=0,a,o=e.length;for(let s=0;s<o;s++){let o=e[s];if(n===0&&r===0){if(o===ve){t.push(e.slice(i,s)),i=s+1;continue}if(o===`/`){a=s;continue}}o===`[`?n++:o===`]`?n--:o===`(`?r++:o===`)`&&r--}let s=t.length===0?e:e.slice(i),c=s,l=!1;s.endsWith(_e)?(c=s.slice(0,-1),l=!0):s.startsWith(_e)&&(c=s.slice(1),l=!0);let u=a&&a>i?a-i:void 0;return be(t,l,c,u)};if(t){let e=t+ve,n=r;r=t=>t.startsWith(e)?n(t.slice(e.length)):be(ye,!1,t,void 0,!0)}if(n){let e=r;r=t=>n({className:t,parseClassName:e})}return r},Se=e=>{let t=new Map;return e.orderSensitiveModifiers.forEach((e,n)=>{t.set(e,1e6+n)}),e=>{let n=[],r=[];for(let i=0;i<e.length;i++){let a=e[i],o=a[0]===`[`,s=t.has(a);o||s?(r.length>0&&(r.sort(),n.push(...r),r=[]),n.push(a)):r.push(a)}return r.length>0&&(r.sort(),n.push(...r)),n}},Ce=e=>({cache:ge(e.cacheSize),parseClassName:xe(e),sortModifiers:Se(e),postfixLookupClassGroupIds:we(e),...I(e)}),we=e=>{let t=Object.create(null),n=e.postfixLookupClassGroups;if(n)for(let e=0;e<n.length;e++)t[n[e]]=!0;return t},Te=/\s+/,Ee=(e,t)=>{let{parseClassName:n,getClassGroupId:r,getConflictingClassGroupIds:i,sortModifiers:a,postfixLookupClassGroupIds:o}=t,s=[],c=e.trim().split(Te),l=``;for(let e=c.length-1;e>=0;--e){let t=c[e],{isExternal:u,modifiers:d,hasImportantModifier:f,baseClassName:p,maybePostfixModifierPosition:m}=n(t);if(u){l=t+(l.length>0?` `+l:l);continue}let h=!!m,g;if(h){g=r(p.substring(0,m));let e=g&&o[g]?r(p):void 0;e&&e!==g&&(g=e,h=!1)}else g=r(p);if(!g){if(!h){l=t+(l.length>0?` `+l:l);continue}if(g=r(p),!g){l=t+(l.length>0?` `+l:l);continue}h=!1}let _=d.length===0?``:d.length===1?d[0]:a(d).join(`:`),v=f?_+_e:_,y=v+g;if(s.indexOf(y)>-1)continue;s.push(y);let b=i(g,h);for(let e=0;e<b.length;++e){let t=b[e];s.push(v+t)}l=t+(l.length>0?` `+l:l)}return l},De=(...e)=>{let t=0,n,r,i=``;for(;t<e.length;)(n=e[t++])&&(r=Oe(n))&&(i&&(i+=` `),i+=r);return i},Oe=e=>{if(typeof e==`string`)return e;let t,n=``;for(let r=0;r<e.length;r++)e[r]&&(t=Oe(e[r]))&&(n&&(n+=` `),n+=t);return n},ke=(e,...t)=>{let n,r,i,a,o=o=>(n=Ce(t.reduce((e,t)=>t(e),e())),r=n.cache.get,i=n.cache.set,a=s,s(o)),s=e=>{let t=r(e);if(t)return t;let a=Ee(e,n);return i(e,a),a};return a=o,(...e)=>a(De(...e))},Ae=[],V=e=>{let t=t=>t[e]||Ae;return t.isThemeGetter=!0,t},je=/^\[(?:(\w[\w-]*):)?(.+)\]$/i,Me=/^\((?:(\w[\w-]*):)?(.+)\)$/i,Ne=/^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/,Pe=/^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/,Fe=/\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^0$/,Ie=/^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix)\(.+\)$/,Le=/^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/,Re=/^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/,H=e=>Ne.test(e),U=e=>!!e&&!Number.isNaN(Number(e)),W=e=>!!e&&Number.isInteger(Number(e)),ze=e=>e.endsWith(`%`)&&U(e.slice(0,-1)),G=e=>Pe.test(e),Be=()=>!0,Ve=e=>Fe.test(e)&&!Ie.test(e),He=()=>!1,Ue=e=>Le.test(e),We=e=>Re.test(e),Ge=e=>!K(e)&&!J(e),Ke=e=>e.startsWith(`@container`)&&(e[10]===`/`&&e[11]!==void 0||e[11]===`s`&&e[16]!==void 0&&e.startsWith(`-size/`,10)||e[11]===`n`&&e[18]!==void 0&&e.startsWith(`-normal/`,10)),qe=e=>Z(e,st,He),K=e=>je.test(e),q=e=>Z(e,ct,Ve),Je=e=>Z(e,lt,U),Ye=e=>Z(e,dt,Be),Xe=e=>Z(e,ut,He),Ze=e=>Z(e,at,He),Qe=e=>Z(e,ot,We),$e=e=>Z(e,ft,Ue),J=e=>Me.test(e),Y=e=>Q(e,ct),et=e=>Q(e,ut),tt=e=>Q(e,at),nt=e=>Q(e,st),rt=e=>Q(e,ot),X=e=>Q(e,ft,!0),it=e=>Q(e,dt,!0),Z=(e,t,n)=>{let r=je.exec(e);return r?r[1]?t(r[1]):n(r[2]):!1},Q=(e,t,n=!1)=>{let r=Me.exec(e);return r?r[1]?t(r[1]):n:!1},at=e=>e===`position`||e===`percentage`,ot=e=>e===`image`||e===`url`,st=e=>e===`length`||e===`size`||e===`bg-size`,ct=e=>e===`length`,lt=e=>e===`number`,ut=e=>e===`family-name`,dt=e=>e===`number`||e===`weight`,ft=e=>e===`shadow`,pt=ke(()=>{let e=V(`color`),t=V(`font`),n=V(`text`),r=V(`font-weight`),i=V(`tracking`),a=V(`leading`),o=V(`breakpoint`),s=V(`container`),c=V(`spacing`),l=V(`radius`),u=V(`shadow`),d=V(`inset-shadow`),f=V(`text-shadow`),p=V(`drop-shadow`),m=V(`blur`),h=V(`perspective`),g=V(`aspect`),_=V(`ease`),v=V(`animate`),y=()=>[`auto`,`avoid`,`all`,`avoid-page`,`page`,`left`,`right`,`column`],b=()=>[`center`,`top`,`bottom`,`left`,`right`,`top-left`,`left-top`,`top-right`,`right-top`,`bottom-right`,`right-bottom`,`bottom-left`,`left-bottom`],x=()=>[...b(),J,K],ee=()=>[`auto`,`hidden`,`clip`,`visible`,`scroll`],te=()=>[`auto`,`contain`,`none`],S=()=>[J,K,c],C=()=>[H,`full`,`auto`,...S()],ne=()=>[W,`none`,`subgrid`,J,K],re=()=>[`auto`,{span:[`full`,W,J,K]},W,J,K],w=()=>[W,`auto`,J,K],T=()=>[`auto`,`min`,`max`,`fr`,J,K],E=()=>[`start`,`end`,`center`,`between`,`around`,`evenly`,`stretch`,`baseline`,`center-safe`,`end-safe`],D=()=>[`start`,`end`,`center`,`stretch`,`center-safe`,`end-safe`],O=()=>[`auto`,...S()],k=()=>[H,`auto`,`full`,`dvw`,`dvh`,`lvw`,`lvh`,`svw`,`svh`,`min`,`max`,`fit`,...S()],A=()=>[H,`screen`,`full`,`dvw`,`lvw`,`svw`,`min`,`max`,`fit`,...S()],ie=()=>[H,`screen`,`full`,`lh`,`dvh`,`lvh`,`svh`,`min`,`max`,`fit`,...S()],j=()=>[e,J,K],ae=()=>[...b(),tt,Ze,{position:[J,K]}],oe=()=>[`no-repeat`,{repeat:[``,`x`,`y`,`space`,`round`]}],se=()=>[`auto`,`cover`,`contain`,nt,qe,{size:[J,K]}],M=()=>[ze,Y,q],N=()=>[``,`none`,`full`,l,J,K],P=()=>[``,U,Y,q],F=()=>[`solid`,`dashed`,`dotted`,`double`],ce=()=>[`normal`,`multiply`,`screen`,`overlay`,`darken`,`lighten`,`color-dodge`,`color-burn`,`hard-light`,`soft-light`,`difference`,`exclusion`,`hue`,`saturation`,`color`,`luminosity`],I=()=>[U,ze,tt,Ze],le=()=>[``,`none`,m,J,K],L=()=>[`none`,U,J,K],R=()=>[`none`,U,J,K],z=()=>[U,J,K],B=()=>[H,`full`,...S()];return{cacheSize:500,theme:{animate:[`spin`,`ping`,`pulse`,`bounce`],aspect:[`video`],blur:[G],breakpoint:[G],color:[Be],container:[G],"drop-shadow":[G],ease:[`in`,`out`,`in-out`],font:[Ge],"font-weight":[`thin`,`extralight`,`light`,`normal`,`medium`,`semibold`,`bold`,`extrabold`,`black`],"inset-shadow":[G],leading:[`none`,`tight`,`snug`,`normal`,`relaxed`,`loose`],perspective:[`dramatic`,`near`,`normal`,`midrange`,`distant`,`none`],radius:[G],shadow:[G],spacing:[`px`,U],text:[G],"text-shadow":[G],tracking:[`tighter`,`tight`,`normal`,`wide`,`wider`,`widest`]},classGroups:{aspect:[{aspect:[`auto`,`square`,H,K,J,g]}],container:[`container`],"container-type":[{"@container":[``,`normal`,`size`,J,K]}],"container-named":[Ke],columns:[{columns:[U,K,J,s]}],"break-after":[{"break-after":y()}],"break-before":[{"break-before":y()}],"break-inside":[{"break-inside":[`auto`,`avoid`,`avoid-page`,`avoid-column`]}],"box-decoration":[{"box-decoration":[`slice`,`clone`]}],box:[{box:[`border`,`content`]}],display:[`block`,`inline-block`,`inline`,`flex`,`inline-flex`,`table`,`inline-table`,`table-caption`,`table-cell`,`table-column`,`table-column-group`,`table-footer-group`,`table-header-group`,`table-row-group`,`table-row`,`flow-root`,`grid`,`inline-grid`,`contents`,`list-item`,`hidden`],sr:[`sr-only`,`not-sr-only`],float:[{float:[`right`,`left`,`none`,`start`,`end`]}],clear:[{clear:[`left`,`right`,`both`,`none`,`start`,`end`]}],isolation:[`isolate`,`isolation-auto`],"object-fit":[{object:[`contain`,`cover`,`fill`,`none`,`scale-down`]}],"object-position":[{object:x()}],overflow:[{overflow:ee()}],"overflow-x":[{"overflow-x":ee()}],"overflow-y":[{"overflow-y":ee()}],overscroll:[{overscroll:te()}],"overscroll-x":[{"overscroll-x":te()}],"overscroll-y":[{"overscroll-y":te()}],position:[`static`,`fixed`,`absolute`,`relative`,`sticky`],inset:[{inset:C()}],"inset-x":[{"inset-x":C()}],"inset-y":[{"inset-y":C()}],start:[{"inset-s":C(),start:C()}],end:[{"inset-e":C(),end:C()}],"inset-bs":[{"inset-bs":C()}],"inset-be":[{"inset-be":C()}],top:[{top:C()}],right:[{right:C()}],bottom:[{bottom:C()}],left:[{left:C()}],visibility:[`visible`,`invisible`,`collapse`],z:[{z:[W,`auto`,J,K]}],basis:[{basis:[H,`full`,`auto`,s,...S()]}],"flex-direction":[{flex:[`row`,`row-reverse`,`col`,`col-reverse`]}],"flex-wrap":[{flex:[`nowrap`,`wrap`,`wrap-reverse`]}],flex:[{flex:[U,H,`auto`,`initial`,`none`,K]}],grow:[{grow:[``,U,J,K]}],shrink:[{shrink:[``,U,J,K]}],order:[{order:[W,`first`,`last`,`none`,J,K]}],"grid-cols":[{"grid-cols":ne()}],"col-start-end":[{col:re()}],"col-start":[{"col-start":w()}],"col-end":[{"col-end":w()}],"grid-rows":[{"grid-rows":ne()}],"row-start-end":[{row:re()}],"row-start":[{"row-start":w()}],"row-end":[{"row-end":w()}],"grid-flow":[{"grid-flow":[`row`,`col`,`dense`,`row-dense`,`col-dense`]}],"auto-cols":[{"auto-cols":T()}],"auto-rows":[{"auto-rows":T()}],gap:[{gap:S()}],"gap-x":[{"gap-x":S()}],"gap-y":[{"gap-y":S()}],"justify-content":[{justify:[...E(),`normal`]}],"justify-items":[{"justify-items":[...D(),`normal`]}],"justify-self":[{"justify-self":[`auto`,...D()]}],"align-content":[{content:[`normal`,...E()]}],"align-items":[{items:[...D(),{baseline:[``,`last`]}]}],"align-self":[{self:[`auto`,...D(),{baseline:[``,`last`]}]}],"place-content":[{"place-content":E()}],"place-items":[{"place-items":[...D(),`baseline`]}],"place-self":[{"place-self":[`auto`,...D()]}],p:[{p:S()}],px:[{px:S()}],py:[{py:S()}],ps:[{ps:S()}],pe:[{pe:S()}],pbs:[{pbs:S()}],pbe:[{pbe:S()}],pt:[{pt:S()}],pr:[{pr:S()}],pb:[{pb:S()}],pl:[{pl:S()}],m:[{m:O()}],mx:[{mx:O()}],my:[{my:O()}],ms:[{ms:O()}],me:[{me:O()}],mbs:[{mbs:O()}],mbe:[{mbe:O()}],mt:[{mt:O()}],mr:[{mr:O()}],mb:[{mb:O()}],ml:[{ml:O()}],"space-x":[{"space-x":S()}],"space-x-reverse":[`space-x-reverse`],"space-y":[{"space-y":S()}],"space-y-reverse":[`space-y-reverse`],size:[{size:k()}],"inline-size":[{inline:[`auto`,...A()]}],"min-inline-size":[{"min-inline":[`auto`,...A()]}],"max-inline-size":[{"max-inline":[`none`,...A()]}],"block-size":[{block:[`auto`,...ie()]}],"min-block-size":[{"min-block":[`auto`,...ie()]}],"max-block-size":[{"max-block":[`none`,...ie()]}],w:[{w:[s,`screen`,...k()]}],"min-w":[{"min-w":[s,`screen`,`none`,...k()]}],"max-w":[{"max-w":[s,`screen`,`none`,`prose`,{screen:[o]},...k()]}],h:[{h:[`screen`,`lh`,...k()]}],"min-h":[{"min-h":[`screen`,`lh`,`none`,...k()]}],"max-h":[{"max-h":[`screen`,`lh`,...k()]}],"font-size":[{text:[`base`,n,Y,q]}],"font-smoothing":[`antialiased`,`subpixel-antialiased`],"font-style":[`italic`,`not-italic`],"font-weight":[{font:[r,it,Ye]}],"font-stretch":[{"font-stretch":[`ultra-condensed`,`extra-condensed`,`condensed`,`semi-condensed`,`normal`,`semi-expanded`,`expanded`,`extra-expanded`,`ultra-expanded`,ze,K]}],"font-family":[{font:[et,Xe,t]}],"font-features":[{"font-features":[K]}],"fvn-normal":[`normal-nums`],"fvn-ordinal":[`ordinal`],"fvn-slashed-zero":[`slashed-zero`],"fvn-figure":[`lining-nums`,`oldstyle-nums`],"fvn-spacing":[`proportional-nums`,`tabular-nums`],"fvn-fraction":[`diagonal-fractions`,`stacked-fractions`],tracking:[{tracking:[i,J,K]}],"line-clamp":[{"line-clamp":[U,`none`,J,Je]}],leading:[{leading:[a,...S()]}],"list-image":[{"list-image":[`none`,J,K]}],"list-style-position":[{list:[`inside`,`outside`]}],"list-style-type":[{list:[`disc`,`decimal`,`none`,J,K]}],"text-alignment":[{text:[`left`,`center`,`right`,`justify`,`start`,`end`]}],"placeholder-color":[{placeholder:j()}],"text-color":[{text:j()}],"text-decoration":[`underline`,`overline`,`line-through`,`no-underline`],"text-decoration-style":[{decoration:[...F(),`wavy`]}],"text-decoration-thickness":[{decoration:[U,`from-font`,`auto`,J,q]}],"text-decoration-color":[{decoration:j()}],"underline-offset":[{"underline-offset":[U,`auto`,J,K]}],"text-transform":[`uppercase`,`lowercase`,`capitalize`,`normal-case`],"text-overflow":[`truncate`,`text-ellipsis`,`text-clip`],"text-wrap":[{text:[`wrap`,`nowrap`,`balance`,`pretty`]}],indent:[{indent:S()}],"tab-size":[{tab:[W,J,K]}],"vertical-align":[{align:[`baseline`,`top`,`middle`,`bottom`,`text-top`,`text-bottom`,`sub`,`super`,J,K]}],whitespace:[{whitespace:[`normal`,`nowrap`,`pre`,`pre-line`,`pre-wrap`,`break-spaces`]}],break:[{break:[`normal`,`words`,`all`,`keep`]}],wrap:[{wrap:[`break-word`,`anywhere`,`normal`]}],hyphens:[{hyphens:[`none`,`manual`,`auto`]}],content:[{content:[`none`,J,K]}],"bg-attachment":[{bg:[`fixed`,`local`,`scroll`]}],"bg-clip":[{"bg-clip":[`border`,`padding`,`content`,`text`]}],"bg-origin":[{"bg-origin":[`border`,`padding`,`content`]}],"bg-position":[{bg:ae()}],"bg-repeat":[{bg:oe()}],"bg-size":[{bg:se()}],"bg-image":[{bg:[`none`,{linear:[{to:[`t`,`tr`,`r`,`br`,`b`,`bl`,`l`,`tl`]},W,J,K],radial:[``,J,K],conic:[W,J,K]},rt,Qe]}],"bg-color":[{bg:j()}],"gradient-from-pos":[{from:M()}],"gradient-via-pos":[{via:M()}],"gradient-to-pos":[{to:M()}],"gradient-from":[{from:j()}],"gradient-via":[{via:j()}],"gradient-to":[{to:j()}],rounded:[{rounded:N()}],"rounded-s":[{"rounded-s":N()}],"rounded-e":[{"rounded-e":N()}],"rounded-t":[{"rounded-t":N()}],"rounded-r":[{"rounded-r":N()}],"rounded-b":[{"rounded-b":N()}],"rounded-l":[{"rounded-l":N()}],"rounded-ss":[{"rounded-ss":N()}],"rounded-se":[{"rounded-se":N()}],"rounded-ee":[{"rounded-ee":N()}],"rounded-es":[{"rounded-es":N()}],"rounded-tl":[{"rounded-tl":N()}],"rounded-tr":[{"rounded-tr":N()}],"rounded-br":[{"rounded-br":N()}],"rounded-bl":[{"rounded-bl":N()}],"border-w":[{border:P()}],"border-w-x":[{"border-x":P()}],"border-w-y":[{"border-y":P()}],"border-w-s":[{"border-s":P()}],"border-w-e":[{"border-e":P()}],"border-w-bs":[{"border-bs":P()}],"border-w-be":[{"border-be":P()}],"border-w-t":[{"border-t":P()}],"border-w-r":[{"border-r":P()}],"border-w-b":[{"border-b":P()}],"border-w-l":[{"border-l":P()}],"divide-x":[{"divide-x":P()}],"divide-x-reverse":[`divide-x-reverse`],"divide-y":[{"divide-y":P()}],"divide-y-reverse":[`divide-y-reverse`],"border-style":[{border:[...F(),`hidden`,`none`]}],"divide-style":[{divide:[...F(),`hidden`,`none`]}],"border-color":[{border:j()}],"border-color-x":[{"border-x":j()}],"border-color-y":[{"border-y":j()}],"border-color-s":[{"border-s":j()}],"border-color-e":[{"border-e":j()}],"border-color-bs":[{"border-bs":j()}],"border-color-be":[{"border-be":j()}],"border-color-t":[{"border-t":j()}],"border-color-r":[{"border-r":j()}],"border-color-b":[{"border-b":j()}],"border-color-l":[{"border-l":j()}],"divide-color":[{divide:j()}],"outline-style":[{outline:[...F(),`none`,`hidden`]}],"outline-offset":[{"outline-offset":[U,J,K]}],"outline-w":[{outline:[``,U,Y,q]}],"outline-color":[{outline:j()}],shadow:[{shadow:[``,`none`,u,X,$e]}],"shadow-color":[{shadow:j()}],"inset-shadow":[{"inset-shadow":[`none`,d,X,$e]}],"inset-shadow-color":[{"inset-shadow":j()}],"ring-w":[{ring:P()}],"ring-w-inset":[`ring-inset`],"ring-color":[{ring:j()}],"ring-offset-w":[{"ring-offset":[U,q]}],"ring-offset-color":[{"ring-offset":j()}],"inset-ring-w":[{"inset-ring":P()}],"inset-ring-color":[{"inset-ring":j()}],"text-shadow":[{"text-shadow":[`none`,f,X,$e]}],"text-shadow-color":[{"text-shadow":j()}],opacity:[{opacity:[U,J,K]}],"mix-blend":[{"mix-blend":[...ce(),`plus-darker`,`plus-lighter`]}],"bg-blend":[{"bg-blend":ce()}],"mask-clip":[{"mask-clip":[`border`,`padding`,`content`,`fill`,`stroke`,`view`]},`mask-no-clip`],"mask-composite":[{mask:[`add`,`subtract`,`intersect`,`exclude`]}],"mask-image-linear-pos":[{"mask-linear":[U]}],"mask-image-linear-from-pos":[{"mask-linear-from":I()}],"mask-image-linear-to-pos":[{"mask-linear-to":I()}],"mask-image-linear-from-color":[{"mask-linear-from":j()}],"mask-image-linear-to-color":[{"mask-linear-to":j()}],"mask-image-t-from-pos":[{"mask-t-from":I()}],"mask-image-t-to-pos":[{"mask-t-to":I()}],"mask-image-t-from-color":[{"mask-t-from":j()}],"mask-image-t-to-color":[{"mask-t-to":j()}],"mask-image-r-from-pos":[{"mask-r-from":I()}],"mask-image-r-to-pos":[{"mask-r-to":I()}],"mask-image-r-from-color":[{"mask-r-from":j()}],"mask-image-r-to-color":[{"mask-r-to":j()}],"mask-image-b-from-pos":[{"mask-b-from":I()}],"mask-image-b-to-pos":[{"mask-b-to":I()}],"mask-image-b-from-color":[{"mask-b-from":j()}],"mask-image-b-to-color":[{"mask-b-to":j()}],"mask-image-l-from-pos":[{"mask-l-from":I()}],"mask-image-l-to-pos":[{"mask-l-to":I()}],"mask-image-l-from-color":[{"mask-l-from":j()}],"mask-image-l-to-color":[{"mask-l-to":j()}],"mask-image-x-from-pos":[{"mask-x-from":I()}],"mask-image-x-to-pos":[{"mask-x-to":I()}],"mask-image-x-from-color":[{"mask-x-from":j()}],"mask-image-x-to-color":[{"mask-x-to":j()}],"mask-image-y-from-pos":[{"mask-y-from":I()}],"mask-image-y-to-pos":[{"mask-y-to":I()}],"mask-image-y-from-color":[{"mask-y-from":j()}],"mask-image-y-to-color":[{"mask-y-to":j()}],"mask-image-radial":[{"mask-radial":[J,K]}],"mask-image-radial-from-pos":[{"mask-radial-from":I()}],"mask-image-radial-to-pos":[{"mask-radial-to":I()}],"mask-image-radial-from-color":[{"mask-radial-from":j()}],"mask-image-radial-to-color":[{"mask-radial-to":j()}],"mask-image-radial-shape":[{"mask-radial":[`circle`,`ellipse`]}],"mask-image-radial-size":[{"mask-radial":[{closest:[`side`,`corner`],farthest:[`side`,`corner`]}]}],"mask-image-radial-pos":[{"mask-radial-at":b()}],"mask-image-conic-pos":[{"mask-conic":[U]}],"mask-image-conic-from-pos":[{"mask-conic-from":I()}],"mask-image-conic-to-pos":[{"mask-conic-to":I()}],"mask-image-conic-from-color":[{"mask-conic-from":j()}],"mask-image-conic-to-color":[{"mask-conic-to":j()}],"mask-mode":[{mask:[`alpha`,`luminance`,`match`]}],"mask-origin":[{"mask-origin":[`border`,`padding`,`content`,`fill`,`stroke`,`view`]}],"mask-position":[{mask:ae()}],"mask-repeat":[{mask:oe()}],"mask-size":[{mask:se()}],"mask-type":[{"mask-type":[`alpha`,`luminance`]}],"mask-image":[{mask:[`none`,J,K]}],filter:[{filter:[``,`none`,J,K]}],blur:[{blur:le()}],brightness:[{brightness:[U,J,K]}],contrast:[{contrast:[U,J,K]}],"drop-shadow":[{"drop-shadow":[``,`none`,p,X,$e]}],"drop-shadow-color":[{"drop-shadow":j()}],grayscale:[{grayscale:[``,U,J,K]}],"hue-rotate":[{"hue-rotate":[U,J,K]}],invert:[{invert:[``,U,J,K]}],saturate:[{saturate:[U,J,K]}],sepia:[{sepia:[``,U,J,K]}],"backdrop-filter":[{"backdrop-filter":[``,`none`,J,K]}],"backdrop-blur":[{"backdrop-blur":le()}],"backdrop-brightness":[{"backdrop-brightness":[U,J,K]}],"backdrop-contrast":[{"backdrop-contrast":[U,J,K]}],"backdrop-grayscale":[{"backdrop-grayscale":[``,U,J,K]}],"backdrop-hue-rotate":[{"backdrop-hue-rotate":[U,J,K]}],"backdrop-invert":[{"backdrop-invert":[``,U,J,K]}],"backdrop-opacity":[{"backdrop-opacity":[U,J,K]}],"backdrop-saturate":[{"backdrop-saturate":[U,J,K]}],"backdrop-sepia":[{"backdrop-sepia":[``,U,J,K]}],"border-collapse":[{border:[`collapse`,`separate`]}],"border-spacing":[{"border-spacing":S()}],"border-spacing-x":[{"border-spacing-x":S()}],"border-spacing-y":[{"border-spacing-y":S()}],"table-layout":[{table:[`auto`,`fixed`]}],caption:[{caption:[`top`,`bottom`]}],transition:[{transition:[``,`all`,`colors`,`opacity`,`shadow`,`transform`,`none`,J,K]}],"transition-behavior":[{transition:[`normal`,`discrete`]}],duration:[{duration:[U,`initial`,J,K]}],ease:[{ease:[`linear`,`initial`,_,J,K]}],delay:[{delay:[U,J,K]}],animate:[{animate:[`none`,v,J,K]}],backface:[{backface:[`hidden`,`visible`]}],perspective:[{perspective:[h,J,K]}],"perspective-origin":[{"perspective-origin":x()}],rotate:[{rotate:L()}],"rotate-x":[{"rotate-x":L()}],"rotate-y":[{"rotate-y":L()}],"rotate-z":[{"rotate-z":L()}],scale:[{scale:R()}],"scale-x":[{"scale-x":R()}],"scale-y":[{"scale-y":R()}],"scale-z":[{"scale-z":R()}],"scale-3d":[`scale-3d`],skew:[{skew:z()}],"skew-x":[{"skew-x":z()}],"skew-y":[{"skew-y":z()}],transform:[{transform:[J,K,``,`none`,`gpu`,`cpu`]}],"transform-origin":[{origin:x()}],"transform-style":[{transform:[`3d`,`flat`]}],translate:[{translate:B()}],"translate-x":[{"translate-x":B()}],"translate-y":[{"translate-y":B()}],"translate-z":[{"translate-z":B()}],"translate-none":[`translate-none`],zoom:[{zoom:[W,J,K]}],accent:[{accent:j()}],appearance:[{appearance:[`none`,`auto`]}],"caret-color":[{caret:j()}],"color-scheme":[{scheme:[`normal`,`dark`,`light`,`light-dark`,`only-dark`,`only-light`]}],cursor:[{cursor:[`auto`,`default`,`pointer`,`wait`,`text`,`move`,`help`,`not-allowed`,`none`,`context-menu`,`progress`,`cell`,`crosshair`,`vertical-text`,`alias`,`copy`,`no-drop`,`grab`,`grabbing`,`all-scroll`,`col-resize`,`row-resize`,`n-resize`,`e-resize`,`s-resize`,`w-resize`,`ne-resize`,`nw-resize`,`se-resize`,`sw-resize`,`ew-resize`,`ns-resize`,`nesw-resize`,`nwse-resize`,`zoom-in`,`zoom-out`,J,K]}],"field-sizing":[{"field-sizing":[`fixed`,`content`]}],"pointer-events":[{"pointer-events":[`auto`,`none`]}],resize:[{resize:[`none`,``,`y`,`x`]}],"scroll-behavior":[{scroll:[`auto`,`smooth`]}],"scrollbar-thumb-color":[{"scrollbar-thumb":j()}],"scrollbar-track-color":[{"scrollbar-track":j()}],"scrollbar-gutter":[{"scrollbar-gutter":[`auto`,`stable`,`both`]}],"scrollbar-w":[{scrollbar:[`auto`,`thin`,`none`]}],"scroll-m":[{"scroll-m":S()}],"scroll-mx":[{"scroll-mx":S()}],"scroll-my":[{"scroll-my":S()}],"scroll-ms":[{"scroll-ms":S()}],"scroll-me":[{"scroll-me":S()}],"scroll-mbs":[{"scroll-mbs":S()}],"scroll-mbe":[{"scroll-mbe":S()}],"scroll-mt":[{"scroll-mt":S()}],"scroll-mr":[{"scroll-mr":S()}],"scroll-mb":[{"scroll-mb":S()}],"scroll-ml":[{"scroll-ml":S()}],"scroll-p":[{"scroll-p":S()}],"scroll-px":[{"scroll-px":S()}],"scroll-py":[{"scroll-py":S()}],"scroll-ps":[{"scroll-ps":S()}],"scroll-pe":[{"scroll-pe":S()}],"scroll-pbs":[{"scroll-pbs":S()}],"scroll-pbe":[{"scroll-pbe":S()}],"scroll-pt":[{"scroll-pt":S()}],"scroll-pr":[{"scroll-pr":S()}],"scroll-pb":[{"scroll-pb":S()}],"scroll-pl":[{"scroll-pl":S()}],"snap-align":[{snap:[`start`,`end`,`center`,`align-none`]}],"snap-stop":[{snap:[`normal`,`always`]}],"snap-type":[{snap:[`none`,`x`,`y`,`both`]}],"snap-strictness":[{snap:[`mandatory`,`proximity`]}],touch:[{touch:[`auto`,`none`,`manipulation`]}],"touch-x":[{"touch-pan":[`x`,`left`,`right`]}],"touch-y":[{"touch-pan":[`y`,`up`,`down`]}],"touch-pz":[`touch-pinch-zoom`],select:[{select:[`none`,`text`,`all`,`auto`]}],"will-change":[{"will-change":[`auto`,`scroll`,`contents`,`transform`,J,K]}],fill:[{fill:[`none`,...j()]}],"stroke-w":[{stroke:[U,Y,q,Je]}],stroke:[{stroke:[`none`,...j()]}],"forced-color-adjust":[{"forced-color-adjust":[`auto`,`none`]}]},conflictingClassGroups:{"container-named":[`container-type`],overflow:[`overflow-x`,`overflow-y`],overscroll:[`overscroll-x`,`overscroll-y`],inset:[`inset-x`,`inset-y`,`inset-bs`,`inset-be`,`start`,`end`,`top`,`right`,`bottom`,`left`],"inset-x":[`right`,`left`],"inset-y":[`top`,`bottom`],flex:[`basis`,`grow`,`shrink`],gap:[`gap-x`,`gap-y`],p:[`px`,`py`,`ps`,`pe`,`pbs`,`pbe`,`pt`,`pr`,`pb`,`pl`],px:[`pr`,`pl`],py:[`pt`,`pb`],m:[`mx`,`my`,`ms`,`me`,`mbs`,`mbe`,`mt`,`mr`,`mb`,`ml`],mx:[`mr`,`ml`],my:[`mt`,`mb`],size:[`w`,`h`],"font-size":[`leading`],"fvn-normal":[`fvn-ordinal`,`fvn-slashed-zero`,`fvn-figure`,`fvn-spacing`,`fvn-fraction`],"fvn-ordinal":[`fvn-normal`],"fvn-slashed-zero":[`fvn-normal`],"fvn-figure":[`fvn-normal`],"fvn-spacing":[`fvn-normal`],"fvn-fraction":[`fvn-normal`],"line-clamp":[`display`,`overflow`],rounded:[`rounded-s`,`rounded-e`,`rounded-t`,`rounded-r`,`rounded-b`,`rounded-l`,`rounded-ss`,`rounded-se`,`rounded-ee`,`rounded-es`,`rounded-tl`,`rounded-tr`,`rounded-br`,`rounded-bl`],"rounded-s":[`rounded-ss`,`rounded-es`],"rounded-e":[`rounded-se`,`rounded-ee`],"rounded-t":[`rounded-tl`,`rounded-tr`],"rounded-r":[`rounded-tr`,`rounded-br`],"rounded-b":[`rounded-br`,`rounded-bl`],"rounded-l":[`rounded-tl`,`rounded-bl`],"border-spacing":[`border-spacing-x`,`border-spacing-y`],"border-w":[`border-w-x`,`border-w-y`,`border-w-s`,`border-w-e`,`border-w-bs`,`border-w-be`,`border-w-t`,`border-w-r`,`border-w-b`,`border-w-l`],"border-w-x":[`border-w-r`,`border-w-l`],"border-w-y":[`border-w-t`,`border-w-b`],"border-color":[`border-color-x`,`border-color-y`,`border-color-s`,`border-color-e`,`border-color-bs`,`border-color-be`,`border-color-t`,`border-color-r`,`border-color-b`,`border-color-l`],"border-color-x":[`border-color-r`,`border-color-l`],"border-color-y":[`border-color-t`,`border-color-b`],translate:[`translate-x`,`translate-y`,`translate-none`],"translate-none":[`translate`,`translate-x`,`translate-y`,`translate-z`],"scroll-m":[`scroll-mx`,`scroll-my`,`scroll-ms`,`scroll-me`,`scroll-mbs`,`scroll-mbe`,`scroll-mt`,`scroll-mr`,`scroll-mb`,`scroll-ml`],"scroll-mx":[`scroll-mr`,`scroll-ml`],"scroll-my":[`scroll-mt`,`scroll-mb`],"scroll-p":[`scroll-px`,`scroll-py`,`scroll-ps`,`scroll-pe`,`scroll-pbs`,`scroll-pbe`,`scroll-pt`,`scroll-pr`,`scroll-pb`,`scroll-pl`],"scroll-px":[`scroll-pr`,`scroll-pl`],"scroll-py":[`scroll-pt`,`scroll-pb`],touch:[`touch-x`,`touch-y`,`touch-pz`],"touch-x":[`touch`],"touch-y":[`touch`],"touch-pz":[`touch`]},conflictingClassGroupModifiers:{"font-size":[`leading`]},postfixLookupClassGroups:[`container-type`],orderSensitiveModifiers:[`*`,`**`,`after`,`backdrop`,`before`,`details-content`,`file`,`first-letter`,`first-line`,`marker`,`placeholder`,`selection`]}});function mt(...e){return pt(oe(e))}var $=n();function ht({className:e}){return(0,$.jsx)(`span`,{className:mt(`font-display text-xl font-semibold tracking-tight text-ink`,e),"aria-hidden":`true`,children:`HB`})}function gt(){let e=(0,w.useRef)(null),t=(0,w.useRef)(0),[n,r]=(0,w.useState)(!1),[i,a]=(0,w.useState)(``),o=()=>{window.clearTimeout(t.current),r(!0)},s=(e=0)=>{window.clearTimeout(t.current),t.current=window.setTimeout(()=>{r(!1),a(``)},e)};return(0,w.useEffect)(()=>()=>window.clearTimeout(t.current),[]),(0,w.useEffect)(()=>{if(!n)return;let t=e=>{e.key===`Escape`&&r(!1)},i=t=>{e.current?.contains(t.target)||r(!1)};return document.addEventListener(`keydown`,t),document.addEventListener(`pointerdown`,i),()=>{document.removeEventListener(`keydown`,t),document.removeEventListener(`pointerdown`,i)}},[n]),(0,$.jsxs)(`div`,{ref:e,className:`id-holder`,"data-open":n||void 0,onPointerEnter:e=>e.pointerType===`mouse`&&o(),onPointerLeave:e=>e.pointerType===`mouse`&&s(160),onBlur:e=>{e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget)&&s()},children:[(0,$.jsx)(`button`,{type:`button`,className:`id-logo`,"aria-expanded":n,"aria-controls":`id-card`,"aria-label":`Contact Harjap Singh Bhatti`,onFocus:e=>e.currentTarget.matches(`:focus-visible`)&&o(),onClick:e=>{let{pointerType:t}=e.nativeEvent;t===`mouse`||!n?o():s()},children:(0,$.jsx)(ht,{})}),(0,$.jsx)(`div`,{id:`id-card`,className:`id-card`,role:`group`,"aria-label":`Contact card`,inert:!n,children:(0,$.jsxs)(`div`,{className:`id-face`,children:[(0,$.jsxs)(`div`,{className:`id-top`,children:[(0,$.jsx)(ht,{}),(0,$.jsx)(`span`,{children:j.email?`Say hello`:`Contact`})]}),(0,$.jsxs)(`div`,{className:`id-body`,children:[(0,$.jsx)(`span`,{className:`id-photo`,"aria-hidden":`true`}),(0,$.jsxs)(`div`,{children:[(0,$.jsx)(`p`,{className:`id-name`,children:T.displayName}),(0,$.jsx)(`p`,{className:`id-role`,children:`Business analytics · MAHE`})]})]}),j.email?(0,$.jsxs)(`div`,{className:`id-mail`,children:[(0,$.jsxs)(`a`,{href:`mailto:${j.email}`,children:[j.email.split(`@`)[0],(0,$.jsx)(`wbr`,{}),`@`,j.email.split(`@`)[1]]}),(0,$.jsx)(`button`,{type:`button`,onClick:async()=>{if(j.email)try{await navigator.clipboard.writeText(j.email),a(`Copied`)}catch{a(`Select the address to copy it`)}},children:i===`Copied`?`Copied ✓`:`Copy`})]}):(0,$.jsx)(`p`,{className:`id-mail id-empty`,children:`Email address to be added`}),(0,$.jsx)(`span`,{className:`sr-only`,role:`status`,children:i})]})})]})}var _t=[{id:`tasks`,title:`Today list`,seal:`今`,what:`Add a task, tick it off, clear what’s done.`,why:`I wanted one plain list for the day, with no account and nothing to set up.`,source:`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Today list</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 22px; font: 16px/1.45 system-ui, sans-serif; color: #2b211b; background: #fffaf0; }
  input, textarea, button { font: inherit; color: inherit; }
  input, textarea { width: 100%; padding: 11px 15px; border: 1px solid #cdb595; border-radius: 14px; background: #fff; }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 14px; background: #f1e2ca; cursor: pointer; }
  button.main { background: #96481f; color: #fff; }
  :focus-visible { outline: 2px solid #96481f; outline-offset: 2px; }
  form { display: flex; gap: 8px; }
  ul { margin: 14px 0; padding: 0; list-style: none; }
  li { border-bottom: 1px solid #ecdcc0; }
  label { display: flex; gap: 12px; align-items: center; min-height: 46px; cursor: pointer; overflow-wrap: anywhere; }
  label input { flex: none; width: 20px; height: 20px; accent-color: #96481f; }
  .done { color: #75685b; text-decoration: line-through; }
  footer { display: flex; justify-content: space-between; align-items: center; }
</style>

<form id="form">
  <input id="text" aria-label="New task" placeholder="Add a task" maxlength="120" required>
  <button class="main">Add</button>
</form>
<ul id="list"></ul>
<footer><span id="left" role="status"></span><button id="clear">Clear done</button></footer>

<script>
  const KEY = "today-list";
  const $ = (id) => document.getElementById(id);
  // Everything stays in this browser. Nothing is sent anywhere.
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tasks)) } catch {} };
  let tasks = load() ?? [
    { text: "Tick me off", done: false },
    { text: "Add a task of your own", done: false },
  ];

  function draw() {
    $("list").replaceChildren(...tasks.map((task) => {
      const row = document.createElement("li");
      const label = document.createElement("label");
      const box = document.createElement("input");
      const words = document.createElement("span");
      box.type = "checkbox";
      box.checked = task.done;
      box.onchange = () => {
        task.done = box.checked;
        words.className = task.done ? "done" : "";
        count();
      };
      words.textContent = task.text;
      words.className = task.done ? "done" : "";
      label.append(box, words);
      row.append(label);
      return row;
    }));
    count();
  }

  function count() {
    const open = tasks.filter((task) => !task.done).length;
    $("left").textContent = open ? \`\${open} left\` : "All done";
    save();
  }

  $("form").onsubmit = (event) => {
    event.preventDefault();
    const text = $("text").value.trim();
    if (!text) return;
    tasks.push({ text, done: false });
    $("form").reset();
    draw();
  };
  $("clear").onclick = () => {
    tasks = tasks.filter((task) => !task.done);
    draw();
  };
  draw();
<\/script>
</html>
`},{id:`notes`,title:`Quick notes`,seal:`記`,what:`Save a short note and find it again by searching.`,why:`I wanted one place for small ideas, so I could find them later.`,source:`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Quick notes</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 22px; font: 16px/1.45 system-ui, sans-serif; color: #2b211b; background: #fffaf0; }
  input, textarea, button { font: inherit; color: inherit; }
  input, textarea { width: 100%; padding: 11px 15px; border: 1px solid #cdb595; border-radius: 14px; background: #fff; }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 14px; background: #f1e2ca; cursor: pointer; }
  button.main { background: #96481f; color: #fff; }
  :focus-visible { outline: 2px solid #96481f; outline-offset: 2px; }
  textarea { display: block; height: 84px; resize: none; }
  .row { display: flex; gap: 8px; margin: 8px 0 14px; }
  ul { padding: 0; list-style: none; }
  li { display: flex; gap: 10px; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #ecdcc0; }
  li p { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  li button { flex: none; padding: 0 12px; font-size: 14px; }
</style>

<textarea id="text" aria-label="New note" placeholder="Write a note" maxlength="600"></textarea>
<div class="row">
  <input id="find" type="search" aria-label="Search notes" placeholder="Search notes">
  <button id="add" class="main">Save</button>
</div>
<ul id="list"></ul>
<p id="empty" role="status"></p>

<script>
  const KEY = "quick-notes";
  const $ = (id) => document.getElementById(id);
  // Everything stays in this browser. Nothing is sent anywhere.
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)) } catch {} };
  let notes = load() ?? ["Search for the word pine", "A pine tree keeps its leaves all winter"];

  function draw() {
    const query = $("find").value.trim().toLowerCase();
    const found = notes.filter((note) => note.toLowerCase().includes(query));
    $("list").replaceChildren(...found.map((note) => {
      const row = document.createElement("li");
      const words = document.createElement("p");
      const remove = document.createElement("button");
      words.textContent = note;
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", \`Delete note: \${note.slice(0, 40)}\`);
      remove.onclick = () => {
        notes.splice(notes.indexOf(note), 1);
        draw();
      };
      row.append(words, remove);
      return row;
    }));
    $("empty").textContent = found.length ? "" : query ? "No notes match that." : "No notes yet.";
    save();
  }

  $("add").onclick = () => {
    const note = $("text").value.trim();
    if (!note) return $("text").focus();
    notes.unshift(note);
    $("text").value = "";
    $("find").value = "";
    draw();
  };
  $("find").oninput = draw;
  draw();
<\/script>
</html>
`},{id:`routines`,title:`Routine tracker`,seal:`習`,what:`Tick off routines and see your last seven days at a glance.`,why:`I find a routine easier to keep when I can see the whole week.`,source:`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Routine tracker</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { padding: 18px; font: 16px/1.45 system-ui, sans-serif; color: #2b211b; background: #fffaf0; }
  input, textarea, button { font: inherit; color: inherit; }
  input, textarea { width: 100%; padding: 11px 15px; border: 1px solid #cdb595; border-radius: 14px; background: #fff; }
  button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 14px; background: #f1e2ca; cursor: pointer; }
  button.main { background: #96481f; color: #fff; }
  :focus-visible { outline: 2px solid #96481f; outline-offset: 2px; }
  form { display: flex; gap: 8px; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { padding: 6px 2px; font-size: 13px; font-weight: 500; color: #6b5c4e; }
  th:first-child { width: 25%; text-align: left; }
  tbody th { font-size: 15px; color: inherit; overflow-wrap: anywhere; }
  td { padding: 3px 1px; text-align: center; }
  td button { width: 100%; max-width: 40px; min-height: 40px; padding: 0; border-radius: 11px; vertical-align: top; }
  td button[aria-pressed="true"] { background: #96481f; color: #fff; }
  .today { color: #96481f; font-weight: 700; }
  #sum { margin-top: 14px; }
</style>

<form id="form">
  <input id="name" aria-label="New routine" placeholder="Add a routine" maxlength="30" required>
  <button class="main">Add</button>
</form>
<table><thead id="head"></thead><tbody id="body"></tbody></table>
<p id="sum" role="status"></p>

<script>
  const KEY = "routine-tracker";
  const $ = (id) => document.getElementById(id);
  // Everything stays in this browser. Nothing is sent anywhere.
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(routines)) } catch {} };
  // The last seven days, oldest first. Each tick is saved under its own date.
  const days = [...Array(7)].map((_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + i);
    return day;
  });
  const dateOf = (day) => [day.getFullYear(), day.getMonth() + 1, day.getDate()].join("-");
  const routines = load() ?? [{ name: "Read", days: [] }, { name: "Walk", days: [] }];

  function cell(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = className;
    return element;
  }

  function draw() {
    const top = document.createElement("tr");
    top.append(cell("th", ""), ...days.map((day, i) =>
      cell("th", day.toLocaleDateString("en", { weekday: "short" }).slice(0, 2), i === 6 ? "today" : "")));
    $("head").replaceChildren(top);

    $("body").replaceChildren(...routines.map((routine) => {
      const row = document.createElement("tr");
      row.append(cell("th", routine.name), ...days.map((day) => {
        const date = dateOf(day);
        const box = cell("td", "");
        const tick = document.createElement("button");
        const show = () => {
          const done = routine.days.includes(date);
          tick.textContent = done ? "✓" : "";
          tick.setAttribute("aria-pressed", done);
        };
        tick.setAttribute("aria-label", \`\${routine.name}, \${day.toLocaleDateString("en", { weekday: "long" })}\`);
        tick.onclick = () => {
          routine.days = routine.days.includes(date)
            ? routine.days.filter((saved) => saved !== date)
            : [...routine.days, date];
          show();
          total();
        };
        show();
        box.append(tick);
        return box;
      }));
      return row;
    }));
    total();
  }

  function total() {
    const week = days.map(dateOf);
    const done = routines.flatMap((routine) => routine.days).filter((date) => week.includes(date)).length;
    $("sum").textContent = \`\${done} of \${routines.length * 7} done in the last 7 days\`;
    save();
  }

  $("form").onsubmit = (event) => {
    event.preventDefault();
    const name = $("name").value.trim();
    if (!name) return;
    routines.push({ name, days: [] });
    $("form").reset();
    draw();
  };
  draw();
<\/script>
</html>
`}],vt={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_TOOLS_PAGE??`/tools/`,yt={BASE_URL:`/`,DEV:!1,MODE:`production`,PROD:!0,SSR:!1,TSS_DEV_SERVER:`false`,TSS_DEV_SSR_STYLES_BASEPATH:`/`,TSS_DEV_SSR_STYLES_ENABLED:`true`,TSS_DISABLE_CSRF_MIDDLEWARE_WARNING:`false`,TSS_INLINE_CSS_ENABLED:`false`,TSS_ROUTER_BASEPATH:``,TSS_SERVER_FN_BASE:`/_serverFn/`}.VITE_HOME_PAGE??`/`;function bt(){return(0,$.jsxs)(`footer`,{className:`relative bg-ink px-6 py-16 text-paper md:px-10`,children:[(0,$.jsxs)(`div`,{className:`mx-auto flex max-w-[1400px] flex-col gap-10 md:flex-row md:items-end md:justify-between`,children:[(0,$.jsxs)(`div`,{children:[(0,$.jsx)(ht,{className:`text-paper`}),(0,$.jsx)(`p`,{className:`mt-6 max-w-sm font-sans text-base leading-relaxed text-paper/70`,children:`Still figuring plenty of this out — thanks for reading this far.`}),j.email&&(0,$.jsx)(`a`,{href:`mailto:${j.email}`,className:`link-underline mt-4 inline-block font-sans text-sm text-paper`,children:j.email}),j.links&&j.links.length>0&&(0,$.jsx)(`ul`,{className:`mt-4 flex flex-wrap gap-4`,children:j.links.map(e=>(0,$.jsx)(`li`,{children:(0,$.jsx)(`a`,{href:e.href,className:`link-underline font-sans text-sm text-paper`,children:e.label})},e.href))})]}),(0,$.jsx)(`a`,{href:`#top`,className:`link-underline font-sans text-sm tracking-[0.12em] text-paper/80 uppercase`,children:`Back to top`})]}),(0,$.jsx)(`p`,{className:`mx-auto mt-16 max-w-[1400px] font-sans text-xs tracking-[0.15em] text-paper/65 uppercase`,children:`Harjap Singh Bhatti — Portfolio`}),(0,$.jsx)(`p`,{className:`art-credit mx-auto mt-3 max-w-[1400px] font-sans text-paper`,children:`Artwork: the pines are from “Pine Trees” by Hasegawa Tōhaku, 16th century, Tokyo National Museum. They were recolored and arranged into a new scene digitally.`})]})}export{gt as a,ie as c,D as d,k as f,_t as i,E as l,re as m,yt as n,mt as o,O as p,vt as r,A as s,bt as t,T as u};