import test from 'node:test';import assert from 'node:assert/strict';import {createFlowSession,trackFlow} from '../app/flow-r14.mjs';
function fixture(dx=0,dy=0){const width=100,height=80,data=new Uint8Array(width*height*4);for(let i=0;i<width*height;i++)data[i*4+3]=255;let rng=12345;for(let y=15;y<65;y++)for(let x=15;x<85;x++){rng=(rng*1664525+1013904223)>>>0;let v=(rng>>>24);for(let k=0;k<3;k++)data[((y+dy)*width+x+dx)*4+k]=v}return {width,height,data}}
const a={body:[15,15,70,50],visor:[35,25,30,25]};
test('explicit operator scope required',()=>assert.throws(()=>trackFlow(fixture(),fixture(),a)));
test('start requires valid nested manual ROIs',()=>{let s=createFlowSession();assert.throws(()=>s.start(fixture(),{body:[0,0,10,10],visor:a.visor},true))});
test('point flow translates independent textured fixture',()=>{let q=trackFlow(fixture(),fixture(2,2),a,{confirmed:true,subject:'fictional-screen-only'});assert.equal(q.visor.decision,'candidate');assert(Math.abs(q.visor.box[0]-37)<=1);assert(Math.abs(q.visor.box[1]-27)<=1);assert.equal(q.automaticTraining,false)});
test('loss locks; no global reacquisition; operator reset only',()=>{let s=createFlowSession(),zero={width:100,height:80,data:new Uint8Array(100*80*4)};s.start(fixture(),a,true);assert.equal(s.advance(zero).locked,true);assert.equal(s.advance(fixture()).locked,true);s.start(fixture(),a,true);assert.equal(s.advance(fixture(2,2)).locked,false)});

