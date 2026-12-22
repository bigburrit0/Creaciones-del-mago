import numpy as np,onnxruntime as o,wave,re,json
import espeakng_loader,ctypes
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path());EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
D='/tmp/claude-0/s/600386047114/scratchpad/tts/dl/';K=D+'kokoro-multi-lang-v1_0/'
es=EspeakBackend('es-419',preserve_punctuation=True,with_stress=True)
tok={}
for l in open(K+'tokens.txt',encoding='utf8'):
    l=l.rstrip('\n');a,b=l.rsplit(' ',1);tok[a if a else ' ']=int(b)
V=np.fromfile(K+'voices.bin','f4').reshape(-1,510,1,256)
so=o.SessionOptions();so.intra_op_num_threads=4
m=o.InferenceSession(K+'model.onnx',so)
def ph(t,rio=True):
    p=es.phonemize([t],strip=True)[0]
    if rio: p=p.replace('ʝ','ʃ').replace('ɟʝ','ʃ').replace('ʎ','ʃ').replace('ɟ','')
    return p
def wav(p,x,sr):
    w=wave.open(p,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
def tts(t,v,speed=1.0,rio=True,raw=False):
    p=t if raw else ph(t,rio);ids=[tok[c] for c in p if c in tok]
    miss={c for c in p if c not in tok}
    if miss: print('faltan',miss)
    st=v if isinstance(v,np.ndarray) else V[v]
    x=m.run(None,{m.get_inputs()[0].name:np.array([[0,*ids,0]],'i8'),m.get_inputs()[1].name:st[len(ids)],m.get_inputs()[2].name:np.array([speed],'f4')})[0].squeeze()
    return x
if __name__=='__main__':
    print(V.shape,[i.name for i in m.get_inputs()])
    T='Yo lo diseño y lo imprimo en tres D. ¿Ves este ovni? Arrancó siendo un garabato. Llevalo ya.'
    print(ph(T))
    for n,i in [('dora',28),('alex',29),('santa',53)]:
        x=tts(T,i);wav(n+'.wav',x,24000);print(n,len(x)/24000)
