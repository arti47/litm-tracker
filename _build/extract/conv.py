import pymupdf,re,json,sys
from xt import page_lines
HEADC={'762b2c','dd9328','752b2b','ece1d0','8b4c47','4f311d','b05f45','a13e29','e9b978','a5462f','eee4d5','ebe7e3','d6cfc7','724b32','302522','6e5934','6e5a34'}
def cls(l):
    f,s,c=l['font'],l['size'],l['col']; t=l['t']
    if f=='ICON': return 'skip'
    if 'CaveatBrush' in f or ('Caveat-Bold' in f and s>=19): return 'ah'
    if 'Caveat' in f: return 'a'
    if s>40 and len(t)<=2: return 'drop'
    if 'Ecstasy' in f: return 'h2' if s>30 else 'p'
    if f.startswith('CCTreasureTrove-Regular') and s==17 and c=='4f311d': return 'prof'
    if s==6 and c=='866c5b': return 'plabel'
    if c=='724b32' and 'Italic' in f and s==10: return 'prole'
    if s==21.4: return 'p'
    if s>=20 and c in HEADC: return 'h2'
    if s>=16.5 and c in HEADC or (f.startswith('ManuskriptAntD-Ita') and s>=17): return 'h3'
    if s>=15 and c in HEADC or 'BlackItali' in f: return 'h4'
    if f.startswith('CCTreasureTrove-Regular') and c=='724b32' and s==11: return 'vig'
    if f.startswith('CCTreasureTrove') and c in('302522','ebe7e3') and s<=12: return 'read'
    if (s>=11 or s>=10 and c=='8b4c47') and c in HEADC and (f.startswith('Manuskript') or f.startswith('CCTreasure') or f.startswith('Canilari')) and not(c in('ebe7e3',)): return 'h5'
    if s<=9 and f.startswith('CCTreasureTrove'): return 'lab'
    return 'p'
def fixt(t):
    t=re.sub(r"(?<![\w!?”’…])!(?=[\s’']|$)",'I',t)
    t=re.sub(r'\s*‹W›\s*',' ▼',t); 
    t=re.sub(r'‹O›\s*(?=Origin)','',t); t=re.sub(r'‹A›\s*(?=Adventure)','',t); t=re.sub(r'‹G›\s*(?=Greatness)','',t)
    t=t.replace('‹O›','[Origin]').replace('‹A›','[Adventure]').replace('‹G›','[Greatness]')
    t=re.sub(r'\s+([,.;:)])',r'\1',t); t=re.sub(r'\(\s+','(',t); return re.sub(r'\s+',' ',t).strip()
VOC={}
def words(s): return re.findall(r"[a-z]+(?:-[a-z]+)*",s.lower())
def learn(path):
    for pg in pymupdf.open(path):
        for l in page_lines_cached(pg):
            w=words(l['t'].rstrip('-') if False else l['t'])
            if l['t'].endswith('-') and w: w=w[:-1]
            for x in w: VOC[x]=VOC.get(x,0)+1
def page_lines_cached(pg): return page_lines(pg)
def joinl(a,b):
    if a.endswith((' -',' –')): return a+' '+b
    if a.endswith('-'):
        x=re.search(r"([A-Za-z]+(?:-[A-Za-z]+)*)-$",a); y=re.match(r"[A-Za-z]+(?:-[A-Za-z]+)*",b)
        if x and y and b[:1].islower():
            p,q=x.group(1).lower(),y.group(0).lower(); h,j=VOC.get(p+'-'+q,0),VOC.get(p+q,0)
            if h>j: return a+b
            if j: return a[:-1]+b
            if VOC.get(p,0)>1 and VOC.get(q.split('-')[0],0)>1 and len(p)>2: return a+b
            return a[:-1]+b
        return a+b
    return a+' '+b
def order(L):
    F=[]
    for l in L:
        if F and -3<l['y']-F[-1][-1]['y']<45 and not(l['x']>max(z['x1'] for z in F[-1])or l['x1']<min(z['x'] for z in F[-1])): F[-1].append(l)
        else: F.append([l])
    R=[(min(z['x'] for z in f),min(z['y'] for z in f),max(z['x1'] for z in f),max(z['y'] for z in f),f) for f in F]
    def pre(a,b):
        ov=min(a[2],b[2])-max(a[0],b[0])
        if ov>8: return a[1]<b[1]
        return a[0]<b[0] and min(a[3],b[3])-max(a[1],b[1])>-2
    out=[]
    while R:
        i=next((i for i,b in enumerate(R) if not any(pre(a,b) for a in R if a is not b)),0)
        out+=R.pop(i)[4]
    return out
