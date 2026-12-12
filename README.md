# FitQuest

A personal fitness quest: each day's training session and calorie target become missions that earn
points, weekly and monthly goals add bonuses, milestones unlock once, and points buy treats you set
yourself.

- **Today:** today's three missions, week and month progress, the week plan, level and next treat.
- **Calories:** type in the day's total from your food app; see it against the goal and the week.
- **Log:** record a run, walk, cycle, lifting session, calories or a weigh-in, with a points preview.
- **Goals:** daily, weekly, monthly and milestone goals with progress.
- **Rewards:** treats to work towards and cash in.

Everything is stored on the device (browser local storage). There is no account or server.

## Screens

| Today                                           | Calories                                              | Log                                         | Goals                                           | Rewards                                             |
| ----------------------------------------------- | ----------------------------------------------------- | ------------------------------------------- | ----------------------------------------------- | --------------------------------------------------- |
| ![Today](docs/screenshots/today-light.png)      | ![Calories](docs/screenshots/calories-light.png)      | ![Log](docs/screenshots/log-light.png)      | ![Goals](docs/screenshots/goals-light.png)      | ![Rewards](docs/screenshots/rewards-light.png)      |
| ![Today, dark](docs/screenshots/today-dark.png) | ![Calories, dark](docs/screenshots/calories-dark.png) | ![Log, dark](docs/screenshots/log-dark.png) | ![Goals, dark](docs/screenshots/goals-dark.png) | ![Rewards, dark](docs/screenshots/rewards-dark.png) |

Screenshots use sample data.

## Getting started

```bash
npm install
npm start          # http://localhost:4200, best viewed at phone width
npm test -- --watch=false
npm run lint
npm run build
```

See [CLAUDE.md](CLAUDE.md) and [docs/](docs/) for how the code is organised.

## Install on an iPhone

FitQuest runs as a Home Screen web app, so no Mac or App Store is needed.

1. Every push to `main` publishes the app to GitHub Pages
   (`.github/workflows/deploy.yml`). Turn this on once in **Settings → Pages → Source: GitHub
   Actions**.
2. On the iPhone, open the Pages address in **Safari**, tap **Share → Add to Home Screen**.
3. Open FitQuest from its icon. It runs full screen and works offline.

Your data stays on the phone, in the Home Screen app's own storage. Deleting the icon deletes the
data, so use the backup buttons before you do.
