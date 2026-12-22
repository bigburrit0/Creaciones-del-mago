# corta la toma por frases, deja las pausas internas en 0,2 s y guarda voz/<id>.wav
import sys,wave,json,numpy as np
sys.path.insert(0,'../tts')
from med import rd
x,sr=rd('gem/toma5.wav');M={'a01':[(0,1.52)],'a02':[(2.14,3.22),(3.44,4.27)],'v03':[(5.01,6.14)],'v04':[(6.72,8.07),(8.31,8.99),(9.23,10.16)],'v05':[(10.81,12.17)],'v06':[(13,13.43),(13.98,15.64)],'v07':[(16.41,18.05),(18.58,19.45),(19.62,20.25)],'a08':[(20.94,22.64)],'v09':[(23.4,24.47),(24.86,25.6),(25.79,26.44)],'v10':[(27.16,28.31),(28.52,29.25)]}
def w(p,y):
    q=wave.open(p,'wb');q.setnchannels(1);q.setsampwidth(2);q.setframerate(sr);q.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes());q.close()
def tr(a,b):
    y=x[max(0,int((a-.05)*sr)):int((b+.05)*sr)].copy();n=int(.03*sr);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);return y
for i,s in M.items():
    o=[]
    for k,(a,b) in enumerate(s):
        if k:o.append(np.zeros(int(min(s[k][0]-s[k-1][1],.2)*sr*.6)))
        o.append(tr(a,b))
    w('voz/%s.wav'%i,np.concatenate(o))
w('gem/x-dibujo.wav',tr(25.79,26.44));w('gem/x-pieza.wav',tr(2.14,3.22));w('gem/x-imprimi.wav',tr(3.44,4.27));w('gem/x-prendes.wav',tr(19.62,20.25))
d=json.load(open('guion.json'))
for l in d['voz']:
    if l['id']=='a02':l['di'],l['txt']='Es una pieza de verdad. ¡La imprimí yo!','Es una pieza|*de verdad*|La *imprimí yo*'
json.dump(d,open('guion.json','w'),ensure_ascii=False,indent=1)
c=json.load(open('v2.json'));c['bloques']['a02']=[2,1];json.dump(c,open('v2.json','w'))
