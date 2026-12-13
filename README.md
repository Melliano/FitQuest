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

## Use it on an iPhone (web app)

Until the TestFlight build is set up, FitQuest runs as a web app from GitHub Pages:
**https://melliano.github.io/FitQuest/**. Every merge to `main` redeploys it
(`.github/workflows/pages.yml`). One-time setup: in the repo's **Settings > Pages**, set **Source**
to **GitHub Actions**.

To install it, open the link in **Safari**, tap **Share**, then **Add to Home Screen**. It opens
full screen with its own icon and works offline. Its data stays in Safari's storage for that home
screen app: removing the icon deletes it, so use **Back up** in Settings now and then. Data in the
web app and the TestFlight app are separate; move it across with a backup.

**Getting a new version:** the app checks for one when it opens and switches to it the next time it
opens. So after a deploy, close it fully (swipe it away), open it, wait a few seconds, then close
and open it again. It only switches once every file on the site matches the build. The workflow's
**Verify live files** job checks this after each deploy; if it fails, re-run the workflow.

## Install on an iPhone (native)

FitQuest is a native iOS app built with Capacitor. A GitHub Actions macOS runner builds it, signs it
and uploads it to TestFlight, so no Mac is needed. See [docs/ios.md](docs/ios.md) for the one-time
Apple setup and how to run a build.

Your data lives in native storage on the phone. Updating from TestFlight keeps it; deleting the app
deletes it, so use **Back up** in Settings now and then.
