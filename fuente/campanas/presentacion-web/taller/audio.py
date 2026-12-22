# Voz + música + efectos. La música sube cuando nadie habla y baja debajo de la voz.
import sys,json,wave,subprocess,re,numpy as np
from scipy.signal import resample_poly
from estilos import *
import banda
V=sys.argv[1];P=json.load(open('plan-%s.json'%V));T=json.load(open('T-%s.json'%V));O=P.get('audio',{})
S=Song.__new__(Song);S.dur=P['dur'];S.voices=[(v['t'],v['t']+v['d'],v['di']) for v in P['voz']];S.n=int(S.dur*SR);S.tracks={};S.sfx=np.zeros(S.n);S.stops=[];S.duck=O.get('duck',.42);S.cta_duck=S.duck;S.bpm=O.get('bpm',112);S.fxlog=[]
b=S.b();land=T['land']
# 1) intriga en puntas de pie; 2) silencio antes del aterrizaje; 3) candombe con marimba desde que la pieza aparece
k=S.tr('pz',.8,.15);
for i,m in enumerate(['D3','A3','F3','A3']*8):
    t=i*b/2
    if t<land-.35:S.put(k,pizz(f(m),b*.5),t,.55+.25*(t/land))
J=[[(0,'F5',.5),(.75,'A5',.5),(1.5,'C6',.75),(2.5,'A5',.5),(3,'G5',.5)],[(0,'E5',.5),(.75,'G5',.5),(1.5,'C6',.75),(2.5,'G5',1)],[(0,'D5',.5),(.75,'F5',.5),(1.5,'A5',.75),(2.5,'F5',.5),(3,'E5',.5)],[(0,'D5',.5),(.75,'F5',.5),(1.5,'Bb5',.75),(2.5,'A5',.5),(3.25,'G5',.5)]]
fin=S.dur-.42;candombe(S,land,fin,['F','C','Dm','Bb'],lead=loop(J,12),g=1.0)
uk=S.tr('uk',.32,.15)
for bt,ch,kk in bars(S,land,fin,['F','C','Dm','Bb']):
    for e in (.5,1.5,2.5,3.5):
        if bt+e*b<fin:
            for j,m in enumerate(chord(ch,4)[:3]):S.put(uk,ukulele(hz(m),b*.5),bt+e*b+j*.012,.3)
if O.get('corte',1) and 'eco' in T:S.stop(T['pr']-.22,T['pr'],.03)
m=S.music(fade_in=.02,fade_out=.35)
FX=banda.FX;s=np.zeros(S.n);log=[]
def fx(n,t,g,p=1.,**kw):
    y=FX[n](p,**kw);y=y/(abs(y).max()+1e-9);i=int(t*SR);
    if i<0:y=y[-i:];i=0
    q=min(len(y),S.n-i);s[i:i+q]+=y[:q]*g;log.append((round(t,2),n))
def raya(t0,t1,g):   # crayón: roce que sigue al dedo
    d=t1-t0;y=bp(noise(d),1800,6500);tt=np.arange(len(y))/SR;y*=(.35+.65*abs(np.sin(2*np.pi*4.3*tt)))*np.clip(tt/.05,0,1)*np.clip((d-tt)/.08,0,1);i=int(t0*SR);q=min(len(y),S.n-i);s[i:i+q]+=y[:q]*g
raya(0,min(land-.6,P['voz'][1]['t']),.05);fx('slide_up',land-.62,.10,1.1,d=.55);fx('boom',land,.42);fx('sparkle',land+.05,.16)
for t in T['giros']:fx('whoosh',t-.16,.2,1.2,d=.36)
for t in T['toques']:fx('toc',t,.24)
fx('pop',T['msg'],.34);fx('ding',T['msg']+.06,.13);fx('rustle',T['gui']+.35,.2);fx('rustle',T['gui']+1.2,.16);fx('sparkle',T['pr'],.22)
if 'eco' in T:fx('pop',T['eco'],.3);fx('sparkle',T['eco']+.05,.12);fx('slide_up',S.dur-.5,.07,1.3,d=.4)
else:fx('ding',T['fin']+1.0,.10)
for i in range(4):fx('tap',P['voz'][-1]['w'][1]-.05+i*.1,.12,1+.08*i)
for n in json.dumps(O.get('extra',[])) and O.get('extra',[]):fx(n[1],n[0],n[2],*(n[3:4]))
vo=np.zeros(S.n)
for v in P['voz']:
    w=wave.open('voz/%s.wav'%v['id']);x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;x=resample_poly(x,2,1);x=hp(x,75);x=x+.35*bp(x,2600,6500)+.18*bp(x,140,260)   # cuerpo y nitidez
    e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same'))+1e-4;g=np.minimum(1,(.13/e)**.45);g=np.convolve(g,np.ones(1200)/1200,'same');x=x*g;x=x/np.sqrt((x[abs(x)>.02]**2).mean())*.15;x=reverb(x,.28,.05)
    i=int(v['t']*SR);q=min(len(x),S.n-i);vo[i:i+q]+=x[:q]
act=np.zeros(S.n,bool)
for a,c,_ in S.voices:act[int(a*SR):int(c*SR)]=True
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
m*=10**((db(vo[act])-O.get('bajo',17)-db(m[act]))/20)
def w(p,x):
    q=wave.open(p,'wb');q.setnchannels(1);q.setsampwidth(2);q.setframerate(SR);q.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());q.close()
mix=vo+m+s;w('mix-%s.wav'%V,mix/max(1,abs(mix).max()*1.02));w('sinmusica-%s.wav'%V,(vo+s)/max(1,abs(vo+s).max()*1.02))
print('voz %.1f dB | música bajo la voz %.1f | música en los silencios %.1f | efectos'%(db(vo[act]),db(m[act]),db(m[~act])),len(log))
