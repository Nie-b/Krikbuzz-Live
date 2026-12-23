const B=['0-5','6-10','11+'];
const bucketOf=r=>r<=5?B[0]:r<=10?B[1]:B[2];
const overStr=l=>`${Math.floor(l/6)}.${l%6}`;
// 10 for the right bucket, 3 for the adjacent one, else 0
const pointsFor=(pred,runs)=>{const d=Math.abs(B.indexOf(pred)-B.indexOf(bucketOf(runs)));return d===0?10:d===1?3:0};
module.exports={B,bucketOf,overStr,pointsFor};
