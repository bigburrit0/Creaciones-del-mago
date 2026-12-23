# Graba un reel entero en una sola toma con la voz de la marca y la corta sola por frases.  voz.py REEL [toma.wav]
# La clave la agrega el proxy del entorno (Network secrets, encabezado x-goog-api-key): no va en ningún archivo.
import sys,os,json,wave,re,subprocess,numpy as np
def leer(p):
    w=wave.open(p);x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;return x,w.getframerate()
def tramos(x,sr,umbral=.012,hueco=.12):
    e=np.convolve(abs(x),np.ones(int(.02*sr))/int(.02*sr),'same');q=np.where(e>umbral*max(.3,e.max()/.3))[0];s=[[q[0],q[0]]]
    for a,b in zip(q[:-1],q[1:]):
        if b-a>hueco*sr:s[-1][1]=a;s.append([b,b])
    s[-1][1]=q[-1];return [(a/sr,b/sr) for a,b in s if b-a>.05*sr]
def cortar(x,sr,frases):
    """reparte los tramos entre las frases: cada una se lleva tramos seguidos; cuesta alejarse del largo esperado y cortar en una pausa chica"""
    T=tramos(x,sr);n,m=len(T),len(frases);assert n>=m,'hay menos tramos (%d) que frases (%d): repetir la toma'%(n,m)
    L=np.array([len(f)+4 for f in frases],float);hab=sum(b-a for a,b in T);L=L/L.sum()*hab;H=[0]+[T[i][0]-T[i-1][1] for i in range(1,n)]+[1]
    C=np.full((m+1,n+1),1e9);C[0,0]=0;D={}
    for k in range(1,m+1):
        for j in range(k,n+1):
            for i in range(k-1,j):
                d=sum(b-a for a,b in T[i:j]);c=C[k-1,i]+((d-L[k-1])/L[k-1])**2*2-min(.8,H[j] if j<n else .8)*1.5+max([0]+[H[q] for q in range(i+1,j)])*1.2
                if c<C[k,j]:C[k,j]=c;D[k,j]=i
    j=n;o=[]
    for k in range(m,0,-1):i=D[k,j];o.append(T[i:j]);j=i
    return o[::-1]
def guardar(K,x,sr,frases,ids,dst=None):
    dst=dst or 'voz/'+K;os.makedirs(dst,exist_ok=True);R=cortar(x,sr,frases);colas={}
    for n_f,(i,f,S) in enumerate(zip(ids,frases,R)):
        y=[];fin=S[-1][1]+.05;tope=min(len(x)/sr,(R[n_f+1][0][0]-.08) if n_f+1<len(R) else 1e9,S[-1][1]+.3);q=fin   # la cola: la «s» final suena bajito y se sigue hasta que se apaga
        u=fin
        while q+.02<=tope and q-u<.07:
            q+=.02
            if np.sqrt((x[int((q-.02)*sr):int(q*sr)]**2).mean())>.0032:u=q
        colas[i]=round(float(max(0,u-fin)),3)
        for k,(a,b) in enumerate(S):
            if k:y.append(np.zeros(int(min(a-S[k-1][1],.5)*sr*.72)))
            z=x[max(0,int((a-.05)*sr)):int((b+.05+(colas[i] if k==len(S)-1 else 0))*sr)].copy();n=int(.03*sr);z[:n]*=np.linspace(0,1,n);z[-n:]*=np.linspace(1,0,n);y.append(z)
        y=np.concatenate(y);w=wave.open('%s/%s.wav'%(dst,i),'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());w.close();print('%5.2f-%5.2f  %.2f s  %s  %s'%(S[0][0],S[-1][1],len(y)/sr,i,f))
    json.dump(colas,open(dst+'/colas.json','w'));print('colas',colas);return R
if __name__=='__main__':
    K=sys.argv[1];G=json.load(open('guion.json'))[K]['voz'];di=[v['di'] for v in G]
    toma=sys.argv[2] if len(sys.argv)>2 else 'toma-%s.wav'%K
    if len(sys.argv)<3:subprocess.run([sys.executable,'generar_voz.py','\n\n'.join(di),toma,'--notas','Pausa de medio segundo entre renglones. «Colombes» lleva el acento en la segunda sílaba.'],check=True)
    x,sr=leer(toma);guardar(K,x,sr,di,[v['id'] for v in G])
