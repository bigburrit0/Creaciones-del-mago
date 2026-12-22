import sys,numpy as np,wave,glob,sherpa_onnx as s
from scipy.signal import resample_poly
W='/tmp/claude-0/s/600386047114/scratchpad/tts/dl/sherpa-onnx-whisper-small/small-'
def rd(p):
    w=wave.open(p);x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype('f4')/32768
    if w.getnchannels()==2:x=x.reshape(-1,2).mean(1)
    return x,w.getframerate()
def f0(x,sr):
    o=[];n=int(.04*sr)
    for i in range(0,len(x)-n,int(.01*sr)):
        a=x[i:i+n]*np.hanning(n)
        if np.sqrt((a**2).mean())<.012:continue
        c=np.fft.irfft(abs(np.fft.rfft(a,2*n))**2)[:n];l,h=int(sr/320),int(sr/65);k=l+c[l:h].argmax()
        if c[k]>.45*c[0]:o.append(sr/k)
    o=np.array(o);return np.median(o),12*np.log2(np.percentile(o,90)/np.percentile(o,10))
if __name__=='__main__':
    r=s.OfflineRecognizer.from_whisper(encoder=W+'encoder.int8.onnx',decoder=W+'decoder.int8.onnx',tokens=W+'tokens.txt',language='es',num_threads=4)
    for p in sys.argv[1:]:
        x,sr=rd(p);q=r.create_stream();q.accept_waveform(16000,resample_poly(x,160,sr//100).astype('f4'));r.decode_stream(q)
        print(p,'%.1fs f0 %.0f Hz, rango %.1f st'%(len(x)/sr,*f0(x,sr)),'|',q.result.text)
