# The World Today — Friday 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/HayaMax27/makefun-news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/HayaMax27/makefun-news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

Built for the [make.fun news-image-20261204 bounty](https://make.fun/bounty/news-image-20261204): one image summing up the world's news of Friday 4 December 2026.

A one-page newspaper front page summing up Friday 4 December 2026's world
news, drawn entirely in code: a hand-written 5x7 bitmap font, simple vector
pictograms, and a hand-rolled PNG encoder. No image model, no downloaded
assets, no network at run time.

## The stories

| Story | Source |
|---|---|
| WMO: strongest El Nino on record, peak due Dec-Jan; November the first month past 2C above pre-industrial | WMO via USA Today / Le Monde, 3 Dec 2026 |
| Trump: TSMC 5th Arizona fab groundbreaking, then Reagan Defence Forum keynote (4 Dec) | AP / Reuters, 3-4 Dec 2026 |
| India: women's quota bill passes Parliament — 33% of seats from 2029; Lok Sabha to 850 | The Hindu BusinessLine, 3 Dec 2026 |
| Epstein Files Transparency Act II on Trump's desk; Senate passed it unanimously, signing uncertain | Reuters / CNN, 2-3 Dec 2026 |
| Nvidia chief Jensen Huang grilled in US Senate over China ties, after Trump restored him as CEO | Reuters, 3 Dec 2026 |
| M5.5 quake shakes Turkey's Corum province, felt in Ankara; houses damaged, no deaths | Reuters / AFAD, 3 Dec 2026 |
| UN: famine signs flashing red in the Horn of Africa; Sudan, South Sudan, Somalia need $2.8bn | UN News / AP, 2 Dec 2026 |
| Also: Apple's 2026 App Store Awards; SpiceJet flies no flights; Mercosur summit opens | 9to5Mac / NewKerala / Reuters diary, 3-4 Dec 2026 |

Stories are the events of 4 December 2026 in any time zone, plus the late
3 December (Americas) news cycle as reported on 4 December in Asia. Nothing
is invented: every headline is traceable to the reporting above.

## How to run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node 22 (standard library only). Writes `entry.png`
(1024x1024) into `$MAKEFUN_OUTPUT_DIR` (default `/output`).

## Determinism

The program uses no clock, no randomness and no network: the PNG bytes are
a pure function of the source. Two runs produce byte-identical output
(verified: two runs, same sha256).

## License

MIT — see `LICENSE`.
