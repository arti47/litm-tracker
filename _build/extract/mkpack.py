import json,re,datetime
import pack
from pack import A,seq,kits,tropes
HR='Hearts of Ravensdale'; V1='Core Book Vol. I'; V2='Core Book Vol. II'
# ---- kits
K=[k for k in kits('ravensdale',118,125,HR) if len(k['weak'])>=4]
M=[k for k in kits('core1',206,229,'Ways of Magic',True) if len(k['weak'])==4 and len(k['power'])>=7]
for k in K:
    if k['name']=='Murder of Crows': k['weak']=['stealing my things','“caw, caw, CAW, CAW!”','distracted by shiny things','enclosed places']
for k in M:
    if k['name']=='Champion of the Fair Folk': k['quest']='I shall fight as I have sworn.'
assert all(k['quest'] for k in K+M)
# Core Book kits the app was missing, and the per-valley People kits
_n=lambda x:re.sub(r'[^a-z0-9]','',x.lower()); _have={(t,_n(k['name'])) for t,l in json.load(open('_build/litm-data.json'))['themekits'].items() for k in l}
MISS=[k for k in kits('core1',92,131,'Core Book') if len(k['weak'])>=3 and len(k['power'])>=6 and (k['type'],_n(k['name'])) not in _have]
for k in MISS: k.pop('src'); k['quest']=re.sub(r'\s*(Origin|Adventure|Greatness|Variable Might) Themebook$','',k['quest'])
VAL=[k for k in kits('ravensdale',68,107,HR) if len(k['weak'])>=3 and len(k['power'])>=6]
assert len(MISS)==7 and len(VAL)==12,(len(MISS),len(VAL)); K=K+VAL+MISS
# ---- tropes
T=tropes()
for t in T:
    t['backpack']=[re.sub(r'\s+Tropes$','',b) for b in t['backpack']]
    if t['name']=='Destitute Curse Eater': t['fourth'].insert(1,dict(tag='Practiced Liar',type='Personality'))
    for x in t['themes']+t['fourth']:
        if x['tag']=='Enchanted Place': x['tag']='[Enchanted Place]'
        if x['type'].startswith('??'): x['tag']='Beast-Dreamer'; x['type']='Magic'
    assert len(t['themes'])==3 and len(t['fourth'])==3,t
# ---- challenges
C=json.load(open('camp_prof.json')); D={c['name']:c for c in json.load(open('deck_prof.json'))}
def title(s): 
    s=s.title(); s=re.sub(r"[’']S\b","’s",s); return re.sub(r'(?<!^)\b(Of|The)\b',lambda m:m.group(0).lower(),s)
ADV=[(315,332,'A Shadow in the Barley'),(333,346,'An Important Letter'),(347,361,'A Fox in the Dales'),(362,374,'The Green Maiden'),(375,387,'The Painted Beast'),(388,400,'The Barleytown Fair'),(401,413,'The Lost Hermitage')]
FT={'CONCERNED VILLAGERS':(['Alderman Beaks','Aleonora','Mackross'],['panicked-1']),'AZERIA':(['Twilight Kin','trickster','vulpine senses'],['in-shadow-2']),
 'GAJOWY':(['seasoned outlaw','vulpine senses'],['in-shadow-3 or disguised-3 or inscrutable-3']),'ASHENEPITAPH':(['embers everywhere'],['mystically-aware-2','warded-against-magic-2']),
 'THE GREEN MAIDEN':(['poised grandeur'],['amused-curiosity-2']),'THE PAINTED BEAST':(['dazzled by flame','sturdy tusks','trampling hooves'],['rampaging-3']),
 'GOAT RACE':(['Highlander fur','overcoat','hunting spear'],[]),'MONSTROUS PITCHER PLANT':(['nectar-slick','prodigious size','very tight space'],[]),
 'THE FALL OF THE LADY’S TEMPLE':(['raining debris','rubble-covered floor'],['collapsing-1'])}
