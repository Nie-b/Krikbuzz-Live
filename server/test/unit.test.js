const test=require('node:test'),assert=require('node:assert'),{bucketOf,overStr,pointsFor}=require('../lib');
test('bucketOf boundaries',()=>{assert.equal(bucketOf(0),'0-5');assert.equal(bucketOf(5),'0-5');assert.equal(bucketOf(6),'6-10');assert.equal(bucketOf(10),'6-10');assert.equal(bucketOf(11),'11+');assert.equal(bucketOf(36),'11+')});
test('pointsFor: 10 exact, 3 adjacent, 0 otherwise',()=>{assert.equal(pointsFor('6-10',8),10);assert.equal(pointsFor('0-5',8),3);assert.equal(pointsFor('11+',8),3);assert.equal(pointsFor('0-5',14),0);assert.equal(pointsFor('11+',2),0)});
test('overStr counts legal balls only',()=>{assert.equal(overStr(0),'0.0');assert.equal(overStr(5),'0.5');assert.equal(overStr(6),'1.0');assert.equal(overStr(119),'19.5');assert.equal(overStr(120),'20.0')});
