'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('emotionWindowShell',Object.freeze({
 menu:()=>ipcRenderer.invoke('emotion-shell:window-action','menu'),
 minimize:()=>ipcRenderer.invoke('emotion-shell:window-action','minimize'),
 toggleMaximize:()=>ipcRenderer.invoke('emotion-shell:window-action','maximize'),
 close:()=>ipcRenderer.invoke('emotion-shell:window-action','close'),
 resizeBy:(dx,dy)=>ipcRenderer.invoke('emotion-shell:window-action','resize',dx,dy)
}));
