import pymupdf,json,re,glob,sys,copy
from xt import page_lines; import conv,prof
F='up5/in.pdf'; conv.learn(F); d=pymupdf.open(F); R=[];pages=[]
def L(i):
    l=[x for x in page_lines(d[i],True) if not x['t'].startswith(('(Order','©'))]; return sorted(l,key=lambda x:(round(x['y']),x['x']))
intro=[x['t'] for i in(0,1) for x in L(i)]
for i in range(2,82,2):
    f,b=L(i),L(i+1)
    C=[]
    for g in d[i].get_drawings():
        q=g['rect']; fl=g.get('fill')
        if fl and 90<=len(g['items'])<=200 and q.width<14 and q.height<14 and abs(q.width-q.height)<1.5:
            c=(q.x0+q.x1)/2,(q.y0+q.y1)/2
            if not any(abs(c[0]-z[0])<4 and abs(c[1]-z[1])<4 for z in C): C.append(c)
    ys=[c[1] for c in C]; r=max([sum(abs(y-z)<2 for z in ys) for y in ys] or [0])
    t=[x for x in f if x['font'].startswith('CCTreasure') and x['size']==12]; name=' '.join(x['t'] for x in t)
    P=[dict(x,k='prof') for x in t]
    role=' '.join(prof.spaced(s) if False else s['t'] for x in f if 'Italic' in x['font'] and x['size']==8 for s in x['sp'])
    body=[x for x in f if x['font'].startswith('Labrada') and '✤' not in x['t']]; quote=[x for x in f if x not in body and x not in t and x['size']>6 and not('Italic' in x['font'] and x['size']==8) and '✤' not in x['t']]
    Q=[]
    for x in b:
        y=copy.deepcopy(x)
        if x['size']==6 and x['font'].startswith('CCTreasure'): y['k']='plabel'
        elif x['size']==10: continue
        else: y['k']='x'
        for s in y['sp']:
            if s['font'].startswith('CCTreasure') and s['size'] in(6,6.5) and y['k']=='x': s['size']=7
            elif s['font'].startswith('CCTreasure') and s['size']==7: s['size']=8
        if y['k']=='x' and y['font'].startswith('CCTreasure') and re.search(r'(\d|-|–)\s*$',y['t']) : pass
        Q.append(y)
    c=prof.parse(P+Q); c['name']=name.replace('✤','').strip(); c['rating']=r
    c['roles']=', '.join(q for q in ['Aggressor','Charge','Countdown','Influence','Mystery','Obstacle','Pursuer','Quarry','Sapper','Support','Watcher'] if q.lower() in re.sub(r'\s','',role).lower())
    c['card']=(i//2); c['desc']=' '.join(z['t'] for z in conv.flow([dict(x,k='p') for x in body])); c['quote']=' '.join(x['t'] for x in quote); R.append(c)
    pages.append(dict(page=i//2,items=[{'k':'h2','t':c['name']+' '+'✤'*r},{'k':'p','t':c['roles']},{'k':'p','t':c['desc']},{'k':'read','t':c['quote']}],profiles=[[x['t'] for x in b]],asides=[]))
json.dump(R,open('deck_prof.json','w'),ensure_ascii=False,indent=1)
json.dump(dict(book='The Twilight Deck',kinds='one page = one card',intro=intro,pages=pages),open('arc/deck_raw.json','w'),ensure_ascii=False)
A={}
root='_build/'
for f in ['core-challenges.json','ravensdale-challenges.json']:
    for c in json.load(open(root+f))['challenges']: A[c['name']]=c
for c in json.load(open('camp_prof.json')): A[c['name']]=c
n=lambda s:re.sub(r'^the','',re.sub(r'[^a-z]','',s.lower())).rstrip('s').replace('priestorpriestes','priestes')
N={n(k):v for k,v in A.items()}; nn=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
for c in R:
    a=N.get(n(c['name']))
    if not a: print('NEW',c['name'],c['rating'],c['roles'],[(l['name'],l['max']) for l in c['limits']]); continue
    la={nn(l['name']):l['max'] for l in a['limits']}; lc={nn(l['name']):l['max'] for l in c['limits']}
    o=[]
    if a['rating']!=c['rating']: o.append(f"rating app {a['rating']} deck {c['rating']}")
    if la!=lc: o.append(f"limits app {la} deck {lc}")
    ta=nn(json.dumps(a['threats'],ensure_ascii=False)); 
    miss=[x for t in c['threats'] for x in t['cons'] if nn(x) not in ta]
    if miss: o.append('cons differ: '+' || '.join(miss)[:260])
    print(c['name'],'OK' if not o else '; '.join(o))
