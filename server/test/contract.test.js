// Contract tests against a running API: API_URL=http://localhost:4000 npm test
const test=require('node:test'),assert=require('node:assert'),WebSocket=require('ws');
const API=process.env.API_URL||'http://localhost:4000',WSU=API.replace(/^http/,'ws');
const j=async(p,o={},t)=>{const r=await fetch(API+p,{...o,headers:{'content-type':'application/json',...(t?{authorization:'Bearer '+t}:{})},body:o.body&&JSON.stringify(o.body)});return{s:r.status,b:await r.json().catch(()=>({}))}};
const mk=async()=>{const email=`t${Date.now()}${Math.random().toString(36).slice(2,6)}@test.dev`;const r=await j('/api/auth/signup',{method:'POST',body:{email,password:'secret12',name:'Tester'}});return{email,token:r.b.token,r}};
const collect=(url,n,ms=15000)=>new Promise((res,rej)=>{const out=[],ws=new WebSocket(url),t=setTimeout(()=>{ws.close();rej(new Error('timeout'))},ms);
  ws.on('message',d=>{const m=JSON.parse(d);if(m.type==='ball'){out.push(m);if(out.length>=n){clearTimeout(t);ws.close();res(out)}}});ws.on('error',rej)});
let fan;
test('health',async()=>{const r=await j('/api/health');assert.equal(r.s,200);assert.deepEqual(r.b,{status:'ok'})});
test('signup returns token+user, duplicate 409, login works, bad login 401',async()=>{fan=await mk();assert.equal(fan.r.s,201);assert.ok(fan.token);assert.equal(fan.r.b.user.role,'fan');
  assert.equal((await j('/api/auth/signup',{method:'POST',body:{email:fan.email,password:'secret12',name:'x'}})).s,409);
  const l=await j('/api/auth/login',{method:'POST',body:{email:fan.email,password:'secret12'}});assert.equal(l.s,200);assert.ok(l.b.token);
  assert.equal((await j('/api/auth/login',{method:'POST',body:{email:fan.email,password:'wrong'}})).s,401)});
test('matches lists demo',async()=>{const r=await j('/api/matches');assert.ok(r.b.matches.some(m=>m.id==='demo'))});
test('balls?since returns only later balls in order',async()=>{const sc=(await j('/api/matches/demo/score')).b;const r=await j(`/api/matches/demo/balls?since=${Math.max(0,sc.seq-5)}`);const s=r.b.balls.map(b=>b.seq);
  assert.ok(s.length>0);assert.ok(s.every((x,i)=>Number.isInteger(x)&&x>sc.seq-5&&(i===0||x>s[i-1])))});
test('websocket pushes balls with increasing integer seq',async()=>{const b=await collect(`${WSU}/ws?matchId=demo`,2);assert.ok(b[1].seq>b[0].seq);assert.equal(b[0].type,'ball')});
test('reconnect replays every missed ball in order first',async()=>{const sc=(await j('/api/matches/demo/score')).b,since=Math.max(0,sc.seq-4);
  const b=await collect(`${WSU}/ws?matchId=demo&since=${since}`,4);b.forEach((x,i)=>assert.equal(x.seq,since+1+i))});
test('admin-only simulate',async()=>{assert.equal((await j('/api/matches/demo/simulate',{method:'POST'})).s,401);assert.equal((await j('/api/matches/demo/simulate',{method:'POST'},fan.token)).s,403)});
test('predictions: validation, one per over',async()=>{
  assert.equal((await j('/api/matches/demo/predictions',{method:'POST',body:{innings:1,over:1,bucket:'0-5'}})).s,401);
  const sc=(await j('/api/matches/demo/score')).b;
  assert.equal((await j('/api/matches/demo/predictions',{method:'POST',body:{innings:sc.innings,over:sc.predictOver,bucket:'99'}},fan.token)).s,400);
  assert.equal((await j('/api/matches/demo/predictions',{method:'POST',body:{innings:sc.innings,over:sc.predictOver+5,bucket:'0-5'}},fan.token)).s,409);
  const a=await j('/api/matches/demo/predictions',{method:'POST',body:{innings:sc.innings,over:sc.predictOver,bucket:'6-10'}},fan.token);
  assert.ok([201,409].includes(a.s));if(a.s===201)assert.equal((await j('/api/matches/demo/predictions',{method:'POST',body:{innings:sc.innings,over:sc.predictOver,bucket:'0-5'}},fan.token)).s,409)});
test('leaderboard',async()=>{const r=await j('/api/matches/demo/leaderboard');assert.equal(r.s,200);assert.ok(Array.isArray(r.b.leaderboard))});
test('chat: abuse blocked with 422, normal accepted',async()=>{const u=await mk();
  assert.equal((await j('/api/matches/demo/chat',{method:'POST',body:{text:'you stupid idiot'}},u.token)).s,422);
  assert.equal((await j('/api/matches/demo/chat',{method:'POST',body:{text:'What a shot!'}},u.token)).s,201)});
test('chat rate limit: 5 per 10s',async()=>{const u=await mk();const c=[];for(let i=0;i<7;i++)c.push((await j('/api/matches/demo/chat',{method:'POST',body:{text:'Great over '+i}},u.token)).s);
  assert.equal(c.filter(x=>x===429).length,2,c.join())});
test('ask the match: answers from data, refuses unanswerable',async()=>{
  const a=await j('/api/matches/demo/ask',{method:'POST',body:{question:'Who is the top scorer?'}},fan.token);assert.equal(a.s,200);assert.ok(a.b.answer.length>0);
  const b=await j('/api/matches/demo/ask',{method:'POST',body:{question:'What is the capital of France?'}},fan.token);assert.ok(!/\d/.test(b.b.answer))});
test('innings summaries endpoint',async()=>{const r=await j('/api/matches/demo/summaries');assert.equal(r.s,200);assert.ok(Array.isArray(r.b.summaries));r.b.summaries.forEach(s=>assert.equal(s.highlights.length,3))});
