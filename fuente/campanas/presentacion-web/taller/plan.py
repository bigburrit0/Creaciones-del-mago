# Tiempos: la voz manda, las escenas se acomodan. plan.py VERSION
import json,wave,sys,re,numpy as np
V=sys.argv[1] if len(sys.argv)>1 else 'v1';C=json.load(open(V+'.json'));G={l['id']:l for l in json.load(open('guion.json'))['voz']}
def rd(i):
    w=wave.open('voz/%s.wav'%i);return np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768,w.getframerate()
t=C.get('inicio',.1);vo=[]
for i,gap in C['orden']:
    x,sr=rd(i);d=len(x)/sr;t+=gap;L=G[i];parts=L['txt'].split('|')
    # tramos hablados: silencios internos de más de 90 ms
    e=np.convolve(abs(x),np.ones(int(.02*sr))/(.02*sr),'same')>.012;q=np.where(e)[0];cut=[q[0]]
    for a,b in zip(q[:-1],q[1:]):
        if b-a>.09*sr:cut+=[a,b]
    cut.append(q[-1]);seg=[(cut[k]/sr,cut[k+1]/sr) for k in range(0,len(cut),2)];tot=sum(b-a for a,b in seg)
    def at(f):
        f*=tot
        for a,b in seg:
            if f<=b-a:return a+f
            f-=b-a
        return seg[-1][1]
    # palabras: repartidas por largo, saltando los silencios
    W=[(w,k) for k,p in enumerate(parts) for w in re.sub(r'\*','',p).split()];n=[len(w)+1.2 for w,_ in W];c=np.concatenate([[0],np.cumsum(n)])/sum(n)
    vo.append(dict(id=i,t=round(t,3),d=round(d,3),txt=L['txt'],di=L['di'],w=[round(t+at(c[k]),3) for k in range(len(W))]));t+=d
C['voz']=vo;C['dur']=round(t+C['cola'],3)
json.dump(C,open('plan-%s.json'%V,'w'),ensure_ascii=False,indent=1)
for v in vo:print(v['id'],v['t'],round(v['t']+v['d'],2),v['di'])
print('duración',C['dur'])
