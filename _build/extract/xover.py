import os,re,json,sys
os.environ['LITM_XO']='1'
import pymupdf,conv,pack
SRC='5e Crossover Tool'
def clean(t):
    t=t.replace('🌿','[Origin] ').replace('R How to use','How to use'); t=re.sub(r'\s*✤\s*',' ',t); t=re.sub(r'(?<=\w) -(?=[56]\b|1[34])','-',t)
    t=t.replace(',,',',').replace('inluence','influence'); t=re.sub(r'\[(Origin|Adventure|Greatness)\](?=\w)',r'[\1] ',t); t=re.sub(r'-or-(?=\w)','-or- ',t); return re.sub(r'\s+',' ',t).strip()
def build():
    f='x5/in.pdf'; conv.learn(f); d=pymupdf.open(f); P={}
    for i in range(2,24):
        it,pr,asd=conv.page(d[i],i+1); I=[]
        for x in it:
            t=clean(x['t'])
            if not t or i+1==4 and x['k']=='lab': continue
            I.append(dict(k=x['k'],t=t))
        if i+1==4:
            for x in I:
                if x['t'].startswith('• Pi') and 'Its Might' in x['t'] : x['t']='• Pick a Class theme kit (pages 7-15). Its Might level is:'
                if x['t'].startswith('– Origin for'): x['t']='– Origin for levels 1-5 (just starting out) – Adventure for level 6-13 (capable and impressive) – Greatness for levels 14-20 (major players in your world)'
        P[i+1]=dict(page=i+1,items=I,profiles=[],asides=[dict(title=a,text=b) for a,b in asd])
    pack.A['xover']=P; K=[]
    for p in range(7,20):
        lab=None; I=P[p]['items']
        for n,x in enumerate(I):
            u=re.sub(r'[^A-Z]','',x['t'])
            if x['k']=='lab' and u in pack.TY: lab=pack.TY[u]
            if x['k']!='h3' or n+3>len(I)-0: continue
            spell='Spellcasting Theme' in x['t']; a,b,c=(I[n+1:n+4]+[{'t':'','k':''}]*3)[:3]
            if a['t'].count(',')<6 or not b['t']: continue
            pw=pack.tags(re.sub(r'\[(Origin|Adventure|Greatness)\] ([^,]+)',r'\2 ‹\1›',a['t']) if spell else a['t'])
            pw=[re.sub(r' ‹Origin›','',re.sub(r' ‹(Adventure|Greatness)›',r' (\1)',q)) for q in pw]
            k=dict(type='Magic' if spell else lab,name=x['t'],power=pw,weak=pack.tags(b['t'].lstrip('▼')),quest=c['t'],src=SRC,page=p)
            if spell: k['pick']=3; k['note']='A spell list has no title tag: pick three spells, at your class’s Might or lower. “(Adventure)” and “(Greatness)” mark harder spells; the rest are Origin.'
            K.append(k)
    return P,K
if __name__=='__main__':
    P,K=build()
    for k in K: print(k['page'],k['type'],k['name'],len(k['power']),len(k['weak']),k['quest'][:40],k['power'] if k.get('pick') or len(k['power'])!=9 else '')
    print(json.dumps(P[10]['items'][:5],ensure_ascii=False)[:700]); print([x['t'][:200] for x in P[4]['items'][:9]]); print([x['t'] for x in P[7]['items'] if 'Invis' in x['t']][:2]); print([x['t'] for x in P[5]['items'] if 'rote action' in x['t']])
    json.dump(dict(pages=[P[n] for n in sorted(P)],kits=K),open('arc/xover_raw.json','w'),ensure_ascii=False)
