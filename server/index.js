require('dotenv').config();
const express=require('express'),cors=require('cors'),http=require('http'),mongoose=require('mongoose'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),{WebSocketServer}=require('ws');
const {Schema,model}=mongoose;
const SECRET=process.env.JWT_SECRET||'dev-secret',AI=process.env.AI_URL||'http://localhost:8000',ADMIN=(process.env.ADMIN_EMAIL||'').toLowerCase();
const M='demo',{B,bucketOf,overStr,pointsFor}=require('./lib'),Redis=process.env.REDIS_URL?require('ioredis'):null;
const User=model('User',new Schema({email:{type:String,unique:true},name:String,pass:String,role:{type:String,default:'fan'}}));
const bs=new Schema({matchId:String,seq:Number,innings:Number,over:Number,legal:Boolean,batter:String,bowler:String,runs:Number,extra:{type:String,default:null},wicket:Boolean,total:Number,wkts:Number,overs:String,commentary:String});
bs.index({matchId:1,seq:1},{unique:true});bs.index({matchId:1,innings:1,over:1});
const Ball=model('Ball',bs);
const ps=new Schema({matchId:String,user:Schema.Types.ObjectId,innings:Number,over:Number,bucket:String,points:{type:Number,default:0},scored:{type:Boolean,default:false}});
ps.index({matchId:1,user:1,innings:1,over:1},{unique:true});
const Pred=model('Pred',ps);
const Chat=model('Chat',new Schema({matchId:String,user:Schema.Types.ObjectId,name:String,text:String,at:{type:Date,default:Date.now}}));

const app=express();app.use(cors(),express.json({limit:'20kb'}));
const server=http.createServer(app),wss=new WebSocketServer({server,path:'/ws'});
const auth=role=>async(req,res,next)=>{try{const p=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),SECRET);const u=await User.findById(p.id);if(!u)throw 0;req.user=u}catch{return res.status(401).json({error:'unauthorized'})}
  if(role&&req.user.role!==role)return res.status(403).json({error:'forbidden'});next()};
const wrap=f=>(q,s,n)=>f(q,s,n).catch(e=>{console.error(e);s.status(500).json({error:'server error'})});
const tok=u=>({token:jwt.sign({id:u._id},SECRET,{expiresIn:'7d'}),user:{id:u._id,email:u.email,name:u.name,role:u.role}});

// ---- realtime hub
const rooms=new Map();
const ID=Math.random().toString(36).slice(2),pub=Redis&&new Redis(process.env.REDIS_URL),sub=Redis&&new Redis(process.env.REDIS_URL);
if(pub)pub.on('error',e=>console.error('redis-pub',e.message));
if(sub)sub.on('error',e=>console.error('redis-sub',e.message));
function broadcast(msg,m=M){local(msg,m);if(pub)pub.publish('kb',JSON.stringify({id:ID,m,msg})).catch(()=>{})}
if(sub){sub.subscribe('kb');sub.on('message',(c,raw)=>{try{const x=JSON.parse(raw);if(x.id===ID)return;sync(x.msg);local(x.msg,x.m)}catch{}})}
function local(msg,m=M){const s=JSON.stringify(msg);for(const ws of rooms.get(m)||[]){if(ws.ready)ws.send(s);else ws.buf.push(msg)}}
wss.on('connection',async(ws,req)=>{
  const q=new URL(req.url,'http://x').searchParams,m=q.get('matchId')||M;let last=q.has('since')?Math.max(0,+q.get('since')||0):null;
  ws.buf=[];ws.ready=false;if(!rooms.has(m))rooms.set(m,new Set());rooms.get(m).add(ws);
  ws.on('close',()=>rooms.get(m).delete(ws));ws.on('error',()=>{});
  try{if(last!==null){const missed=await Ball.find({matchId:m,seq:{$gt:last}}).sort({seq:1}).limit(5000).select('-_id -__v').lean();
    for(const b of missed){if(ws.readyState!==1)break;ws.send(JSON.stringify({type:'ball',...b}));last=b.seq}}}catch{}
  const pending=[...ws.buf].sort((a,b)=>a.type==='ball'&&b.type==='ball'?a.seq-b.seq:0);
  for(const x of pending){if(ws.readyState!==1)break;if(x.type!=='ball'||last===null||x.seq>last){if(x.type==='ball')last=x.seq;ws.send(JSON.stringify(x))}}
  ws.buf=[];ws.ready=true;if(ws.readyState===1)ws.send(JSON.stringify({type:'hello',seq:S.seq}));
});
setInterval(()=>{for(const set of rooms.values())for(const ws of set)if(ws.readyState===1)ws.ping()},25000);

