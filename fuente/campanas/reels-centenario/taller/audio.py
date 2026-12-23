# Voz (si está) + música propia de cada reel + efectos clavados en cada movimiento.  audio.py REEL
import sys,json,wave,os,numpy as np
from scipy.signal import resample_poly
from estilos import *
import banda
V=sys.argv[1];P=json.load(open('plan-%s.json'%V));M=json.load(open('marcas-%s.json'%V));HAY=all(v['voz'] for v in P['voz'])
S=Song.__new__(Song);S.dur=P['dur'];S.voices=[(v['t'],v['t']+v['d'],v['di']) for v in P['voz']] if HAY else [];S.n=int(S.dur*SR);S.tracks={};S.sfx=np.zeros(S.n);S.stops=[];S.duck=.42;S.cta_duck=.42;S.fxlog=[]
t=lambda i:next(v['t'] for v in P['voz'] if v['id']==i);fin=S.dur-.42;rng=np.random.default_rng(1930)
s=np.zeros(S.n);log=[]
def pon(y,a,g):
    i=int(a*SR)
    if i<0:y=y[-i:];i=0
    q=min(len(y),S.n-i);s[i:i+q]+=y[:q]*g
def fx(n,a,g,p=1.,**kw):
    if HAY and n=='whoosh':g*=.55   # con voz, los barridos no tapan la primera palabra
    y=banda.FX[n](p,**kw);pon(y/(abs(y).max()+1e-9),a,g);log.append((round(a,2),n))
def hinchada(a,b,g,sube=.4,baja=.5):   # murmullo de tribuna, sintetizado: muchas "voces" de ruido que respiran a destiempo
    d=b-a;n=int(d*SR);tt=np.arange(n)/SR;y=np.zeros(n)
    for fr in(260,340,450,620,840,1150,1700):
        x=bp(rng.standard_normal(n),fr*.88,fr*1.12);y+=x/x.std()*(.6+.4*np.sin(2*np.pi*rng.uniform(.4,1.6)*tt+rng.uniform(0,6)))*(420/(fr+160))
    pon(y/abs(y).max()*np.clip(tt/sube,0,1)*np.clip((d-tt)/baja,0,1),a,g)
if V=='tribuna':
    S.bpm=108;h2=t('h2')-.02;G=['D','Bm','G','A7']
    J=[[(0,'A4',.5),(.75,'D5',.5),(1.5,'F#5',.5),(2.25,'E5',.5),(3,'D5',.75)],[(0,'B4',.5),(.75,'D5',.5),(1.5,'F#5',.75),(2.75,'B4',.75)],[(0,'B4',.5),(.5,'D5',.5),(1.25,'G5',.75),(2.25,'F#5',.5),(3,'E5',.75)],[(0,'E5',.5),(.75,'C#5',.5),(1.5,'E5',.5),(2.25,'G5',1.25)]]
    candombe(S,h2,fin,G,lead=loop(J,12),lead_inst=brass,g=1.0)
    k=S.tr('uk',.3,.15);b=S.b()
    for bt,ch,_ in bars(S,h2,fin,G):
        for e in(.5,1.5,2.5,3.5):
            if bt+e*b<fin:
                for j,m in enumerate(chord(ch,4)[:3]):S.put(k,ukulele(hz(m),b*.45),bt+e*b+j*.011,.3)
    hinchada(0,h2+1.0,.34 if not HAY else .09,.05,.8);hinchada(t('h5')-.2,t('h6')+.1,.13);hinchada(fin-.25,S.dur,.3,.4,.02 if not HAY else .6)
if V=='pasos':
    S.bpm=122;G=['C6','A7','Dm7','G7']
    J=[[(0,'E5',.5),(.67,'G5',.4),(1,'A5',.6),(2.67,'G5',.4),(3,'E5',.8)],[(0,'C#5',.5),(1,'E5',.5),(1.67,'G5',1)],[(0,'F5',.5),(.67,'A5',.4),(1,'C6',.6),(2.67,'A5',.4),(3,'F5',.8)],[(0,'D5',.5),(1,'F5',.5),(1.67,'B5',.5),(2.5,'G5',1)]]
    rev=t('a10')-.2;quiz(S,0,rev-.18,G,lead=loop(J,16));quiz(S,rev+.42,fin,G,lead=loop(J,8,0),g=1.15)
