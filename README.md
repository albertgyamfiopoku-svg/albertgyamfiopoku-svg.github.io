# SKIIDO website

This folder is the SKIIDO game as a website. Anyone with the web address can play against computers (Beginner, Professional or Expert), and players can create a player name, call for a game and send a link to friends to play online.

I could not connect it to a live Firebase project from where I built it, so the online service setup below is untested against the real thing. I did test the game logic, accounts, tables, invites and a full two-player game against a stand-in for the database. Do a real test with two phones after you finish the setup.

## Files

- `index.html` is the game. You do not need to edit it.
- `online.js` connects the game to Firebase.
- `firebase-config.js` is the only file you edit. You paste your Firebase settings into it.
- `firestore.rules` are the security rules you paste into Firebase.
- `manifest.webmanifest` and the icon files let people add SKIIDO to their phone's home screen.
- `privacy.html` is the privacy policy page. Replace YOUR-EMAIL in it with your email address. The app stores ask for its web address.

## Setup (all of it can be done in a phone or computer browser)

### 1. Create the online service (Firebase, free plan)
1. Go to console.firebase.google.com, sign in with a Google account and choose Create a project. Name it SKIIDO. You can turn Google Analytics off.
2. Open Build, then Authentication, then Get started. Under Sign-in method, turn on **Anonymous**.
3. Open Build, then Firestore Database, then Create database. Choose a location near your players and start in production mode.
4. In Firestore, open the **Rules** tab, delete what is there, paste in everything from `firestore.rules`, and press Publish.

### 2. Get your settings
1. In the project, open Project settings (the gear icon) and scroll to Your apps.
2. Choose the web icon `</>`, give the app a name and register it. Skip the hosting option.
3. Firebase shows a block of settings. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `firebase-config.js`, replacing the PASTE values. Keep the quotation marks.

### 3. Put the website online
**Option A: GitHub Pages (works from a phone)**
1. Create a free account at github.com, then create a new public repository called skiido.
2. Choose Add file, then Upload files, and upload every file in this folder, including your edited `firebase-config.js`. Commit.
3. Open the repository Settings, then Pages. Under Branch choose main and the root folder, and save. After a minute or two your site is at `https://YOUR-NAME.github.io/skiido/`.

**Option B: Firebase Hosting or Netlify** work too, but need a computer and a command line for Firebase, or drag-and-drop of the folder for Netlify.

### 4. Allow your website address
In Firebase, open Authentication, then Settings, then Authorized domains, and add your site's domain (for example `YOUR-NAME.github.io`). Without this, sign-in is refused.

## Play online
1. Open the site on two phones.
2. On each, open the Online tab and create a player name.
3. One player chooses Call for a game. Players can join from Open games, or the host can copy the invite link and send it by message. Anyone who opens the link and has a player name joins the table.
4. The host presses Start game.

## Things to know

- **Accounts:** a player account is tied to the browser it was made in. If a player clears their browser data or switches phones, they start again with a new name. Adding email or Google sign-in later would fix this.
- **Fairness:** the hands are stored online where the players at a table can read them. This suits friends and family, not competitions.
- **Clean-up:** finished tables stay in the database. A few friends will not fill it, but a busy site would need a clean-up job.
- **Limits:** the free Firebase plan has daily limits that a small group of friends will not reach. Check Firebase's current limits if the site becomes popular.
- **Whole-site access:** anyone with the web address can play. The game has no moderation, and player names are not checked.
- **No green online dots:** this version does not show who is currently online.