out=[]
for c in C:
    if c['page']>=376: c['page']+=1
    elif c['page']==374: pass
    n=c['name']
    if n in FT: c['tags'],c['statuses']=FT[n]
    if n=='MONSTROUS PITCHER PLANT': c['rating']=2; c['roles']='Aggressor'
    if n=='THE DOLOROUS LADY': c['notes']=[' '.join(c['notes'])]
    if n=='WILLOW': c['desc'],c['notes']=c['notes'][0],[c['desc']]
    c['notes']=[re.sub(r'S W E A R','swear',x) for x in c['notes']]
    for t in c['threats']:
        t['cons']=[x.replace('-orshow','-or- show').replace('(restrained-4)or','(restrained-4) or') for x in t['cons']]
        if n=='GAJOWY' and t['name']=='Fight': t['cons'][-1]='Cause tongues of flame like foxtails to circle an opponent (they choose: restrained-2 or burned-2)'
        if n=='THE GREEN MAIDEN' and t['name']=='Urge':
            t['cons'][:1]=['Chastise the Hero for not offering enough (ashamed-3)','Show the Hero visions of what could be (inspired-3, worried-3, or afraid-3)']
    c['specials']=[re.sub(r'^([A-Z][A-Z ]{3,}?):? (?=[A-Z][a-z])',lambda m:m.group(1).capitalize()+': ',s) for s in c['specials']]
    c['name']='AshenEpitaph' if n=='ASHENEPITAPH' else 'SorrowBalm' if n=='SORROWBALM' else title(n); c['src']=HR
    c['area']='Wake of the Oldways: '+next(a[2] for a in ADV if a[0]<=c['page']<=a[1]); c.pop('unk',None); out.append(c)
h=D['HARVEST HAG']; h.update(name='Harvest Hag',src='The Twilight Deck',area='Challenge cards',page=11,tags=['keen sense of smell','volatile temperament']); h['specials']=[h['specials'][0].replace('GUARDED ','Guarded: ')]
for k in('card','quote'): h.pop(k,None)
# (the card's Harvest Hag is left out: the Halloween Creature Pack prints the full version)
# ---- journeys
def vigs(a,b):
    V=[]
    for p,i in seq('ravensdale',a,b):
        t=i['t']
        if i['k']=='vig': V.append(dict(name=title(t),desc='',cons=[])); on=True
        elif V and i['k'][0]=='h': on=False
        elif V and on:
            if t.startswith('•'): V[-1]['cons'].append(t[1:].strip())
            elif V[-1]['cons']: on=False
            else: V[-1]['desc']=(V[-1]['desc']+' '+t).strip()
    return V
J=[dict(name='Cooking the Sapsauce',kind='Undertaking',src=HR,page=317,area='Wake of the Oldways: A Shadow in the Barley',desc='The Heroes help Lance Tubroot and his 12 children brew sapsauce at the Tubroot orchard: collecting the sap, cooking it, and processing it with the right ingredients. Use some or all of the Vignettes; more can be taken from the Common Weal Journey (p. 254).',tags=[],general=['The sap’s intensely sweet vapors, and the special Oldways roots used in cooking fire, get to your head (dizzy-2, which can later develop into nauseated or headache of an equal tier).'],vignettes=vigs(318,318)),
 dict(name='Traversing the Lantern World',kind='Vignettes',src=HR,page=354,area='Wake of the Oldways: A Fox in the Dales',desc='Vignettes for the masked night market of the Lantern World, met while the Heroes look for Bright-Tails, the Kikimora Gang, or Azeria herself.',tags=[],general=[],vignettes=vigs(354,355)),
 dict(name='Deep Aldenweald',kind='Landscape',src=HR,page=371,area='Wake of the Oldways: The Green Maiden',desc='This part of the forest is thick with magical air, which empowers any kind of magic, even the simplest Oldways practices. Play a few vignettes in order of appearance.',tags=[],general=['Your very presence offends the Aldenweald (waking-dreams-1).','You slowly lose touch with your real self (scratch a power tag).'],vignettes=vigs(371,371))]
