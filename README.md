<<<<<<< HEAD
# BookSwipe 📚🐟

A "Tinder for books" app for **iOS and Android**, built with **Expo (React Native) + TypeScript**.
One codebase runs on both platforms. Book data comes live from the free **Open Library API**,
and the design is light and minimal with frosted-glass ("glassmorphism") panels.

## Where the book data comes from (Open Library)

No API key is needed. See `src/api/openLibrary.ts`.

| In the app | Open Library source |
|---|---|
| Books per genre | `search.json` with the genre's subject, sorted by reading-log popularity |
| Cover | `covers.openlibrary.org/b/id/{id}-L.jpg` |
| Title, author, year, pages | search result |
| Blurb (Klappentext, back of the card) | `works/{id}.json` → `description` |
| 3-sentence summary | first 3 sentences of the description (see "Next steps": LLM) |
| Overall rating in 🐟 | Open Library community rating + BookSwipe ratings |
| "Finished" circle chart | Open Library reading log: *already read* vs. *started* |
| Comments (swipe up) | BookSwipe readers' answers from the rating page. Open Library has no public reviews, so missing comments are replaced by fact cards (first sentence, reader numbers, tags). |
| Dimension bars | BookSwipe ratings. Until a book has been rated, the bars are an **estimate** (from subjects, pages, year and ratings) and are labelled "estimated". |
| Read button | Opens the book on openlibrary.org, where many books can be borrowed or read for free. |

You need an internet connection. Books load in batches of 20 per genre while you swipe.

## Features

| Screen | What it does |
|---|---|
| **Register** | Email, password, nickname (🎲 random nickname). Only the nickname is shown to others, so the user stays anonymous. |
| **Genre question** | Pick the genres you like, or tap **Random** or **All genres**. You can change them later with ⚙︎ on the swipe page. |
| **Swipe page** | Book cover in the middle, genre top left, **Read** button bottom right, 3-sentence summary above the book. Each genre gets its own soft pastel tint and font. **Tap** the book to flip it 180° and read the blurb. |
| ← Swipe left | No. The book is hidden for 10 swipes or 24 h, whichever comes first (`HIDE_FOR_SWIPES` / `HIDE_FOR_MS` in `src/store/AppStore.tsx`). |
| → Swipe right | Yes. The book is saved to your list. |
| ↑ Swipe up | 3 reader comments that slide in and out with your finger. After the third one you're back at the book. |
| ↓ Pull down | Statistics widget, limited to half the screen: dimension bar chart, "finished" donut chart and the overall rating in 🐟. Swipe it up or tap outside to close it. |
| **My list** | All right-swiped books. Rank them with ▲▼, filter by genre, and tap **✓ Finished** to remove the book and open the rating page. |
| **Rating page** | 1 question, then the 5 dimensions (spice, addiction, language, ending, reading ease), then finished yes or no, then the overall rating in fishes. Each step unlocks the next one. |

## Project structure

```
src/
  app/                    ← screens (Expo Router: each file is a page)
    _layout.tsx           root navigator
    index.tsx             start: register → genres → swipe
    register.tsx
    genres.tsx
    (tabs)/index.tsx      swipe page
    (tabs)/list.tsx       my list / ranking
    rate/[id].tsx         rating page
  components/             SwipeCard, CommentsView, StatsPanel, BookCover, Fishes
  api/openLibrary.ts      Open Library requests (search, details, covers)
  api/useBookDetails.ts   loads blurb + summary for a book
  components/Glass.tsx    frosted-glass panel used everywhere
  components/AmbientBackground.tsx  soft pastel background
  data/stats.ts           statistics + dimension estimates
  data/types.ts           types, genres, dimensions
  store/AppStore.tsx      app state, book loading, on-device storage
  theme/genreThemes.ts    light colour palette and soft genre tints
```

---

## Setup: what to install

### 1. Programs on your computer
1. **Node.js (LTS)**: https://nodejs.org (check with `node -v`)
2. **VS Code**: https://code.visualstudio.com
3. **Expo Go** app on your phone (App Store or Google Play). This is the easiest way to test.
4. Optional: install these to use simulators instead of your phone:
   - **iOS Simulator**: Xcode from the Mac App Store (Mac only)
   - **Android Emulator**: Android Studio, then create a virtual device

### 2. VS Code extensions
Open the Extensions view (⇧⌘X on Mac, Ctrl+Shift+X on Windows) and install:

| Extension | Why |
|---|---|
| **Expo Tools** (expo.vscode-expo-tools) | Autocomplete for `app.json`, debugging |
| **React Native Tools** (msjsdiag.vscode-react-native) | Debugging and React Native commands |
| **ESLint** (dbaeumer.vscode-eslint) | Finds code errors |
| **Prettier** (esbenp.prettier-vscode) | Formats your code automatically |
| *(optional)* **ES7+ React/Redux/React-Native snippets** | Shortcuts for writing components |

TypeScript support is built into VS Code, so you don't need an extension for it.

### 3. Start the app
In the VS Code terminal (Terminal → New Terminal), inside the `BookSwipe` folder:

```bash
npm install
npx expo start
```

- **On your phone:** scan the QR code. On iPhone use the Camera app, on Android use the Expo Go app. Your phone and computer must be on the same Wi-Fi.
- **Simulator:** press `i` (iOS) or `a` (Android) in the terminal.
- **Browser preview:** press `w`.

If Expo Go says the SDK version isn't supported, update Expo Go or make a development build:
`npx expo run:ios` / `npx expo run:android`.

### 4. Useful commands
```bash
npx tsc --noEmit            # check TypeScript for errors
npx expo install --fix      # fix package versions
npx expo-doctor             # diagnose problems
```

### 5. Publish to the App Store / Play Store
Use EAS. It builds in the cloud, so you don't need Xcode or Android Studio for this:
```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform all
npx eas-cli@latest submit
```
You need an Apple Developer account ($99/year) and a Google Play Developer account ($25 one-time).

---

## Next steps (what's demo-only right now)

This is a working prototype. Books come from Open Library, but **user data (account, list, ratings) is stored only on the phone.** For a real app you need:

1. **A backend for accounts and data**: for example Supabase or Firebase. Replace `register()` in `AppStore.tsx` with real sign-up. Passwords must never be stored on the device (the demo stores only a simple hash).
2. **Shared comments and statistics**: right now your ratings only appear on your own phone. With a backend, everybody's ratings fill the dimension bars (replacing the estimates) and the answers become comments other readers see.
3. **LLM summaries**: right now the summary is the first 3 sentences of the Open Library description, which is sometimes an excerpt rather than a summary. Generate a real 3-sentence summary **on your server** once per book and store it. Don't call the LLM from the app, because your API key would be visible to anyone.
4. **Open Library etiquette**: put your contact email into `USER_AGENT` in `src/api/openLibrary.ts`, and for many users cache the book data on your own server instead of asking Open Library from every phone.
5. **Android blur**: on Android the glass panels use a translucent white instead of a real blur (real blur needs extra setup with `BlurTargetView` from `expo-blur` and costs performance).
=======
# FishMe-
Cast your line, catch your next read
>>>>>>> b78756f80e6c18b07b64b5d8329df349d8bc23ce
