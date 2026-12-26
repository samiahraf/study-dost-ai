# Study Dost AI

Try it here: https://samiahrafnirob.com/study-dost/

Study Dost AI is a small study tool I built for myself. You type in a STEM concept and it explains it in three different ways at once: step by step, with a real-world analogy, and with a visual cue you can picture. The idea is simple — if one explanation does not click, one of the other two might.

## Why I built it

I kept getting stuck on SSC and HSC science and maths. The textbook would explain a concept one way, and if that way did not make sense to me, I was stuck. I wanted something that would try the same idea from a few different angles instead of repeating the same paragraph.

That is what this does. It is not a replacement for studying, it is the thing I open when I am stuck on one topic.

## What it does

- Explains a concept three ways: step-by-step, analogy, and visual cue.
- Makes practice problems at three levels: easy, medium, and hard. Hard is meant to feel like HSC, JEE, or NEET level.
- Has an "explain like I'm 10" mode for when even the normal explanation is too much.
- Adjusts to your curriculum: Bangladesh (NCTB, SSC, HSC, creative questions), India (NCERT, CBSE, JEE, NEET), or international.
- Keeps a small gamified layer on top: XP, levels, badges, daily streaks, and a pet mascot. I added it because I kept quitting after two days without it.
- Saves your explanations and history in the browser, so you can come back to them.
- Voice input and text-to-speech, maths rendered with KaTeX, and code shown with syntax highlighting. There are five themes, midnight is the default.

## How it works

The frontend is plain HTML, CSS, and JavaScript. The backend is Python with FastAPI. When you ask a question, the backend sends it to DeepSeek-V3 through Featherless, then sends the answer back as JSON.

I split it like that on purpose. The frontend can live on any static host, and the API key never leaves the backend — it stays in a `.env` file that is not committed.

The live site runs with the frontend on a static host and the backend reached over HTTPS through a Cloudflare Tunnel.

## How to run it

You need Python 3.10+ and a free Featherless API key.

Backend:

```bash
git clone https://github.com/samiahraf/study-dost-ai.git
cd study-dost-ai/backend
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# open .env and paste your FEATHERLESS_API_KEY
python main.py
```

The backend runs at http://localhost:8000, with docs at http://localhost:8000/docs.

Frontend:

```bash
cd ../frontend
# in config.js, set API_BASE to "http://localhost:8000"
python -m http.server 5500
```

Then open http://localhost:5500.

The `.env` file also has optional backup Featherless keys, an optional `APP_API_KEY`, and `ALLOWED_ORIGINS` for CORS. The defaults allow `https://samiahrafnirob.com` and `http://localhost:5500`.

## What I learned

Mostly, that the hard part was not the AI call. It was the boring stuff around it: keeping the API key off the frontend, handling a failed API call without the page breaking, and making the thing usable on a phone.

I also learned that a feature I think is clever — like the pet mascot — matters less than the basics working every time: ask a question, get a clear answer, find it again later.

## What is still rough

- There are no user accounts yet, so everything is saved in your own browser. If you clear it, your history is gone.
- There is no Bengali interface yet, even though a lot of the users I had in mind study in Bengali.
- If the API is slow, the page now stops waiting after a minute and offers a Try again button instead of hanging. If a key runs out, the backend switches to the backup keys in the config on its own.

These are the things I would fix next, before adding anything new.

## If something goes wrong

If the page says the service is busy, the AI provider is rate-limiting requests or is down. Wait a few seconds and press Try again. Your question and history stay on the page, so you do not lose anything by retrying.

If it says it took too long, the answer did not arrive within a minute. That also covers an answer that started arriving but never finished. That is usually the connection, so check that first, then press Try again.

Running it yourself, set `FEATHERLESS_API_KEY` in `backend/.env`. You can also set `FEATHERLESS_API_KEY_BACKUP` and `FEATHERLESS_API_KEY_BACKUP_2` if you have spare keys. If one key is rejected, rate-limited or just too slow, the backend moves on to the next one instead of retrying it. The whole chain gives up within 45 seconds by default, so it answers before the page stops waiting at a minute. If you change how long the page waits, set `RETRY_BUDGET_SECONDS` in `backend/.env` to match (keep it under the page wait); a missing, unreadable, non-positive or non-finite value (such as `inf`) falls back to 45.

The tests for this are in `backend/tests`. Run `python3 -m unittest discover -s backend/tests` and they cover the key fallover and the timeout behaviour without needing a real API key. The page-side wait has a small test of its own. Run `node --test frontend/tests/app.test.mjs` and it checks that the page stops waiting after a minute, even if the answer had started arriving, and asks you to try again. It also covers the problem list the server sends back when what you typed is not valid. You see those problems in plain words, not raw JSON — whether the server sends each one as a plain sentence or as an object with a message.

## License

MIT — see LICENSE. You are free to use it and change it.

Made by Sami Ahraf Nirob — https://samiahrafnirob.com