# ---- The Peddler's Cart (whatever pages have been received)
import cart; CA,CK,CT,CC,CJ=cart.load(); CS_='The Peddler’s Cart'
for t in CT:
    for x in t['themes']+t['fourth']: x['tag']=x['tag'].replace("'",'’')
    t['backpack']=[re.sub(r'\s+Tropes$','',b) for b in t['backpack']]
for c in CC:
    if '(' in c['name']: c['name']=re.sub(r'\s*\(\s*\)','',c['name']).strip()   # optional crosses in brackets
    c['name']=title(c['name'])
    if c['name']=='Retired Grizzled Adventurer': c['mighty']=['Veteran fighter, or Greatness: Old Hero of the Realm (old wound)']
    c['notes']=[re.sub(r'F ?IGH ?T B ?ACK','Fight back',x) for x in c['notes']]
for j in CJ:
    j['name']=title(j['name'].replace("'",'’'))
    for v in j['vignettes']: v['name']=title(v['name'])
assert all(len(t['backpack'])==3 for t in CT),[(t['name'],t['backpack']) for t in CT if len(t['backpack'])!=3]
XR=json.load(open('arc/xover_raw.json')); XK=XR['kits']; A['xover']={p['page']:p for p in XR['pages']}; assert len(XK)==37,len(XK)   # from xover.py, run first and on its own (it changes how icons are read)
K0=len(K); K=K+CK+XK; T=T+CT; out+=CC; J+=CJ
import difflib   # a trope names its kits by hand in the books, with small spelling slips: point them at the real kit
_all={}
for t,l in json.load(open('_build/litm-data.json'))['themekits'].items(): _all.setdefault(t,[]).extend(k['name'] for k in l)
for k in K+M+json.load(open('_build/ravensdale-kits.json'))['themekits']: _all.setdefault(k['type'],[]).append(k['name'])
for t in T:
    for x in t['themes']+t['fourth']:
        assert '??' not in x['type'],(t['name'],x)
        if x['tag'] not in _all[x['type']]:
            c=difflib.get_close_matches(x['tag'],_all[x['type']],1,.8); print('kit name',t['name'],x['tag'],'->',c)
            if c: x['tag']=c[0]
            else:   # right name, any type
                o=[ty for ty,l in _all.items() if x['tag'] in l]; print('   any type',o)
                if o: x['type']=o[0]
COMP=[dict(name='Retired Grizzled Adventurer',group='The Peddler’s Cart, p. 8 (Adventure)',power=['wise advice','been here before'],weak=['jaded worldview'],src=CS_)]
# ---- lore
def items(b,a,z,skip=()):
    o=[]
    for p in range(a,z+1):
        if p not in A[b] or p in skip: continue
        P=A[b][p]; ocr=any(i['t'].startswith('[Read from') for i in P['items'])
        for i in P['items']:
            k,t=i['k'],i['t'].strip()
            if ocr and not t.startswith('[Read from'): 
                continue
            if t.startswith('[Read from'):
                lines=[l.strip() for l in t.split('\n')[1:]]; lines=[l for l in lines if len(re.findall(r'[A-Za-z]{3,}',l))>=1 and len(re.sub(r"[A-Za-z0-9 .,;:’'“”\"()•?!–—-]",'',l))<=1]
                txt='';o.append({'note':1,'p':'This page was read from its picture and may contain small errors.'})
                for l in lines:
                    if txt and (l.startswith('•') or re.search(r'[.!?:]$',txt) and len(txt)>160): o.append({'p':txt}); txt=l
                    else: txt=(txt[:-1] if txt.endswith('-') else txt+' ')+l if txt else l
                if txt: o.append({'p':txt})
                continue
            if not t or re.fullmatch(r'\W+',t) or b!='ravensdale' and len(t)<3: continue
            if k in('h2','h3','h4','h5'): o.append({'h':int(k[1]),'t':t})
            elif k in('vig','lab'): o.append({'h':5,'t':t})
            elif k=='read':
                if o and o[-1].get('read'): o[-1]['p']+='\n'+t
                else: o.append({'read':1,'p':t})
            else: o.append({'p':t})
        if P['profiles']: o.append({'note':1,'p':'Challenge profile'+('s' if len(P['profiles'])>1 else '')+' on this page ('+', '.join(title(re.sub(r'\s*✤.*','',x[0])) for x in P['profiles'])+'): Oracle → More tools → Ready-made Challenges.'})
        for s in P['asides']:
            if s['text'] and re.search(r'\w',' '.join(s['text'])): o.append({'aside':s['title'],'p':'\n'.join(s['text'])})
    return o
