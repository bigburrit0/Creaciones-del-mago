import json,numpy as np
from k import tts,V,ph,wav
from voz import trim,OUT
from med import f0
v=V[29]*.5+V[53]*.5
for l in json.load(open('../reel/guion.json'))['voz']:
    x=trim(tts(ph(l['di']),v,l.get('vel',1.06),raw=True));x=x/np.sqrt((x[abs(x)>.02]**2).mean())*.12;x[-600:]*=np.linspace(1,0,600);wav(OUT+l['id']+'.wav',x,24000);print(l['id'],'%.2f'%(len(x)/24000),'f0 %.0f, %.1f st'%f0(x,24000),'pico %.2f'%abs(x).max())
