const R="/home/user/litm-tracker",{openScene}=require(R+"/bots/comprehend/scan.js"),L=require(R+"/bots/comprehend/lib.js"),{scenes}=require(R+"/bots/comprehend/scenes.js");
(async()=>{const b=await L.launch(),{server,url}=await L.serve(L.ROOT);const todo=[];const out=[];
const st=()=>JSON.stringify({S,n:roster.length}),open=()=>{const o=[...document.querySelectorAll('.overlay.show,.wz-ov.show')].pop();return o?o.id||o.className:''};
const list=scenes.filter(s=>s.kind);for(const s of list)todo.push(s);
await Promise.all([0,1,2].map(async()=>{while(todo.length){const s=todo.shift();let p;try{p=await openScene(b,url,s);const id=await p.evaluate(open);if(id){const r={};
 for(const how of["Escape","outside","x"]){if(p)await p.context().close();p=await openScene(b,url,s);await p.waitForTimeout(500);const a=await p.evaluate(st);
  if(how==="Escape")await p.keyboard.press("Escape");else if(how==="outside")await p.mouse.click(195,20);else{const x=await p.evaluate(()=>{const o=[...document.querySelectorAll('.overlay.show,.wz-ov.show')].pop(),e=[...o.querySelectorAll('button')].find(e=>e.offsetParent&&(/^✕?$/.test(e.innerText.trim())&&/close|cancel/i.test((e.getAttribute('aria-label')||'')+(e.title||''))||e.innerText.trim()==='✕'));if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]});if(!x){r.x="none";continue}await p.mouse.click(...x)}
  await p.waitForTimeout(400);const z=await p.evaluate(open);r[how]=(z===id?"stays":"closes")+(a===await p.evaluate(st)?"":" +CHANGES SAVE")}
 out.push(s.id.padEnd(20)+id.padEnd(18)+JSON.stringify(r))}}catch(e){out.push(s.id+" "+String(e).slice(0,90))}if(p)await p.context().close()}}));
console.log(out.sort().join("\n"));await b.close();server.close()})();
