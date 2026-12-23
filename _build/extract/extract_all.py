import pymupdf,glob,os,re,json,sys,concurrent.futures as cf
U=sys.argv[1].rstrip('/')+'/'   # folder with the PDFs
def work(f):
    import conv
    conv.learn(f); d=pymupdf.open(f); out=[]
    for i,pg in enumerate(d):
        raw=pg.get_text()
        n=[int(x) for x in re.findall(r'^\s*(\d{1,3})\s*$',raw,re.M)]
        big=[int(s['text']) for b in pg.get_text('dict')['blocks'] for l in b.get('lines',[]) for s in l['spans'] if re.fullmatch(r'\s*\d{1,3}\s*',s['text']) and s['origin'][1]>740 and s['size']>12]
        try: it,pr,asd=conv.page(pg,i+1); err=None
        except Exception as e: it,pr,asd,err=[],[],[],repr(e)
        out.append(dict(pdf=i+1,page=big[-1] if big else None,items=[{k:x[k] for k in('k','t')} for x in it],profiles=[[l['t'] for l in P] for P in pr],asides=asd,err=err,chars=len(raw)))
    return f,out,(d[0].get_text()+d[-1].get_text())
if __name__=='__main__':
    fs=sorted(glob.glob(U+'*.pdf'))
    with cf.ProcessPoolExecutor(4) as ex:
        for f,o,_ in ex.map(work,fs):
            pp=[x['page'] for x in o if x['page']]
            print(os.path.basename(f)[:60],'pages',len(o),'book pp',(min(pp),max(pp)) if pp else None,'missing no.',sum(x['page'] is None for x in o),'chars',sum(x['chars'] for x in o),'errs',sum(bool(x['err']) for x in o),[x['err'] for x in o if x['err']][:1])
            json.dump(o,open('arc/pages/'+os.path.basename(f)[:8]+'.json','w'),ensure_ascii=False)
