'use strict';
// Generic UI-only shell; no access to camera, files, data, clipboard, or other windows.
const {ipcMain,BrowserWindow,Menu}=require('electron');
const allowed=new WeakMap();let wired=false;
const CSS=`
  .workspace-header,.top{-webkit-app-region:drag;box-sizing:border-box}
  .workspace-header button,.workspace-header a,.workspace-header input,.workspace-header select,.workspace-header textarea,.workspace-header nav,
  .top button,.top a,.top input,.top select,.top textarea,.top nav,#native-window-controls,#native-window-controls *{-webkit-app-region:no-drag}
  #native-window-controls{display:flex;align-items:center;gap:5px;flex:0 0 auto;margin-left:8px;color:inherit;z-index:2147483640}
  #native-window-controls button{width:30px;height:30px;padding:0;border-radius:8px;background:rgba(255,255,255,.06);color:inherit;border:1px solid rgba(255,255,255,.18);font:17px/1 Segoe UI,sans-serif;cursor:pointer}
  #native-window-controls button:hover{background:rgba(255,255,255,.16)}#native-window-controls #shell-close:hover{background:#a53b43}
  #native-window-controls button:focus-visible{outline:2px solid #95b8a6;outline-offset:2px}
  #shell-resize{position:fixed;bottom:0;right:0;width:18px;height:18px;cursor:nwse-resize;z-index:2147483640;background:transparent;border:0;color:#a0b8a9;-webkit-app-region:no-drag;font-size:15px;line-height:18px;padding:0}#shell-resize:focus-visible{outline:2px solid #95b8a6}
  #native-window-controls.shell-fallback{position:fixed;top:8px;right:10px;padding:4px;background:#111816;border-radius:10px;color:#e6edf4}
`;
const INJECT=`(() => {if(window.__emotionWindowShellInstalled)return;window.__emotionWindowShellInstalled=true;
  const group=document.createElement('div');group.id='native-window-controls';group.setAttribute('role','group');group.setAttribute('aria-label','Controles da janela');
  const api=()=>window.emotionWindowShell;
  for(const [id,label,aria,method] of [['shell-menu','≡','Menu do programa','menu'],['shell-min','−','Minimizar','minimize'],['shell-max','□','Maximizar ou restaurar','toggleMaximize'],['shell-close','×','Fechar','close']]){const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.title=aria;b.setAttribute('aria-label',aria);b.onclick=()=>api()?.[method]();group.appendChild(b)}
  function place(){const head=document.querySelector('.workspace-header,.top');const yes=head&&head.getClientRects().length>0;const dest=yes?head:document.body;if(group.parentNode!==dest)dest.appendChild(group);group.classList.toggle('shell-fallback',!yes)}
  place();new MutationObserver(place).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
  const grip=document.createElement('button');grip.id='shell-resize';grip.type='button';grip.title='Redimensionar janela; Ctrl+Alt+setas';grip.setAttribute('aria-label','Redimensionar janela; Ctrl Alt setas');grip.textContent='◢';document.body.appendChild(grip);
  let start=null;grip.addEventListener('pointerdown',e=>{if(e.button!==0)return;start=[e.screenX,e.screenY];grip.setPointerCapture(e.pointerId);e.preventDefault()});
  grip.addEventListener('pointerup',e=>{if(!start)return;const [x,y]=start;start=null;api()?.resizeBy(Math.round(e.screenX-x),Math.round(e.screenY-y))});grip.addEventListener('pointercancel',()=>start=null);
  window.addEventListener('keydown',e=>{if(!e.ctrlKey||!e.altKey)return;const m={ArrowLeft:[-32,0],ArrowRight:[32,0],ArrowUp:[0,-32],ArrowDown:[0,32]}[e.key];if(m){e.preventDefault();api()?.resizeBy(...m)}})
})();`;
function shellOptions(){return {frame:false,thickFrame:false,roundedCorners:true}}
function roundedRects(w,h,r=12){if(w<=2*r||h<=2*r)return [{x:0,y:0,width:w,height:h}];let rows=[{x:0,y:r,width:w,height:h-2*r}];for(let y=0;y<r;y++){const gap=Math.max(0,Math.ceil(r-Math.sqrt(Math.max(0,r*r-(r-y-.5)*(r-y-.5)))));rows.push({x:gap,y,width:w-2*gap,height:1},{x:gap,y:h-1-y,width:w-2*gap,height:1})}return rows}
function decorateWindow(win,allowLocal){
  allowed.set(win.webContents,allowLocal);
  if(!wired){wired=true;ipcMain.handle('emotion-shell:window-action',(event,action,dx,dy)=>{
    const permits=allowed.get(event.sender),w=BrowserWindow.fromWebContents(event.sender);
    if(!w||w.isDestroyed()||!permits||event.senderFrame!==event.sender.mainFrame||!permits(event.senderFrame.url))return false;
    if(action==='menu'){const menu=Menu.getApplicationMenu();if(!menu)return false;menu.popup({window:w});return true}
    if(action==='minimize'){w.minimize();return true}
    if(action==='maximize'){w.isMaximized()?w.unmaximize():w.maximize();return true}
    if(action==='close'){setTimeout(()=>{if(!w.isDestroyed())w.close()},50);return true}
    if(action==='resize'&&!w.isMaximized()&&Number.isInteger(dx)&&Number.isInteger(dy)&&Math.abs(dx)<=1500&&Math.abs(dy)<=1500){const b=w.getBounds(),m=w.getMinimumSize();w.setSize(Math.max(m[0],b.width+dx),Math.max(m[1],b.height+dy));return true}
    return false;
  })}
  function update(){if(process.platform!=='win32'||typeof win.setShape!=='function'||win.isDestroyed())return;try{if(win.isMaximized()||win.isFullScreen())win.setShape([]);else{const b=win.getBounds();win.setShape(roundedRects(b.width,b.height))}}catch(_){}}
  for(const e of ['ready-to-show','resize','maximize','unmaximize','restore','enter-full-screen','leave-full-screen'])win.on(e,update);
  win.webContents.on('did-finish-load',()=>{try{if(allowLocal(win.webContents.getURL())){win.webContents.insertCSS(CSS,{cssOrigin:'user'}).then(()=>win.webContents.executeJavaScript(INJECT)).catch(()=>{})}}catch(_){}update()});
}
module.exports={shellOptions,decorateWindow,roundedRects};
