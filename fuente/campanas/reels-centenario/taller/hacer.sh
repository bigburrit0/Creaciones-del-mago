# un reel de punta a punta (imagen + sonido).  bash hacer.sh REEL    (servidor: python3 -m http.server 8127 en esta carpeta)
V=$1; PY=${PY:-python3}; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; set -e
$PY plan.py $V; node marcas.js $V; $PY audio.py $V && $PY nivel.py $V
[ "$2" = sonido ] || node render.js $V todo
ffmpeg -y -loglevel error -framerate 30 -i cuadros-$V/%04d.jpg -i mix-$V-n.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -color_range tv -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart $V.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of csv=p=0 $V.mp4; ls -la $V.mp4
