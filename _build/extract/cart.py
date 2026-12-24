import pymupdf,glob,re,json,sys,os,pickle,concurrent.futures as cf
import conv,prof,pack
from conv import page,learn
def num(pg):
    c=[int(s['text']) for b in pg.get_text('dict')['blocks'] for l in b.get('lines',[]) for s in l['spans'] if re.fullmatch(r'\s*\d{1,3}\s*',s['text']) and s['origin'][1]>735]
    return c[-1] if c else None
def _one(f):
    c=f.replace('in.pdf','c.pkl'); src=max(os.path.getmtime(x) for x in (f,'conv.py','xt.py'))
    if os.path.exists(c) and os.path.getmtime(c)>src: return pickle.load(open(c,'rb'))
    learn(f); d=pymupdf.open(f); r=([num(p) for p in d],[page(p,0) for p in d]); pickle.dump(r,open(c,'wb')); return r
def load():
    P={}
    fs=sorted(glob.glob('cart*/in.pdf'))
    with cf.ProcessPoolExecutor(3) as ex: R=list(ex.map(_one,fs))
    for ns,pgs in R:
        k=next((i for i,n in enumerate(ns) if n),None)
        for i,pg in enumerate(pgs):
            n=ns[i] if ns[i] else (ns[k]-k+i if k is not None else i+1)
            if n not in P: P[n]=pg
    A={n:dict(page=n,items=[{k:x[k] for k in('k','t')} for x in it],profiles=[[l['t'] for l in p] for p in pr],asides=[dict(title=a,text=b) for a,b in asd]) for n,(it,pr,asd) in P.items()}
    pack.A['cart']=A; lo,hi=min(A),max(A); SRC='The Peddler’s Cart'
    K=[k for k in pack.kits('cart',lo,hi,SRC) if len(k['weak'])>=2 and len(k['power'])>=5]
    for k in K: k['name']=re.sub(r'\s+',' ',k['name'])
    pack_tropes=pack.tropes_of('cart',lo,hi,SRC)
    C=[]
    for n,(it,pr,asd) in sorted(P.items()):
        for p in pr:
            if any(l['k']=='plabel' for l in p):
                # one tag per line in these cards
                sec=None
                for l in p:
                    if l['k']=='plabel': sec=l['t']
                    elif sec and sec.startswith('TAGS') and '‹' not in l['t'] and not l['t'].endswith(',') and l['font'].startswith('Labrada-Italic'): l['t']+=','
                c=prof.parse(p); c['page']=n; c['src']=SRC; c['area']='Cart Challenges'; c.pop('unk',None); C.append(c)
    J=[]
    for n in sorted(A):
        V=[];on=False;h=None;desc=[]
        for i in A[n]['items']:
            t=i['t']
            if i['k']=='vig': V.append(dict(name=t,desc='',cons=[])); on=True
            elif i['k'][0]=='h': 
                on=False
                if not V and i['k']=='h2': h=t
            elif V and on:
                if t.startswith('•'): V[-1]['cons'].append(t[1:].strip())
                elif not V[-1]['cons']: V[-1]['desc']=(V[-1]['desc']+' '+t).strip()
            elif not V and not t.startswith('•'): desc.append(t)
        if V:
            if h is None and J and J[-1]['page']==n-1: J[-1]['vignettes']+=V
            else: J.append(dict(name=h or 'Cart Vignettes',kind='Vignettes',src=SRC,page=n,area='Cart Journeys',desc=' '.join(desc),tags=[],general=[],vignettes=V))
    return A,K,pack_tropes,C,J
if __name__=='__main__':
    A,K,T,C,J=load(); print(sorted(A))
    for k in K: print('KIT',k['page'],k['type'],k['name'],len(k['power']),len(k['weak']),k['quest'][:40],k.get('special',{}).get('name'))
    for t in T: print('TROPE',t['page'],t['name'],[x['tag']+'/'+x['type'] for x in t['themes']+t['fourth']],t['backpack'])
    for c in C: print('CH',c['page'],c['name'],c['rating'],c['roles'],[(l['name'],l['max']) for l in c['limits']],c['tags'],c['statuses'],c['mighty'],[(t['name'],len(t['cons'])) for t in c['threats']])
    for j in J: print('JR',j['page'],j['name'],[(v['name'],len(v['cons'])) for v in j['vignettes']])
