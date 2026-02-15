# Real-Time Polling App

A fast, real-time polling application built with Next.js 14 and Firebase.

## Features
- **Create Polls**: Easily create a question with multiple options.
- **Join by Link**: Access polls via unique URLs.
- **Real-Time Results**: Watch votes update live without refreshing.
- **Fairness & Anti-Abuse**:
  1.  **LocalStorage Fingerprinting**: Prevents casual re-voting from the same browser.
  2.  **IP Rate Limiting**: Server-side check ensures only one vote per IP address per poll.
- **Persistence**: Polls and votes are stored permanently in Firestore.

## Setup Instructions

1.  **Clone & Install**
    ```bash
    git clone <repo-url>
    cd real-time-poll-app
    npm install
    ```

2.  **Firebase Configuration**
    - Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com/).
    - Enable **Firestore Database** (start in Test Mode for development).
    - Create a web app in project settings and copy the configuration.
    - Create a `.env.local` file in the root directory:
      ```env
      NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
      NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
      NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
      NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
      ```
    - Update `src/lib/firebase.ts` if needed (though it uses env vars by default).

3.  **Run Development Server**
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000) to view the app.

## Project Structure
- `src/app/page.tsx`: Poll creation page.
- `src/app/poll/[id]/page.tsx`: Poll voting and results page.
- `src/app/api/poll/route.ts`: API to create polls.
- `src/app/api/vote/route.ts`: API to handle votes with fairness checks.

## Fairness Mechanisms
Two mechanisms are implemented to prevent vote manipulation:
1.  **Browser LocalStorage**: When a user votes, we store a flag (`voted_poll_[ID]`) in their browser. If they revisit the page, the voting buttons are disabled, and they see their previous choice.
    - *Limitation*: Savvy users can clear local storage or use incognito mode.
2.  **IP Address Rate Limiting**: The server captures the client's IP address on every vote attempt. We store the list of IPs that have voted on each poll. If an IP is found in the list, the vote is rejected.
    - *Limitation*: Users on shared networks (e.g., office WiFi, NAT) might share an IP, preventing legitimate users from voting.

## Known Limitations & Improvements
- **No User Management**: Anyone can create a poll.
- **IP Privacy**: IP addresses are stored in plain text. In production, these should be hashed for privacy.
- **Edit/Delete**: Currently, polls cannot be edited or deleted after creation.
