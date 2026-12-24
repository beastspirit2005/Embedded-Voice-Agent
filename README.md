# Ronin — Embedded AI Voice Agent

**Ronin** is a full-stack SaaS platform and embeddable voice assistant widget that lets website owners create, customize, test, and deploy an AI-powered voice & chat agent onto any website using a single `<script>` tag.

Powered by the **Google Gemini Interactions API** (`@google/genai`), **Web Speech API + MediaRecorder audio fallback**, **Shadow DOM style isolation**, and **Smart Voice Navigation**, Ronin can answer visitor questions from your business knowledge base and navigate users across your site routes hands-free.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [How Core Features Work](#how-core-features-work)
  - [1. Voice Input & Speech Synthesis Pipeline](#1-voice-input--speech-synthesis-pipeline)
  - [2. Gemini Interactions & Structured Navigation](#2-gemini-interactions--structured-navigation)
  - [3. Shadow DOM Embed Widget (`widget.js`)](#3-shadow-dom-embed-widget-widgetjs)
  - [4. BYOK Gemini API Key Encryption & Status](#4-byok-gemini-api-key-encryption--status)
- [Getting Started (Local Development)](#getting-started-local-development)
  - [Prerequisites](#prerequisites)
  - [1. Clone & Install Dependencies](#1-clone--install-dependencies)
  - [2. Configure Environment Variables](#2-configure-environment-variables)
  - [3. Firebase Setup (Optional Custom Project)](#3-firebase-setup-optional-custom-project)
  - [4. Run Locally](#4-run-locally)
- [Embedding on Any Website](#embedding-on-any-website)
  - [Basic HTML / Static Site Embed](#basic-html--static-site-embed)
  - [SPA Navigation Integration (`ronin:navigate`)](#spa-navigation-integration-roninnavigate)
  - [Testing with the Built-in Demo Sandbox](#testing-with-the-built-in-demo-sandbox)
- [API Reference](#api-reference)
  - [Auth Endpoints (`/api/auth`)](#auth-endpoints-apiauth)
  - [Dashboard / User Endpoints (`/api/user`)](#dashboard--user-endpoints-apiuser)
  - [Public Embed Endpoints (`/api/embed`)](#public-embed-endpoints-apiembed)
  - [Widget & Health Endpoints](#widget--health-endpoints)
- [Data Model (`User`)](#data-model-user)
- [Deployment on Vercel](#deployment-on-vercel)
- [License](#license)

---

## Key Features

- **4-Step Setup Wizard & Live Studio Dashboard**:
  - Configure assistant identity, business type, and custom knowledge base/context.
  - Choose conversation tone (`Professional`, `Casual`, `Friendly`, `Witty`) and widget theme (`light`, `dark`, `glass`, `neon`).
  - Manage voice-navigable routes (`name`, `path`, and trigger `keywords`) with quick-add starter presets (`Home`, `Features`, `Pricing`, `Contact`).
  - Test everything in real time inside the dashboard's **Interactive Voice Preview** with a simulated route bar.
- **Voice-First Interaction with Audio Fallback**:
  - Uses browser **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`) for instant voice-to-text, with automatic fallback to **`MediaRecorder`** raw audio capture sent directly to Gemini for server-side transcription and response.
  - Reads replies aloud with browser **Speech Synthesis** (`window.speechSynthesis`) and provides a mute/unmute toggle.
- **Smart Voice Navigation**:
  - Visitors can say commands like *"Take me to pricing"* or *"Go to contact"*.
  - Gemini returns structured JSON (`action`, `targetPath`, `targetPageName`), which the server strictly validates against your configured route whitelist before instructing the widget to navigate.
  - Dispatches a cancelable `ronin:navigate` `CustomEvent` for seamless SPA routing (React Router, Next.js, etc.) with automatic fallback to `window.location.assign(path)`.
- **Shadow DOM Isolation (`widget.js`)**:
  - Mounts inside an open Shadow DOM (`#ronin-assistant-host`) with `:host { all: initial; ... }` so host website styles never break the widget and widget styles never leak onto the host page.
  - Persists up to 20 recent messages and multi-turn `interactionId` in `sessionStorage` across page loads.
- **Bring Your Own Key (BYOK) & Usage Tracking**:
  - Validates Gemini API keys before saving and encrypts them at rest with **AES-256-GCM**.
  - Tracks response counts against plan quotas (`Free`: 200 responses, `Pro (Demo)`: 10,000 responses).

---

## Architecture Overview

```mermaid
flowchart LR
    Visitor["Website Visitor"] -->|Voice / Text| Widget["widget.js (Shadow DOM)"]
    Owner["Site Owner"] -->|Google Sign-In| Client["React Studio (Client)"]

    Client -->|JWT Cookie + REST| API["Express API (Server)"]
    Widget -->|Public CORS GET/POST| API

    API -->|Verify / Generate| Gemini["Google Gemini Interactions API"]
    API -->|Encrypted Keys & Config| DB[("MongoDB")]

    Widget -->|CustomEvent 'ronin:navigate'| Host["Host Website / SPA Router"]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Studio** | React 19, Vite 8, Tailwind CSS v4, React Router DOM v7, Axios, `react-icons` |
| **Authentication** | Firebase Auth (Google Sign-In popup) + Server-issued `HttpOnly` JWT cookies |
| **Backend API** | Node.js (ES Modules), Express 5, Mongoose 9, `cors`, `cookie-parser`, `dotenv` |
| **AI Engine** | `@google/genai` (`interactions.create`) with `gemini-3.8-flash` & `gemini-3.5-flash-lite` fallback |
| **Embeddable Widget** | Vanilla JS (`Server/Public/widget.js`), Shadow DOM, Web Speech API, `MediaRecorder`, `sessionStorage` |
| **Database** | MongoDB / MongoDB Atlas |
| **Deployment** | Vercel Services (`vercel.json` routing `/api/*` and `/widget.js` to backend, `/*` to frontend) |

---

## Project Structure

```text
Ai Voice Agent/
├── vercel.json                        # Vercel Services config (frontend + backend routing)
├── package.json                       # Root Tailwind dependency manifest
├── LICENSE                            # MIT License
├── Client/                            # React + Vite Dashboard & Sandbox Demo
│   ├── .env.example                   # Frontend environment template
│   ├── index.html
│   ├── vite.config.js                 # Dev proxy for /api and /widget.js -> localhost:8000
│   ├── public/
│   │   ├── demo.html                  # Standalone external-site embed & SPA nav demo
│   │   └── logo.png
│   └── src/
│       ├── App.jsx                    # Session bootstrap & routes (/ and /login)
│       ├── pages/
│       │   ├── Login.jsx              # Google Sign-In landing page
│       │   └── Home.jsx               # SetupWizard or AssistantDashboard + Live Preview
│       ├── Components/
│       │   ├── Navbar.jsx             # Gemini status badge, plan quota pill, logout
│       │   ├── SetupWizard.jsx        # 4-step first-time assistant configuration
│       │   ├── PageListEditor.jsx     # Smart Navigation route & keyword editor
│       │   ├── AssistantPreview.jsx   # Interactive dashboard voice/chat & nav preview
│       │   ├── EmbedCodeCard.jsx      # Copyable <script> tag & Demo Website launcher
│       │   ├── PlanCard.jsx           # Usage bar, Free/Pro (Demo) switch, BYOK key updater
│       │   └── ProtectedRoute.jsx     # Auth guard redirecting unauthenticated users
│       └── utils/
│           ├── assistantConstants.js  # TONES, THEMES, BUSINESS_TYPES, STARTER_PAGES
│           ├── config.js              # VITE_SERVER_URL & getPublicServerOrigin helper
│           └── firebase.js            # Firebase Web SDK initialization
└── Server/                            # Express 5 Backend & Widget Host
    ├── .env.example                   # Backend environment template
    ├── index.js                       # Express app, CORS split, /widget.js static route
    ├── Configs/
    │   ├── ConnectDB.js               # Cached Mongoose connection helper
    │   ├── crypto.js                  # AES-256-GCM encryption & user sanitization
    │   ├── gemini.js                  # System prompts, structured output & Gemini API calls
    │   └── token.js                   # 7-day JWT generator
    ├── Middleware/
    │   ├── ensureDb.js                # Ensures DB connection per serverless/API request
    │   └── isAuth.js                  # Verifies JWT cookie on /api/user/*
    ├── Models/
    │   └── user.model.js              # User, assistant config, pages, plan & key schema
    ├── Controllers/
    │   ├── auth.controller.js         # Google sign-in upsert & cookie logout
    │   ├── user.controller.js         # Profile/assistant update, key check, plan toggle, test chat
    │   └── embed.controller.js        # Public widget config & visitor chat handler
    ├── Routes/
    │   ├── auth.route.js
    │   ├── user.route.js
    │   └── embed.route.js
    └── Public/
        └── widget.js                  # Zero-dependency Shadow DOM embed script
```

---

## How Core Features Work

### 1. Voice Input & Speech Synthesis Pipeline

Both the dashboard preview (`Client/src/Components/AssistantPreview.jsx`) and the embed widget (`Server/Public/widget.js`) share the same dual-path voice architecture:

1. **Speech Recognition (Primary)**: When the browser supports `SpeechRecognition` or `webkitSpeechRecognition`, clicking the microphone button starts `en-US` recognition with interim results and auto-submits the final transcript.
2. **Direct Mic Recording (Fallback)**: If Web Speech API is unsupported or fires `network` / `service-not-allowed` errors (common in some privacy-hardened or offline-speech-blocked browsers), the widget automatically switches to `MediaRecorder` (`audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, or `audio/ogg;codecs=opus`), caps recording at **10 seconds**, converts the audio blob to base64 (server limit: `3,500,000` base64 chars), and sends it directly to Gemini, which transcribes the speech into `transcript` and answers in one request.
3. **Speech Playback**: When `enableVoice` is active and not muted by the visitor, assistant replies are spoken via `window.speechSynthesis` (`SpeechSynthesisUtterance`, `rate = 1.02`).

### 2. Gemini Interactions & Structured Navigation

`Server/Configs/gemini.js` builds a dynamic `system_instruction` containing:
- Assistant name, business name, business type, and knowledge base description.
- Tone guidance (`Professional`, `Casual`, `Friendly`, or `Witty`).
- The visitor's `currentPath` and all configured pages with keywords.
- Concise voice-friendly response rules (1–3 short sentences, plain text without markdown bullets/asterisks).

Requests use `ai.interactions.create(...)` with `previous_interaction_id` for multi-turn conversation continuity:
- **Primary Model**: `gemini-3.8-flash` (`generation_config: { thinking_level: "low" }`).
- **Fallback Model**: `gemini-3.5-flash-lite` (also retries without `previous_interaction_id` if an expired/invalid interaction ID returns 400/404).
- **JSON Schema Enforcement**: Gemini must output `{ transcript, reply, action, targetPath, targetPageName }`, where `action` is `"none"` or `"navigate"`.
- **Whitelist Security Check**: Before returning `action: "navigate"`, `generateAssistantResponse` normalizes `targetPath` via `normalizePagePath` (blocking `javascript:`, `data:`, and `vbscript:` schemes) and verifies an exact match against the user's configured `pages` array.

### 3. Shadow DOM Embed Widget (`widget.js`)

- Served from `GET /widget.js` with `Access-Control-Allow-Origin: *` and `Cache-Control: no-cache`.
- Prevents double initialization via `window.__RONIN_WIDGET_LOADED__`.
- Reads `data-id` (or `data-assistant-id`) from its `<script>` tag and fetches public configuration from `/api/embed/config/:assistantId`.
- Renders a floating launcher button and chat panel inside `#ronin-assistant-host` Shadow DOM.
- Stores up to 20 recent messages and `interactionId` in `sessionStorage` (`ronin_widget_session_<assistantId>`).

### 4. BYOK Gemini API Key Encryption & Status

- Users supply their own Google AI Studio key during onboarding or via `PlanCard`.
- Keys are verified via `verifyGeminiApiKey` (`gemini-3.5-flash-lite` check) before saving.
- Stored encrypted in MongoDB using **AES-256-GCM** (`enc:v1:<ivHex>:<authTagHex>:<cipherHex>`) derived from `ENCRYPTION_KEY` (64-hex-char raw 32-byte key or SHA-256 digest of string; falls back to `JWT_SECRET` if `ENCRYPTION_KEY` is omitted).
- Live Gemini API errors automatically update `geminiStatus` (`active`, `quota_exceeded`, or `inactive`) on the user document.

---

## Getting Started (Local Development)

### Prerequisites

- **Node.js** (v18+ recommended; ES Modules enabled in both `Client` and `Server`)
- **MongoDB** database or MongoDB Atlas connection string
- **Firebase project** with Google Authentication enabled (for Studio login)
- **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) (entered inside the app UI)

### 1. Clone & Install Dependencies

Install dependencies separately for `Server` and `Client`:

```bash
git clone https://github.com/beastspirit2005/Embedded-Voice-Agent.git
cd Embedded-Voice-Agent

# Install backend dependencies
cd Server
npm install

# Install frontend dependencies
cd ../Client
npm install
```

### 2. Configure Environment Variables

Create `Server/.env` (from `Server/.env.example`):

```env
PORT=8000
MONGODB_URL=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:5173
ENCRYPTION_KEY=replace-with-a-32-byte-hex-or-random-secret
```

Create `Client/.env` (from `Client/.env.example`):

```env
VITE_FIREBASE_API_KEY=your-firebase-web-api-key
# Optional: leave blank during local Vite dev (uses vite.config.js proxy)
# or when deploying Client + Server together on Vercel Services
VITE_SERVER_URL=
```

> **Note on `ENCRYPTION_KEY`**: Provide a 64-character hex string (32 bytes) or any high-entropy passphrase (hashed via SHA-256). Keeping this value consistent ensures previously stored Gemini API keys remain decryptable across server restarts.

### 3. Firebase Setup (Optional Custom Project)

`Client/src/utils/firebase.js` currently targets the `ronin-ai-3ee7a` Firebase project while reading `VITE_FIREBASE_API_KEY` from `Client/.env`. If you fork this repository for your own deployment:
1. Create a Firebase project and enable **Authentication → Sign-in method → Google**.
2. Add your local (`localhost`) and production domains under **Authorized domains**.
3. Replace the `firebaseConfig` metadata in `Client/src/utils/firebase.js` and set `VITE_FIREBASE_API_KEY` in `Client/.env`.

### 4. Run Locally

Open two terminals:

```bash
# Terminal 1 — Start Express backend (http://localhost:8000)
cd Server
npm run dev
```

```bash
# Terminal 2 — Start React Vite frontend (http://localhost:5173)
cd Client
npm run dev
```

In local development, `Client/vite.config.js` automatically proxies `/api/*` and `/widget.js` requests from port `5173` to `http://localhost:8000`.

---

## Embedding on Any Website

### Basic HTML / Static Site Embed

Copy your personal embed tag from the **One-Line Website Embed** card in the dashboard and paste it before `</body>`:

```html
<script src="https://your-domain.com/widget.js" data-id="YOUR_ASSISTANT_ID"></script>
```

When a visitor triggers navigation (e.g., *"Open pricing"*), the widget waits `850ms` so the reply displays/speaks, validates that the target starts with `/` (not `//`), and navigates using `window.location.assign(path)` unless intercepted by an SPA listener.

### SPA Navigation Integration (`ronin:navigate`)

For single-page applications (React Router, Next.js, Vue Router, etc.), listen for the `ronin:navigate` event on `window`, call `e.preventDefault()`, and route client-side without a full page reload:

```js
window.addEventListener("ronin:navigate", (event) => {
  event.preventDefault(); // Prevents full-page reload
  const { path, pageName } = event.detail;
  router.push(path); // Or navigate(path) in React Router
});
```

### Testing with the Built-in Demo Sandbox

Open `/demo.html?id=YOUR_ASSISTANT_ID` (or click **Launch Demo Website** in the dashboard, or **Test Real Nav ↗** inside the preview bar). `Client/public/demo.html` simulates a multi-page host website (`/`, `/features`, `/pricing`, `/contact`, and custom routes) wired up to `ronin:navigate` and `widget.js`.

---

## API Reference

### Auth Endpoints (`/api/auth`)

Protected by allowlisted Dashboard CORS (`credentials: true`).

| Method | Endpoint | Description | Request Body |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/google` | Upserts user by email and sets 7-day `HttpOnly` JWT cookie (`token`) | `{ "name": "...", "email": "..." }` |
| `GET` | `/api/auth/logout` | Clears the `token` cookie | — |

### Dashboard / User Endpoints (`/api/user`)

Requires valid `token` cookie (`isAuth` middleware) and database connection (`ensureDb`).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/user/current-user` | Returns sanitized authenticated user profile (`hasGeminiKey`, `geminiKeyMasked`, config, usage) |
| `PUT` | `/api/user/assistant` | Saves setup/configuration (`assistantName`, `businessName`, `businessType`, `businessDescription`, `tone`, `theme`, `enableVoice`, `enableNavigation`, `pages`, optional `geminiApiKey`) and marks `isSetupComplete: true` |
| `PUT` | `/api/user/gemini-key` | Verifies and encrypts a new Gemini API key (`{ "geminiApiKey": "AIza..." }`) |
| `PUT` | `/api/user/plan` | Toggles demo plan (`{ "plan": "free" \| "pro" }`) updating `requestLimit` (`200` vs `10000`) |
| `POST` | `/api/user/chat` | Dashboard preview chat endpoint supporting text (`message`, 1–1000 chars) or base64 audio (`audioBase64`, `mimeType`), `currentPath`, and `previousInteractionId` |

### Public Embed Endpoints (`/api/embed`)

Accessible from any external origin (`Access-Control-Allow-Origin: *`, `credentials: false`).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/embed/config/:assistantId` | Returns public widget configuration (`assistantName`, `businessName`, `tone`, `theme`, `enableVoice`, `enableNavigation`, `pages` without keywords, `isReady`, `limitReached`, `status`) |
| `POST` | `/api/embed/chat/:assistantId` | Handles visitor text/audio chat, invokes Gemini, enforces route whitelist, increments `totalMessages`, and returns `{ transcript, reply, action, targetPath, targetPageName, interactionId }` |

### Widget & Health Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/widget.js` | Serves `Server/Public/widget.js` (`application/javascript`, public CORS, `no-cache`) |
| `GET` | `/` or `/api/health` | Health check returning `{ "ok": true, "message": "Hello from Ronin Server" }` |

---

## Data Model (`User`)

Defined in `Server/Models/user.model.js`:

| Field | Type | Default / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `name` | `String` | Required | Account display name |
| `email` | `String` | Required, Unique | Account email (lowercased) |
| `assistantName` | `String` | `"Ronin"` | Assistant persona name (max 60 chars) |
| `businessName` | `String` | `""` | Business/site name (max 100 chars) |
| `businessType` | `String` | `""` | Industry category (max 60 chars) |
| `businessDescription` | `String` | `""` | Knowledge base & FAQ text (max 2000 chars) |
| `tone` | `String` | `"Professional"` | `"Professional"` \| `"Casual"` \| `"Friendly"` \| `"Witty"` |
| `theme` | `String` | `"light"` | `"light"` \| `"dark"` \| `"glass"` \| `"neon"` |
| `enableVoice` | `Boolean` | `true` | Enables mic input and TTS playback |
| `enableNavigation` | `Boolean` | `true` | Enables Smart Voice Navigation |
| `pages` | `[{ name, path, keywords }]` | `[]` | Whitelisted routes (up to 25 pages, up to 15 keywords each) |
| `geminiApiKey` | `String` | `""` | AES-256-GCM encrypted Gemini API key |
| `geminiStatus` | `String` | `"active"` | `"active"` \| `"quota_exceeded"` \| `"inactive"` |
| `totalMessages` | `Number` | `0` | Total AI responses generated |
| `plan` | `String` | `"free"` | `"free"` \| `"pro"` |
| `requestLimit` | `Number` | `200` | `200` (Free) or `10000` (Pro Demo) |
| `proExpiresAt` | `Date \| null` | `null` | Expiration timestamp for demo Pro plan |
| `isSetupComplete` | `Boolean` | `false` | Controls Setup Wizard vs Dashboard view |

---

## Deployment on Vercel

The repository includes a preconfigured `vercel.json` using **Vercel Services** to deploy both `Client` and `Server` under one domain:

- **Frontend service (`Client`)**: Built with Vite; non-file paths rewrite to `/index.html` for React Router SPA support.
- **Backend service (`Server/index.js`)**: Exported Express app (`if (!process.env.VERCEL)` skips `app.listen`), configured with `maxDuration: 60` and `includeFiles: "Public/**"` so `/widget.js` is bundled into the serverless function.
- **Unified Routing**:
  - `/api/(.*)` → `backend`
  - `/widget.js` → `backend`
  - `/(.*)` → `frontend`

Set `MONGODB_URL`, `JWT_SECRET`, `ENCRYPTION_KEY`, `CLIENT_URL`, and `VITE_FIREBASE_API_KEY` in your Vercel project environment variables (leave `VITE_SERVER_URL` blank when sharing one domain via `vercel.json`). Note that `Server/index.js` automatically trusts `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL` in addition to `CLIENT_URL` for CORS.

---

## License

This project is licensed under the [MIT License](LICENSE).
