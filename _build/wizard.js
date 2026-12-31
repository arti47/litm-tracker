/* ============================================================
   Legend in the Mist — Hero Creation Wizard (Phase 2)
   Self-contained: injects CSS, builds its overlay, hooks "New Hero".
   Data: LITM_DATA (themebooks, themekits, specials, tropes,
   fellowshipKits, relationship, generalStore). Rules-faithful to the
   LITM Core Rulebook (extracted from the source PDF).
   ============================================================ */
(function(){
  "use strict";
  const D = (typeof LITM_DATA!=='undefined') ? LITM_DATA : {};
  const TYPE_ORDER = {
    Origin:['Circumstance','Devotion','Past','People','Personality','Skill or Trade','Trait'],
    Adventure:['Duty','Influence','Knowledge','Prodigious Ability','Relic','Uncanny Being'],
    Greatness:['Destiny','Dominion','Mastery','Monstrosity'],
    'Any Might':['Companion','Magic','Possessions']
  };
  const mightOf = (typeof MIGHT_OF!=='undefined') ? MIGHT_OF : {};

  // ---------- CSS ----------
  const css = `
  .wz-ov{position:fixed;inset:0;z-index:120;background:var(--bg);display:none;flex-direction:column}
  .wz-ov.show{display:flex}
  .wz-hd{position:sticky;top:0;background:var(--teal);color:#f3f7f2;padding:calc(var(--safe-top) + 10px) 12px 10px;display:flex;align-items:center;gap:10px;box-shadow:0 2px 8px var(--shadow)}
  .wz-hd .t{flex:1;font-family:var(--font-display,Georgia),serif;font-weight:700;font-size:17px}
  .wz-x{background:rgba(255,255,255,.16);border:none;color:#fff;width:36px;height:36px;border-radius:9px;font-size:18px}
  .wz-prog{display:flex;gap:4px;padding:8px 12px;background:var(--bg-deep)}
  .wz-prog span{flex:1;height:4px;border-radius:2px;background:var(--border)}
  .wz-prog span.on{background:var(--teal)}
  .wz-body{flex:1;overflow-y:auto;padding:14px 12px calc(var(--safe-bot) + 100px);max-width:720px;margin:0 auto;width:100%}
  .wz-foot{position:fixed;bottom:0;left:0;right:0;display:flex;gap:10px;padding:12px 12px calc(var(--safe-bot) + 12px);background:var(--card-bg);border-top:1px solid var(--border);z-index:5}
  .wz-foot .btn{flex:1}
  .wz-h{font-family:var(--font-display,Georgia),serif;color:var(--teal);font-size:20px;margin:0 0 4px}
  .wz-sub{color:var(--ink-soft);font-size:13px;margin:0 0 14px;line-height:1.45}
  .wz-card{background:var(--card-bg);border:1px solid var(--border);border-radius:13px;padding:14px;margin-bottom:12px;box-shadow:0 1px 3px var(--shadow)}
  .wz-pick{display:block;width:100%;text-align:left;background:var(--card-bg);border:1.5px solid var(--border);border-radius:12px;padding:13px;margin-bottom:10px;color:var(--ink)}
  .wz-pick:active{filter:brightness(.97)}
  .wz-pick.sel{border-color:var(--teal);box-shadow:0 0 0 1px var(--teal)}
  .wz-pick .nm{font-weight:700;font-size:16px;font-family:var(--font-display,Georgia),serif}
  .wz-pick .meta{font-size:12px;color:var(--ink-soft);margin-top:3px}
  .wz-pick .fl{font-size:13px;color:var(--ink-soft);margin-top:6px;line-height:1.4}
  .chips{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}
  .chip{padding:8px 12px;border-radius:18px;border:1.5px solid var(--border);background:var(--card-bg);color:var(--ink);font-size:14px;font-weight:600}
  .chip.pw{background:var(--power);color:var(--power-ink);border-color:transparent}
  .chip.wk{background:var(--weak);color:var(--weak-ink);border-color:transparent}
  .chip.sel{box-shadow:0 0 0 2px var(--teal);}
  .wz-ov button.chip.pw:not(.sel),.wz-ov button.chip.wk:not(.sel){background:var(--card-bg);color:var(--ink);border:1.5px solid var(--border)} .wz-ov button.chip.pw:not(.sel){border-color:#d9b43a} .wz-ov button.chip.wk:not(.sel){border-color:#e08a3c}
  .wz-ov button.chip.sel::before{content:'✓ ';font-weight:700} .wz-more>summary{cursor:pointer;min-height:32px;font-weight:600} .wz-ov .chip small{opacity:.8}
  .chip.dim{opacity:.5}
  .wz-fld{display:block;margin:10px 0}
  .wz-fld>span{display:block;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--ink-soft);margin-bottom:4px}
  .wz-fld input,.wz-fld textarea,.wz-fld select{width:100%;padding:9px 10px;border:1px solid var(--border);border-radius:9px;font-size:15px;font-family:inherit;background:var(--card-bg);color:var(--ink)}
  .qlist{margin:6px 0 0;padding-left:0;list-style:none}
  .qlist li{font-size:13px;color:var(--ink-soft);padding:3px 0 3px 18px;position:relative;line-height:1.4}
  .qlist li:before{content:"•";position:absolute;left:4px;color:var(--teal)}
  .qlist li b{color:var(--ink)}
  .wz-note{font-size:12px;color:var(--ink-soft);margin-top:6px}
  .wz-warn{background:var(--bad-bg);color:var(--bad);border-radius:8px;padding:8px 10px;font-size:13px;margin:8px 0}
  .seg2{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
  .seg2 button{padding:7px 10px;border:1.5px solid var(--border);background:var(--card-bg);color:var(--ink);border-radius:8px;font-size:12px;font-weight:600}
  .seg2 button.on{background:var(--teal);color:#fff;border-color:var(--teal)}
  `;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

  // ---------- Overlay DOM ----------
  const ov=document.createElement('div'); ov.className='wz-ov'; ov.id='wzOverlay';
  ov.innerHTML=`<div class="wz-hd"><button class="wz-x" id="wzClose">✕</button><div class="t" id="wzTitle">New Hero</div></div>
    <div class="wz-prog" id="wzProg"></div>
    <div class="wz-body" id="wzBody"></div>
    <div class="wz-foot"><button class="btn ghost" id="wzBack">Back</button><button class="btn" id="wzNext">Next</button></div>`;
  document.body.appendChild(ov);
  const $b=()=>document.getElementById('wzBody');
  document.getElementById('wzClose').onclick=()=>path?discard():(closeWizard(),typeof heroIsUntouched==='function'&&heroIsUntouched()&&showWelcome());

  // ---------- Wizard state ----------
  let draft=null, path=null, ti=0, steps=[], stepIdx=0;
  function kitOptions(kits,sel){ const g=[]; kits.forEach(k=>{ const src=k.src||'Core Book'; let o=g.find(x=>x.s===src); if(!o) g.push(o={s:src,k:[]}); o.k.push(k); });
  const opt=k=>`<option value="${esc(k.name)}" ${sel===k.name?'selected':''}>${esc(k.name)}${k.might?' · '+esc(k.might):''}</option>`;
  return g.length<2 ? g.map(o=>o.k.map(opt).join('')).join('') : g.map(o=>`<optgroup label="${esc(o.s)}">${o.k.map(opt).join('')}</optgroup>`).join(''); }
function blank(){ return (typeof blankHero==='function')?blankHero():{themes:[]}; }

  function startCreator(){
    if(typeof closeOverlays==='function') closeOverlays();
    draft=blank();
    draft.heroName=''; draft.playerName=(typeof S!=='undefined'&&S?S.playerName:'')||'';
    draft.themes=[]; draft.relationships=[]; draft._fellowChosen=false;
    path=null; ti=0; stepIdx=0;
    ov.classList.add('show'); render();
  }
  window.startCreator=startCreator;
  function closeWizard(){ ov.classList.remove('show'); draft=null; try{ localStorage.removeItem(LS_MAKING); }catch(e){} }
  // a Hero being made is kept until it is finished or thrown away, so a reload loses nothing
  const LS_MAKING='litm-making';
  function keep(){ if(!draft || !path || !ov.classList.contains('show')) return; try{ localStorage.setItem(LS_MAKING,JSON.stringify({draft,path,stepIdx})); }catch(e){} }
  ['click','input','change'].forEach(k=>ov.addEventListener(k,()=>setTimeout(keep,0)));
  function discard(){ if(!confirm('Throw away this new Hero?')) return; closeWizard(); if(typeof heroIsUntouched==='function' && heroIsUntouched() && typeof showWelcome==='function') showWelcome(); }
  setTimeout(()=>{ let m=null; try{ m=JSON.parse(localStorage.getItem(LS_MAKING)||'null'); }catch(e){} if(!m || !m.draft || !m.path || ov.classList.contains('show')) return;
    draft=m.draft; path=m.path; stepIdx=m.stepIdx||0; ov.classList.add('show'); render(); if(typeof toast==='function') toast('Carry on: your new Hero is still here'); },0);

  function buildSteps(){
    if(path==='premade'){ steps=['premade']; }
    else if(path==='simplest'){ steps=['name','store','fellowship']; }
    else if(path==='quickest'){ steps=['name','trope','t0','t1','t2','t3','store','fellowship']; }
    else { steps=['name','d0','d1','d2','d3','store','fellowship']; } // detailed
    if(alone()) steps=steps.filter(x=>x!=='fellowship');   // a band of Heroes needs more than one
  }

  // ---------- Render dispatch ----------
  function render(){
    const body=$b(); body.scrollTop=0;
    if(!path){ renderPath(); document.getElementById('wzProg').innerHTML=''; setFoot(false,false); return; }
    buildSteps();
    const step=steps[stepIdx];
    // progress bar
    document.getElementById('wzProg').innerHTML=steps.map((s,i)=>`<span class="${i<=stepIdx?'on':''}"></span>`).join('');
    if(step==='premade') renderPremade();
    else if(step==='name') renderName();
    else if(step==='trope') renderTrope();
    else if(/^t\d$/.test(step)) renderKit(+step[1]);
    else if(/^d\d$/.test(step)) renderDetail(+step[1]);
    else if(step==='store') renderStore();
    else if(step==='fellowship') renderFellowship();
  }
  function setFoot(showBack,showNext,nextLabel){
    document.getElementById('wzBack').style.visibility=showBack?'visible':'hidden';
    const n=document.getElementById('wzNext');
    n.style.visibility=showNext?'visible':'hidden';
    n.textContent=nextLabel||'Next';
  }
  document.getElementById('wzBack').onclick=()=>{
    if(path==='premade' && draft && draft._pm!=null){ draft._pm=null; render(); return; }
    if(stepIdx>0){ stepIdx--; render(); } else discard();
  };
  document.getElementById('wzNext').onclick=()=>nextStep();
  function nextStep(){
    if(stepIdx<steps.length-1){ stepIdx++; render(); }
    else commit();
  }

  // ---------- Step: path ----------
  function renderPath(){
    document.getElementById('wzTitle').textContent='New Hero';
    $b().innerHTML=`
      <h2 class="wz-h">How will you build your Hero?</h2>
      <p class="wz-sub">Not sure? Take the first one. You can change everything later.${(typeof roster!=='undefined'&&typeof heroIsUntouched==='function'&&!heroIsUntouched())?' <b>'+esc((S.heroName||'Your other Hero').split(' ')[0])+' stays saved</b>, with the whole story.':''}</p>
      ${(D.premades&&D.premades.length)?`<button class="wz-pick sel" data-p="premade"><div class="nm">📦 Ready-made <span class="wz-tier">easiest</span></div><div class="fl">Pick one of ${D.premades.length} finished Heroes and play right away.</div></button>`:''}
      <button class="wz-pick" data-p="quickest"><div class="nm">⚡ Half ready — pick a kind of Hero</div><div class="fl">Choose, for example, a hunter or a healer. Then tap what they are good at. About 10 minutes.</div></button>
      <button class="wz-pick" data-p="detailed"><div class="nm">📖 Answer questions</div><div class="fl">Questions about who your Hero is, and your answers make the Hero. The most personal way, and the longest.</div></button>
      <button class="wz-pick" data-p="simplest"><div class="nm">✍️ Blank page</div><div class="fl">Write everything yourself. Best if you already know the game.</div></button>
`;
    $b().querySelectorAll('[data-p]').forEach(btn=>btn.onclick=()=>{
      path=btn.dataset.p; stepIdx=0;
      if(path==='premade'){ draft._pm=null; }
      draft.themes=[blankT(),blankT(),blankT(),blankT()];
      render();
    });
  }
  function blankT(){ return {id:uid(),type:'Skill or Trade',title:'',power:[],weak:[],quest:'',improve:0,abandon:0,milestone:0,special:'',specials:[]}; }

  // ---------- Step: premade (ready-made Hero) ----------
  function renderPremade(){
    document.getElementById('wzTitle').textContent='Ready-made Hero';
    const list=D.premades||[];
    // ----- list view (grouped by tier) -----
    if(draft._pm==null){
      setFoot(true,false);
      const groups=[
        ['dalesfolk','Dalesfolk Heroes','Ordinary village people. The easiest to play.'],
        ['powerful','Uncanny & Powerful Beings','Spirits, a revenant, even a dragon. Very strong, and a bit harder to play.']
      ];
      let html=`<h2 class="wz-h">Pick a ready-made Hero</h2><p class="wz-sub">Finished Heroes, ready to play. Tap one to see who it is.</p>`;
      groups.forEach(([key,label,blurb])=>{
        const items=list.map((c,i)=>[c,i]).filter(([c])=>c.tier===key);
        if(!items.length) return;
        html+=`<div class="wz-fld" style="margin:14px 0 2px"><span>${esc(label)}</span></div><p class="wz-note" style="margin:0 0 8px">${esc(blurb)}</p>`;
        items.forEach(([c,i])=>{
          const crest=(typeof heroCrestSVG==='function')?heroCrestSVG({heroName:c.name,themes:c.themes},40):'';
          html+=`<button class="wz-pick wz-pm" data-i="${i}">${crest}<div class="wz-pm-tx"><div class="nm">${esc(c.name)} <span class="wz-tier ${esc(c.tier)}">${esc(label)}</span></div><div class="fl">${esc(c.tagline)}</div></div></button>`;
        });
      });
      $b().innerHTML=html;
      $b().querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{ draft._pm=+b.dataset.i; render(); });
      return;
    }
    // ----- preview view -----
    const c=list[draft._pm]; if(!c){ draft._pm=null; render(); return; }
    setFoot(true,true,'Create Hero ✓');
    let html=`<button class="wz-pick" id="wz_pmback" style="margin-bottom:12px;padding:9px 13px"><div class="nm" style="font-size:14px">← Choose a different Hero</div></button>`;
    html+=`<div class="wz-pv-hd">${(typeof heroCrestSVG==='function')?heroCrestSVG({heroName:c.name,themes:c.themes},56):''}<div><h2 class="wz-h">${esc(c.name)}</h2><p class="wz-sub">${esc(c.tagline)}</p></div></div>`;
    if(c.quote) html+=`<blockquote class="wz-quote">${esc(c.quote)}</blockquote>`;
    c.themes.forEach(t=>{
      html+=`<div class="wz-card">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--ink-soft)">${esc(t.type)}</div>
        <div style="font-family:var(--font-display,Georgia),serif;font-size:17px;font-weight:700;color:var(--teal);margin:2px 0 7px">${esc(t.title)}</div>
        <div class="chips">${t.power.map(p=>`<span class="chip pw">${esc(p)}</span>`).join('')}<span class="chip wk">${esc(t.weak)}</span></div>
        <div class="wz-note"><b>Goal:</b> ${esc(t.quest)}</div>
        <div class="wz-note" style="margin-top:5px"><b>Special rule, ${esc(t.special.name)}:</b> ${esc(t.special.desc)}</div>
        <div class="wz-note" style="margin-top:5px"><b>Can learn later:</b> ${t.advance.map(esc).join(' · ')}</div>
      </div>`;
    });
    html+=`<div class="wz-card"><div class="wz-fld" style="margin-bottom:4px"><span>Backpack</span></div><div class="chips">${(c.backpack||[]).map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div></div>`;
    if(c.examples&&c.examples.length){
      html+=`<div class="wz-card"><div class="wz-fld" style="margin-bottom:4px"><span>Example actions</span></div><ul class="qlist">${c.examples.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
    }
    html+=`<p class="wz-note">You don’t have to remember any of this. The app keeps it for you.</p>`;
    $b().innerHTML=html;
    document.getElementById('wz_pmback').onclick=()=>{ draft._pm=null; render(); };
  }
  function commitPremade(){
    const c=(D.premades||[])[draft._pm]; if(!c){ closeWizard(); return; }
    const hero=blank();
    hero.id=uid();
    hero.playerName=draft.playerName||'';
    hero.heroName=draft.heroName||c.name;
    hero.themes=c.themes.map(t=>({
      id:uid(), type:t.type, title:t.title,
      power:(t.power||[]).map(p=>({id:uid(),text:p,scratched:false})),
      weak:[{id:uid(),text:t.weak||''}],
      quest:t.quest||'', improve:0, abandon:0, milestone:0,
      special:'Background: '+(t.desc||'')+(t.advance&&t.advance.length?('\n\nAdvancement power tags (gain via Improve): '+t.advance.join(', ')):''),
      specials:t.special?[{name:t.special.name,desc:t.special.desc}]:[]
    }));
    while(hero.themes.length<4) hero.themes.push(emptyTheme());
    hero.backpack=(c.backpack||[]).map(x=>({id:uid(),text:x,type:'story',scratched:false}));
    if(!hero.backpack.length) hero.backpack=[{id:uid(),text:'',type:'story',scratched:false}];
    let notes=c.tagline||'';
    if(c.quote) notes+='\n\n“'+c.quote+'”';
    if(c.examples&&c.examples.length) notes+='\n\nExample actions:\n• '+c.examples.join('\n• ');
    hero.notes=notes;
    roster.push(hero); activeId=hero.id; S=hero;
    if(typeof save==='function') save();
    if(typeof renderAll==='function') renderAll();
    if(typeof showTab==='function') showTab('journal');
    closeWizard();
    if(typeof toast==='function') toast('Hero created — '+(hero.heroName||'unnamed'));
  }
  // ---------- Step: name ----------
  function renderName(){
    document.getElementById('wzTitle').textContent='New Hero';
    setFoot(true,true);
    $b().innerHTML=`<h2 class="wz-h">Name your Hero</h2>
      <div class="wz-card">
        <label class="wz-fld"><span>Hero Name</span><input id="wz_hn" placeholder="e.g. Gerrin"></label>
        <label class="wz-fld"><span>Your own name (you can leave this empty)</span><input id="wz_pn"></label>
      </div>
      <p class="wz-sub">${path==='quickest'?'Next: choose a kind of Hero.':path==='detailed'?'Next: questions about your Hero.':'Next: a blank page. Fill it in on the Hero tab.'}</p>`;
    const hn=document.getElementById('wz_hn'), pn=document.getElementById('wz_pn');
    hn.value=draft.heroName; pn.value=draft.playerName;
    hn.oninput=()=>draft.heroName=hn.value; pn.oninput=()=>draft.playerName=pn.value;
  }

  // ---------- Step: trope ----------
  function renderTrope(){
    document.getElementById('wzTitle').textContent='What kind of Hero?';
    setFoot(true,true,'None of these');
    const tropes=D.tropes||[];
    let html=`<h2 class="wz-h">What kind of Hero?</h2><p class="wz-sub">Tap the one you like best. Next you choose what they are good at. (The rulebook calls these Tropes.)</p>`;
    let tsrc=null; const multi=tropes.some(t=>t.src);
    tropes.forEach((tr,i)=>{
      const src=tr.src||'Core Book'; if(multi&&src!==tsrc){ tsrc=src; html+=`<div class="wz-fld" style="margin:14px 0 6px"><span>${esc(src)}</span></div>`; }
      const ic=t=>(typeof icoSVG==='function' && typeof THEME_ICON!=='undefined')?icoSVG(THEME_ICON[t]||'feather'):'';
      const ts=tr.themes.map(x=>'<span class="wz-tt">'+ic(x.type)+esc(x.type)+'</span>').join('<span class="wz-dot">·</span>');
      html+=`<button class="wz-pick ${draft._trope===i?'sel':''}" data-i="${i}"><div class="nm">${esc(tr.name||'Hero '+(i+1))}</div><div class="meta">${ts} <span class="wz-plus">&nbsp;+ one more that you choose</span></div>${tr.desc?`<div class="fl">${esc(tr.desc)}</div>`:''}</button>`;
    });
    $b().innerHTML=html;
    $b().querySelectorAll('[data-i]').forEach(btn=>btn.onclick=()=>{
      const tr=tropes[+btn.dataset.i]; draft._trope=+btn.dataset.i; applyTrope(tr); nextStep();
    });
  }
  function applyTrope(tr){
    // themes 0..2 from trope.themes, theme 3 = first 'fourth' option (player can change type later)
    draft.themes=[];
    tr.themes.forEach(t=>draft.themes.push(themeFromKit(t.type,t.tag)));
    const f=tr.fourth[0]||{type:'Circumstance',tag:''};
    const fth=themeFromKit(f.type,f.tag); fth._fourthOpts=tr.fourth; draft.themes.push(fth);
    // suggested backpack
    draft._storeSug=tr.backpack||[];
  }
  function themeFromKit(type,kitName){
    const t=blankT(); t.type=type; t.title=kitName||'';
    const kit=findKit(type,kitName); t._kit=kit?kit.name:null; if(kit&&kit.title) t.title=kit.title; t._from=type;   // named by the kind of Hero: no remark about it
    return t;
  }
  // our own ideas for the themes a kind of Hero names but this app has no kit for (the player's own books come first)
  const own=(type,name,title,power,weak,quest)=>({type,name,title,power,weak,quest,src:'Our own ideas'});
  const OWN=[
    own('Magic','Witchcraft','Village witch',['brew a strong potion','read the signs','a black cat that listens','herbs for everything','a sharp evil eye','whisper to the wind'],['people fear me','needs the right herbs','iron breaks my spells'],'I will learn what the old witch never told me.'),
    own('Prodigious Ability','Excellent Cook','Excellent cook',['make a feast from scraps','smell what is in it','a dish that opens hearts','fast with a knife','knows every spice','feed a whole village'],['can’t stand bad food','always tasting','too proud of my recipes'],'One day the king himself will ask for my soup.'),
    own('Relic','Gauntlet','The old gauntlet',['a grip like iron','catches a blade','glows when danger is near','breaks any lock','cannot be taken off by force','fits only my hand'],['it has its own will','others want it','cold in my bones'],'I will find out who wore it before me.'),
    own('Magic','Shapeshifting','Shapeshifter',['eyes of an owl','run as a wolf','small as a mouse','wear another face','the nose of a hound','leap like a cat'],['clothes don’t change with me','animal instincts','tired after changing'],'I must never forget who I really am.'),
    own('Prodigious Ability','Enthralling Entertainer','Enthralling entertainer',['a voice that stops the room','make them laugh','a song for every moment','tell a gripping tale','quick with a joke','the crowd is on my side'],['can’t resist an audience','hates to be ignored','talks too much'],'They will sing my songs long after I am gone.'),
    own('Past','Traveled','Well traveled',['knows the road ahead','a few words of every language','a friend in every town','sleeps anywhere','reads the weather','good at bargaining'],['never stays long','nowhere to call home','owes money in some towns'],'There is one place I still have to see.'),
    own('Influence',"Deity]'s Favored Cleric",'A god’s favored cleric',['people trust my robe','a calming prayer','shelter in every temple','speak for my god','stare down evil','the faithful will help'],['must keep my vows','can’t tell a lie','other faiths dislike me'],'My god has a task for me, and I will find out what it is.'),
    own('Prodigious Ability','Professional Burglar','Professional burglar',['silent on any floor','open any lock','climb a bare wall','spot the hidden trap','gone before they notice','a place to hide anything'],['greedy','the law knows my face','trusts nobody'],'One last big job, and then I stop.'),
    own('Past','Forged in War','Old soldier',['stays calm in a fight','hold the line','read a battlefield','sleep with one eye open','gives clear orders','strong with sword and shield'],['bad dreams','an old wound','hard to trust strangers'],'I will not let another village burn.'),
    own('Magic','Sorcery','Sorcerer',['throw a bolt of light','a shield of air','move things from afar','feel magic nearby','a spark for every fire','speak the old words'],['magic draws attention','needs both hands','wild when angry'],'There is a greater spell, and I will find it.'),
    own('Possessions','Panoply','Fine arms and armor',['a well-made sword','a sturdy shield','armor that fits','a warm riding cloak','a helmet with my colors','everything well oiled'],['heavy','noisy when I move','looks expensive'],'I will earn the right to carry these.'),
    own('Magic','Runic Invocation','Rune carver',['a rune of fire','a rune that protects','carve quickly','read old runes','a rune that opens','a rune that holds fast'],['needs time to carve','a wrong line is dangerous','needs something to carve on'],'The first rune is still out there.'),
    own('Magic','Curse','Curse maker',['bad luck for you','make their hands shake','a word that sticks','break another’s curse','a doll and a pin','everybody fears my look'],['curses come back','needs something of theirs','no one wants me near'],'I will lift the curse that lies on my own blood.'),
    own('Prodigious Ability','Seasoned Trader','Seasoned trader',['knows what it is worth','talk the price down','spot a fake','always has something to swap','remembers every deal','smell a lie'],['can’t pass up a bargain','hates giving things away','rivals everywhere'],'I will own a shop on the great market square.'),
    own('Monstrosity','Spirit','A spirit of this place',['pass through walls','seen only when I want','older than the trees','a voice in every ear','the cold follows me','never sleeps'],['bound to one place','salt keeps me out','fades in bright sun'],'This place is mine to protect.'),
    own('Magic','Landshaping','Shaper of the land',['make roots grow','raise a wall of earth','part the stream','open a path in the woods','feel every footstep','call up the mist'],['weak on stone streets','it takes time','the land feels my anger'],'The land is hurt, and I will heal it.')];
  function ownKit(type,name){ return OWN.find(k=>k.type===type&&k.name.toLowerCase()===String(name||'').toLowerCase())||null; }
  function findKit(type,name){
    const list=(D.themekits||{})[type]||[];
    if(name){ const m=list.find(k=>k.name.toLowerCase()===String(name).toLowerCase()); if(m) return m; }
    return ownKit(type,name);
  }

  // ---------- Step: kit (quickest, per theme) ----------
  function renderKit(idx){
    ti=idx; const th=draft.themes[idx]||(draft.themes[idx]=blankT());
    document.getElementById('wzTitle').textContent=`Part ${idx+1} of 4`;
    setFoot(true,true);
    const typeList=allTypes();
    let html=`<h2 class="wz-h">Part ${idx+1} of 4: ${esc(th.title||th._kit||th.type)}</h2><p class="wz-sub">Your Hero has four parts (the rulebook calls them themes). Tap what fits, then <b>Next</b>.</p>`;
    if(th._fourthOpts&&th._fourthOpts.length>1) html+=`<div class="wz-card"><div class="wz-fld"><span>You may choose this part</span><div class="chips">`+th._fourthOpts.map((o,i)=>`<button class="chip ${(findKit(o.type,o.tag)||{name:o.tag}).name===th._kit&&o.type===th.type?'sel':''}" data-f4="${i}">${esc((ownKit(o.type,o.tag)||{}).title||o.tag)} <small>(${esc(o.type)})</small></button>`).join('')+`</div></div></div>`;
    html+=`<div id="wz_kitbox"></div><details class="wz-card wz-more"${th._more?' open':''}><summary>I’d rather choose another kind for this part</summary><label class="wz-fld"><span>Kind of theme</span><select id="wz_type">${typeOptions(th.type)}</select></label>`;
    if(th._from!==th.type) html+=mightWarn(th.type);
    // kit selector for this type
    const kits=((D.themekits||{})[th.type]||[]).concat(OWN.filter(k=>k.type===th.type&&k.name===th._kit&&!((D.themekits||{})[th.type]||[]).some(x=>x.name===k.name)));
    if(kits.length){
      html+=`<label class="wz-fld"><span>Ready-made ideas</span><select id="wz_kit"><option value="">— choose a kit —</option>${kitOptions(kits,th._kit)}</select></label>`;
    }
    html+=`</details>`;
    $b().innerHTML=html;
    const tsel=document.getElementById('wz_type');
    const dropQuest=()=>{ const o=findKit(th.type,th._kit); if(o&&th.quest===o.quest) th.quest=''; };   // a Quest that came with the old kit goes with it
    const det=$b().querySelector('.wz-more'); if(det) det.ontoggle=()=>{ th._more=det.open; };
    $b().querySelectorAll('[data-f4]').forEach(b=>b.onclick=()=>{ const o=th._fourthOpts[+b.dataset.f4], n=themeFromKit(o.type,o.tag); n._fourthOpts=th._fourthOpts; draft.themes[idx]=n; renderKit(idx); });
    tsel.onchange=()=>{ dropQuest(); if(draft.themes[idx]._from) th.title=''; th.type=tsel.value; th._kit=null; th.power=[];th.weak=[]; renderKit(idx); };
    const ksel=document.getElementById('wz_kit');
    if(ksel) ksel.onchange=()=>{ dropQuest(); th._kit=ksel.value||null; th.power=[];th.weak=[]; { const k=findKit(th.type,th._kit); th.title=(k&&k.pick)?'':(th._kit||th.title); } drawKitBox(th); };
    drawKitBox(th);
  }
  function drawKitBox(th){
    const box=document.getElementById('wz_kitbox'); if(!box) return;
    const kit=findKit(th.type,th._kit);
    let html='';
    html+=`<div class="wz-card"><label class="wz-fld"><span>Its name (it is also a power tag)</span><input id="wz_title" placeholder="e.g. Skilled with a Bow"></label>`;
    if(kit){
      html+=`<div class="wz-note">Tap <b>${kit.pick||2} yellow</b> ones: ${th.type==='Companion'?'what this friend can do':'what your Hero is good at'}. Tap <b>1 orange</b> one: what causes trouble. The ones with ✓ are chosen.</div>`;
      if(kit.note) html+=`<div class="wz-note">${esc(kit.note)}</div>`;
      html+=`<div class="wz-fld"><span>Good at · choose ${kit.pick||2} (${th.power.length} chosen)</span><div class="chips" id="wz_pw">`+
        kit.power.map(p=>`<button class="chip pw ${th.power.includes(p)?'sel':''}" data-p="${esc(p)}">${esc(p)}</button>`).join('')+`</div></div>`;
      html+=`<div class="wz-fld"><span>Weakness · choose 1 (${th.weak.length} chosen)</span><div class="chips" id="wz_wk">`+
        kit.weak.map(p=>`<button class="chip wk ${th.weak.includes(p)?'sel':''}" data-w="${esc(p)}">${esc(p)}</button>`).join('')+`</div></div>`;
      if(kit.special) html+=`<div class="wz-note">Kit Special Improvement — <b>${esc(kit.special.name)}</b>: ${esc(kit.special.desc)} <i>(take it later, when your Improve track fills)</i></div>`;
    } else {
      html+=`<div class="wz-note">Open <b>I’d rather choose another kind</b> below and pick one of the ready-made ideas, or write it later on the Hero tab.</div>`;
    }
    html+=`<label class="wz-fld"><span>Its goal, or a line your Hero lives by (Quest)</span><input id="wz_quest" placeholder="What your Hero wants"></label></div>`;
    box.innerHTML=html;
    const ttl=document.getElementById('wz_title'); ttl.value=th.title||''; ttl.oninput=()=>th.title=ttl.value;
    const q=document.getElementById('wz_quest'); q.value=th.quest|| (kit?kit.quest:'') ||''; if(!th.quest&&kit)th.quest=kit.quest||''; q.oninput=()=>th.quest=q.value;
    box.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{
      const p=b.dataset.p, i=th.power.indexOf(p);
      if(i>=0) th.power.splice(i,1); else { if(th.power.length>=(kit.pick||2)) th.power.shift(); th.power.push(p); }
      drawKitBox(th);
    });
    box.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{
      const w=b.dataset.w; th.weak = th.weak.includes(w)?[]:[w]; drawKitBox(th);
    });
  }

  // ---------- Step: detailed (per theme, themebook) ----------
  function renderDetail(idx){
    ti=idx; const th=draft.themes[idx]||(draft.themes[idx]=blankT());
    if(!th.power.length) th.power=[{id:uid(),text:'',scratched:false},{id:uid(),text:'',scratched:false}];
    if(!th.weak.length) th.weak=[{id:uid(),text:''}];
    document.getElementById('wzTitle').textContent=`Part ${idx+1} of 4`;
    setFoot(true,true);
    const tb=(D.themebooks||{})[th.type]||{};
    let html=`<h2 class="wz-h">Theme ${idx+1} of 4: ${esc(th.type)}</h2>`;
    html+=`<div class="wz-card"><div class="wz-fld" style="margin-bottom:2px"><span>What is this part of your Hero about?</span></div>`;
    html+=`<p class="wz-note" style="margin:0 0 6px">Tap one. Each has its own questions, further down.</p>`;
    html+=themebookChipsHTML(th.type);
    html+=mightWarn(th.type);
    if(tb.concept) html+=`<p class="wz-sub" style="margin:8px 0 0"><b>${esc(th.type)}:</b> ${esc(tb.concept)}</p>`;
    html+=`</div>`;
    // theme kits for this type — ready-made tags (optional)
    const kits=(D.themekits||{})[th.type]||[];
    if(kits.length){
      const kit=kits.find(k=>k.name===th._kit);
      html+=`<div class="wz-card"><div class="wz-fld" style="margin-bottom:2px"><span>Theme kit — ready-made tags (${kits.length} for ${esc(th.type)})</span></div>`;
      html+=`<p class="wz-note" style="margin:0 0 6px">Optional: pick a kit to drop in ready-made tags, then tweak using the questions below — or skip and write your own.</p>`;
      html+=`<select id="wz_dkit"><option value="">— choose a kit —</option>`+
        kitOptions(kits,th._kit)+`</select>`;
      if(kit){
        html+=`<div class="wz-fld" style="margin-top:8px"><span>Power tags · tap to add/remove</span><div class="chips">`+
          kit.power.map(p=>`<button class="chip pw ${th.power.some(x=>(x.text||'').trim().toLowerCase()===p.toLowerCase())?'sel':''}" data-kp="${esc(p)}">${esc(p)}</button>`).join('')+`</div></div>`;
        html+=`<div class="wz-fld"><span>Weakness tags · tap to add/remove</span><div class="chips">`+
          kit.weak.map(p=>`<button class="chip wk ${th.weak.some(x=>(x.text||'').trim().toLowerCase()===p.toLowerCase())?'sel':''}" data-kw="${esc(p)}">${esc(p)}</button>`).join('')+`</div></div>`;
        if(kit.note) html+=`<p class="wz-note" style="margin:2px 0 0">${esc(kit.note)}</p>`;
        if(kit.quest) html+=`<p class="wz-note" style="margin:2px 0 0">Suggested Quest: “${esc(kit.quest)}” — fills the Quest box below if it's empty.</p>`;
        if(kit.special) html+=`<p class="wz-note" style="margin:4px 0 0">Kit Special Improvement — <b>${esc(kit.special.name)}</b>: ${esc(kit.special.desc)} <i>(take it later, when your Improve track fills)</i></p>`;
      }
      html+=`</div>`;
    }
    // power tag questions
    if(tb.powerQ&&tb.powerQ.length){
      html+=`<div class="wz-card"><div class="wz-fld"><span>Power tag questions — answer to make tags</span><ul class="qlist">`+
        tb.powerQ.map((q,i)=>`<li><b>${String.fromCharCode(65+i)}.</b> ${esc(q)}</li>`).join('')+`</ul></div>`;
      html+=`<label class="wz-fld"><span>Its name (it is also a power tag)</span><input id="wz_title" placeholder="answer the first question"></label>`;
      th.power.forEach((p,i)=>{ html+=`<label class="wz-fld"><span>Power tag ${i+1}</span><input class="wz_pw" data-i="${i}" placeholder="power tag"></label>`; });
      html+=`<button class="addbtn" id="wz_addpw">＋ another power tag</button></div>`;
    }
    if(tb.weakQ&&tb.weakQ.length){
      html+=`<div class="wz-card"><div class="wz-fld"><span>Weakness tag questions</span><ul class="qlist">`+
        tb.weakQ.map((q,i)=>`<li><b>${String.fromCharCode(65+i)}.</b> ${esc(q)}</li>`).join('')+`</ul></div>`;
      th.weak.forEach((p,i)=>{ html+=`<label class="wz-fld"><span>Weakness tag ${i+1}</span><input class="wz_wk" data-i="${i}" placeholder="weakness tag"></label>`; });
      html+=`</div>`;
    }
    if(tb.questIdeas&&tb.questIdeas.length){
      html+=`<div class="wz-card"><div class="wz-fld"><span>Quest ideas</span><ul class="qlist">`+
        tb.questIdeas.map(q=>`<li>${esc(q)}</li>`).join('')+`</ul></div>`;
    }
    html+=`<label class="wz-fld"><span>Quest</span><input id="wz_quest" placeholder="A goal, belief, or journey…"></label></div>`;
    $b().innerHTML=html;
    $b().querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>{ if(th.type===b.dataset.tb) return; th.type=b.dataset.tb; th._kit=null; renderDetail(idx); });
    const dk=document.getElementById('wz_dkit');
    if(dk) dk.onchange=()=>{ const prevKit=th._kit; th._kit=dk.value||null; const k=kits.find(x=>x.name===th._kit), o=kits.find(x=>x.name===prevKit); if(o&&th.quest===o.quest) th.quest='';
      if(k){ // set the title to the kit name if empty, or if it still holds the previous kit's name (auto-set, not user-typed)
        if(!(th.title||'').trim() || (prevKit && th.title===prevKit)) th.title=k.pick?'':k.name;
        if(!(th.quest||'').trim()) th.quest=k.quest||''; }
      renderDetail(idx); };
    $b().querySelectorAll('[data-kp]').forEach(b=>b.onclick=()=>{ toggleDetailTag(th,'power',b.dataset.kp); renderDetail(idx); });
    $b().querySelectorAll('[data-kw]').forEach(b=>b.onclick=()=>{ toggleDetailTag(th,'weak',b.dataset.kw); renderDetail(idx); });
    const ttl=document.getElementById('wz_title'); if(ttl){ ttl.value=th.title||''; ttl.oninput=()=>th.title=ttl.value; }
    const q=document.getElementById('wz_quest'); if(q){ q.value=th.quest||''; q.oninput=()=>th.quest=q.value; }
    $b().querySelectorAll('.wz_pw').forEach(inp=>{ inp.value=th.power[+inp.dataset.i].text||''; inp.oninput=()=>th.power[+inp.dataset.i].text=inp.value; });
    $b().querySelectorAll('.wz_wk').forEach(inp=>{ inp.value=th.weak[+inp.dataset.i].text||''; inp.oninput=()=>th.weak[+inp.dataset.i].text=inp.value; });
    const ap=document.getElementById('wz_addpw'); if(ap) ap.onclick=()=>{ th.power.push({id:uid(),text:'',scratched:false}); renderDetail(idx); };
  }

  // ---------- Step: general store ----------
  // One Hero with no Fellowship: the book suggests three starting backpack tags instead of one (p.139)
  function alone(){ if(draft._alone===undefined){ try{ draft._alone=localStorage.getItem('litm-solo')==='1'; }catch(e){ draft._alone=false; } } return !!draft._alone; }
  function renderStore(){
    document.getElementById('wzTitle').textContent='General Store';
    setFoot(true,true,alone()?'Finish ✓':'Next');
    const gs=D.generalStore||{};
    let html=`<h2 class="wz-h">Backpack</h2><p class="wz-sub">Your Hero starts with <b>${alone()?'three things':'one thing'}</b> in the backpack. Tap ${alone()?'three':'one'} below, or write your own.</p>`;
    html+=`<div class="wz-card"><label class="wz-fld"><span>In your backpack</span><input id="wz_bp" placeholder="e.g. hunting bow"></label>`
      +(alone()?[0,1].map(i=>`<label class="wz-fld"><span>${['Second','Third'][i]} thing</span><input data-bpm="${i}" placeholder="tap something below"></label>`).join(''):'')
      +`<label class="wz-fld" style="display:flex;gap:8px;align-items:center;flex-direction:row"><input type="checkbox" id="wz_alone" style="width:auto"${alone()?' checked':''}> I play alone (then you start with three things, not one)</label></div>`;
    const sug=(draft._storeSug||[]).map(s=>s.replace(/\s*\(choose\)/,' somebody').trim()).filter(Boolean); if(sug.length){
      html+=`<div class="wz-card"><div class="wz-fld"><span>These fit your Hero</span><div class="chips" id="wz_sug">`+
        sug.map(s=>`<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')+`</div></div></div>`;
    }
    Object.keys(gs).forEach(cat=>{
      html+=`<div class="wz-card"><div class="wz-fld"><span>${esc(cat)}</span><div class="chips wz-cat">`+
        gs[cat].map(s=>`<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')+`</div></div></div>`;
    });
    $b().innerHTML=html;
    const bp=document.getElementById('wz_bp'); bp.value=draft._backpack||''; bp.oninput=()=>draft._backpack=bp.value;
    const more=draft._bpMore||(draft._bpMore=['','']); $b().querySelectorAll('[data-bpm]').forEach(i=>{ i.value=more[+i.dataset.bpm]||''; i.oninput=()=>more[+i.dataset.bpm]=i.value; });
    document.getElementById('wz_alone').onchange=e=>{ draft._alone=e.target.checked; render(); };
    $b().querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ const v=b.dataset.s;   // alone: a tap fills the next empty tag, the last one after that
      if(alone() && (draft._backpack||'').trim()){ const n=!(more[0]||'').trim()?0:1; more[n]=v; $b().querySelector('[data-bpm="'+n+'"]').value=v; }
      else { draft._backpack=v; bp.value=v; } });
  }

  // ---------- Step: fellowship ----------
  function renderFellowship(){
    document.getElementById('wzTitle').textContent='Fellowship';
    setFoot(true,true,'Finish ✓');
    const fk=D.fellowshipKits||[];
    let html=`<h2 class="wz-h">The Fellowship</h2><p class="wz-sub">The shared theme binding your band of Heroes. Pick a starter kit or skip (you can build it later). Power tags here are single-use.</p>`;
    html+=`<button class="wz-pick ${draft._fellowKit==null?'sel':''}" data-k="none"><div class="nm">Skip for now</div><div class="fl">Leave the Fellowship blank — set it up later on the Hero tab.</div></button>`;
    fk.forEach((k,i)=>{
      html+=`<button class="wz-pick ${draft._fellowKit===i?'sel':''}" data-k="${i}"><div class="nm">${esc(k.name)}</div><div class="meta">${esc(k.power.slice(0,3).join(' · '))}…</div><div class="fl">${esc(k.quest||'')}</div></button>`;
    });
    // chosen-kit builder — pick which power/weakness tags you want
    if(draft._fellowKit!=null && fk[draft._fellowKit]){
      const k=fk[draft._fellowKit];
      if(!draft._fellowPower) draft._fellowPower=[];
      if(!draft._fellowWeak) draft._fellowWeak=[];
      html+=`<div class="wz-card"><div class="wz-fld" style="margin-bottom:2px"><span>Build the ${esc(k.name)} Fellowship</span></div>`;
      html+=`<p class="wz-note" style="margin:0 0 6px">Choose which tags you want — tap to add/remove. (Pick ~2–3 power and 1 weakness; edit later on the Hero tab.)</p>`;
      html+=`<label class="wz-fld"><span>Title</span><input id="wz_ftitle" placeholder="${esc(k.name)}"></label>`;
      html+=`<div class="wz-fld"><span>Power tags · tap to choose</span><div class="chips">`+
        k.power.map(p=>`<button class="chip pw ${draft._fellowPower.includes(p)?'sel':''}" data-fp="${esc(p)}">${esc(p)}</button>`).join('')+`</div></div>`;
      html+=`<div class="wz-fld"><span>Weakness tag · tap to choose</span><div class="chips">`+
        k.weak.map(p=>`<button class="chip wk ${draft._fellowWeak.includes(p)?'sel':''}" data-fw="${esc(p)}">${esc(p)}</button>`).join('')+`</div></div>`;
      html+=`<label class="wz-fld"><span>Quest</span><input id="wz_fquest" placeholder="${esc(k.quest||'')}"></label>`;
      html+=`</div>`;
    }
    // per-fellow relationship table
    if(!draft._rels) draft._rels=[];
    const rel=D.relationship||{};
    html+=`<div class="wz-card"><div class="wz-fld" style="margin-bottom:4px"><span>Fellowship relationships</span></div>
      <p class="wz-note" style="margin:0 0 8px">For each other Hero, a single-use relationship tag (renewed at camp). Add a row per fellow — or skip and add them later.</p>
      <div id="wz_relrows"></div>
      <button class="addbtn" id="wz_addrel">＋ Add fellow Hero</button>
      <div class="wz-fld" style="margin-top:10px"><span>Tag suggestions (tap to fill the last row)</span>`;
    for(const cat in rel){
      html+=`<div class="wz-note" style="margin:6px 0 2px;font-weight:700">${esc(cat)}</div><div class="seg2">`+
        rel[cat].map(r=>`<button data-r="${esc(r)}">${esc(r)}</button>`).join('')+`</div>`;
    }
    html+=`</div></div>`;
    $b().innerHTML=html;
    $b().querySelectorAll('[data-k]').forEach(btn=>btn.onclick=()=>{
      if(btn.dataset.k==='none'){ draft._fellowKit=null; }
      else { const i=+btn.dataset.k; if(draft._fellowKit!==i){ draft._fellowKit=i; const k=fk[i];
        draft._fellowTitle=k.name; draft._fellowQuest=k.quest||''; draft._fellowPower=[]; draft._fellowWeak=[]; } }
      renderFellowship();
    });
    const ft=document.getElementById('wz_ftitle'); if(ft){ ft.value=draft._fellowTitle||''; ft.oninput=()=>draft._fellowTitle=ft.value; }
    const fq=document.getElementById('wz_fquest'); if(fq){ fq.value=draft._fellowQuest||''; fq.oninput=()=>draft._fellowQuest=fq.value; }
    $b().querySelectorAll('[data-fp]').forEach(b=>b.onclick=()=>{ const a=draft._fellowPower, v=b.dataset.fp, i=a.indexOf(v); if(i>=0)a.splice(i,1); else a.push(v); renderFellowship(); });
    $b().querySelectorAll('[data-fw]').forEach(b=>b.onclick=()=>{ draft._fellowWeak = draft._fellowWeak.includes(b.dataset.fw)?[]:[b.dataset.fw]; renderFellowship(); });
    drawRelRows();
    document.getElementById('wz_addrel').onclick=()=>{ draft._rels.push({name:'',tag:''}); drawRelRows(); };
    $b().querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{
      if(!draft._rels.length) draft._rels.push({name:'',tag:''});
      draft._rels[draft._rels.length-1].tag=b.dataset.r; drawRelRows();
    });
  }
  function drawRelRows(){
    const w=document.getElementById('wz_relrows'); if(!w) return;
    w.innerHTML='';
    draft._rels.forEach((r,i)=>{
      const row=document.createElement('div'); row.style.cssText='display:flex;gap:6px;margin-bottom:6px';
      const nm=document.createElement('input'); nm.placeholder='Hero name'; nm.value=r.name; nm.style.cssText='flex:0 0 36%;padding:8px 9px;border:1px solid var(--border);border-radius:9px;background:var(--card-bg);color:var(--ink)';
      nm.oninput=()=>r.name=nm.value;
      const tg=document.createElement('input'); tg.placeholder='relationship tag'; tg.value=r.tag; tg.className='chip pw'; tg.style.cssText='flex:1;padding:8px 11px;border:none;border-radius:18px';
      tg.oninput=()=>r.tag=tg.value;
      const del=document.createElement('button'); del.textContent='✕'; del.style.cssText='width:34px;border:1px solid var(--border);border-radius:8px;background:var(--bg-deep);color:var(--ink-soft)';
      del.onclick=()=>{ draft._rels.splice(i,1); drawRelRows(); };
      row.append(nm,tg,del); w.appendChild(row);
    });
  }

  // ---------- helpers ----------
  function allTypes(){ return [].concat(...Object.values(TYPE_ORDER)); }
  function typeOptions(sel){
    let h='';
    for(const grp in TYPE_ORDER){ h+=`<optgroup label="${grp}">`+TYPE_ORDER[grp].map(t=>`<option ${t===sel?'selected':''}>${t}</option>`).join('')+`</optgroup>`; }
    return h;
  }
  // Detailed path: toggle a kit tag into a theme's power/weak list (fills an empty input first).
  function toggleDetailTag(th, field, text){
    const arr=th[field], key=text.trim().toLowerCase();
    const i=arr.findIndex(x=>(x.text||'').trim().toLowerCase()===key);
    if(i>=0){ arr.splice(i,1); }
    else {
      const empty=arr.find(x=>!(x.text||'').trim());
      if(empty){ empty.text=text; }
      else arr.push(field==='power'?{id:uid(),text:text,scratched:false}:{id:uid(),text:text});
    }
    if(field==='power' && !arr.length) arr.push({id:uid(),text:'',scratched:false});
    if(field==='weak'  && !arr.length) arr.push({id:uid(),text:''});
  }
  // Visible, tappable themebook picker (all 20 types grouped by Might) — used by the Detailed path.
  function themebookChipsHTML(sel){
    let h='';
    for(const grp in TYPE_ORDER){
      h+=`<div class="wz-note" style="margin:8px 0 3px;font-weight:700">${esc(grp)}</div><div class="chips">`+
        TYPE_ORDER[grp].map(t=>`<button class="chip ${t===sel?'sel':''}" data-tb="${esc(t)}">${esc(t)}</button>`).join('')+`</div>`;
    }
    return h;
  }
  function mightWarn(type){
    const m=mightOf[type];
    if(m==='adventure'||m==='greatness')
      return `<div class="wz-note">This is a stronger kind of theme than most new Heroes have. <b>That is fine: you can keep it.</b>${alone()?'':' If somebody runs the story for you, ask if it fits.'}</div>`;
    return '';
  }

  // ---------- commit ----------
  function commit(){
    if(path==='premade'){ commitPremade(); return; }
    // normalise tag shapes (quickest stores plain strings; sheet needs {text,scratched})
    const hero=blank();
    hero.id=uid();
    hero.playerName=draft.playerName||''; hero.heroName=draft.heroName||'';
    hero.themes=(draft.themes||[]).map(th=>normTheme(th));
    while(hero.themes.length<4) hero.themes.push(emptyTheme());
    // backpack
    hero.backpack=(alone()?[draft._backpack,...(draft._bpMore||[])]:[draft._backpack]).filter((x,i)=>i===0||(x||'').trim()).map(x=>({id:uid(),text:x||'',type:'story',scratched:false}));
    // fellowship — use the player's chosen tags (fall back to the kit's first few if none picked)
    if(draft._fellowKit!=null && (D.fellowshipKits||[])[draft._fellowKit]){
      const k=D.fellowshipKits[draft._fellowKit];
      const pw=(draft._fellowPower&&draft._fellowPower.length)?draft._fellowPower:k.power.slice(0,3);
      const wk=(draft._fellowWeak&&draft._fellowWeak.length)?draft._fellowWeak:[k.weak[0]||''];
      hero.fellowship={ type:'Companion', title:(draft._fellowTitle||k.name),
        power:pw.map(t=>({id:uid(),text:t,scratched:false})),
        weak:wk.map(t=>({id:uid(),text:t})), quest:(draft._fellowQuest||k.quest||''),
        improve:0,abandon:0,milestone:0,special:'',specials:[] };
    }
    const rels=(draft._rels||[]).filter(r=>(r.name||'').trim()||(r.tag||'').trim());
    if(rels.length) hero.relationships=rels.map(r=>({id:uid(),name:r.name||'',tag:r.tag||'',scratched:false}));
    // store quintessences etc. already blank
    // hand off to the app
    roster.push(hero); activeId=hero.id; S=hero;
    if(typeof save==='function') save();
    if(typeof renderAll==='function') renderAll();
    if(typeof showTab==='function') showTab(path==='simplest'?'hero':'journal');
    closeWizard();
    if(typeof toast==='function') toast('Hero created — '+(hero.heroName||'unnamed'));
  }
  function emptyTheme(){ return {id:uid(),type:'Skill or Trade',title:'',power:[{id:uid(),text:'',scratched:false},{id:uid(),text:'',scratched:false}],weak:[{id:uid(),text:''}],quest:'',improve:0,abandon:0,milestone:0,special:'',specials:[]}; }
  function normTheme(th){
    const out={id:th.id||uid(),type:th.type||'Skill or Trade',title:th.title||'',quest:th.quest||'',improve:0,abandon:0,milestone:0,special:'',specials:[]};
    const toTag=x=> (typeof x==='string')?{id:uid(),text:x,scratched:false}:{id:x.id||uid(),text:x.text||'',scratched:!!x.scratched};
    out.power=(th.power&&th.power.length?th.power:[]).map(toTag);
    out.weak =(th.weak&&th.weak.length?th.weak:[]).map(x=> (typeof x==='string')?{id:uid(),text:x}:{id:x.id||uid(),text:x.text||''});
    if(!out.power.length) out.power=[{id:uid(),text:'',scratched:false}];
    if(!out.weak.length) out.weak=[{id:uid(),text:''}];
    return out;
  }

  // ---------- hook the "New Hero" buttons ----------
  function rewire(){
    document.querySelectorAll('button').forEach(b=>{
      const t=(b.textContent||'').trim();
      if(/New Hero/i.test(t) && !b.classList.contains('wz-x')) b.onclick=startCreator;
    });
  }
  // initial + observe roster sheet (re-rendered dynamically)
  rewire();
  const ro=document.getElementById('rosterList');
  if(ro){ new MutationObserver(rewire).observe(ro,{childList:true}); }
})();
