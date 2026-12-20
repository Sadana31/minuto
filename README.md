# 🌱 Minuto

**Learn a little. Remember a lot.**

Minuto turns your course syllabus into a short, friendly daily study habit. Upload a syllabus PDF, and Minuto finds the topics that matter most, teaches them in bite-sized lessons, and brings them back with quick multiple-choice recall right before you would forget them. Quizzes, flashcards, read-aloud lessons, streaks, levels and mini-games keep it fun.

---

## 📖 Contents

- [What is Minuto?](#-what-is-minuto)
- [Who it helps](#-who-it-helps)
- [Features](#-features)
- [How it works](#-how-it-works)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Backend functions](#-backend-functions)
- [Download and run](#-download-and-run)
- [Deploying the frontend (Vercel)](#-deploying-the-frontend-vercel)
- [Costs and limits](#-costs-and-limits)
- [Testing](#-testing)

---

## 💡 What is Minuto?

Most students study in long, stressful bursts and forget most of it a week later. Minuto does the opposite:

1. **You upload a syllabus.** Minuto reads it and works out which topics carry the most weight.
2. **You get a small plan each day.** One lesson at a time, no overwhelm.
3. **Each lesson teaches properly.** Clear explanations, an example, an analogy, common mistakes, flashcards and a short quiz.
4. **Minuto brings topics back at the right time.** Spaced multiple-choice recall (after 1, 3, 7 and 14 days) moves what you learned into long-term memory.
5. **Progress feels like a game.** XP, levels, streaks, badges and an Arcade keep you coming back.

## 🎯 Who it helps

- **School and university students** preparing for exams with a syllabus in hand
- **Self-learners** who want a structured plan and regular revision
- **Busy people** who can only spare a few minutes a day
- **Students who struggle to stay consistent**, since streaks, levels and games reward showing up
- **Anyone who prefers listening**, because every lesson can be read aloud

## ✨ Features

| Area | What you get |
|---|---|
| **Smart plan** | Upload a PDF syllabus. Topics are ranked by importance and spread across your days, with your exam date in mind. |
| **In-depth lessons** | Overview, sections, key points, worked example, analogy, common mistakes, fun fact and summary. No timers. |
| **Quizzes** | 3 multiple-choice questions and 1 written question per lesson. The written answer is graded by AI. |
| **Flashcards** | Flip cards with "Got it" and "Again", shuffle, and replay the ones you missed. |
| **Text to speech** | Listen to a whole lesson, a single section or a flashcard, with your choice of voice and speed. |
| **Recall** | A list of every completed lesson, with an MCQ quiz for each. Due lessons are highlighted. |
| **30-second blitz** | A timed quick-fire round with questions from everything you have learned. |
| **Arcade** | Daily spin wheel, Memory Match (built from your own flashcards) and the blitz. |
| **Rewards** | XP, levels with titles, daily streak, best streak and unlockable badges. |
| **Themes** | 7 themes plus a custom accent colour, text size, reduced motion and sound options. |
| **Accounts** | Sign up, email confirmation, sign in and **forgot password**. |
| **Usage meter** | See uploads left today and AI usage in Settings. |
| **No duplicates** | Subject names are checked ignoring case and extra spaces. |

## ⚙️ How it works

```
 React app ──► Cognito (sign in)
     │
     ▼
 API Gateway ──► Lambda ──► DynamoDB
                    │
                    └──► Bedrock (writes lessons, grades answers)

 Syllabus PDF ──► S3 ──► Step Functions:
        extract text (Textract or Bedrock) ► analyse topics (Bedrock) ► rank and save
```

- A lesson is **written once per topic** and then reused, so studying is cheap.
- MCQ answers are **checked on the server**, so the correct answer is never sent to the browser early.
- Quizzes, flashcards, games and the daily spin make **no AI calls**. Only the written-answer check does.

## 🧰 Tech stack

**Frontend**
- React 19 and TypeScript
- Vite
- Tailwind CSS v4 (theming through CSS variables)
- React Router
- lucide-react icons
- Browser Speech Synthesis for text to speech
- Vitest, jsdom and Testing Library for the smoke test

**Backend (AWS serverless)**
- AWS Lambda (Node.js, TypeScript, bundled with esbuild)
- Amazon API Gateway (HTTP API)
- Amazon DynamoDB (single table)
- Amazon Cognito (authentication)
- Amazon Bedrock, Nova Lite (lesson writing and grading)
- Amazon S3 (uploaded PDFs and extracted text)
- Amazon Textract (optional PDF text extraction)
- AWS Step Functions (syllabus pipeline)
- AWS SAM (infrastructure as code)

## 🗂️ Project structure

```
minuto/
├── frontend/            React app (Vite)
│   └── src/
│       ├── pages/       Today, Subjects, Session, Recall, Arcade, Rewards, Settings, Login
│       ├── components/  Mcq, Flashcards, Blitz, SpinWheel, MemoryMatch, Confetti, Mascot...
│       ├── services/    api, auth, demo data, speech, settings, sound effects
│       └── context/     Auth and Settings providers
├── backend/
│   ├── functions/       One folder per Lambda (see below)
│   ├── shared/          Bedrock, DynamoDB, quiz, rewards, validation helpers
│   └── tests/           Unit tests
├── infrastructure/      template.yaml (SAM) and samconfig.toml
├── AWS_USAGE.md         Where each AWS service is used in the code
└── README.md
```

## 🔧 Backend functions

| Function | Routes | What it does |
|---|---|---|
| `subjects` | `POST /subjects`, `GET /subjects`, `GET /subjects/{id}/topics` | Creates subjects (rejects duplicate names) and lists subjects and their topics. |
| `syllabus-upload` | `POST /uploads`, `POST /syllabus/process`, `GET /syllabus/{id}/status` | Issues a signed S3 upload link, enforces the daily upload limit and starts the pipeline. |
| `document-extraction` | Step Functions | Extracts text from the PDF with Textract or Bedrock. |
| `syllabus-analysis` | Step Functions | Uses Bedrock to find topics, modules and prerequisites. |
| `topic-prioritization` | Step Functions | Ranks topics by importance and saves them to DynamoDB. |
| `daily-scheduler` | `GET /daily-plan` | Builds today's plan and counts lessons due for recall. |
| `learning-session` | `POST /sessions/start`, `POST /sessions/mcq`, `POST /sessions/complete` | Generates and caches the lesson, checks each MCQ, and awards XP when a lesson is finished. |
| `active-recall` | `GET /recall/lessons`, `POST /recall/quiz/start`, `POST /recall/quiz/submit`, `POST /recall/submit`, `POST /recall/blitz/start`, `POST /recall/blitz/submit` | Lists completed lessons, grades MCQ recall quizzes, grades written answers with AI and runs the 30-second blitz. |
| `rewards` | `GET /progress`, `GET /rewards`, `GET /usage`, `GET /games/status`, `GET /games/pairs`, `POST /games/match/reward`, `POST /games/spin` | Progress, XP, streaks, badges, usage counters, and the Arcade games. |

## 🚀 Download and run

### 0. Requirements

- [Node.js](https://nodejs.org) 22 or newer
- Git (or just download the project as a ZIP)
- *Only for the real backend:* an AWS account, the [AWS CLI](https://aws.amazon.com/cli/) (2.32+), the [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) and `esbuild` (`npm install -g esbuild`)

### 1. Get the code

```bash
git clone <your-repo-url> minuto
cd minuto
```

Or unzip the project and open the `minuto` folder.

### 2. Try it instantly with demo mode (no AWS needed)

```bash
cd frontend
npm install
npm run demo
```

Open **http://localhost:5173**. Any email and password works, and every confirmation code is `123456`. Demo mode uses sample data kept in the browser, so you can try lessons, recall, the Arcade and Settings. Refreshing resets it.

### 3. Run it for real (with AWS)

**a) Set up AWS.** Create an account at <https://aws.amazon.com/free>, turn on MFA, create a budget alert, set the region to `us-east-1`, then open **Amazon Bedrock → Playground**, pick **Nova Lite** and send "hello" to confirm access.

**b) Sign in from your terminal.**

```bash
aws login
aws sts get-caller-identity
```

Never put AWS keys in the code, in `.env` files or on GitHub.

**c) Deploy the backend.**

```bash
cd backend
npm install
npm test
cd ../infrastructure
sam build
sam deploy
```

When it finishes, copy the three outputs: **ApiUrl**, **UserPoolClientId** and **Region**.

**d) Connect the frontend.**

```bash
cd ../frontend
cp .env.example .env.local        # Windows: copy .env.example .env.local
```

Fill in `.env.local`:

```
VITE_API_URL=<ApiUrl>
VITE_COGNITO_CLIENT_ID=<UserPoolClientId>
VITE_AWS_REGION=<Region>
```

**e) Start the app.**

```bash
npm install
npm run dev
```

Open **http://localhost:5173**, create an account, enter the code from your email, add a subject and upload a small syllabus PDF (5 to 10 pages is a good start).

### Useful commands

| Command | Where | What it does |
|---|---|---|
| `npm run dev` | `frontend` | Run the app against your deployed backend |
| `npm run demo` | `frontend` | Run the app with sample data only |
| `npm run build` | `frontend` | Type-check and build for production |
| `npm test` | `frontend` / `backend` | Run the tests |
| `sam build && sam deploy` | `infrastructure` | Deploy or update the backend |

## ▲ Deploying the frontend (Vercel)

The frontend can be hosted on Vercel. The backend stays on AWS.

1. Deploy the backend first (step 3 above).
2. In Vercel, import the repo and set:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
3. Add the environment variables `VITE_API_URL`, `VITE_COGNITO_CLIENT_ID` and `VITE_AWS_REGION` in Vercel (`.env.local` is not uploaded).
4. Add `frontend/vercel.json` so page refreshes work:
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
5. Redeploy the backend once with your Vercel address so the browser is allowed to call it:
   ```bash
   sam deploy --parameter-overrides FrontendOrigin=https://your-app.vercel.app
   ```

## 💰 Costs and limits

- Each user can analyse **5 syllabus PDFs per day** by default. Change it with `sam deploy --parameter-overrides DailyUploadLimit=10`.
- Check usage in the app under **Settings → Usage and limits**.
- Check your real AWS limits in the console: **Billing → Credits**, **Service Quotas → Amazon Bedrock**, and **CloudWatch → Metrics → Bedrock**.
- Set a **Budget** alert in AWS Billing so spend never surprises you.

See [`AWS_USAGE.md`](AWS_USAGE.md) for exactly where each AWS service is used in the code.

## 🧪 Testing

```bash
cd backend && npm test        # unit tests for validation, quizzes, XP and scheduling
cd frontend && npm test       # smoke test of the whole demo app
```

---

Made for learners who would rather study a little every day than a lot the night before. 🌱