"""Optional acquisition of pinned upstream assets, never bundled automatically.
Run only after reviewing the upstream terms. Downloads to ignored vendor folder.
"""
import argparse, hashlib, json, tempfile, shutil
from pathlib import Path
from urllib.request import urlopen
BASE='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/'
FILES={'vision_bundle.mjs':BASE+'vision_bundle.mjs',**{f'wasm/{name}':BASE+'wasm/'+name for name in ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm']},'face_landmarker.task':'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'}
ROOT=Path(__file__).resolve().parent

def main():
    p=argparse.ArgumentParser();p.add_argument('--aceito-termos',action='store_true');a=p.parse_args()
    if not a.aceito_termos:p.error('Revise docs/MODELO_LOCAL.md; use --aceito-termos apenas se concordar.')
    target=ROOT/'vendor'/'mediapipe';target.parent.mkdir(exist_ok=True)
    if target.exists():p.error('A instalação já existe. Mova-a manualmente para backup antes de reinstalar.')
    tmp=Path(tempfile.mkdtemp(prefix='mediapipe-',dir=target.parent));manifest={}
    try:
        for name,url in FILES.items():
            out=tmp/name;out.parent.mkdir(parents=True,exist_ok=True);h=hashlib.sha256();size=0
            with urlopen(url,timeout=45) as resp,out.open('wb') as f:
                while chunk:=resp.read(65536):
                    size+=len(chunk)
                    if size>60*1024*1024:raise ValueError('Arquivo grande demais')
                    h.update(chunk);f.write(chunk)
            if not size:raise ValueError('Arquivo vazio: '+name)
            if name.endswith('.wasm'):
                with out.open('rb') as f:
                    if f.read(4)!=b'\0asm':raise ValueError('WASM inválido: '+name)
            manifest[name]={'url':url,'bytes':size,'sha256':h.hexdigest()};print(name,size,'bytes')
        (tmp/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8');tmp.rename(target);print('Arquivos instalados. Hashes registram os bytes recebidos; não constituem verificação independente de assinatura.')
    finally:
        if tmp.exists():shutil.rmtree(tmp)
if __name__=='__main__':main()
