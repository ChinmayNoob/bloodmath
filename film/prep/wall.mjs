// Carves the wall: each numeral's outline becomes a trough, and each gets an inlet where the blood wells in.
import fs from 'node:fs';const SVG=fs.readFileSync(new URL('../../web/logo.svg',import.meta.url),'utf8');import {open} from './browser.mjs';
const W=960,H=2560,B=720,LX=70,LY=48,LS=820/4413,font=fs.readFileSync(new URL('../fonts/caslon-condensed.ttf',import.meta.url)).toString('base64');
// text, centre x, baseline y, size
const ROWS=[['6 + 7 = 13',480,400,270],['13 − 7 = 6',480,825,245],['66 ÷ 11 = 6',480,1245,222],['6 × 111 =',480,1680,262],['666',480,2240,560]];
const p=await open(`<!DOCTYPE html><style>@font-face{font-family:C;src:url(data:font/ttf;base64,${font});font-weight:400 700}</style><canvas id=c width=${W} height=${H}></canvas>`,W,1000);
const out=await p.js(`(async()=>{await document.fonts.load('600 100px C');const x=c.getContext('2d',{willReadFrequently:true}),rows=${JSON.stringify(ROWS)},gl=[];x.fillStyle='#fff';
 for(const[r,[text,cx,y,size]]of rows.entries()){x.font='600 '+size+'px C';x.letterSpacing=r===4?'14px':'5px';x.wordSpacing=(-size*.1)+'px';const w=x.measureText(text).width;let at=cx-w/2;for(let i=0;i<text.length;i++){const a=x.measureText(text.slice(0,i)).width,b=x.measureText(text.slice(0,i+1)).width;if(text[i]!==' ')gl.push({row:r,ch:text[i],x0:Math.round(cx-w/2+a),x1:Math.round(cx-w/2+b),y,size})}x.fillText(text,at,y)}
 const d=x.getImageData(0,0,${W},${H}).data;let s='';const n=${W*H};for(let i=0;i<n;i+=32768){const q=new Uint8Array(Math.min(32768,n-i));for(let j=0;j<q.length;j++)q[j]=d[(i+j)*4+3];s+=String.fromCharCode(...q)}return{gl,a:btoa(s)}})()`);
// The logo, one layer at a time: letters, eyes, and each brush stroke by itself.
const layer=async(js,k=1,box=[0,0,W,B])=>Buffer.from(await p.js(`(async()=>{const d=new DOMParser().parseFromString(${JSON.stringify(SVG)}.replace(/var\\(--[a-z]+,(#[0-9a-f]+)\\)/g,'$1'),'image/svg+xml'),r=d.documentElement,q=x=>r.querySelector(x),A=x=>[...r.querySelectorAll(x)],only=e=>{for(let n=e;n!==r;n=n.parentNode)for(const o of [...n.parentNode.children])if(o!==n&&!['defs','mask','clipPath'].includes(o.tagName))o.remove()};
 ${js};r.setAttribute('width',${(4413*LS)}*${k});r.setAttribute('height',${2400*LS}*${k});const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(d));await im.decode();
 const c=document.createElement('canvas');c.width=${box[2]*k};c.height=${box[3]*k};const x=c.getContext('2d');x.drawImage(im,${(LX-box[0])*k},${(LY-box[1])*k});const a=x.getImageData(0,0,c.width,c.height).data;let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)})()`),'base64');
const alpha=b=>Uint8Array.from({length:b.length/4},(_,i)=>b[i*4+3]);
const letters=alpha(await layer(`A('.run,.s1,.s2,.s3,.s4,.pool,.gaze,.shut').forEach(e=>e.remove());const b=A('g[fill]')[0].children;for(const e of [...b])if(e.tagName==='path'){if(e.getAttribute('opacity'))e.setAttribute('opacity',1);else e.remove()}`));
const strokes=[];for(const[g,n]of[['.s1',0],['.s2',0],['.s3',0],['.s3',1],['.s3',2],['.s3',3]])strokes.push(alpha(await layer(`const m=q('${g} g[mask]');only(m);[...m.children].forEach((e,i)=>i!==${n}&&e.remove())`)));
strokes.push(alpha(await layer(`only(q('.s4'))`)));
// The two eyes with their brows, four times finer than the wall.
const eyes=[1131,1624].map(x=>[Math.round(LX+(x+20-175)*LS),Math.round(LY+(-420+2010-175)*LS),66,66]),pics=[];
for(const e of eyes){const less=`A('.run,.s1,.s2,.s3,.s4,.pool,.shut,[opacity=".34"]').forEach(e=>e.remove());`,ball=await layer(less+`A('g[mask="url(#bm-wear)"]').forEach(e=>e.remove());A('g[fill]')[0].querySelectorAll(':scope>path').forEach(e=>e.remove())`,4,e),
  bone=await layer(less+`A('.gaze').forEach(e=>e.remove());A('g[fill]')[0].querySelectorAll(':scope>path').forEach(e=>e.remove())`,4,e),line=await layer(less+`A('.gaze,g[mask="url(#bm-wear)"]').forEach(e=>e.remove())`,4,e);
  // The ball shows only through its hole in the letter; the brow and creases lie on top.
  for(let i=0;i<ball.length;i+=4){let a=ball[i+3]*(255-bone[i+3])/255;const l=line[i+3]/255;for(let c=0;c<3;c++)ball[i+c]=ball[i+c]*(1-l)+line[i+c]*l;ball[i+3]=Math.max(a,line[i+3])}pics.push(ball)}
