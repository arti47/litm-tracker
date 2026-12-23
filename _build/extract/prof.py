import re
from conv import fixt,joinl
def spaced(sp):
    cb=[c for c in sp['cb'] if c[0].strip()]
    out='';
    gaps=[cb[i+1][1]-cb[i][2] for i in range(len(cb)-1)]
    for i,c in enumerate(cb):
        out+=c[0]
        if i<len(gaps) and gaps[i]>1.9: out+=' '
    return out
def parse(P):
    name=' '.join(l['t'] for l in P if l['k']=='prof'); r=name.count('✤'); 
    c=dict(name=re.sub(r'\s*✤\s*',' ',name).strip(),rating=r,roles='',desc='',notes=[],limits=[],tags=[],statuses=[],mighty=[],specials=[],secrets=[],threats=[])
    sec='desc'; prev=None; T=[];desc=[];th=None;last=None;raw={'secrets':[],'specials':[]}
    for l in P:
        t=l['t']; k=l['k']
        if k=='prof': continue
        if k=='prole': c['roles']=(c['roles']+' '+t).strip(); continue
        if k=='plabel':
            u=re.sub(r'[^A-Z]','',t.upper())
            sec='limits' if u=='LIMITS' else 'tags' if u.startswith('TAGS') else 'secrets' if 'SECRET' in u else 'specials' if 'SPECIAL' in u else 'threats' if 'THREAT' in u else 'mighty' if 'MIGHT' in u else '?'+u
            if sec[0]=='?': c.setdefault('unk',[]).append(t); 
            prev=None; continue
        gap=(l['y']-prev['y']) if prev else 99
        if sec=='desc':
            if desc and gap<l['size']*1.42 and gap>0: desc[-1]=joinl(desc[-1],t)
            else: desc.append(t)
        elif sec=='limits':
            if l['font'].startswith('CCTreasure') or l['col']=='e3d2c1':
                if re.fullmatch(r'[\d–-]+',t) and c['limits'] and c['limits'][-1]['max']=='': c['limits'][-1]['max']=t; prev=l; continue
                if not re.search(r'(\d|-|–)\s*$',t):
                    m=re.match(r"^(.*?[\d–-])\s+([^\d]+)$",t)
                    if m: tail=m.group(2); t=m.group(1)
                    else: tail=t; t=''
                else: tail=''
                if t and c['limits'] and c['limits'][-1]['max']=='' and re.match(r"[^0-9]+",t): c['limits'][-1]['name']+=' '+re.match(r"[^0-9–-]+",t).group(0).strip().lower(); c['limits'][-1]['max']=re.search(r'\d+|-|–',t).group(0); t=t[re.search(r'\d+|-|–',t).end():]
                for m in re.finditer(r"([^0-9]+?)\s*(\d+|-|–)(?=\s|$)",t): c['limits'].append({'name':m.group(1).strip(' ,').lower(),'max':m.group(2)}); last='L'
                if tail: c['limits'].append({'name':tail.strip().lower(),'max':''})
            else:
                if c['limits']:
                    q=c['limits'][-1]; q['then']=joinl(q['then'],t) if q.get('then') else t
        elif sec in('tags','mighty'):
            T.append(t) 
        elif sec in raw:
            bold=l['sp'][0]['font'].find('Bold')>=0
            if raw[sec] and not bold and gap<17: raw[sec][-1]=joinl(raw[sec][-1],t)
            else: raw[sec].append(t)
        elif sec=='threats':
            s0=l['sp'][0]
            if s0['font'].startswith('CCTreasure') and s0['size']<=7.6:
                th={'name':spaced(s0),'desc':fixt(''.join(s['t'] for s in l['sp'][1:])),'cons':[]}; 
                j=1
                while j<len(l['sp']) and l['sp'][j]['font'].startswith('CCTreasure') and l['sp'][j]['size']<=7.6: th['name']+=' '+spaced(l['sp'][j]); j+=1
                th['desc']=''.join(s['t'] for s in l['sp'][j:]).strip(); c['threats'].append(th)
            elif th is None: th={'name':'','desc':t,'cons':[]}; c['threats'].append(th)
            elif t.startswith('•'): th['cons'].append(t[1:].strip())
            elif th['cons']:
                th['cons'][-1]=joinl(th['cons'][-1],t)
            else: th['desc']=joinl(th['desc'],t) if th['desc'] else t
        prev=l
    c['desc']=fixt(desc[0]) if desc else ''; c['notes']=[fixt(x) for x in desc[1:]]
    txt=''
    for x in T: txt=(txt+(', ' if txt and txt.rstrip()[-1:] not in ',-' and False else ' ')+x).strip()
    parts=re.split(r'(?=‹[OAG]›)',txt)
    for x in re.split(r',\s*',parts[0]):
        x=fixt(x)
        if x: (c['statuses'] if re.search(r'-\d+(\b|$)',x) else c['tags']).append(x)
    for x in parts[1:]:
        g=x[1]; x=fixt(x[3:]); 
        if x: c['mighty'].append({'O':'Origin: ','A':'','G':'Greatness: '}[g]+x)
    for k in raw: c[k]=[fixt(x) for x in raw[k]]
    for q in c['limits']:
        q['name']=fixt(q['name'])
        if q['max'] in('-','–'): q['max']=0; q['immune']=True
        else: q['max']=int(q['max'] or -1)
        if q.get('then'): q['then']=fixt(q['then'])
    for t in c['threats']: t['name']=t['name'].strip().capitalize(); t['desc']=fixt(t['desc']); t['cons']=[fixt(x) for x in t['cons']]
    return c
if __name__=='__main__':
    import sys,pymupdf,json; from conv import page,learn
    f,off=sys.argv[1],int(sys.argv[2]); learn(f); d=pymupdf.open(f); R=[]
    for i,p in enumerate(d):
        for P in page(p,i+1+off)[1]:
            if any(l['k'] in('prole','plabel') for l in P): c=parse(P); c['page']=i+1+off; R.append(c)
            else: print('?? not profile p',i+1+off,P[0]['t'],len(P))
    json.dump(R,open(sys.argv[3],'w'),ensure_ascii=False,indent=1)
    for c in R: print(c['page'],c['name'],c['rating'],'|',c['roles'],'| lim',[(q['name'],q['max'],'then' in q) for q in c['limits']],'| t',c['tags'],c['statuses'],c['mighty'],'| sp',len(c['specials']),'sec',len(c['secrets']),'| th',[(t['name'],len(t['cons'])) for t in c['threats']],c.get('unk',''))
