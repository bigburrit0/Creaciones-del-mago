import json,sys,subprocess
K,mod,sal=sys.argv[1:4];G=json.load(open('guion.json'))[K]['voz']
subprocess.run([sys.executable,'generar_voz.py','\n\n'.join(v['di'] for v in G),sal,'--modelo',mod,'--notas','Pausa de medio segundo entre renglones. «Colombes» lleva el acento en la segunda sílaba.'])
