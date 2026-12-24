#!/usr/bin/env python3
"""Idempotent build: base.html + litm-data.json + wizard.js -> character-tracker.html
Also mirrors to index.html. Run from the project root."""
import json, sys, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B=os.path.join(ROOT,'_build')
base=open(os.path.join(B,'base.html'),encoding='utf-8').read()
data=json.load(open(os.path.join(B,'litm-data.json'),encoding='utf-8'))
# Quintessences are sourced from the Core Book via NotebookLM (not the PDF parser),
# so they live in their own file and are merged here — parse_litm.py can't clobber them.
qpath=os.path.join(B,'quintessences.json')
if os.path.exists(qpath):
    data['quintessences']=json.load(open(qpath,encoding='utf-8'))['quintessences']
# Special-Improvement override: the PDF parser drops the 5th entry for five theme types;
# these authoritative 5-each lists (from NotebookLM) replace them so the picker is complete.
spath=os.path.join(B,'specials-override.json')
if os.path.exists(spath):
    for k,v in json.load(open(spath,encoding='utf-8'))['specials'].items():
        data.setdefault('specials',{})[k]=v
# General Store — expanded curated backpack suggestions (a suggestions aid, not a rules table);
# kept in its own file so parse_litm.py's smaller hardcoded list can't clobber it.
gspath=os.path.join(B,'general-store.json')
if os.path.exists(gspath):
    data['generalStore']=json.load(open(gspath,encoding='utf-8'))['generalStore']
# Per-Might example-action table (Reference tab) — Core Book via NotebookLM.
mpath=os.path.join(B,'might-table.json')
if os.path.exists(mpath):
    data['mightTable']=json.load(open(mpath,encoding='utf-8'))['mightTable']
# Action Grimoire worked examples (Reference tab) — Core Book via NotebookLM.
gpath=os.path.join(B,'grimoire.json')
if os.path.exists(gpath):
    data['grimoire']=json.load(open(gpath,encoding='utf-8'))['grimoire']
# Gerrin tutorial walkthrough (tutorial overlay) — Core Book via NotebookLM.
tpath=os.path.join(B,'tutorial.json')
if os.path.exists(tpath):
    data['tutorial']=json.load(open(tpath,encoding='utf-8'))['tutorial']
# Action Grimoire supplement catalog (browser overlay) — separate book via NotebookLM.
agpath=os.path.join(B,'action-grimoire.json')
if os.path.exists(agpath):
    data['actionGrimoire']=json.load(open(agpath,encoding='utf-8'))['sections']
# The Oracle (solo/co-op play tables) — separate supplement.
orpath=os.path.join(B,'oracle.json')
if os.path.exists(orpath):
    odata=json.load(open(orpath,encoding='utf-8')); odata.pop('_source',None)
    data['oracle']=odata
# Character Pack — 20 ready-made Heroes (separate supplement).
ppath=os.path.join(B,'premades.json')
if os.path.exists(ppath):
    data['premades']=json.load(open(ppath,encoding='utf-8'))['premades']
# Supplements: extra theme kits (with their own Special Improvement), faction lore and ready-made Challenges.
# Beaver Kin (a new faction for Hearts of Ravensdale) — transcribed from the owner's copy.
# Kit fixes checked against a page photo (survive a re-run of parse_litm.py)
for _t,_k in [('Relic',{"name": "Heirloom Longsword", "power": ["mastercrafted weapon", "parry anything", "symbol of my lineage", "magic restored in pond water", "swordsmanship", "slayer of fiends", "vibrate near danger", "crackling with destructive force", "fulfill my destiny"], "weak": ["known far and wide", "betraying my heritage", "innocent blood", "dark legacy of my lineage"], "quest": "With this One True Sword, I will destroy the Lords of Maleficence."})]:
    _L=data['themekits'][_t]
    for _i,_x in enumerate(_L):
        if _x['name']==_k['name']: _L[_i]=dict(_x,**_k)