// ---- simulator (always-live demo match)
const S={seq:0,innings:1,legal:0,runs:0,wkts:0,started:false};
const R=[0,0,0,0,1,1,1,1,2,2,3,4,4,6],pick=a=>a[Math.floor(Math.random()*a.length)];
const BAT=['Rohit','Kohli','Gill','Pant','Hardik','Jadeja','Rahul','Surya','Axar','Bumrah','Siraj'],BOWL=['Starc','Cummins','Hazlewood','Zampa','Maxwell'];
const score=()=>({matchId:M,innings:S.innings,runs:S.runs,wickets:S.wkts,overs:overStr(S.legal),runRate:S.legal?+(S.runs*6/S.legal).toFixed(2):0,seq:S.seq,predictOver:S.legal%6===0&&!S.started?Math.floor(S.legal/6):Math.floor(S.legal/6)+1});
async function scoreOver(innings,over){
  const bl=await Ball.find({matchId:M,innings,over}),tot=bl.reduce((a,b)=>a+b.runs,0);
  for(const p of await Pred.find({matchId:M,innings,over,scored:false})){p.points=pointsFor(p.bucket,tot);p.scored=true;await p.save()}
  broadcast({type:'over_scored',innings,over});
}
let busy=false;
async function bowl(){
  if(busy)return;busy=true;
  try{const over=Math.floor(S.legal/6),r=Math.random();let extra=null,runs=pick(R),w=false;
    if(r<.03){extra='wd';runs=1}else if(r<.05){extra='nb';runs=1+pick([0,1,4,6])}else if(r<.09){w=true;runs=0}
    const legal=!extra,batter=BAT[S.wkts%11];
    S.seq++;S.runs+=runs;if(w)S.wkts++;if(legal)S.legal++;S.started=true;
    const doc={matchId:M,seq:S.seq,innings:S.innings,over,legal,batter,bowler:BOWL[over%5],runs,extra,wicket:w,total:S.runs,wkts:S.wkts,overs:overStr(S.legal)};
    await Ball.create(doc);broadcast({type:'ball',...doc});
    fetch(AI+'/commentary',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ball:doc}),signal:AbortSignal.timeout(8000)})
      .then(r=>r.json()).then(async c=>{if(!c.text)return;await Ball.updateOne({matchId:M,seq:doc.seq},{commentary:c.text});broadcast({type:'commentary',seq:doc.seq,text:c.text})}).catch(()=>{});
    if(legal&&S.legal%6===0){S.started=false;await scoreOver(doc.innings,over)}
    if(S.legal>=120||S.wkts>=10){broadcast({type:'innings_end',innings:S.innings,runs:S.runs,wickets:S.wkts});summarize(S.innings,S.runs,S.wkts);S.innings++;S.legal=S.runs=S.wkts=0;S.started=false}
  }catch(e){console.error('bowl',e.message)}finally{busy=false}
}
// leader election: with several instances only one runs the simulator; others sync state from Redis messages
async function isLeader(){if(!pub)return true;if(await pub.set('kb:sim',ID,'PX',6000,'NX')==='OK')return true;if(await pub.get('kb:sim')===ID){await pub.pexpire('kb:sim',6000);return true}return false}
const tick=async()=>{try{if(await isLeader())await bowl()}catch{}};
function sync(m){if(m.type==='ball'){const[o,b]=m.overs.split('.').map(Number);Object.assign(S,{seq:m.seq,innings:m.innings,legal:o*6+b,runs:m.total,wkts:m.wkts,started:!(m.legal&&b===0)})}
  else if(m.type==='innings_end'){S.innings++;S.legal=S.runs=S.wkts=0;S.started=false}}
const Sum=model('Sum',new Schema({matchId:String,innings:Number,runs:Number,wickets:Number,fours:Number,sixes:Number,topBatter:String,topBowler:String,highlights:[String],at:{type:Date,default:Date.now}}));
async function summarize(innings,runs,wickets){try{
  const bat=await Ball.aggregate([{$match:{matchId:M,innings,extra:null}},{$group:{_id:'$batter',runs:{$sum:'$runs'},balls:{$sum:1},fours:{$sum:{$cond:[{$eq:['$runs',4]},1,0]}},sixes:{$sum:{$cond:[{$eq:['$runs',6]},1,0]}}}},{$sort:{runs:-1}}]);
  const bow=await Ball.aggregate([{$match:{matchId:M,innings}},{$group:{_id:'$bowler',wickets:{$sum:{$cond:['$wicket',1,0]}},runsConceded:{$sum:'$runs'}}},{$sort:{wickets:-1}}]);
  const fours=bat.reduce((a,b)=>a+b.fours,0),sixes=bat.reduce((a,b)=>a+b.sixes,0);
  const topBatters=bat.slice(0,3).map(b=>({name:b._id,runs:b.runs,balls:b.balls}));
  const topBowlers=bow.slice(0,2).map(b=>({name:b._id,wickets:b.wickets,runsConceded:b.runsConceded}));
  const topBatter=topBatters[0]?`${topBatters[0].name} · ${topBatters[0].runs} (${topBatters[0].balls})`:null;
  const topBowler=topBowlers[0]?`${topBowlers[0].name} · ${topBowlers[0].wickets}/${topBowlers[0].runsConceded}`:null;
  const data={innings,runs,wickets,fours,sixes,topBatters,topBowlers};
  let h;try{h=(await (await fetch(AI+'/summary',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})).json()).highlights}catch{}
  if(!Array.isArray(h)||h.length!==3)h=[`Innings ${innings} closed on ${runs}/${wickets}.`,topBatters[0]?`${topBatters[0].name} top-scored with ${topBatters[0].runs}.`:'No batting data.',`${fours} fours and ${sixes} sixes were hit.`];
  const doc={matchId:M,innings,runs,wickets,fours,sixes,topBatter,topBowler,highlights:h};
  await Sum.create(doc);broadcast({type:'innings_summary',...doc})}catch(e){console.error('summary',e.message)}}
