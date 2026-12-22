# nivel final: ganancia fija + limitador suave hasta -14 LUFS (se mide y se corrige)
import subprocess,re,sys
V=sys.argv[1]
def L(p):return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr)[-1])
for m in('mix','sinmusica'):
    ob=-14 if m=='mix' else -18;g=ob-L(f'{m}-{V}.wav')
    for _ in range(3):
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{m}-{V}.wav','-af',f'volume={g}dB,alimiter=limit=0.82:attack=3:release=60:level=false','-ar','48000','-ac','2',f'{m}-{V}-n.wav']);r=L(f'{m}-{V}-n.wav');g+=ob-r
    print(V,m,'LUFS',r)
