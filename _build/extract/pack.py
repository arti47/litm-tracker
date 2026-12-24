import json,re,sys
A={k:{p['page']:p for p in json.load(open(f'arc/out/{k}.json'))['pages']} for k in('core1','core2','ravensdale')}
TYPES=['Circumstance','Devotion','Past','People','Personality','Skill or Trade','Trait','Duty','Influence','Knowledge','Prodigious Ability','Relic','Uncanny Being','Destiny','Dominion','Mastery','Monstrosity','Companion','Magic','Possessions']
TY={re.sub(r'\W','',t.upper()):t for t in TYPES}; TY['POSSESSION']='Possessions'
for _w in ('ALCHEMYHERBALISM','FEYPATRONAGE','LANDSHAPING','RUNICINVOCATION','SHAPESHIFTING','SORCERY','SPIRITBINDING','WITCHCRAFT'): TY[_w]='Magic'
TY['RENAMETOIMP']='Companion'   # the Cart prints the kit as (Rename to Imp, CBI 127)
def tags(t): return [x.strip(' .') for x in re.split(r'\s*,\s*',t) if x.strip(' .,')]
def seq(b,a,z): return [(p,i) for p in range(a,z+1) if p in A[b] for i in A[b][p]['items']]
def kits(b,a,z,src,magic=False):
    out=[];cur=None;lab=None
    for p,i in seq(b,a,z):
        t=i['t'];u=re.sub(r'[^A-Z]','',t) if t.upper()==t else ''
        if magic and u in('ORIGIN','ADVENTURE','GREATNESS','VARIABLE','ANYMIGHT'): lab=u.capitalize(); cur=None; continue
        if not magic and u in TY: lab=TY[u]; cur=None; continue
        if lab and i['k']=='h3': cur=dict(type='Magic' if magic else lab,name=t,power=[],weak=[],quest='',src=src,page=p); 
        elif i['k'] in('h2','h4','h5'): cur=None
        elif cur is not None:
            if t.startswith('▼') and not cur['weak']: cur['weak']=tags(t[1:])
            elif '▼' in t and not cur['power']: x,y=t.split('▼',1); cur['power']=tags(x); cur['weak']=tags(y)
            elif not cur['power']: cur['power']=tags(t)
            elif not cur['weak']: cur['power']+=tags(t)
            elif not cur['quest']: cur['quest']=t
            elif re.match(r'^[^:]{3,45}[:!]:? ',t) and not cur.get('special'): m=re.match(r'^([^:]{3,45}):\s*(.*)$',t); cur['special']=dict(name=m.group(1),desc=m.group(2)) if m else None
            elif cur.get('special'): cur['special']['desc']+=' '+t
            else: cur['quest']+=' '+t
        if cur is not None and cur not in out:
            if magic: cur['might']=lab
            out.append(cur)
    return out
def tropes(): return tropes_of('ravensdale',110,117,'Hearts of Ravensdale')
def tropes_of(b,a,z,src):
    out=[];cur=None;mode='d'
    for p,i in seq(b,a,z):
        t=i['t']
        if i['k']=='h4': cur=dict(name=t,desc='',themes=[],fourth=[],backpack=[],src=src,page=p); out.append(cur); mode='d'; continue
        if cur is None: continue
        if i['k'] in('h2','h3'): cur=None; continue
        if t=='THEME KITS': mode='t'; continue
        if re.match('choose one',t,re.I): mode='f'; continue
        if t.startswith('Backpack:'): cur['backpack']=[x for x in re.split(r',\s*(?:or\s+)?|\s+or\s+',t[9:].strip(' .')) if x]; mode='x'; continue
        if mode=='d': cur['desc']=(cur['desc']+' '+t).strip()
        elif mode in 'tf':
            for m in re.finditer(r'([^()]+?)\s*\(([^,()]+),\s*(?:page|CBI)?\s*[^)]*\)',t):
                ty=TY.get(re.sub(r'\W','',m.group(2).upper()));  cur['themes' if mode=='t' else 'fourth'].append(dict(tag=m.group(1).strip(),type=ty or '??'+m.group(2)))
    return [t for t in out if len(t['themes'])==3]
if __name__=='__main__':
    K=kits('ravensdale',118,125,'Hearts of Ravensdale'); M=kits('core1',206,229,'Core Book — Ways of Magic',True)
    for k in K+M:
        f=[] 
        if not 7<=len(k['power'])<=11: f.append(f"power {len(k['power'])}")
        if len(k['weak'])!=4: f.append(f"weak {len(k['weak'])} {k['weak']}")
        if not k['quest']: f.append('NOQUEST')
        if k['src'].startswith('Hearts') and not k.get('special'): f.append('NOSPECIAL')
        print(k['page'],k['type'],k.get('might',''),k['name'],f or 'ok')
    for t in tropes(): print(t['page'],t['name'],len(t['themes']),len(t['fourth']),t['backpack'],[x for x in t['themes']+t['fourth'] if '?' in x['type']])
    print(json.dumps(K[2],ensure_ascii=False))
