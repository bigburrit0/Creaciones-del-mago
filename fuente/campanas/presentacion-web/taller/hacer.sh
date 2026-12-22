V=$1; PY=$2; set -e
node -e "
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('http://localhost:8126/compose.html?v=$V');await p.evaluate(()=>window.listo);const T=await p.evaluate(()=>{const T={...P.T};T.giros=ES.filter((e,i)=>i&&!e.cont).map(e=>e.a);T.toques=[T.toca,T.agr,...T.formas,T.pr,...T.op].concat(T.mas||[]);return T});require('fs').writeFileSync('T-$V.json',JSON.stringify(T));await b.close()})()"
$PY audio.py $V & A=$!; timeout 280 node render.js $V todo || exit 1; wait $A || exit 1
$PY - $V <<'P'
# nivel final: ganancia fija + limitador suave hasta -14 LUFS (se mide y se corrige)
import subprocess,re,sys
V=sys.argv[1]
def L(p):return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr)[-1])
for m in('mix','sinmusica'):
    g=-14-L(f'{m}-{V}.wav')
    for _ in range(3):
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{m}-{V}.wav','-af',f'volume={g}dB,alimiter=limit=0.82:attack=3:release=60:level=false','-ar','48000','-ac','2',f'{m}-{V}-n.wav']);r=L(f'{m}-{V}-n.wav');g+=-14-r
    print(m,'LUFS',r)
P
ffmpeg -y -loglevel error -framerate 30 -i cuadros-$V/%04d.jpg -i mix-$V-n.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -color_range tv -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart $V.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of csv=p=0 $V.mp4; ls -la $V.mp4
ffmpeg -hide_banner -nostats -i $V.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:|LRA:" | tail -4
