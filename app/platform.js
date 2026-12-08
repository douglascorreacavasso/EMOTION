(()=>{'use strict';// No automatic downloads and no automatic redirection on mobile.
if(navigator.userAgent.includes('EMOTIONDesktop/')){document.querySelectorAll('.desktop-download').forEach(a=>a.hidden=true);document.querySelector('.platforms')?.setAttribute('hidden','');return;}
const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent);
if(mobile){document.querySelectorAll('.desktop-download').forEach(a=>a.hidden=true);document.querySelector('.platforms > div:first-child')?.setAttribute('hidden','');}
})();
