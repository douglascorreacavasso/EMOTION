import test from 'node:test';import assert from 'node:assert/strict';import {importDisplayReviews} from '../app/fictional-display-review.mjs';
const part={decision:'geometry',bbox:[.1,.1,.2,.2],aspect:2.3,ink:32};
const row={source_sha256:'a'.repeat(64),sample:2.5,decision:'geometry',box:[.1,.1,.5,.5],components:{leftEye:part,rightEye:part,mouth:part}};
const input=rows=>({schema:'emotion.fictional-display-review.v1',scope:'fictional-screen-only',rows});
test('explicit review only',()=>{assert.throws(()=>importDisplayReviews(input([row])));const r=importDisplayReviews(input([row]),{confirmed:true});assert.equal(r.counts.fullGeometry,1);assert.equal(r.lessons[0].shape.mouthWide,true);assert.equal(r.applied,false)});
test('reject and partial must not teach',()=>{const r=importDisplayReviews(input([{...row,decision:'reject'},{...row,sample:3.5,decision:'visor-only'}]),{confirmed:true});assert.equal(r.lessons.length,0);assert.equal(r.counts.rejected,1)});
test('malformed or duplicate rejected',()=>{assert.throws(()=>importDisplayReviews(input([row,row]),{confirmed:true}));assert.throws(()=>importDisplayReviews(input([{...row,box:[.9,.1,.5,.5]}]),{confirmed:true}));assert.throws(()=>importDisplayReviews({...input([row]),scope:'human'},{confirmed:true}))});
test('component ambiguity abstains',()=>{const r=importDisplayReviews(input([{...row,components:{...row.components,mouth:{decision:'abstain'}}}]),{confirmed:true});assert.equal(r.lessons.length,0)});