SP='This chapter is written for the Narrator. Playing solo, you are your own Narrator: read it as you reach it, and skip what the book tells you to skip.'
def ch(t,b,a,z,sec=False,**k): return dict(title=t,**{'from':a},to=z,secret=sec,items=items(b,a,z,k.get('skip',())),**({'note':k['note']} if 'note' in k else {}))
L1=[ch('Introduction & Frames of Play','core1',54,69),ch('Hero & Fellowship — how a Hero is made','core1',72,81,skip=(80,81)),ch('The General Store','core1',132,137),ch('Fellowship & Relationships','core1',138,141),
 ch('Playing the Game — actions, Power, Effects, reactions','core1',144,163),ch('Tags, Statuses & Limits','core1',164,170),ch('Might','core1',171,178),ch('Camping, Sojourns & a Traveler’s Concerns','core1',179,185),
 ch('Hero Development — Quests, Promise, Quintessences','core1',186,195),ch('Fundamentals of Magic','core1',198,205),ch('Ways of Magic','core1',206,229,note='The '+str(len(M))+' theme kits of this chapter are in the New Hero wizard under Magic (“Ways of Magic”).'),ch('Glossary','core1',231,233),ch('Example of Play','core1',234,236)]
L2=[ch('Narrator, Begin Here','core2',8,19,SP),ch('The Game Loop — Establish','core2',20,29,SP),ch('Resolving Actions & Delivering Consequences','core2',30,37,SP),ch('Rewards, Treasures & Difficulty','core2',38,42,SP),
 ch('Designing Adventures','core2',44,53,SP),ch('Designing a Series — The Mountain','core2',54,71,SP),ch('Designing a Series — The Crossroads','core2',72,78,SP),ch('The Magic Cauldron — making Ways of Magic','core2',80,100,SP),ch('Challenges & Journeys — how they work','core2',104,111,SP)]
R=[ch('Welcome to the Dales','ravensdale',18,25),ch('Familiar Places','ravensdale',26,39),ch('Familiar Faces — people, animals, Creatures','ravensdale',40,53),ch('Dalish Life','ravensdale',54,67),ch('Bands & Brotherhoods','ravensdale',68,75),ch('Valley by Valley — a Guide to the Dales','ravensdale',76,107),
 ch('Making a Dalish Hero','ravensdale',108,109,note='The 24 Dalish tropes (pp. 110–117), the theme kits (pp. 118–125) and the People kits of each valley are in the New Hero wizard.'),ch('The Dales’ General Stores','ravensdale',126,129),ch('Cooking, Recipes & Crafting','ravensdale',130,139),ch('Crafting Designs','ravensdale',140,143)]
