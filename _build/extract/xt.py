import pymupdf,math,sys,re,json
IC=[((.31,.19,.11),(90,200),'✤'),((.23,.19,.35),(50,90),'•'),((.3,.5,.38),(40,99),'‹O›'),((.49,.24,.24),(50,90),'‹A›'),((.36,.36,.57),(80,140),'‹G›'),
    ((.58,.4,.21),(50,63),'‹W›'),]
import os
XO=bool(os.environ.get('LITM_XO'))   # 5e Crossover Tool: keep the Effect star and Consequence skull inline
if XO: IC=[((.87,.58,.16),(50,75),'✦')]+[(c,r,'☠' if k=='•' else k) for c,r,k in IC]
def near(a,b): return all(abs(x-y)<.035 for x,y in zip(a,b))
def lig(t): return t.replace('ﬁ','fi').replace('ﬂ','fl').replace('ﬀ','ff').replace('ﬃ','ffi').replace('ﬄ','ffl').replace('\xa0',' ').replace('\u2028',' ').replace('\xad','')
def page_lines(pg,rawicons=False):
    sp=[];seen=set()
    for b in pg.get_text('rawdict',flags=pymupdf.TEXT_PRESERVE_LIGATURES|pymupdf.TEXT_PRESERVE_WHITESPACE)['blocks']:
        for l in b.get('lines',[]):
            for s in l['spans']:
                t=lig(''.join(c['c'] for c in s['chars']))
                if not t.strip(): 
                    if sp and t: sp[-1]['t']+=' '
                    continue
                a=math.atan2(l['dir'][1],l['dir'][0]); o=s['chars'][0]['origin']
                k=(t.strip(),round(o[0]),round(o[1]))
                if k in seen: continue
                seen.add(k)
                if abs(a)>1 : continue
                if (o[1]>762 and s['size']<16 or o[1]>742 and s['size']<=8.6) or t.startswith('(Order'): continue
                ca,sa=math.cos(-a),math.sin(-a)
                e=s['chars'][-1]; ex=(e['bbox'][2],e['origin'][1])
                sp.append(dict(t=t,a=a,x=o[0]*ca-o[1]*sa,y=o[0]*sa+o[1]*ca,x1=ex[0]*ca-ex[1]*sa,size=round(s['size'],1),font=s['font'].split('+')[-1],col='%06x'%s['color'],ox=o[0],oy=o[1],
                    ch=[(c['origin'][0]*ca-c['origin'][1]*sa) for c in s['chars']],cb=[(c['c'],c['bbox'][0],c['bbox'][2]) for c in s['chars']]))
    # group to lines
    L=[]
    for s in sp:
        q=L[-1] if L else None
        if q and abs(q['a']-s['a'])<.01 and abs(q['y']-s['y'])<4.5 and s['x']>=q['x1']-3 and s['x']-q['x1']<26:
            q['sp'].append(s); q['x1']=max(q['x1'],s['x1'])
        else: L.append(dict(a=s['a'],x=s['x'],y=s['y'],x1=s['x1'],sp=[s],ox=s['ox'],oy=s['oy']))
    icons=[]
    for g in pg.get_drawings():
        f=g.get('fill')
        if not f: continue
        r=g['rect']
        if r.width>30 or r.height>30: continue
        n=len(g['items'])
        for col,(lo,hi),k in IC:
            if near(f,col) and lo<=n<=hi:
                c=((r.x0+r.x1)/2,(r.y0+r.y1)/2)
                if not any(i[0]==k and abs(i[1]-c[0])<9 and abs(i[2]-c[1])<9 for i in icons): icons.append((k,c[0],c[1]))
                break
    for k,cx,cy in icons:
        best=None
        for l in L:
            ca,sa=math.cos(-l['a']),math.sin(-l['a']); x=cx*ca-cy*sa; y=cx*sa+cy*ca
            dy=abs((l['y']-l['sp'][0]['size']*.33)-y); 
            if dy>9: continue
            dx=max(l['x']-x,x-l['x1'],0)
            if dx>40: continue
            sc=dy*2+dx
            if best is None or sc<best[0]: best=(sc,l,x)
        if best:
            l,x=best[1],best[2]; l.setdefault('ic',[]).append((x,k))
        elif rawicons: L.append(dict(a=0,x=cx,y=cy,x1=cx,sp=[dict(t=k,size=0,font='ICON',col='',ch=[cx])],ox=cx,oy=cy))
    for l in L:
        for x,k in sorted(l.get('ic',[]),reverse=True):
            done=False
            if k=='•':
                if x<l['x']+9: l['sp'][0].setdefault('ins',[]).append((0,k))
                continue
            for s in l['sp']:
                for i,cx in enumerate(s['ch']):
                    if cx>=x-1 and i<len(s['t']) :
                        # don't split a word unless gap
                        s.setdefault('ins',[]).append((i,k)); done=True; break
                if done: break
            if not done: l['sp'][-1]['t']=l['sp'][-1]['t'].rstrip()+' '+k
        for s in l['sp']:
            for i,k in sorted(s.get('ins',[]),reverse=True): s['t']=s['t'][:i]+' '+k+' '+s['t'][i:]
        l['t']=re.sub(r'\s+',' ',''.join(s['t'] for s in l['sp'])).strip()
        big=max(l['sp'],key=lambda s:len(s['t'])); l['font'],l['size'],l['col']=big['font'],big['size'],big['col']
    return L
if __name__=='__main__':
    d=pymupdf.open(sys.argv[1]); a,b=(list(map(int,sys.argv[2].split('-')))*2)[:2]
    for p in range(a,b+1):
        print('=====',p)
        for l in page_lines(d[p-1],True): print(f"{l['ox']:.0f},{l['oy']:.0f} s{l['size']} {l['font'][-14:]} {l['col']} | {l['t']}")
