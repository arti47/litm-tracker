import json,glob,re,os,collections,zipfile
B={'core1':('Core Book Vol. I — The Hero',['6cb15a84']),
 'core2':('Core Book Vol. II — The Narrator',['79058751','5a999d78','fd14f7fe','3adcdb23','e0350a0a']),
 'ravensdale':('Hearts of Ravensdale — The Dales',['a78e508d','e182c514','29e2c28f','9459461e','c34c9c24','72433a62']),
 'beaver-kin':('Beaver Kin',['347cf072'])}
os.makedirs('arc/out',exist_ok=True); man=[]
B['twilight-deck']=('The Twilight Deck (page = card number)',[])
B['peddlers-cart']=('The Peddler’s Cart',[])
B['winter-pack']=('Winter Creature Pack',[])
B['halloween-pack']=('Halloween Creature Pack',[])
B['5e-crossover']=('5e Crossover Tool',[])
for key,(title,fs) in B.items():
    P={}
    if key=='peddlers-cart': P={x['page']:x for x in json.load(open('arc/cart_raw.json'))['pages']}
    if key=='winter-pack': P={x['page']:x for x in json.load(open('arc/winter_raw.json'))['pages']}
    if key=='halloween-pack': P={x['page']:x for x in json.load(open('arc/halloween_raw.json'))['pages']}
    if key=='5e-crossover': P={x['page']:x for x in json.load(open('arc/xover_raw.json'))['pages']}
    if key=='twilight-deck': P={x['page']:x for x in json.load(open('arc/deck_raw.json'))['pages']}
    for f in fs:
        o=json.load(open(f'arc/pages/{f}.json'))
        for x in o:
            x['items']=[i for i in x['items'] if not i['t'].startswith('(Order')]
            x['profiles']=[[l for l in p if not l.startswith('(Order')] for p in x['profiles']]
        off=collections.Counter(x['page']-x['pdf'] for x in o if x['page']).most_common(1)
        off=off[0][0] if off else 0
        odd=[(x['pdf'],x['page']) for x in o if x['page'] and x['page']-x['pdf']!=off]
        last=None; fst=next(((x['pdf'],x['page']) for x in o if x['page']),None)
        for x in o:
            n=x['page']
            if fst and x['pdf']<fst[0]: n=fst[1]-(fst[0]-x['pdf'])
            elif n is None or (last and not 0<n-last<20): n=(last+1) if last else x['pdf']+off
            if key=='core1' and last and not(0<n-last<5): n=last+1
            last=n
            if n not in P or f=='9459461e': P[n]=dict(page=n,items=x['items'],profiles=x['profiles'],asides=[{'title':a[0],'text':a[1]} for a in x['asides']])
        print(key,f,'offset',off,'odd',odd[:8])
    pages=[P[n] for n in sorted(P)]
    js=json.dumps(dict(book=title,kinds='h2-h5 headings, p text, read = read-aloud box, voice = in-world text, vig = vignette title, lab = small label; ▼ marks a weakness tag; [Origin]/[Adventure]/[Greatness] = Might icons; ✤ = Challenge rating',pages=pages),ensure_ascii=False,separators=(',',':'))
    assert not re.search(r'Order ?#|\b\d{8}\b',js),re.findall(r'.{20}(?:Order ?#|\b\d{8}\b).{10}',js)[:3]
    open(f'arc/out/{key}.json','w').write(js)
    T=[f'{title}\n(page-by-page record; ▼ = weakness tag, • = bullet / Consequence, ✤ = Challenge rating)\n']
    for x in pages:
        T.append(f'\n\n========== page {x["page"]} ==========')
        for i in x['items']:
            T.append(('\n'+'#'*int(i['k'][1])+' ' if i['k'][0]=='h' and i['k'][1:].isdigit() else '\n### ' if i['k']=='vig' else '> ' if i['k']=='read' else '')+i['t'])
        for p in x['profiles']: T.append('\n[CHALLENGE]\n'+'\n'.join(p))
        for a in x['asides']: T.append('\n[SIDEBAR] '+a['title']+'\n'+'\n'.join(a['text']))
    t='\n'.join(T); open(f'arc/out/{key}.txt','w').write(t)
    ns=sorted(P); gaps=[n for n in range(ns[0],ns[-1]+1) if n not in P]
    empty=[x['page'] for x in pages if len(x['items'])+len(x['profiles'])+len(x['asides'])==0]
    man.append(dict(key=key,title=title,first=ns[0],last=ns[-1],count=len(ns),words=len(t.split()),missing=gaps,pictureOnly=empty)); print(man[-1])
json.dump(man,open('arc/out/manifest.json','w'),ensure_ascii=False,indent=1)
z=zipfile.ZipFile('arc/litm-book-archive.zip','w',zipfile.ZIP_DEFLATED)
for f in sorted(glob.glob('arc/out/*')): z.write(f,os.path.basename(f))
for f in ['xt.py','conv.py','prof.py','arc.py','merge.py','deck.py','pack.py','mkpack.py','cart.py','winter.py','halloween.py','xover.py']: z.write(f,'scripts/'+f)
z.write('mist-books.json'); z.write('camp_prof.json','scripts/camp_prof.json'); z.write('deck_prof.json','scripts/deck_prof.json'); z.close(); print(os.path.getsize('arc/litm-book-archive.zip')//1024,'KB',[ (os.path.basename(f),os.path.getsize(f)//1024) for f in glob.glob('arc/out/*')])
