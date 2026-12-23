"""Local EMOTION static server and optional trusted-LAN display relay. No camera data."""
import argparse, hmac, json, math, re, secrets, threading, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import mimetypes
ROOT=Path(__file__).resolve().parent
MAX=65536
FAMILIES=set('neutro alegria tristeza raiva medo surpresa curiosidade sono carinho confusao nojo vergonha orgulho alivio tedio desconfianca empolgacao concentracao dor riso saudade gratidao brincadeira timidez'.split())
SHAPES=set('retangular redonda oval triangular hexagonal losango coracao personalizada'.split())
LIMITS={'eye':(.06,1),'tilt':(-45,45),'mouth':(-1,1),'asym':(-.8,.8),'look':(-1,1),'pupil':(0,1),'brow':(-45,45),'blush':(0,1),'tears':(0,1),'hearts':(0,1),'blink':(0,10),'duration':(.2,30)}
def num(x,a,b): return type(x) in (int,float) and a<=x<=b

def color(x): return isinstance(x,str) and re.fullmatch(r'#[a-fA-F0-9]{6}',x) is not None

def validate(m):
    try:
        if set(m)!= {'schema_version','producer_id','session','sequence','type','payload'} or type(m['schema_version']) is not int or m['schema_version']!=1 or m['producer_id']!='EMOTION' or not re.fullmatch('[a-f0-9]{32}',m['session']) or type(m['sequence']) is not int or not 0<=m['sequence']<=2**53-1: return False
        if m['type']=='stop': return m['payload'] is None
        if m['type']!='frame': return False
        p=m['payload']; r=p['recipe']; pts=p['points']
        if set(p)!= {'recipe','shape','width','height','points'} or p['shape'] not in SHAPES or not all(type(p[k]) is int and 32<=p[k]<=4096 for k in ('width','height')): return False
        if not isinstance(pts,list) or len(pts)>64 or (p['shape']=='personalizada' and len(pts)<3) or not all(isinstance(v,list) and len(v)==2 and all(num(x,0,100) for x in v) for v in pts): return False
        if not isinstance(r,dict) or not isinstance(r['id'],str) or len(r['id'])>100 or not isinstance(r['name'],str) or len(r['name'])>120 or r['family'] not in FAMILIES or r['style'] not in ('rounded','pixel','oval') or not color(r['color']) or not color(r['background']): return False
        if not all(num(r[k],*v) for k,v in LIMITS.items()) or not all(type(r[k]) is bool for k in ('showMouth','showBrows','showPupil')): return False
        return isinstance(r['layers'],list) and len(r['layers'])<=32 and all(l['type'] in ('circle','rect','line') and all(num(l[k],0,100) for k in ('x','y','w','h')) and color(l['color']) and num(l['opacity'],0,1) for l in r['layers'])
    except (TypeError,ValueError,KeyError,AttributeError,OverflowError): return False

class Relay:
    def __init__(self):
        self.token=secrets.token_hex(16); self.lock=threading.Lock(); self.rev=0; self.message=None; self.until=0; self.sequences={}
    def write(self,m):
        if not validate(m): return False
        with self.lock:
            now=time.monotonic()
            self.sequences={k:v for k,v in self.sequences.items() if now-v[1]<3600}
            s=m['session']; n=m['sequence']
            if s in self.sequences and n<=self.sequences[s][0]: return False
            if s not in self.sequences and len(self.sequences)>=128: return False
            self.sequences[s]=(n,now); self.rev+=1; self.message=m; self.until=now+30; return True
    def read(self):
        with self.lock: return {'revision':self.rev,'message':self.message if time.monotonic()<self.until else None}

class Handler(BaseHTTPRequestHandler):
    server_version='EMOTION/1'; sys_version=''
    def log_message(self,*args): pass
    def reply(self,code,data,kind='application/json; charset=utf-8'):
        self.send_response(code); self.send_header('Content-Type',kind); self.send_header('Content-Length',str(len(data))); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Referrer-Policy','no-referrer'); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(data)
    def js(self,code,obj): self.reply(code,json.dumps(obj,allow_nan=False,separators=(',',':')).encode())
    def authorized(self): return hmac.compare_digest(self.headers.get('Authorization','').encode(),('Bearer '+self.server.relay.token).encode())
    def do_GET(self):
        path=urlsplit(self.path).path
        if path=='/api/frame':
            if not self.authorized(): return self.js(401,{'error':'Código inválido'})
            return self.js(200,self.server.relay.read())
        path=path.lstrip('/') or 'index.html'; p=(ROOT/path).resolve()
        allowed=(p.parent==ROOT and p.suffix in ('.html','.svg','.js','.webmanifest','.png')) or (p.parent==ROOT/'app' and p.suffix in ('.js','.css','.mjs'))
        allowed=allowed or (p.parent==ROOT/'docs'/'screenshots' and p.name in ('LCD_1440x900.png','FINAL_390x844.png','ESTUDIO_DESKTOP.png','ESTUDIO_CELULAR.png'));
        allowed=allowed or p==ROOT/'downloads'/'INSTALAR_EMOTION.exe';
        vendor=ROOT/'vendor'/'mediapipe'; allowed=allowed or p in {vendor/'vision_bundle.mjs',vendor/'face_landmarker.task',*(vendor/'wasm'/x for x in ('vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm'))};
        if not allowed or not p.is_file(): return self.js(404,{'error':'Não encontrado'})
        self.reply(200,p.read_bytes(),{'.mjs':'text/javascript','.wasm':'application/wasm'}.get(p.suffix,mimetypes.guess_type(p.name)[0] or 'application/octet-stream'))
    def do_POST(self):
        if urlsplit(self.path).path!='/api/frame': return self.js(404,{'error':'Não encontrado'})
        if not self.authorized(): return self.js(401,{'error':'Código inválido'})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=MAX or self.headers.get('Transfer-Encoding'): return self.js(413,{'error':'Tamanho inválido'})
            self.connection.settimeout(5); m=json.loads(self.rfile.read(n),parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))
            if not self.server.relay.write(m): return self.js(422,{'error':'Mensagem inválida ou repetida'})
            return self.js(200,{'ok':True})
        except (ValueError,UnicodeError,TimeoutError,RecursionError): return self.js(400,{'error':'JSON inválido'})

def make_server(host='127.0.0.1',port=8765):
    server=ThreadingHTTPServer((host,port),Handler); server.relay=Relay(); return server

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--lan',action='store_true',help='Permitir acesso na rede local confiável (HTTP sem criptografia)');p.add_argument('--port',type=int,default=8765);a=p.parse_args()
    with make_server('0.0.0.0' if a.lan else '127.0.0.1',a.port) as s:
        print(f'EMOTION: http://127.0.0.1:{a.port}/',flush=True);print('Código temporário do visor:',s.relay.token,flush=True);print('LAN HTTP sem criptografia: use somente rede confiável.' if a.lan else 'Acesso apenas neste computador.',flush=True)
        try:s.serve_forever()
        except KeyboardInterrupt:pass