def flow(lines,sp=None):
    """lines -> items (kind,text)"""
    out=[];prev=None
    for l in lines:
        k=l['k']; t=l['t']
        if k=='p' and l['font'].startswith('CCDreamland'): k='voice'
        new=True
        if out and prev is not None:
            q=out[-1]; gap=l['y']-prev['y']; lead=max(l['size'],prev['size'])
            if q['k']==k:
                if k in('h2','h3','h4','h5','vig','ah'): new=not(0<=gap<lead*1.45 and abs(l['size']-prev['size'])<2)
                elif t.startswith(('•','? ')): new=True
                elif gap<-20 or gap>200: new=bool(re.search(r'[.!?:”)…]$',q['t']))
                elif gap<lead*(1.42 if k in('p','voice','read') else 1.22): new=False
                # bold run-in at paragraph start with same leading: keep
        if new: out.append(dict(k=k,t=t,b=l['font'].endswith('Bold')))
        else: out[-1]['t']=joinl(out[-1]['t'],t)
        prev=l
    for i in out: i['t']=fixt(i['t'])
    return [i for i in out if i['t']]
def page(pg,num):
    L=page_lines(pg)
    for l in L: l['k']=cls(l)
    drops=[l for l in L if l['k']=='drop']; L=[l for l in L if l['k'] not in('skip','drop')]
    main=[l for l in L if l['k'] not in('a','ah')]; side=[l for l in L if l['k'] in('a','ah')]
    body=[];profs=[]
    def pst(l):
        f,z=l['font'],l['size']
        return l['k'] in('prof','prole','plabel') or l['k']=='lab' and z in(7,8) or f.startswith('CCTreasureTrove') and z in(7,8,10.5) and l['col'] in('000000','e3d2c1') or f.startswith('Labrada') and z in(10,11) or f.startswith('ManuskriptAntD') and z in(10,11) and l['col']=='000000' or f.startswith('CCDreamland') and z in(10,11,10.5) and l['col']=='000000' or l['col']=='e3d2c1'
    tl=[l for l in main if l['k']=='prof']; T=[]
    for l in tl:
        if T and 0<l['y']-T[-1][-1]['y']<20 and abs(l['x']-T[-1][-1]['x'])<120: T[-1].append(l)
        else: T.append([l])
    T=[t for t in T if any(m['k']=='prole' and 0<m['y']-t[-1]['y']<30 for m in main)]
    T.sort(key=lambda t:t[0]['y']); used=set()
    for i,t in enumerate(T):
        y0=t[0]['y']-14; y1=T[i+1][0]['y']-14 if i+1<len(T) else 999
        labs=[m for m in main if m['k']=='plabel' and y0<m['y']<y1]
        below=[m['y'] for m in main if labs and m['y']>max(q['y'] for q in labs)+12 and m['y']<y1 and (m['k'] in('h2','h3','vig') or m['col']=='f7f5f4')]
        if below: y1=min(below)-6
        xmin=min([m['x'] for m in labs+t] or [0])-75; 
        P=[m for m in main if pst(m) and y0<=m['y']<y1 and m['x']>=min(xmin,t[0]['x']-10) and m not in t]
        P=[m for m in P if not (m['font'].startswith('Labrada') and m['size']==11 and labs and m['y']<min(q['y'] for q in labs))]
        for m in P+t: used.add(id(m))
        head=[m for m in P if not labs or m['y']<min(q['y'] for q in labs)-1 or m['font'].startswith('Manusk')]
        rest=[m for m in P if m not in head]
        head.sort(key=lambda m:m['y'])
        profs.append(t+head+order(rest))
    body=order([m for m in main if id(m) not in used])
    items=flow(body)
    for d in drops:
        for i in items:
            if i['k'] in('p','read','voice') and i['t'][:1].islower(): i['t']=d['t'].strip()+i['t']; break
        else:
            for i in items:
                if i['k'] in('p','read','voice') and re.match(r"[ ’']",i['t']): i['t']=d['t'].strip()+i['t']; break
    asides=[]
    for i in flow(side):
        if i['k']=='ah': asides.append([i['t'],[]])
        else:
            if not asides: asides.append(['',[]])
            asides[-1][1].append(i['t'])
    return items,profs,asides
if __name__=='__main__':
    learn(sys.argv[1]); d=pymupdf.open(sys.argv[1]); off=int(sys.argv[2]); a,b=map(int,sys.argv[3].split('-'))
    for p in range(a,b+1):
        it,pr,asd=page(d[p-1],p+off); print('=====',p+off)
        for i in it: print(i['k'],'|',i['t'][:int(sys.argv[4]) if len(sys.argv)>4 else 110])
        for x in pr: print('PROF',x[0]['t'],len(x))
        for h,x in asd: print('ASIDE',h,'::',' // '.join(x)[:260])
