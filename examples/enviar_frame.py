"""Send a saved EMO-LINK message to an explicitly selected local relay (no remote internet)."""
import argparse, getpass, ipaddress, json, sys, urllib.request
from pathlib import Path
from urllib.parse import urlsplit
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from server import validate, MAX
p=argparse.ArgumentParser();p.add_argument('arquivo');p.add_argument('--servidor',default='http://127.0.0.1:8765');a=p.parse_args();u=urlsplit(a.servidor)
try:
    host=ipaddress.ip_address(u.hostname or '')
    if u.scheme!='http' or not (host.is_loopback or host.is_private) or u.username or u.password or u.path not in ('','/') or u.query or u.fragment:raise ValueError()
except ValueError:p.error('Use endereço HTTP numérico de rede local confiável.')
with Path(a.arquivo).open('rb') as f:raw=f.read(MAX+1)
if len(raw)>MAX:p.error('Arquivo grande demais')
try:
    m=json.loads(raw)
    if not validate(m):raise ValueError()
except (ValueError,TypeError,RecursionError):p.error('Mensagem inválida')
token=getpass.getpass('Código temporário do visor: ');req=urllib.request.Request(a.servidor.rstrip('/')+'/api/frame',data=raw,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'})
with urllib.request.urlopen(req,timeout=5) as r:print(r.read().decode())
