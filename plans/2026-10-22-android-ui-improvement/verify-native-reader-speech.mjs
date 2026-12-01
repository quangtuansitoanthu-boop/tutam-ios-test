import fs from 'node:fs';
import { chromium } from '@playwright/test';
const dir='build/_app/immutable/chunks';
const file=fs.readdirSync(dir).find(name=>name.endsWith('.js')&&fs.readFileSync(`${dir}/${name}`,'utf8').includes('speech_timeout'));
if(!file)throw new Error('Reader speech bundle not found');
const browser=await chromium.connectOverCDP('http://127.0.0.1:9223');
try{
 const page=browser.contexts()[0].pages()[0];
 const result=await page.evaluate(async(path)=>{
   const module=await import(path);
   const factory=Object.values(module).find(value=>typeof value==='function' && String(value).includes('onState'));
   if(typeof factory!=='function')throw new Error('Reader controller export not found');
   const results=[];
   for(const kind of ['book-dom','pdf-extracted-text']){
     const states=[];const notices=[];
     const content=document.createElement('div');content.setAttribute('aria-hidden','true');
     content.style.cssText='position:fixed;left:-10000px;top:0';content.textContent='Nam mô A Di Đà Phật.';
     document.body.appendChild(content);
     let started=false;let resolve;let reject;
     const done=new Promise((yes,no)=>{resolve=yes;reject=no;});
     const timer=setTimeout(()=>reject(new Error('Native speech did not complete')),30000);
     const controller=factory({
       ...(kind==='book-dom'?{getContent:()=>content}:{getText:async()=>content.textContent}),
       getLocale:()=> 'vi',initialRate:1,
       onState:(state)=>{states.push(state);if(state==='playing')started=true;if(state==='idle'&&started)resolve();if(state==='error')setTimeout(()=>reject(new Error('Native reader speech error: '+JSON.stringify(notices))),0);},
       onNotify:(message)=>notices.push(message),
     });
     try{controller.play();await done;results.push({kind,started,completed:true,states,notices});}
     finally{clearTimeout(timer);controller.destroy();content.remove();}
   }
   return {platform:window.Capacitor.getPlatform(),browserSpeech:typeof window.speechSynthesis,results};
 },`/_app/immutable/chunks/${file}`);
 fs.writeFileSync(new URL('./reader-native-qa.json',import.meta.url),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}
