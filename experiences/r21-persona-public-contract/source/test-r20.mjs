/* Native controller + AnnotationSession + native R17 anchor; no DOM or GUI simulation. */
import{createPrelocalizationController}from'./app/prelocalization-controller-r20.mjs';
import{AnnotationSession}from'./app/manual-annotations-r15.mjs';
import{suggestPattern}from'./app/anchored-pattern-r17.mjs';
import{createHash}from'node:crypto';
import{readFileSync,writeFileSync}from'node:fs';
import{performance}from'node:perf_hooks';
const H=b=>createHash('sha256').update(b).digest('hex'),SUB='synthetic-fictional-lcd',checks={},t0=performance.now();
const check=(k,v)=>{checks[k]=Boolean(v);if(!v)throw Error(k)};
const refuse=async(fn)=>{try{await fn();return false}catch{return true}};
function fixture(variant=0,shift=0,second=false){
 const width=270,height=190,data=new Uint8ClampedArray(width*height*4);
 const palettes=[[[50,74,91],[147,116,169],[218,208,142],[32,58,76]],[[83,48,67],[166,124,89],[60,113,139],[237,224,169]],[[35,88,96],[91,148,191],[193,209,151],[52,40,74]]];
 const [bg,ch,lcd,ink]=palettes[variant%3];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set([...bg.map(v=>v+Math.floor(3*Math.sin(x*.08)+3*Math.cos(y*.12))),255],(y*width+x)*4);
 function draw([x,y,w,h],c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)data.set([...c,255],(yy*width+xx)*4)}
 const x=35+variant%4+shift,y=37+variant%3,b=[x,y,101,88],v=[x+17,y+16,68,42];
 draw(b,ch);draw(v,lcd);draw([v[0]+16,v[1]+12,7,9],ink);draw([v[0]+44,v[1]+13,7,9],ink);draw([v[0]+27,v[1]+30,13,4],ink);
 if(second){const q=[176,52,62,38];draw(q,lcd);draw([q[0]+14,q[1]+10,6,7],ink);draw([q[0]+41,q[1]+10,6,7],ink)}
 return{width,height,data}
}
function rig(i,second=false){
 let f=fixture(i,0,second),session=new AnnotationSession({name:'QA-only-'+i,bytes:f.data.length,width:f.width,height:f.height,duration:3,sha256:H(f.data)});
 let generation=1,time=.25,declared=true,consent=true,paused=true,enabled=true,ready=true,sourceMatched=true,anchor=null,installed=0,captures=0;
 const snapshot=()=>JSON.stringify(session.export());
 const readContext=()=>{const rows=session.current(time);return{session,generation,sourceHash:session.source.sha256,time,annotationState:JSON.stringify(rows),consent,declared,eligible:paused&&enabled&&ready&&sourceMatched&&!anchor&&!rows.some(a=>['body','visor'].includes(a.role))}};
 const controller=createPrelocalizationController({readContext,capture:()=>{captures++;return f},installAnchor:(a,t)=>{if(!readContext().eligible||t!==time)throw Error('stale sink');anchor=a;installed++}});
 return{controller,get session(){return session},snapshot,get frame(){return f},get anchor(){return anchor},get installed(){return installed},get captures(){return captures},set(k,v){
  if(k==='generation')generation=v;else if(k==='time')time=v;else if(k==='declared')declared=v;else if(k==='consent')consent=v;else if(k==='paused')paused=v;else if(k==='enabled')enabled=v;else if(k==='ready')ready=v;else if(k==='sourceMatched')sourceMatched=v;else if(k==='frame')f=v;else if(k==='session')session=v;else throw Error(k)
 }};
}
let q=rig(20);q.set('declared',false);check('undeclared_refused_without_capture',await refuse(()=>q.controller.propose())&&q.captures===0&&q.installed===0);
q=rig(21);const initial=q.snapshot(),pixels=H(q.frame.data),p=await q.controller.propose();check('draft_only_two_boxes',p.state==='draft'&&p.annotations.length===2&&q.controller.preview().annotations.length===2&&q.installed===0&&q.snapshot()===initial&&H(q.frame.data)===pixels);
check('explicit_confirmation_required',await refuse(()=>q.controller.confirm())&&q.installed===0);
q.controller.cancel();check('cancel_has_no_anchor_and_no_draft',!q.controller.preview()&&await refuse(()=>q.controller.confirm({confirmed:true}))&&q.installed===0&&q.snapshot()===initial);
q=rig(22);const before=q.snapshot();check('fresh_draft', (await q.controller.propose()).state==='draft');const ok=await q.controller.confirm({confirmed:true});check('native_anchor_installed_once',ok.state==='anchored-volatile'&&q.installed===1&&q.anchor.templates.body&&q.anchor.templates.visor&&!q.controller.preview());check('native_session_not_persisted',q.snapshot()===before&&q.session.past.length===0);
const tracked=suggestPattern(q.anchor,fixture(22,3),q.anchor.boxes);check('native_R17_handler_callable_after_confirmation',tracked.decision==='candidate'&&tracked.annotations.length===2);
check('existing_volatile_anchor_blocks_new_proposal',await refuse(()=>q.controller.propose())&&q.installed===1);
for(const [name,k,v] of [['source_generation','generation',2],['seek','time',.5],['consent','consent',false],['play','paused',false],['close','enabled',false],['not_ready','ready',false],['source_url','sourceMatched',false],['declaration','declared',false]]){
 q=rig(23);await q.controller.propose();q.set(k,v);check('stale_'+name+'_refused',await refuse(()=>q.controller.confirm({confirmed:true}))&&q.installed===0&&!q.controller.preview())
}
q=rig(24);await q.controller.propose();q.set('frame',fixture(24,1));check('same_time_changed_pixels_rejected',await refuse(()=>q.controller.confirm({confirmed:true}))&&q.installed===0&&!q.controller.preview());
q=rig(25);await q.controller.propose();q.session.set(.25,{role:'body',status:'visible',shape:'rect',points:[[.1,.1],[.6,.7]]});const edited=q.snapshot();check('native_manual_annotation_blocks_overwrite',await refuse(()=>q.controller.confirm({confirmed:true}))&&q.snapshot()===edited&&q.installed===0);
q.session.undo();check('native_manual_undo_preserved',q.session.current(.25).length===0);q.session.redo();check('native_manual_redo_preserved',q.session.current(.25).length===1);
q=rig(26);const s=q.snapshot();let race=q.controller.propose();q.controller.cancel();check('cancel_during_digest_no_late_draft',await refuse(()=>race)&&q.installed===0&&!q.controller.preview()&&q.snapshot()===s);
q=rig(27);await q.controller.propose();race=q.controller.confirm({confirmed:true});q.set('generation',2);check('source_race_during_confirm_no_late_install',await refuse(()=>race)&&q.installed===0&&!q.controller.preview());
q=rig(28);await q.controller.propose();race=q.controller.confirm({confirmed:true});q.controller.cancel();check('cancel_race_during_confirm_no_late_install',await refuse(()=>race)&&q.installed===0&&!q.controller.preview());
q=rig(29,true);const abstain=await q.controller.propose();check('new_second_visor_abstains',abstain.state==='abstain'&&q.installed===0&&!q.controller.preview());
q=rig(30);await q.controller.propose();const changed=new AnnotationSession({name:'QA-replaced',bytes:q.frame.data.length,width:q.frame.width,height:q.frame.height,duration:3,sha256:H(fixture(31).data)});q.set('session',changed);check('session_identity_changed_refused',await refuse(()=>q.controller.confirm({confirmed:true}))&&q.installed===0);
q=rig(31);const draft=await q.controller.propose();draft.annotations[0].points[0]=[0,0];check('external_preview_copy_not_mutable',q.controller.preview().annotations[0].points[0][0]>0);
const proof={schema:'emotion.r20.controller.qa/1',checks,elapsed_seconds:(performance.now()-t0)/1000,native_track_new_frame:tracked.decision,source_sha256:{controller:H(readFileSync('app/prelocalization-controller-r20.mjs')),ui_candidate:H(readFileSync('app/manual-annotations-ui-r15.mjs')),r18:H(readFileSync('app/prelocalize-r18.mjs')),r19:H(readFileSync('app/ambiguity-r19.mjs')),r17:H(readFileSync('app/anchored-pattern-r17.mjs'))},limits:'Native controller, new RGBA synthetic fixtures and AnnotationSession/R17 calls; no UI browser, storage writes, media, persona or installed version.'};
writeFileSync('proof-r20-r21-retest.json',JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({checks,passed:Object.values(checks).filter(Boolean).length,elapsed:proof.elapsed_seconds,native_track:tracked.decision,source:proof.source_sha256}));
