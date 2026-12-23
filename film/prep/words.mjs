// The few words of the film, in ember's type: letters climb out of a slot, arrive hot and cool to red. Transparent pictures, film frames.
import fs from 'node:fs';import {open} from './browser.mjs';
const [,,OUT,only='']=process.argv,f=n=>fs.readFileSync(new URL('../fonts/'+n+'.ttf',import.meta.url)).toString('base64');
const WORDS=[ // text, class, left/centre x, baseline-ish top y, size, in, out
 ['Answer it','up',960,770,150,11.0,12.42],['Too late','up',960,400,290,13.0,13.92],
 ['bloodmath.chinmay.fyi','up lc',960,880,114,22.0,99],['answer fast. keep the beat. don’t wake it.','lab',960,1021,30,22.5,99]];
const p=await open(`<!DOCTYPE html><style>@font-face{font-family:C;src:url(data:font/ttf;base64,${f('caslon-condensed')});font-weight:400 700}@font-face{font-family:M;src:url(data:font/ttf;base64,${f('jetbrains-mono')});font-weight:100 800}
:root{--ink:#fc3626;--hot:#ffd0b0;--glow:252,42,26;--neon:0 0 .02em rgba(var(--glow),.9),0 0 .09em rgba(var(--glow),.55),0 0 .3em rgba(var(--glow),.38)}*{margin:0}body{width:1920px;height:1080px;overflow:hidden;background:transparent;color:var(--ink)}
.w{position:absolute;white-space:pre;translate:-50% 0;opacity:0}.up{font-family:C;font-weight:500;text-transform:uppercase;letter-spacing:-.012em;word-spacing:.09em;line-height:.86;text-shadow:var(--neon),0 0 .5em #000,0 0 .9em #000}.lc{text-transform:none;letter-spacing:0;line-height:1.05}.lab{font:500 30px/1.2 M;letter-spacing:.01em;color:#ff8a72;text-shadow:0 0 10px rgba(var(--glow),.6),0 0 18px #000}.up span{position:relative}</style><body><script>
const clamp=k=>Math.max(0,Math.min(1,k)),back=k=>{k=clamp(k)-1;return 1+2.1*k*k*k+1.1*k*k},W=${JSON.stringify(WORDS)}.map(([text,cls,x,y,size,a,b])=>{const e=document.createElement('div');e.className='w '+cls;e.style.cssText='left:'+x+'px;top:'+y+'px;font-size:'+size+'px';for(const c of text){const s=document.createElement('span');s.textContent=c;e.append(s)}document.body.append(e);return{e,a,b,up:cls!=='lab'}});
function draw(t){for(const w of W){const s=t-w.a,left=w.b-t,L=[...w.e.children],n=L.length,on=s>=0&&left>-.02;w.e.style.opacity=on?1:0;if(!on)continue;if(!w.up){w.e.style.opacity=clamp(s/.25);continue}
  const gap=Math.min(.028,.24/n),busy=s<n*gap+.45||left<.3,op=left<.3?0:clamp((s-(n-1)*gap-.2)/.2);w.e.style.clipPath=busy?'inset(-.6em -.6em '+(-.02-.58*op)+'em -.6em)':'';
  L.forEach((c,i)=>{const d=s-i*gap,o=clamp(1-(left-i*gap*.3)/.2),y=(1-back(d/.34))*1.02+o*o*1.05,heat=d<0?0:clamp(1-(d-.12)/.9);c.style.top=y+'em';c.style.color='color-mix(in srgb,var(--hot) '+Math.round(heat*90)+'%,var(--ink))'});
  // It lands with the slam: a kick, then stillness.
  const k=Math.exp(-s*8.5);w.e.style.translate='calc(-50% + '+(5*k*Math.sin(s*104))+'px) '+(12*k*Math.cos(s*82))+'px'}}</script>`,1920,1080);
await p.js("document.fonts.load('500 90px C').then(()=>document.fonts.load('500 30px M'))");
for(let n=0;n<1620;n++){const t=(n+.3)/60;if(!WORDS.some(w=>t>=w[5]&&t<w[6]+.02)||(only&&!only.split(',').includes(String(n))))continue;if(!only&&t>23.6&&n%600){} await p.js(`draw(${t})`);await p.shot(`${OUT}/${n}.png`,true)}
p.close();process.exit();