if V=='obreros':
    S.bpm=116;c2=t('c2')-.05;G=['Dm','Gm','A7','Dm']
    J=[[(0,'D5',.75),(1,'F5',.4),(1.5,'E5',.4),(2,'D5',.75),(3,'A4',.75)],[(0,'Bb4',.75),(1,'D5',.4),(1.5,'C5',.4),(2,'Bb4',.75),(3,'G4',.75)],[(0,'C#5',.75),(1,'E5',.4),(1.5,'G5',.4),(2,'F5',.5),(2.5,'E5',.5),(3,'C#5',.75)],[(0,'D5',1.5),(2,'A5',.5),(2.5,'F5',.5),(3,'D5',.75)]]
    tango(S,0,fin,G,lead=loop(J,16))
    b=S.b()   # la obra: martillazos desparejos, cientos de manos, a tiempo con el tango
    for i in range(int(c2/(b/2))):
        for _ in range(5):fx('toc',max(0,i*b/2+rng.normal(0,.03)),rng.uniform(.05,.13),rng.uniform(.75,1.5))
m=S.music(fade_in=.02,fade_out=.35)
for x in M:
    n,a=x[0],x[1]
    if n=='giro':fx('whoosh',a-.16,.17,1.15,d=.36)
    elif n=='golpe':fx('thud',a-.01,.40);fx('toc',a,.12,.7)
    elif n=='toc':fx('toc',a,.26,rng.uniform(.95,1.15))
    elif n=='pop':fx('pop',a,.30)
    elif n=='ding':fx('ding',a,.15)
    elif n=='sube':fx('slide_up',a,.09,1.1,d=.4)
    elif n=='paso':
        y=marimba(f(['C5','D5','E5','F5','G5','A5','B5','C6'][x[2]]),.45);pon(y/abs(y).max(),a,.26);log.append((round(a,2),'nota'))
    elif n=='tada':fx('tada',a,.34);fx('sparkle',a+.1,.14)
    elif n=='imprime':fx('printer',a,.10)
    elif n=='escribe':
        for i in range(5):fx('tap',a+i*.1,.12,1+.07*i)
    elif n=='vuelve':fx('whoosh',a,.14,.9,d=.5)
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9);vo=np.zeros(S.n)
if HAY:
    for v in P['voz']:
        w=wave.open('voz/%s/%s.wav'%(V,v['id']));x=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768;x=resample_poly(x,2,1);x=hp(x,75);x=x+.12*bp(x,2600,6500)
        e=np.sqrt(np.convolve(x**2,np.ones(960)/960,'same'))+1e-4;g=np.minimum(1,(.13/e)**.45);g=np.convolve(g,np.ones(1200)/1200,'same');x=x*g;x=x/np.sqrt((x[abs(x)>.02]**2).mean())*.15;pon0=reverb(x,.28,.03);i=int(v['t']*SR);q=min(len(pon0),S.n-i);vo[i:i+q]+=pon0[:q]
    act=np.zeros(S.n,bool)
    for a,c,_ in S.voices:act[int(a*SR):int(c*SR)]=True
    m*=10**((db(vo[act])-17-db(m[act]))/20)
else:m*=10**((-27-db(m))/20)
def w(p,x):
    q=wave.open(p,'wb');q.setnchannels(1);q.setsampwidth(2);q.setframerate(SR);q.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());q.close()
mix=vo+m+s;w('mix-%s.wav'%V,mix/max(1,abs(mix).max()*1.02));x=vo+s;w('sinmusica-%s.wav'%V,x/max(1,abs(x).max()*1.02))
print(V,'con voz' if HAY else 'SIN voz','| música %.1f dB | efectos %.1f dB | %d efectos'%(db(m),db(s),len(log)))
