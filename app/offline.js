(()=>{if('serviceWorker'in navigator&&isSecureContext&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(e=>console.warn('Cache offline indisponível:',e.message))})();
