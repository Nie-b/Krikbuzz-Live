import os
os.environ.pop("GROQ_API_KEY", None)   # exercise the deterministic fallbacks
from fastapi.testclient import TestClient
from main import app
c = TestClient(app)
ball = dict(overs="1.2", batter="Kohli", bowler="Starc", runs=6, extra=None, wicket=False, total=20, wkts=1)

def test_commentary_grounded():
    t = c.post("/commentary", json={"ball": ball}).json()["text"]
    assert "Kohli" in t and "Starc" in t
def test_commentary_wicket():
    assert "OUT" in c.post("/commentary", json={"ball": {**ball, "runs": 0, "wicket": True}}).json()["text"]
def test_moderation():
    assert c.post("/moderate", json={"text": "you idiot"}).json()["blocked"] is True
    assert c.post("/moderate", json={"text": "great six!"}).json()["blocked"] is False
data = {"currentScore": {"innings": 1, "runs": 50, "wickets": 2, "overs": "6.0", "runRate": 8.33},
        "batters": [{"name": "Gill", "runs": 40, "balls": 20, "fours": 4, "sixes": 3}], "bowlers": [{"name": "Zampa", "wickets": 2, "runsConceded": 20, "legalBalls": 12}]}
def test_ask_grounded():
    assert "40" in c.post("/ask", json={"question": "Who is the top scorer?", "data": data}).json()["answer"]
def test_ask_refuses():
    a = c.post("/ask", json={"question": "Who will win the world cup?", "data": data}).json()["answer"]
    assert "can't" in a and not any(ch.isdigit() for ch in a)
def test_summary_three_highlights():
    h = c.post("/summary", json={"innings": 1, "runs": 150, "wickets": 8, "fours": 12, "sixes": 5, "topBatters": [{"name": "Gill", "runs": 60, "balls": 40}], "topBowlers": [{"name": "Zampa", "wickets": 3}]}).json()["highlights"]
    assert len(h) == 3
