# Auditoría medida: movimiento por tramo, tramos muertos, cortes, sonoridad, transcripción de la mezcla, legibilidad
import sys,json,subprocess,numpy as np
V=sys.argv[1];P=json.load(open('plan-%s.json'%V));T=json.load(open('T-%s.json'%V))
W,H=108,192;r=subprocess.run(['ffmpeg','-loglevel','error','-i',V+'.mp4','-vf','scale=%d:%d,format=gray'%(W,H),'-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(r,'u1').reshape(-1,H,W).astype(float);d=abs(np.diff(F,axis=0)).mean((1,2));
print('cuadros',len(F),'| movimiento medio %.2f'%d.mean())
s=np.convolve(d,np.ones(15)/15,'same');q=s<.55;i=0;print('tramos quietos (>0,4 s):',end=' ')
while i<len(q):
    if q[i]:
        j=i
        while j<len(q) and q[j]:j+=1
        if j-i>12:print('%.1f-%.1f'%(i/30,j/30),end='  ')
        i=j
    else:i+=1
print()
for v in P['voz']:
    a,b=int(v['t']*30),int((v['t']+v['d'])*30);print(v['id'],'%.1f-%.1f'%(v['t'],v['t']+v['d']),'mov %.2f'%d[a:b].mean(),'%.1f pal/s'%(len(v['w'])/v['d']))
print('arranque (0-1 s) mov %.2f; empalme final→inicio dif %.1f (media entre cuadros %.1f)'%(d[:30].mean(),abs(F[-1]-F[0]).mean(),d.mean()))
from med import rd,W as WM
import sherpa_onnx as so
from scipy.signal import resample_poly
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',V+'.mp4','-ac','1','-ar','16000','x.wav']);x,sr=rd('x.wav')
R=so.OfflineRecognizer.from_whisper(encoder=WM+'encoder.int8.onnx',decoder=WM+'decoder.int8.onnx',tokens=WM+'tokens.txt',language='es',num_threads=4)
for v in P['voz']:
    y=x[max(0,int((v['t']-.12)*sr)):int((v['t']+v['d']+.15)*sr)];z=R.create_stream();z.accept_waveform(16000,np.concatenate([np.zeros(6000,'f4'),y,np.zeros(16000,'f4')]).astype('f4'));R.decode_stream(z);print(v['id'],'|',v['di'],'→',z.result.text.strip())