CS='This is the Narrator’s campaign text and it contains the story’s secrets. Playing it solo or co-op, skip the parts the book marks as spoilers until a SOLO instruction sends you there.'
R+=[ch('Wake of the Oldways — the campaign','ravensdale',310,314,CS)]+[ch(f'Wake of the Oldways {n+1}: {t}','ravensdale',a,z,CS) for n,(a,z,t) in enumerate(ADV)]+[ch('Wake of the Oldways — aftermath & Revelations','ravensdale',414,417,CS),ch('Premade Profile Oracle (the Dales)','ravensdale',418,418)]
CL=[ch('The Peddler’s Cart (pp. %d–%d)'%(min(CA),max(CA)),'cart',min(CA),max(CA))]
import winter; out+=winter.CH; A['winter']={p['page']:p for p in winter.pages()}; WL=[ch('Winter is Here','winter',1,7)]
import halloween; out+=halloween.CH; A['halloween']={p['page']:p for p in halloween.pages()}; HL=[ch('Halloween','halloween',1,7)]
XS='5e Crossover Tool'; XL=[ch('Turning a D&D 5e character into a Hero','xover',3,6,note='Every class, race, ability, background and spell list of this book is a theme kit in the New Hero wizard (look for “5e Crossover Tool” in the kit list).'),ch('Classes & their Rotes','xover',7,15),ch('Races, Abilities & Backgrounds','xover',16,20),ch('Ki & Spellcasting as Ways of Magic','xover',21,23),ch('Sample Heroes','xover',24,24)]
# one chapter per week
W=[];_st=[p for p in sorted(CA) if any(re.match(r'Week \d+',i['t']) for i in CA[p]['items'])]
for n,p in enumerate(_st):
    z=(_st[n+1]-1) if n+1<len(_st) else max(CA); I=items('cart',p,z); k=next(i for i,x in enumerate(I) if re.match(r'Week \d+',x.get('t','')))
    W.append({'title':re.sub(r'\s+',' ',I[k]['t']+' '+I[k+1].get('t','')),'from':p,'to':z,'secret':False,'items':I[:k]+I[k+2:]})
CL=[ch('About the Cart','cart',min(CA),_st[0]-1)]+W
def storelist(b,a,z):
    o={};cat=None
    for p,i in seq(b,a,z):
        if i['k'][0]=='h' : cat=i['t'].strip().capitalize() if i['t'].upper()==i['t'] else i['t'].strip()
        elif i['t'].startswith('•') and cat:
            x=re.split(r',|\s–\s|\.\s| \(|\.$',i['t'][1:].strip())[0].strip(); 
            if 2<len(x)<42: o.setdefault(cat,[]).append(x[0].lower()+x[1:] if not re.match(r'[A-Z]\w+[’\' ][A-Z]',x) else x)
    return o
ST={}
for pre,(b,a,z) in {'Core Book':('core1',132,137),'Dales':('ravensdale',126,129)}.items():
    for k,v in storelist(b,a,z).items(): ST[f'{pre} — {k}']=v
for k in K+M: 
    for f in('power','weak'): k[f]=[x for x in k[f] if x]
PK=dict(_litm='books',v=1,made='2026-12-24',themekits=K+M,tropes=T,challenges=out,journeys=J,generalStore=ST,companions=COMP,lore=[dict(src=V1,chapters=L1),dict(src=V2,chapters=L2),dict(src=HR,chapters=R),dict(src=CS_,chapters=CL),dict(src=winter.SRC,chapters=WL),dict(src=halloween.SRC,chapters=HL),dict(src=XS,chapters=XL)])
for c in PK['challenges']:   # long consequence = something bled in
    for t in c['threats']:
        for x in t['cons']: assert len(x)<330,(c['name'],x)
s=json.dumps(PK,ensure_ascii=False,separators=(',',':')); s=s.replace('\ufffd','')
assert not re.search(r'Order ?#',s)
open('mist-books.json','w').write(s)
print(len(s.encode())//1024,'KB kits',len(K),len(M),'tropes',len(T),'ch',len(out),'journeys',[(j['name'],len(j['vignettes'])) for j in J])
for l in PK['lore']:
    for c in l['chapters']: print(l['src'],'|',c['title'],c['from'],c['to'],len(c['items']),sum(len(i.get('p',i.get('t',''))) for i in c['items'])//1000,'k')
print({k:len(v) for k,v in ST.items()}); print(list(ST.items())[:3])
print([ (c['name'],c['page'],c['rating']) for c in out])