fs.writeFileSync(new URL('../eyes.rgba',import.meta.url),Buffer.concat(pics));fs.writeFileSync(new URL('../strokes.u8',import.meta.url),Buffer.concat(strokes.map(s=>Buffer.from(s))));
console.log('eyes at',JSON.stringify(eyes));
p.close();
const solid=Uint8Array.from(letters);for(const[x,y]of[1131,1624].map(x=>[LX+(x+20)*LS,LY+(2010-420)*LS]))for(let j=-34;j<=34;j++)for(let i=-34;i<=34;i++)if(i*i+j*j<34*34)solid[Math.round(y+j)*W+Math.round(x+i)]=255;
const a=Buffer.concat([Buffer.from(out.a,'base64'),Buffer.from(solid)]);
// Exact distance to the edge, inside and out (two passes of Felzenszwalb's parabola method).
function edt(f){const H=2560+B,n=Math.max(W,H),INF=1e9,d=Float64Array.from(f,v=>v?0:INF),v=new Int32Array(n),z=new Float64Array(n+1),q=new Float64Array(n);
 const line=(o,s,m)=>{for(let i=0;i<m;i++)q[i]=d[o+i*s];let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let i=1;i<m;i++){let t;do{const r=v[k];t=(q[i]+i*i-q[r]-r*r)/(2*i-2*r)}while(t<=z[k]&&--k>-1);k++;v[k]=i;z[k]=t;z[k+1]=INF}k=0;for(let i=0;i<m;i++){while(z[k+1]<i)k++;d[o+i*s]=(i-v[k])**2+q[v[k]]}};
 for(let x=0;x<W;x++)line(x,W,H);for(let y=0;y<H;y++)line(y*W,1,W);return d}
const inn=edt(Uint8Array.from(a,v=>v<128?1:0)),ext=edt(Uint8Array.from(a,v=>v>=128?1:0)),sd=new Float32Array(W*(H+B));
for(let i=0;i<sd.length;i++)sd[i]=a[i]>=128?Math.sqrt(inn[i])-.5+(a[i]-255)/255*.5:-Math.sqrt(ext[i])+.5+a[i]/255*.5;
fs.writeFileSync(new URL('../wall.f32',import.meta.url),Buffer.from(sd.buffer));
// Inlet: the highest place in the glyph where the trough is nearly its full width.
for(const g of out.gl){let m=0;const each=f=>{for(let y=Math.max(0,g.y-g.size);y<g.y+20;y++)for(let x=Math.max(0,g.x0);x<Math.min(W,g.x1);x++)f(x,y,sd[y*W+x])};each((x,y,s)=>m=Math.max(m,s));let area=0,top=null,low=null;each((x,y,s)=>{if(s>0)area++;if(s>m*.6){top??=[x,y];low=[x,y]}});Object.assign(g,{area,deep:+m.toFixed(1),top,low})}
fs.writeFileSync(new URL('../glyphs.json',import.meta.url),JSON.stringify(out.gl));// The same table for the simulation, five points along each stroke of the big numerals so they can fill at once.
const pts=g=>{const o=[],n=g.row===4?16:g.area>5000?3:2,cand=[];for(let y=Math.max(0,g.y-g.size);y<g.y+20;y+=2)for(let x=Math.max(0,g.x0);x<g.x1;x+=2)if(sd[y*W+x]>g.deep*.55)cand.push([x,y]);o.push(g.top);while(o.length<n){let b=null,bd=-1;for(const c of cand){const d=Math.min(...o.map(q=>(q[0]-c[0])**2+(q[1]-c[1])**2));if(d>bd){bd=d;b=c}}o.push(b)}return o};
fs.writeFileSync(new URL('../sim/carved.blood',import.meta.url),'// Made by prep/wall.mjs: every numeral\'s row, area and the places blood wells into it.\nnamespace flow\n\n@derive(Copy)\npub struct Carved { pub row: u32, pub area: f32, pub n: u64, pub x: [f32; 16], pub y: [f32; 16] }\npub const CARVED: [Carved; '+out.gl.length+'] = [\n'+out.gl.map(g=>{const q=pts(g),f=i=>'['+[...Array(16).keys()].map(k=>(q[k]?.[i]??0).toFixed(1)).join(', ')+']';return `    Carved { row: ${g.row}, area: ${g.area}.0, n: ${q.length}, x: ${f(0)}, y: ${f(1)} },`}).join('\n')+'\n]\n');
console.log(out.gl.map(g=>[g.row,g.ch,g.x0,g.x1,g.area,g.deep,g.top,g.low].join(' ')).join('\n'));process.exit();
