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
> lubang & angkot. Makin lama makin ngebut.

("Make a tiny browser game, one HTML file, no library: you're an online-motorbike-taxi rider weaving through Jakarta
traffic, pick up passengers, dodge potholes and angkot minibuses. It keeps getting faster.")

## The game

`game/index.html` is the whole game, as the agent wrote it from that prompt: one canvas, no library, no network.
Steer with ← → (or A/D, or tap the left/right half of the screen). Passengers waving "ORDER!" pay a fare that grows
with a combo; potholes slow you and break the combo; an angkot, a car or a bajaj costs a life. The traffic speeds up
the longer you ride.

Open `game/index.html` in a browser to play. URL options: `?seed=N` (the traffic's seed), `?auto=1` (the autopilot
rides), `?manual=1` (no animation loop; the page is stepped with `GAME.advance(seconds)`, as the video renderer does).
