'use strict';
const {app,BrowserWindow,Menu,dialog,session,clipboard}=require('electron');
const path=require('node:path'),fs=require('node:fs'),S=require('./server.cjs');
const root=path.join(__dirname,'web'),icon=path.join(__dirname,'EMOTION.ico'),port=18765,origin=`http://127.0.0.1:${port}`,appId='com.douglascavasso.emotion';
app.setName('EMOTION');app.setAppUserModelId(appId);app.setPath('userData',path.join(app.getPath('appData'),'EMOTION'));
const smoke=process.argv.includes('--smoke-test');let local,lan,relay,win;const allowedPages=new Set(['index.html','laboratorio.html','lcd.html','vision.html','advanced.html','vector.html','evolution.html','integration.html','display.html','network.html','diagnostico.html']);
function localPage(url){try{const u=new URL(url);return u.origin===origin&&allowedPages.has(u.pathname.slice(1))}catch{return false}}
function options(){return {width:1440,height:920,minWidth:360,minHeight:480,show:!smoke,title:'EMOTION',icon,backgroundColor:'#111816',autoHideMenuBar:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,spellcheck:false}}}
function configureWindow(w){if(process.platform==='win32'){w.setIcon(icon);w.setAppDetails({appId,appIconPath:icon,relaunchDisplayName:'EMOTION',relaunchCommand:`"${process.execPath}"`})}w.webContents.setUserAgent(w.webContents.getUserAgent()+' EMOTIONDesktop/1.0.1');w.webContents.on('will-navigate',(event,url)=>{if(!localPage(url))event.preventDefault()});w.webContents.setWindowOpenHandler(({url})=>localPage(url)?{action:'allow',overrideBrowserWindowOptions:options()}:{action:'deny'});w.webContents.on('did-create-window',child=>configureWindow(child));w.webContents.on('page-title-updated',(event)=>{event.preventDefault();w.setTitle('EMOTION — Estúdio digital')});}
function createWindow(){win=comTopoDesktop(options());configureWindow(win);if(!smoke)win.loadURL(origin+'/lcd.html').catch(e=>dialog.showErrorBox('EMOTION',e.message));win.on('closed',()=>{win=null});return win}
async function enableLAN(){if(lan){await new Promise(r=>lan.close(r));lan=null;dialog.showMessageBox(win,{message:'A rede local foi desativada.'});return}const consent=await dialog.showMessageBox(win,{type:'warning',title:'Rede local',message:'Permitir acesso ao EMOTION nesta rede?',detail:'A conexão HTTP não é criptografada. Use somente uma rede confiável, sem encaminhamento de portas. O código temporário protege os comandos do visor.',buttons:['Cancelar','Permitir nesta sessão'],defaultId:0,cancelId:0});if(consent.response!==1)return;try{const candidate=S.createServer(root,relay,{lan:true});await S.listen(candidate,18766,'0.0.0.0');lan=candidate;const urls=S.addresses().map(x=>`http://${x}:18766/network.html`).join('\n');await dialog.showMessageBox(win,{title:'Conexão de dispositivos',message:urls||'Nenhum IPv4 local encontrado.',detail:'Use o código de sessão disponível no menu Conexão. Desative a rede após usar.'})}catch(e){dialog.showErrorBox('Rede indisponível',e.message)}}
function menu(){Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'EMOTION',submenu:[{label:'Estúdio de expressões',click:()=>win?.loadURL(origin+'/lcd.html')},{label:'Laboratório de corpo e emoções',click:()=>win?.loadURL(origin+'/laboratorio.html')},{label:'Central de diagnóstico',click:()=>win?.loadURL(origin+'/diagnostico.html')},{type:'separator'},{role:'quit',label:'Sair'}]},{label:'Conexão',submenu:[{label:'Ativar/desativar rede local',click:enableLAN},{label:'Copiar código temporário',click:()=>{clipboard.writeText(relay.token);dialog.showMessageBox(win,{message:'Código de sessão copiado.'})}}]},{label:'Visualizar',submenu:[{role:'reload',label:'Recarregar'},{role:'resetZoom',label:'Tamanho padrão'},{role:'zoomIn',label:'Aumentar zoom'},{role:'zoomOut',label:'Diminuir zoom'},{role:'togglefullscreen',label:'Tela cheia'}]}]))}
async function main(){const validate=require(path.join(root,'app','integration.js')).validate;relay=S.createRelay(validate);local=S.createServer(root,relay);await S.listen(local,port,'127.0.0.1');const sess=session.defaultSession;
 const permitted=(url,permission)=>localPage(url)&&permission==='media';
 sess.setPermissionCheckHandler((wc,permission,requestingOrigin,details)=>{try{return new URL(requestingOrigin).origin===origin&&permission==='media'}catch{return false}});
 sess.setPermissionRequestHandler(async(wc,permission,callback,details)=>{if(!permitted(wc.getURL(),permission)){callback(false);return}const parent=BrowserWindow.fromWebContents(wc);const choice=await dialog.showMessageBox(parent,{type:'question',title:'Autorização de câmera',message:'Permitir a captura solicitada pelo EMOTION?',detail:'A captura só deve ser usada com consentimento. O aplicativo não registra dados de identidade facial.',buttons:['Negar','Permitir'],defaultId:0,cancelId:0});callback(choice.response===1)});
 // The bundled site is trusted; external navigation and popups are not.
 sess.on('will-download',(event,item)=>{if(!item.getURL().startsWith(origin)&&!item.getURL().startsWith('blob:'+origin)&&!item.getURL().startsWith('data:'))event.preventDefault()});
 menu();const w=createWindow();
 if(smoke){try{await w.loadURL(origin+'/lcd.html');if(!(await w.webContents.executeJavaScript('Boolean(document.getElementById("display") && globalThis.LCD)')))throw Error('Estúdio não carregou');await w.loadURL(origin+'/laboratorio.html');if(!(await w.webContents.executeJavaScript('document.querySelectorAll("#nav button").length===15')))throw Error('Laboratório não carregou');const report=process.env.EMOTION_SMOKE_REPORT;if(report)fs.writeFileSync(report,'OK: janela Electron, servidor loopback e dois módulos\n');app.exit(0)}catch(e){console.error(e);app.exit(1)}}
}
if(!app.requestSingleInstanceLock()){app.quit()}else{app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.show();win.focus()}});app.whenReady().then(main).catch(e=>{if(smoke)console.error(e);else dialog.showErrorBox('Não foi possível iniciar o EMOTION',e.message+'\nFeche outra instância ou libere a porta 18765.');app.exit(1)});app.on('window-all-closed',()=>app.quit());app.on('before-quit',()=>{local?.close();lan?.close()})}

