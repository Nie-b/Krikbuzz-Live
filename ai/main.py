import os, re, json, httpx
from fastapi import FastAPI, Request
app = FastAPI()
KEY = os.getenv("GROQ_API_KEY"); MODEL = os.getenv("LLM_MODEL", "llama-3.1-8b-instant")

async def llm(system, user, tokens=120):
    if not KEY: return None
    try:
        async with httpx.AsyncClient(timeout=6) as c:
            r = await c.post("https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {KEY}"},
                json={"model": MODEL, "temperature": 0.2, "max_tokens": tokens,
                      "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]})
            return r.json()["choices"][0]["message"]["content"].strip()
    except Exception:
        return None

@app.get("/health")
def health(): return {"status": "ok"}

@app.post("/commentary")
async def commentary(req: Request):
    b = (await req.json())["ball"]
    keep = {k: b.get(k) for k in ("overs", "batter", "bowler", "runs", "extra", "wicket", "total", "wkts")}
    t = await llm("You are a cricket commentator. Write ONE short exciting line (max 25 words) using ONLY the facts in the JSON. Do not add any number or name not present.", json.dumps(keep))
    if not t:
        if b["wicket"]: t = f"OUT! {b['bowler']} strikes and {b['batter']} has to walk back. {b['total']}/{b['wkts']}."
        elif b.get("extra") == "wd": t = f"Wide from {b['bowler']}, one extra run."
        elif b.get("extra") == "nb": t = f"No ball from {b['bowler']}, {b['runs']} added."
        elif b["runs"] == 6: t = f"SIX! {b['batter']} launches {b['bowler']} into the stands."
        elif b["runs"] == 4: t = f"FOUR! {b['batter']} finds the gap off {b['bowler']}."
        elif b["runs"] == 0: t = f"Dot ball, {b['bowler']} keeps {b['batter']} quiet."
        else: t = f"{b['batter']} takes {b['runs']} off {b['bowler']}."
    return {"text": t.split("\n")[0].strip().strip('"')}

BAD = re.compile(r"\b(fuck\w*|shit\w*|bitch\w*|bastard|asshole|idiot|stupid|kill yourself|hate you|trash)\b", re.I)
@app.post("/moderate")
async def moderate(req: Request):
    text = str((await req.json()).get("text", ""))
    if not text.strip(): return {"blocked": False}
    if BAD.search(text): return {"blocked": True}
    v = await llm("You moderate a cricket fan chat. Reply with exactly BLOCK if the message contains abuse, harassment, slurs or threats; otherwise reply OK. Banter about teams is OK.", text)
    return {"blocked": bool(v and v.upper().startswith("BLOCK"))}

NO = "I can't answer that from the match data I have."

@app.post("/ask")
async def ask(req: Request):
    j = await req.json()
    raw_q = str(j.get("question", "")).strip()
    q = raw_q.lower()
    d = j.get("data", {})

    if not raw_q:
        return {"answer": NO}

    bt = d.get("batters", [])
    bw = d.get("bowlers", [])
    sc = d.get("currentScore", {})

    # Current innings questions: answer directly from scoreboard
    if re.search(r"how many wickets|wickets fallen|wickets lost|current innings.*wicket", q):
        if sc and "wickets" in sc:
            return {"answer": f"{sc['wickets']}"}
        return {"answer": NO}

    if re.search(r"how many runs|current score|current scorecard", q):
        if sc and "runs" in sc:
            return {"answer": f"{sc['runs']}/{sc['wickets']}"}
        return {"answer": NO}

    # Other questions use the LLM with match data only
    t = await llm(
        "Answer the cricket question using ONLY the JSON data. "
        "Quote numbers exactly as given, never invent or estimate any. "
        "If the data cannot answer, reply exactly: " + NO,
        f"DATA: {json.dumps(d)}\nQUESTION: {raw_q}"
    )
    if t:
        return {"answer": t}

    if re.search(r"top scorer|most runs|highest scorer", q) and bt:
        return {"answer": f"{bt[0]['name']} has the most runs: {bt[0]['runs']} off {bt[0]['balls']} balls."}

    if re.search(r"six", q) and bt:
        x = max(bt, key=lambda b: b["sixes"])
        return {"answer": f"{x['name']} has the most sixes: {x['sixes']}."}

    if re.search(r"four|boundar", q) and bt:
        x = max(bt, key=lambda b: b["fours"])
        return {"answer": f"{x['name']} has the most fours: {x['fours']}."}

    if re.search(r"wicket|bowler", q) and bw:
        return {"answer": f"{bw[0]['name']} has the most wickets: {bw[0]['wickets']}."}

    if re.search(r"score|runs|run rate|overs", q) and sc:
        return {"answer": f"Innings {sc['innings']}: {sc['runs']}/{sc['wickets']} after {sc['overs']} overs, run rate {sc['runRate']}."}

    return {"answer": NO}

@app.post("/summary")
async def summary(req: Request):
    d = await req.json()
    t = await llm("You summarise a cricket innings. Using ONLY the JSON facts, reply with a JSON array of exactly 3 short highlight strings, nothing else. Never invent numbers.", json.dumps(d), 250)
    try:
        h = json.loads(t); assert isinstance(h, list) and len(h) == 3 and all(isinstance(x, str) for x in h)
        return {"highlights": h}
    except Exception:
        pass
    tb = d["topBatters"][0] if d.get("topBatters") else None; bw = d["topBowlers"][0] if d.get("topBowlers") else None
    return {"highlights": [
        f"{tb['name']} top-scored with {tb['runs']} off {tb['balls']} balls." if tb else "No batting data.",
        f"{bw['name']} led the bowlers with {bw['wickets']} wickets." if bw else "No bowling data.",
        f"Innings {d['innings']} closed on {d['runs']}/{d['wickets']} with {d['fours']} fours and {d['sixes']} sixes."]}

@app.post("/assistant")
async def assistant(req: Request):
    j = await req.json()
    msg = str(j.get("message", "")).strip()
    q = msg.lower()
    ctx = j.get("context", {}) or {}
    sc = ctx.get("currentScore", {}) or {}
    sys_prompt = (
        "You are Krikbuzz Assistant, a friendly, concise AI helper inside the Krikbuzz Live cricket app. "
        "Help users with normal conversation, FAQs, navigation (Home /, Live Match /live, Innings & Leaderboard /recap, Sign Up/In /auth), "
        "features (0-5 / 6-10 / 11+ over predictions with 10/3/0 points, fan chat with 5 msg/10s rate limit & AI moderation, "
        "Ask the Match with voice input, wicket push alerts, offline PWA scorecard, Redis pub/sub scaling, AI innings summaries), "
        "and general cricket rules. If asked about live numbers, quote ONLY numbers present in CONTEXT. Keep replies under 80 words."
    )
    t = await llm(sys_prompt, f"CONTEXT: {json.dumps(ctx)}\nUSER: {msg}", tokens=180)
    if t:
        return {"reply": t}
    if re.search(r"^(hi|hello|hey|good morning|good evening|yo|sup)\b", q):
        return {"reply": "Hey! I'm your Krikbuzz Assistant. I can help you navigate the app, explain predictions and scoring, answer FAQs, or chat about cricket. What can I help you with?"}
    if re.search(r"predict|bucket|points|score an over|scoring", q):
        return {"reply": "Before each over starts, pick a run bracket (0–5, 6–10, or 11+). Exact match earns 10 pts, an adjacent bracket earns 3 pts, otherwise 0 pts. One prediction per fan per over, locked when the over begins."}
    if re.search(r"chat|rate limit|moderat|block|422|429", q):
        return {"reply": "Fan chat is realtime and AI-moderated. Abusive messages are blocked with HTTP 422, and the rate limit is 5 messages per 10 seconds (HTTP 429)."}
    if re.search(r"voice|mic|speech|speak", q):
        return {"reply": "On the Live Match page, click the microphone button inside 'Ask the Match' to ask questions by voice. You can also click 'Read' to hear the answer spoken aloud (supported browsers)."}
    if re.search(r"notif|alert|wicket", q):
        return {"reply": "Click the Alerts bell button in the top header to enable browser push notifications for wickets. Even without OS permissions, you'll still see live in-app wicket toast banners."}
    if re.search(r"offline|pwa|install|cache", q):
        return {"reply": "Krikbuzz Live is an installable PWA! A Service Worker caches the app shell and your latest scorecard snapshot so you can still view the scorecard when offline."}
    if re.search(r"redis|scale|g1|websocket|reconnect|missed", q):
        return {"reply": "For G1 scaling, Redis pub/sub fans out broadcasts across 2+ API instances while a Redis lock elects one simulator leader. On reconnect, clients pass ?since=<seq> to replay missed balls in order before live ones."}
    if re.search(r"score|overs|run rate|current", q) and sc.get("runs") is not None:
        return {"reply": f"Current match status: Innings {sc.get('innings', 1)} is {sc.get('runs')}/{sc.get('wickets')} after {sc.get('overs', '0.0')} overs (RR {sc.get('runRate', 0)})."}
    if re.search(r"thank|thanks|bye|cool|awesome|great", q):
        return {"reply": "You're welcome! Enjoy the match and good luck with your next-over predictions."}
    return {"reply": "I can help with Krikbuzz features (predictions, leaderboard, chat rules, voice Ask the Match, wicket alerts, offline PWA), cricket rules, or navigation (/live, /recap, /auth). What would you like to know?"}
