# Ojol Nyelip: the agent builds a game from one prompt

[![bounty](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800/aditisstillalive/mkfn-game_from_prompt/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800/aditisstillalive/mkfn-game_from_prompt/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800)

An entry for the make.fun bounty
[The agent builds a game from one prompt](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800):
a short vertical video of an AI coding agent (Claude Code) turning one short prompt into a tiny browser game, posted
natively on X by [@postduluaja](https://x.com/postduluaja). The post is the entry, scored on
`views + 10 × (likes + reposts + quotes + replies)`.

## The prompt

> Bikin game browser kecil, 1 file HTML tanpa library: kamu ojol nyelip di macet Jakarta, ambil penumpang, hindari
> lubang & angkot, makin lama makin ngebut.

("Make a tiny browser game, one HTML file, no library: you're an online-motorbike-taxi rider weaving through Jakarta
traffic, pick up passengers, dodge potholes and angkot minibuses. It keeps getting faster.")

## The game

`game/index.html` is the whole game, as the agent wrote it from that prompt: one canvas, no library, no network.
Steer with ← → (or A/D, or tap the left/right half of the screen). Passengers waving "ORDER!" pay a fare that grows
with a combo; potholes slow you and break the combo; an angkot, a car or a bajaj costs a life. The traffic speeds up
the longer you ride.

Open `game/index.html` in a browser to play. URL options: `?seed=N` (the traffic's seed), `?auto=1` (the autopilot
rides), `?manual=1` (no animation loop; the page is stepped with `GAME.advance(seconds)`, as the video renderer does),
`?warm=N` (each run starts as if N seconds in: faster, denser traffic).

## The video, in 32.5 seconds

1. **0–3.2 s, the hook:** "Aku kasih AI 1 kalimat. Dia bikinin game.", the prompt typed into a box, and under it
   a live strip of the finished game ("spoiler"), so the payoff is on screen from the first frame.
2. **3.2–12 s, the agent at work:** the game's real source scrolling in with its line count, and the real steps of
   the session, the two that failed included (a favicon 404 the browser check caught; cars piling up in one lane).
3. **12–28.5 s, the game:** `game/index.html` itself, stepped frame by frame inside the scene with the autopilot
   riding (seed 15, warm 15): fares, combos, a crash, and a question any viewer can answer in the replies, "Game apa
   lagi yang mau aku suruh AI bikin dari 1 kalimat?".
4. **28.5 s to the end:** make.fun's referral end card from the press pack, laid over the still-running game as it
   is, with the referral code typed into its field. As the manifest asks, the game under the card blurs (28 px) and
   desaturates over 0.8 s, and the soundtrack's game cues stop where the card begins.

On-screen text is in Indonesian, for the account's followers, and its key lines sit inside the manifest's mobile
safe zone (x 120–960, y 269–1248).

## What's here

| Path | What it is |
| --- | --- |
| `game/index.html` | The game the agent built from the prompt |
| `video/ojol-nyelip.mp4` | The rendered video: 1080×1920, 30 fps, H.264 + AAC |
| `video/scene.html` | The scene: `render(t)` draws each frame and steps the game inside it |
| `video/render.mjs` | Serves the repository locally and drives Playwright's Chromium through the frames |
| `video/sound.mjs` | Synthesises the soundtrack, its coins and crashes timed to the game's real events |
| `video/build.sh` | Fetches the end card from make.fun's press manifest, renders, mixes and encodes with ffmpeg |
| `POST_TEXT.md` | The post's text (Indonesian lead-in, the bounty line, the play code) |
| `POST.json` | The post's address: [x.com/postduluaja/status/2128119643265270220](https://x.com/postduluaja/status/2128119643265270220) |
| `main.ts` | The entry program: checks that `POST.json` names a real X status address, then copies it to `/output` |

## Rebuild the video

Needs Node 22, ffmpeg and Playwright's Chromium (`PLAYWRIGHT_DIR` names a folder whose `node_modules` holds
`playwright`; `CHROMIUM` the browser binary).

    bash video/build.sh

## Run the entry program

    mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

It exits 1 and writes nothing while `POST.json` holds a placeholder or anything that is not an X status address.

## License

MIT, see [LICENSE](LICENSE).