for _n,_f,_a,_b in [('Skirmisher','weak',['confuses “strong”','with “slow”'],'confuses “strong” with “slow”'),('Dockmaster','power',['“unfortunate”','bureaucracy'],'“unfortunate” bureaucracy'),('Archfiend of Bedlam','weak',['“no rules”','is still a rule'],'“no rules” is still a rule')]:
    for _L in data['themekits'].values():
        for _x in _L:
            if _x['name']==_n and _a[0] in _x[_f]: _i=_x[_f].index(_a[0]); _x[_f][_i:_i+2]=[_b]
for sup in ['core-challenges.json','core-narrator.json','ravensdale-challenges.json','ravensdale-kits.json','ravensdale-lore.json','beaver-kin.json']:
    sp=os.path.join(B,sup)
    if not os.path.exists(sp): continue
    sd=json.load(open(sp,encoding='utf-8'))
    for k in sd.get('themekits',[]):
        lst=data.setdefault('themekits',{}).setdefault(k['type'],[])
        if not any(x.get('name')==k['name'] for x in lst):
            lst.append({kk:k[kk] for kk in ('name','power','weak','quest','special','src','page','art') if kk in k})
    data.setdefault('factions',[]).extend(sd.get('factions',[]))
    for c in sd.get('challenges',[]): data.setdefault('challenges',[]).append(c)
    for jn in sd.get('journeys',[]): data.setdefault('journeys',[]).append(jn)
    if sd.get('lore'): data.setdefault('supLore',[]).append(sd['lore'])
    for q in sd.get('quintessences',[]):
        if not any(x.get('name')==q['name'] for x in data.get('quintessences',[])): data.setdefault('quintessences',[]).append(q)
    for x in sd.get('supSpecials',[]): data.setdefault('supSpecials',[]).append(x)
    for c in sd.get('companions',[]): data.setdefault('companions',[]).append(dict(c,src='Hearts of Ravensdale'))
    if sd.get('challengeNote'):
        src=(sd.get('challenges') or [{}])[0].get('src','')
        data.setdefault('challengeNotes',[]).append({'src':src,'text':sd['challengeNote']})
wiz=open(os.path.join(B,'wizard.js'),encoding='utf-8').read()
datajs='const LITM_DATA = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'
block='\n/* ===== Phase 2: creation data + wizard ===== */\n'+datajs+wiz+'\n'
marker='// Service worker'
assert marker in base
out=base.replace(marker, block+'\n'+marker, 1)
# ---- UI refresh: embedded display font + inline SVG icon sprite ----
import base64, re
fpath=os.path.join(B,'fonts','cinzel-sub.woff2')   # Cinzel (OFL, _build/fonts/OFL-Cinzel.txt), Latin subset, wght 600-700
if '__CINZEL_WOFF2_B64__' in out:
    out=out.replace('__CINZEL_WOFF2_B64__', base64.b64encode(open(fpath,'rb').read()).decode())
icfg=json.load(open(os.path.join(B,'icons.json'),encoding='utf-8'))
names=sorted(set(icfg['map'].values())|set(icfg['custom'].keys())|set(icfg.get('extra',[])))
syms=[]
for n in names:
    if n in icfg['custom']: inner=icfg['custom'][n]
    else:
        svg=open(os.path.join(B,'icons',n+'.svg'),encoding='utf-8').read()
        inner=re.sub(r'\s+',' ',svg[svg.index('>',svg.index('<svg'))+1:svg.rindex('</svg>')]).strip()
    syms.append('<symbol id="i-'+n+'" viewBox="0 0 24 24">'+inner+'</symbol>')
sprite=('<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">'
        '<!-- Lucide icons (ISC) --><defs>'+''.join(syms)+'</defs></svg>')
import re as _re
out=out.replace('__APP_VERSION__', 'v'+_re.search(r"CACHE_VERSION = 'litm-v(\d+)'", open(os.path.join(ROOT,'sw.js'),encoding='utf-8').read()).group(1), 1)
out=out.replace('<!--__ICON_SPRITE__-->', sprite, 1)
out=out.replace('/*__ICON_MAP__*/', 'const ICON_MAP = '+json.dumps(icfg['map'],ensure_ascii=False)+';', 1)
open(os.path.join(ROOT,'character-tracker.html'),'w',encoding='utf-8').write(out)
open(os.path.join(ROOT,'index.html'),'w',encoding='utf-8').write(out)
print('built character-tracker.html + index.html, bytes:', len(out))
