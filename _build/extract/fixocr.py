import json,re,subprocess,concurrent.futures as cf,os
def ocr(a):
    pdf,pg=a; o=f'/tmp/ocr_{pdf.replace("/","_")}_{pg}'
    subprocess.run(['pdftoppm','-r','200','-gray','-png','-f',str(pg),'-l',str(pg),'-singlefile',pdf,o],check=True)
    t=subprocess.run(['tesseract',o+'.png','-','--psm','3'],capture_output=True,text=True,env={**os.environ,'OMP_THREAD_LIMIT':'1'}).stdout; os.remove(o+'.png'); return t
for f,pdf in(('6cb15a84','up4/in.pdf'),('29e2c28f',None),('c34c9c24',None)):
    p=f'arc/pages/{f}.json'; o=json.load(open(p))
    bad=[x for x in o if '\ufffd' in json.dumps(x,ensure_ascii=False)]
    if not bad: continue
    if not pdf:
        import glob; pdf=glob.glob(f'uploads/{f}*')[0]
    with cf.ThreadPoolExecutor(3) as ex: R=list(ex.map(ocr,[(pdf,x['pdf']) for x in bad]))
    cl=lambda t:re.sub(r'\s+',' ',re.sub(r'\S*\ufffd\S*','',t)).strip()
    for x,t in zip(bad,R):
        for i in x['items']: i['t']=cl(i['t'])
        x['items']=[i for i in x['items'] if i['t']]
        x['profiles']=[[cl(l) for l in P] for P in x['profiles']]; x['asides']=[[cl(a[0]),[cl(z) for z in a[1]]] for a in x['asides']]
        t='\n'.join(l for l in t.splitlines() if l.strip() and 'Order' not in l)
        x['items'].append({'k':'p','t':'[Read from the page picture, may contain small errors]\n'+t})
    json.dump(o,open(p,'w'),ensure_ascii=False); print(f,'fixed',len(bad),'pages')
