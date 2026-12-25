from ctypes import *
from ctypes import wintypes
from pathlib import Path
import sys,json,struct,time
h=wintypes.HWND(int(sys.argv[1]));p=Path(sys.argv[2]);u=windll.user32;g=windll.gdi32
u.IsWindow.argtypes=(wintypes.HWND,);assert u.IsWindow(h)
u.GetWindowRect.argtypes=(wintypes.HWND,POINTER(wintypes.RECT));r=wintypes.RECT();assert u.GetWindowRect(h,byref(r))
w,ht=r.right-r.left,r.bottom-r.top
frame=wintypes.RECT(); windll.dwmapi.DwmGetWindowAttribute.argtypes=(wintypes.HWND,wintypes.DWORD,c_void_p,wintypes.DWORD); hr=windll.dwmapi.DwmGetWindowAttribute(h,9,byref(frame),sizeof(frame)); crop=[frame.left-r.left,frame.top-r.top,frame.right-r.left,frame.bottom-r.top] if hr==0 else None
u.GetWindowRgn.argtypes=(wintypes.HWND,wintypes.HRGN);g.CreateRectRgn.argtypes=(c_int,c_int,c_int,c_int);g.CreateRectRgn.restype=wintypes.HRGN;g.PtInRegion.argtypes=(wintypes.HRGN,c_int,c_int);g.DeleteObject.argtypes=(wintypes.HGDIOBJ,)
region=g.CreateRectRgn(0,0,0,0);code=u.GetWindowRgn(h,region);rounded=code>0 and not g.PtInRegion(region,0,0) and g.PtInRegion(region,30,30);g.DeleteObject(region)
u.GetWindowDC.argtypes=(wintypes.HWND,);u.GetWindowDC.restype=wintypes.HDC;u.ReleaseDC.argtypes=(wintypes.HWND,wintypes.HDC);u.PrintWindow.argtypes=(wintypes.HWND,wintypes.HDC,wintypes.UINT)
g.CreateCompatibleDC.argtypes=(wintypes.HDC,);g.CreateCompatibleDC.restype=wintypes.HDC;g.CreateCompatibleBitmap.argtypes=(wintypes.HDC,c_int,c_int);g.CreateCompatibleBitmap.restype=wintypes.HBITMAP;g.SelectObject.argtypes=(wintypes.HDC,wintypes.HGDIOBJ);g.SelectObject.restype=wintypes.HGDIOBJ;g.DeleteDC.argtypes=(wintypes.HDC,);g.GetDIBits.argtypes=(wintypes.HDC,wintypes.HBITMAP,wintypes.UINT,wintypes.UINT,c_void_p,c_void_p,wintypes.UINT)
# Only first synthetic window screenshot; never capture screen or other HWNDs.
if not (p/'shell.bmp').exists():
 dc=u.GetWindowDC(h);mem=g.CreateCompatibleDC(dc);bmp=g.CreateCompatibleBitmap(dc,w,ht);old=g.SelectObject(mem,bmp);ok=u.PrintWindow(h,mem,2);g.SelectObject(mem,old);b=struct.pack('<IiiHHIIiiII',40,w,-ht,1,32,0,w*ht*4,0,0,0,0);hdr=create_string_buffer(b);buf=create_string_buffer(w*ht*4);n=g.GetDIBits(mem,bmp,0,ht,buf,hdr,0);g.DeleteObject(bmp);g.DeleteDC(mem);u.ReleaseDC(h,dc);assert n==ht and ok
 (p/'shell.bmp').write_bytes(struct.pack('<2sIHHI',b'BM',54+len(buf.raw),0,0,54)+b+buf.raw)
print(json.dumps({'native_region_type':code,'rounded':bool(rounded),'width':w,'height':ht,'own_hwnd':True,'visible_dwm_crop':crop}))
