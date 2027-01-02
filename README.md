# SB Reader

[![Live site](https://img.shields.io/badge/live%20site-sbreader.org-5b8cff)](https://sbreader.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-35c281)](LICENSE)
[![CI](https://github.com/UnweidlyKhan349/sbreader/actions/workflows/ci.yml/badge.svg)](https://github.com/UnweidlyKhan349/sbreader/actions/workflows/ci.yml)

Free practice for the **National Science Bowl** and other Science Bowl tournaments, for high school and middle school teams. **[Open SB Reader →](https://sbreader.org/)**

**Current question bank: 113,036 questions from 118 sets** (61,108 tossups / 51,928 bonuses; 69,259 short answer / 43,777 multiple choice), including **633 visual questions** whose figures (639 images) are shown with the question. Every question links to where it's published, and 66,683 of those links open the packet at the question's page or line.

| Subject | Questions |
|---|---|
| Biology | 24,409 |
| Earth & Space | 23,437 |
| Physics | 21,452 |
| Math | 18,145 |
| Chemistry | 21,088 |
| Energy | 4,505 |

## Features

- **Play**: questions are read out at your speed, you buzz and type, and your answer is graded automatically.
- **Multiplayer**: buzz against friends in an online room, with a room list, live scores and chat.
- **Database**: search every question by text, answer, subject, tournament or type.
- **Set List**: every tournament round by round, with the packet's own text and a link to the source.
- **Accounts (optional)**: statistics, graphs and starred questions. Without one, stars are kept on your device.

No account or install needed.

## Run it locally

SB Reader is plain HTML, CSS and JavaScript with no build step.

```bash
git clone https://github.com/UnweidlyKhan349/sbreader.git
cd sbreader
python3 -m http.server 8000
# open http://localhost:8000/
```

Tests need Node (see `package.json`):

```bash
npm install
npm test            # unit tests
npm run test:e2e    # browser tests (Playwright)
```

## How it works

The questions are JSON files in `data/bank/`, one per tournament. The pages load them directly, and all grading happens in the browser (`js/answer-check.js`). Multiplayer is peer to peer ([PeerJS](https://peerjs.com)). Accounts, the room list and question reports use [Supabase](https://supabase.com). The site is deployed to GitHub Pages from `main` once the tests pass.

## Documentation

| | |
|---|---|
| [Policies](docs/POLICIES.md) | Which questions are included, how they may be changed, and what counts as right |
| [Answer grading](docs/GRADING.md) | Every grading rule, with examples |
| [Text conventions](docs/TEXT-CONVENTIONS.md) | How questions, math and answers are written |
| [Technical reference](docs/REFERENCE.md) | Pages, code, data format, accounts, deploying, tests, known limitations |
| [Question counts](docs/tournaments.md) | Questions in each tournament |
| [Data history](docs/data-history.md) | Where the questions came from and how they were cleaned |
| [Changelog](CHANGELOG.md) | What changed on the site |

## Contributing

Found a wrong answer or a typo? Use **Report** on the question itself, or open an issue. Before changing code or questions, read the [policies](docs/POLICIES.md).

## Credits

Created by **Henry Lu** ([UnweidlyKhan349](https://github.com/UnweidlyKhan349)). The questions belong to the people and tournaments that wrote them, and every question links to its source.

## License

The site's code is released under the [MIT License](LICENSE). Bootstrap's stylesheet (`css/bootstrap.min.css`, with its licence header) and the libraries it loads from the jsDelivr CDN have their own (MIT) licenses: [Bootstrap](https://github.com/twbs/bootstrap), [PeerJS](https://github.com/peers/peerjs), [supabase-js](https://github.com/supabase/supabase-js) and [Chart.js](https://github.com/chartjs/Chart.js) (the Graphs page).

The questions and figures in `data/` are not covered by it: they come from the tournament packets listed in [docs/tournaments.md](docs/tournaments.md) and belong to their writers and tournaments.
