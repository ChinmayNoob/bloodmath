// A headless browser page of one size, driven over its debugging port. Needs Node 22 or later and Playwright's headless Chrome.
import fs from 'node:fs';import {spawn} from 'node:child_process';import http from 'node:http';import os from 'node:os';import path from 'node:path';
export async function open(html,w,h,before=''){
  const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(html)}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
  const ch=spawn(process.env.CHROME||os.homedir()+'/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell',['--remote-debugging-port=0','--no-sandbox','--mute-audio','--user-data-dir='+fs.mkdtempSync(path.join(os.tmpdir(),'film-'))],{stdio:['ignore','ignore','pipe']});
  const ws=await new Promise(r=>{let b='';ch.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/\S+/);if(m)r(m[0])})}),s=new WebSocket(ws);await new Promise(r=>s.onopen=r);let n=0;const wait=new Map();
  s.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const x=wait.get(d.id);wait.delete(d.id);d.error?x[1](Error(d.error.message)):x[0](d.result)}else if(d.method==='Runtime.exceptionThrown')console.log('page error',d.params.exceptionDetails.exception?.description)};
  const send=(method,params={},sessionId)=>new Promise((a,b)=>{const id=++n;wait.set(id,[a,b]);s.send(JSON.stringify({id,method,params,sessionId}))});
  const {targetId}=await send('Target.createTarget',{url:'about:blank',width:w,height:h}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),c=(m,p)=>send(m,p,sessionId);
  await c('Page.enable');await c('Runtime.enable');await c('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});if(before)await c('Page.addScriptToEvaluateOnNewDocument',{source:before});
  await c('Page.navigate',{url:`http://127.0.0.1:${srv.address().port}/`});
  const js=async x=>{const r=await c('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  for(let i=0;i<80&&await js('document.readyState')!=='complete';i++)await new Promise(r=>setTimeout(r,50));
  await js('document.fonts.ready.then(()=>1)');
  return{js,shot:async(to,clear=false,clip)=>{if(clear)await c('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});fs.writeFileSync(to,Buffer.from((await c('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,...(clip&&{clip})})).data,'base64'))},close(){ch.kill();srv.close()}};
}
