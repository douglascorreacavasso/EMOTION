// node examples/emitir_evento.js BIM escutando
const crypto=require('node:crypto'),bridge=require('../app/bridge');
try{console.log(bridge.event({schema_version:1,producer:process.argv[2],event:process.argv[3]},crypto.randomBytes(16).toString('hex'),0))}catch(e){console.error(e.message);process.exitCode=1}