async function init(){
  const l=await Ball.findOne({matchId:M}).sort({seq:-1});
  if(l){const [o,b]=l.overs.split('.').map(Number);Object.assign(S,{seq:l.seq,innings:l.innings,legal:o*6+b,runs:l.total,wkts:l.wkts,started:l.over===Math.floor((o*6+b)/6)&&b===0&&!l.legal||b>0});
    if(S.legal>=120||S.wkts>=10){S.innings++;S.legal=S.runs=S.wkts=0;S.started=false}}
  setInterval(tick,+process.env.BALL_MS||2800);
}

// ---- routes
app.get('/api/health',(q,s)=>s.json({status:'ok',instanceId:ID,redis:pub?pub.status:'disabled'}));
app.post('/api/auth/signup',wrap(async(req,res)=>{
  const {email,password,name}=req.body||{};
  const cleanEmail=String(email||'').trim().toLowerCase(),cleanName=String(name||'').trim();
  if(!/^\S+@\S+\.\S+$/.test(cleanEmail)||typeof password!=='string'||password.length<6||!cleanName)return res.status(400).json({error:'email, name and password (6+ chars) required'});
  if(await User.findOne({email:cleanEmail}))return res.status(409).json({error:'email already registered'});
  const u=await User.create({email:cleanEmail,name:cleanName.slice(0,40),pass:await bcrypt.hash(password,10),role:cleanEmail===ADMIN?'admin':'fan'});res.status(201).json(tok(u))}));
app.post('/api/auth/login',wrap(async(req,res)=>{
  const {email,password}=req.body||{};const u=await User.findOne({email:String(email||'').trim().toLowerCase()});
  if(!u||!(await bcrypt.compare(String(password||''),u.pass)))return res.status(401).json({error:'invalid credentials'});res.json(tok(u))}));
app.get('/api/matches',(q,s)=>s.json({matches:[{id:M,title:'Krikbuzz Demo XI vs Live Legends',status:'live',...score()}]}));
app.get('/api/matches/:id/score',(q,s)=>s.json(score()));
app.get('/api/matches/:id/balls',wrap(async(req,res)=>{
  const rawSince=req.query.since;
  const since=rawSince===undefined||rawSince===''?0:Math.max(0,parseInt(rawSince,10)||0);
  const balls=await Ball.find({matchId:req.params.id,seq:{$gt:since}}).sort({seq:1}).limit(5000).select('-_id -__v').lean();res.json({balls})}));
app.get('/api/matches/:id/predictions',auth(),wrap(async(req,res)=>{
  const preds=await Pred.find({matchId:req.params.id,user:req.user._id}).select('innings over bucket points scored -_id').lean();
  res.json({predictions:preds})}));
app.post('/api/matches/:id/predictions',auth(),wrap(async(req,res)=>{
  const {innings,over,bucket}=req.body||{},sc=score();
  if(!B.includes(String(bucket)))return res.status(400).json({error:'bucket must be 0-5, 6-10 or 11+'});
  if(innings!==sc.innings||over!==sc.predictOver)return res.status(409).json({error:'over is locked or not open for predictions'});
  try{await Pred.create({matchId:M,user:req.user._id,innings,over,bucket:String(bucket)})}catch(e){if(e.code===11000)return res.status(409).json({error:'already predicted this over'});throw e}
  res.status(201).json({ok:true,innings,over,bucket})}));
app.get('/api/matches/:id/leaderboard',wrap(async(req,res)=>{
  const agg=await Pred.aggregate([{$match:{matchId:req.params.id}},{$group:{_id:'$user',points:{$sum:'$points'},predictions:{$sum:1}}},{$sort:{points:-1}},{$limit:50}]);
  const us=Object.fromEntries((await User.find({_id:{$in:agg.map(a=>a._id)}})).map(u=>[String(u._id),u.name]));
  res.json({leaderboard:agg.map((a,i)=>({rank:i+1,userId:a._id,name:us[String(a._id)]||'Fan',points:a.points,predictions:a.predictions}))})}));
