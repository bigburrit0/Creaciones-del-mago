# Tiempos: si hay voz manda la voz; si no, se estima con el ritmo medido en el último reel (3,55 palabras por segundo).  plan.py REEL
import json,wave,sys,os,re,numpy as np
K=sys.argv[1];G=json.load(open('guion.json'))[K]['voz'];AJ=json.load(open('ajustes.json')).get(K,{})
t=AJ.get('inicio',.05);vo=[]
NUM={'1930':'mil novecientos treinta','1924':'veinticuatro','1928':'veintiocho','100':'cien','20':'veinte','8':'ocho','6':'seis','5':'cinco','2':'dos'}   # lo que dura decirlo, no lo que ocupa escrito
for n,L in enumerate(G):
    f='voz/%s/%s.wav'%(K,L['id']);hay=os.path.exists(f)
    if hay:
        w=wave.open(f);sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;cj='voz/%s/colas.json'%K;x=x[:len(x)-int((json.load(open(cj)).get(L['id'],0) if os.path.exists(cj) else 0)*sr)];d=len(x)/sr;   # la cola suena sobre la pausa, no corre la imagen
        e=np.convolve(abs(x),np.ones(int(.02*sr))/(.02*sr),'same')>.012;q=np.where(e)[0];cut=[q[0]]
        for a,b in zip(q[:-1],q[1:]):
            if b-a>.09*sr:cut+=[a,b]
        cut.append(q[-1]);seg=[(cut[k]/sr,cut[k+1]/sr) for k in range(0,len(cut),2)]
    else:
        n_p=len(L['di'].split());cs=len(L['di']);d=max(.75,.5*n_p/3.55+.5*cs/17.2)+.13*(len(re.findall(r'[,.:?!] ',L['di'])));seg=[(0,d)]
    if n:t+=AJ.get('pausa',{}).get(L['id'],.14)
    tot=sum(b-a for a,b in seg)
    def at(f):
        f*=tot
        for a,b in seg:
            if f<=b-a:return a+f
            f-=b-a
        return seg[-1][1]
    P=L['txt'].split('|');W=[w for p in P for w in p.replace('*','').split()];c=np.concatenate([[0],np.cumsum([len(NUM.get(w,w))+1.2 for w in W])]);c=c/c[-1]
    vo.append(dict(id=L['id'],t=round(t,3),d=round(d,3),txt=L['txt'],di=L['di'],bl=L.get('bl'),voz=hay,w=[round(t+at(c[k]),3) for k in range(len(W))]));t+=d
D=round(t+AJ.get('cola',1.5),2);json.dump(dict(reel=K,voz=vo,dur=D),open('plan-%s.json'%K,'w'),ensure_ascii=False,indent=1);print(K,'duración',D,'con voz' if all(v['voz'] for v in vo) else 'sin voz (tiempos estimados)');print(' '.join('%s@%.1f'%(v['id'],v['t']) for v in vo))
