"""Rebuild the desktop payload from the exact shared web sources; no duplicate editable copy."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json,struct
root=Path(__file__).resolve().parents[1]; out=root/'installer'; desk=root/'desktop'
with ZipFile(out/'payload.zip','w',ZIP_DEFLATED,compresslevel=9) as z:
 for f in ('main.cjs','server.cjs','package.json','EMOTION.ico','runtime.json','window-shell.cjs','window-preload.cjs'): z.write(desk/f,f)
 for f in root.glob('*.html'):z.write(f,'web/'+f.name)
 for f in ('manifest.webmanifest','sw.js','icon.svg','icon-192.png','icon-512.png'):z.write(root/f,'web/'+f)
 for d in ('app','data','docs/screenshots','vendor/mediapipe'):
  for f in sorted((root/d).rglob('*')):
   if f.is_file():z.write(f,'web/'+f.relative_to(root).as_posix())
# create an actual COFF resource section for the installer PE, without external tools.
ico=(desk/'EMOTION.ico').read_bytes();(out/'icon.ico').write_bytes(ico)
count=struct.unpack_from('<H',ico,4)[0];imgs=[];group=bytearray(ico[:6]);
for i in range(count):
 e=ico[6+i*16:22+i*16];size,off=struct.unpack_from('<II',e,8);imgs.append(ico[off:off+size]);group.extend(e[:12]+struct.pack('<H',i+1))
# Root -> resource type -> resource ID -> language -> data entry.
sec=bytearray();rels=[]
def alloc(n):o=len(sec);sec.extend(b'\0'*n);return o
def directory(entries):
 o=alloc(16+8*len(entries));struct.pack_into('<H',sec,o+14,len(entries));return o
def entry(o,i,key,target,isdir):struct.pack_into('<II',sec,o+16+8*i,key,target|(0x80000000 if isdir else 0))
r=directory([3,14]);td1=directory(imgs);td2=directory([group]);entry(r,0,3,td1,True);entry(r,1,14,td2,True)
for td,items in ((td1,imgs),(td2,[bytes(group)])):
 for i,data in enumerate(items):
  d=directory([1033]);entry(td,i,i+1,d,True);de=alloc(16);entry(d,0,1033,de,False);blob=alloc((len(data)+3)&~3);sec[blob:blob+len(data)]=data;struct.pack_into('<IIII',sec,de,blob,len(data),0,0);rels.append(de)
raw=60;relptr=raw+len(sec);symptr=relptr+10*len(rels)
hdr=struct.pack('<HHIIIHH',0x8664,1,0,symptr,1,0,0)
sh=struct.pack('<8sIIIIIIHHI',b'.rsrc\0\0\0',0,0,len(sec),raw,relptr,0,len(rels),0,0x40000040)
sym=struct.pack('<8sIhHBB',b'.rsrc\0\0\0',0,1,0,3,0)
(out/'icon_windows_amd64.syso').write_bytes(hdr+sh+sec+b''.join(struct.pack('<IIH',x,0,3) for x in rels)+sym+struct.pack('<I',4))
if not (out/'runtime.zip').exists():(out/'runtime.zip').touch()
if not (out/'runtime.sha256').exists():(out/'runtime.sha256').touch()
print('Payload:',(out/'payload.zip').stat().st_size,'bytes; icon:',count,'sizes')