// Controles nativos do Electron no Windows. O restante do cliente é do projeto.
function comTopoDesktop(options) {
  if (process.platform !== 'win32') return new BrowserWindow(options);
  const w = new BrowserWindow({...options,titleBarStyle:'hidden',
    titleBarOverlay:{color:'#00000000',symbolColor:'#f1f5fb',height:32}});
  const shape = () => {
    if (w.isDestroyed() || typeof w.setShape !== 'function' || w.isMinimized()) return;
    if (w.isMaximized() || w.isFullScreen()) { w.setShape([]); return; }
    const [width,height] = w.getSize();
    const radius = Math.min(14,Math.floor(width/2),Math.floor(height/2));
    const rows = [];
    for (let y=0; y<radius; ++y) {
      const x = Math.round(radius-Math.sqrt(radius*radius-(radius-y-.5)**2));
      rows.push({x,y,width:width-2*x,height:1});
    }
    rows.push({x:0,y:radius,width,height:height-radius});
    w.setShape(rows);
  };
  for (const event of ['resize','maximize','unmaximize','restore','enter-full-screen','leave-full-screen','ready-to-show']) w.on(event,shape);
  shape();
  w.webContents.on('dom-ready', () => {
    if (w.isDestroyed()) return;
    w.webContents.insertCSS(`
      @media screen {
        .workspace-top {box-sizing:border-box!important;padding-right:max(148px,calc(100vw - env(titlebar-area-width, 100vw) - env(titlebar-area-x, 0px)))!important;
          -webkit-app-region:drag;app-region:drag;flex-wrap:wrap}
        .workspace-top :is(button,a,input,select,textarea,label,nav,[onclick],[role=button],[tabindex],[contenteditable],canvas) {
          -webkit-app-region:no-drag;app-region:no-drag}
        html:fullscreen .workspace-top {padding-right:initial!important}
      }`).catch(e=>console.warn('Topo da janela',e.message));
  });
  return w;
}