const hits=new Map();
async function limited(uid){if(pub){const k='rl:'+uid,n=await pub.incr(k);if(n===1)await pub.expire(k,10);return n>5}
  const now=Date.now(),h=(hits.get(uid)||[]).filter(t=>now-t<10000);if(h.length>=5)return true;h.push(now);hits.set(uid,h);return false}
app.get('/api/matches/:id/chat',wrap(async(req,res)=>res.json({messages:(await Chat.find({matchId:req.params.id}).sort({at:-1}).limit(50).select('-_id -__v').lean()).reverse()})));
app.post('/api/matches/:id/chat',auth(),wrap(async(req,res)=>{
  const text=String(req.body?.text||'').trim().slice(0,300);if(!text)return res.status(400).json({error:'text required'});
  if(await limited(String(req.user._id)))return res.status(429).json({error:'rate limit: 5 messages per 10 seconds'});
  let bad=/\b(fuck|shit|bitch|bastard|idiot|stupid|kill yourself|asshole)\b/i.test(text);
  try{const r=await fetch(AI+'/moderate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(5000)});bad=bad||(await r.json()).blocked===true}catch{}
  if(bad)return res.status(422).json({error:'message blocked by moderation'});
  const m=await Chat.create({matchId:req.params.id,user:req.user._id,name:req.user.name,text});
  broadcast({type:'chat',name:m.name,text:m.text,at:m.at},req.params.id);res.status(201).json({ok:true})}));
app.post('/api/matches/:id/ask',auth(),wrap(async(req,res)=>{
  const question=String(req.body?.question||'').trim().slice(0,300);if(!question)return res.status(400).json({error:'question required'});
  const batters=await Ball.aggregate([{$match:{matchId:M,extra:null}},{$group:{_id:'$batter',runs:{$sum:'$runs'},balls:{$sum:1},fours:{$sum:{$cond:[{$eq:['$runs',4]},1,0]}},sixes:{$sum:{$cond:[{$eq:['$runs',6]},1,0]}}}},{$sort:{runs:-1}},{$limit:11}]);
  const bowlers=await Ball.aggregate([{$match:{matchId:M}},{$group:{_id:'$bowler',wickets:{$sum:{$cond:['$wicket',1,0]}},runsConceded:{$sum:'$runs'},legalBalls:{$sum:{$cond:['$legal',1,0]}}}},{$sort:{wickets:-1}}]);
  const data={currentScore:score(),note:'batters/bowlers cover all innings stored so far',batters:batters.map(b=>({name:b._id,...b,_id:undefined})),bowlers:bowlers.map(b=>({name:b._id,...b,_id:undefined}))};
  try{const r=await fetch(AI+'/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question,data}),signal:AbortSignal.timeout(10000)});res.json({answer:(await r.json()).answer})}
  catch{res.json({answer:"I can't answer right now; the AI service is unavailable."})}}));
app.get('/api/matches/:id/summaries',wrap(async(req,res)=>res.json({summaries:await Sum.find({matchId:req.params.id}).sort({at:-1}).limit(5).select('-_id -__v').lean()})));
app.post('/api/assistant',wrap(async(req,res)=>{
  const message=String(req.body?.message||'').trim().slice(0,500);
  if(!message)return res.status(400).json({error:'message required'});
  const history=Array.isArray(req.body?.history)?req.body.history.slice(-6).map(h=>({role:h.role==='assistant'?'assistant':'user',content:String(h.content||'').slice(0,300)})):[];
  const context={currentScore:score(),matchId:M};
  try{
    const r=await fetch(AI+'/assistant',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message,history,context}),signal:AbortSignal.timeout(10000)});
    const j=await r.json();
    if(j?.reply)return res.json({reply:j.reply,source:'ai-service'});
  }catch{}
  return res.json({reply:`Krikbuzz Live is currently at ${context.currentScore.runs}/${context.currentScore.wickets} (${context.currentScore.overs} overs, RR ${context.currentScore.runRate}). Ask me about predictions, leaderboard points, chat rules, voice queries, wicket alerts, or how to navigate the app.`,source:'server-fallback'});
}));
app.post('/api/matches/:id/simulate',auth('admin'),wrap(async(req,res)=>{if(!(await isLeader()))return res.status(409).json({error:'not the simulator instance, retry'});await bowl();res.json({ok:true,...score()})}));

mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/krikbuzz').then(async()=>{
  await init();server.listen(process.env.PORT||4000,()=>console.log('API+WS up'))}).catch(e=>{console.error(e);process.exit(1)});
