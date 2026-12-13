# Getting FitQuest onto an iPhone (TestFlight)

FitQuest is built in the cloud on a GitHub macOS runner, so no Mac is needed. The workflow
`.github/workflows/ios-testflight.yml` builds the app, signs it with your Apple account and uploads it
to TestFlight. You then install it from the TestFlight app on your iPhone.

## One-time setup

### 1. Apple Developer Program

Enrol at <https://developer.apple.com/programs/enroll/> (£79 a year). Approval can take a day or two.

When you're approved, find your **Team ID**: <https://developer.apple.com/account> → **Membership
details**. It's 10 characters, such as `AB12CD34EF`.

### 2. Register the app's ID

<https://developer.apple.com/account/resources/identifiers/list> → **+** → **App IDs** → **App**:

- Description: `FitQuest`
- Bundle ID: **Explicit**, `uk.co.melliano.fitquest` (it must match `capacitor.config.ts`)
- No capabilities needed. Continue → Register.

### 3. Create the app in App Store Connect

<https://appstoreconnect.apple.com/apps> → **+** → **New App**:

- Platform: iOS
- Name: `FitQuest`. If that's taken, use something like `FitQuest Callum`. This name is only shown in
  App Store Connect and TestFlight; the icon on your phone still says FitQuest.
- Primary language: English (U.K.)
- Bundle ID: `uk.co.melliano.fitquest`
- SKU: `fitquest`
- User access: Full access

### 4. Create an App Store Connect API key

<https://appstoreconnect.apple.com/access/integrations/api> → **Team Keys** → **Generate API Key**
(the first time, you may need to request access, which is instant):

- Name: `GitHub Actions`
- Access: **Admin**. Xcode needs this to create the signing certificate and profile for you.

Then:

- **Download** the `.p8` file. Apple only lets you download it **once**, so keep it somewhere safe.
- Note the **Key ID** (next to the key) and the **Issuer ID** (above the list).

### 5. Add four secrets to the GitHub repo

<https://github.com/Melliano/FitQuest/settings/secrets/actions> → **New repository secret**, four
times:

| Name            | Value                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------- |
| `APPLE_TEAM_ID` | Your Team ID from step 1                                                                  |
| `ASC_KEY_ID`    | The Key ID from step 4                                                                    |
| `ASC_ISSUER_ID` | The Issuer ID from step 4                                                                 |
| `ASC_KEY_P8`    | The whole `.p8` file: open it in Notepad and paste everything, `-----BEGIN` to `END-----` |

### 6. TestFlight on your iPhone

Install **TestFlight** from the App Store and sign in with the same Apple ID as your developer
account.

## Each time you want a new build

1. <https://github.com/Melliano/FitQuest/actions/workflows/ios-testflight.yml> → **Run workflow** →
   branch `main` → **Run workflow**. It takes about 10–15 minutes.
2. In App Store Connect, the build shows under **TestFlight** after Apple processes it (usually
   5–30 minutes).
3. The first time only: **TestFlight** → **Internal Testing** → **+** to create a group (for example,
   `Me`), add yourself as a tester, and add the build. Later builds can be added to the same group
   automatically.
4. Open TestFlight on your iPhone → FitQuest → **Install** (or **Update**).

## Good to know

- **Your data stays put.** Updating from TestFlight keeps everything. Deleting the app deletes the
  data, so use **Back up** on the Rewards screen first.
- **Builds expire after 90 days** in TestFlight. Run the workflow again before then; installing the
  new build keeps your data.
- **Cost of builds:** the repo is private, so macOS runner minutes come out of your GitHub plan's
  free Actions minutes, and macOS minutes count extra. A build takes about 10–15 minutes, so a few
  builds a month is fine on the free plan.
- **If the run fails at "Check the Apple secrets are set"**, one of the four secrets is missing or
  misspelled.
