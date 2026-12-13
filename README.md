# MindVault

MindVault is a web-based study application. Students can create an account, upload study notes, generate Gemini flashcards and quizzes, submit answers for automatic grading, and receive feedback and study recommendations. If the notes are unrelated or do not provide enough detail, students can choose to add a short Wikipedia topic summary to a generation request.

**Live app:** [Open MindVault](https://your-service-name.onrender.com) <!-- Replace with the public URL from the Render dashboard. -->

The project has two main parts:

- **Frontend:** Static HTML pages, shared CSS, and browser JavaScript provide the account and study experience.
- **Backend:** Node.js and Express handle accounts, sessions, MongoDB storage, note processing, Gemini requests, and quiz grading.

The Express backend serves the frontend and API from the same origin. This allows browser requests to use the app's session cookie.

---

## Features

- Account registration, login, email-based password recovery, and saved backup recovery codes.
- Optional six-digit email login verification (disabled by default).
- Password hashing with `bcryptjs` and MongoDB-backed login sessions.
- Protected dashboard, flashcard, and AI quiz pages.
- Private PDF, TXT, and Markdown note uploads. Text is extracted from text-based PDFs and stored in MongoDB.
- Saved AI flashcard sets with reveal, previous, next, review progress, and cited sources.
- AI-generated multiple-choice quizzes with easy, medium, and hard difficulty.
- Five, ten, or fifteen cards per flashcard set and questions per quiz.
- Note relevance and sufficiency checks before content generation.
- Optional, student-approved Wikipedia research when notes are insufficient or off-topic.
- Server-side validation of Gemini's structured responses.
- Correct quiz answers remain on the server until the student submits the quiz.
- Automatic grading, answer review, explanations, feedback, weak-topic identification, and recommendations.
- Quiz records and attempts associated with the signed-in user.
- Personal Gemini API keys or an optional server-wide Gemini key.
- Rate limits for authentication, AI generation, and quiz submissions.
- Six-digit password recovery codes delivered through the Brevo HTTPS API.
- Ability to retake previously completed quizzes without generating new questions.
- Saved Quizzes section for accessing previously generated quizzes.
- Ability to permanently delete saved quizzes.
- Ability to delete individual quiz history entries.
- Ability to clear all quiz history while preserving saved quizzes.
- Automatic dashboard statistics updates after quiz or history deletion.
- Confirmation messages before permanently deleting user data.

---

## Technology Stack

### Frontend

- HTML5 and CSS3
- Browser JavaScript and Fetch API
- Browser `sessionStorage` for the personal Gemini key and flashcard review progress

### Backend

- Node.js 20.19 or later and Express 5
- MongoDB and Mongoose
- `express-session` and `connect-mongo` for persistent sessions
- `bcryptjs` for password hashing
- `express-rate-limit` for request rate limiting
- `multer` and `pdf-parse` for bounded uploads and text extraction
- `helmet` for HTTP security headers
- `dotenv` for environment variables
- Brevo HTTPS API for email recovery and optional login verification; Resend HTTPS and Nodemailer SMTP are supported alternatives.

### AI integration

- Google Gemini Developer API `generateContent` REST endpoint
- Node.js built-in `fetch`; the project does not use the `@google/genai` npm SDK
- Schema-constrained JSON responses with server-side validation
- Wikipedia's public API for optional research after the student approves it

Gemini assesses the submitted notes and generates study content in a model request. When the student approves additional research, MindVault retrieves relevant Wikipedia page extracts using only the requested topic, then provides the research summary and notes to Gemini. The generated set includes source links.

---

# Frontend

The frontend is in `Frontend/`. Its HTML pages share `style.css` and `script.js`.

## Frontend pages

| File | Purpose |
|---|---|
| `Frontend/index.html` | Public landing page with links to sign-up and login. |
| `Frontend/signup.html` | Account registration form. |
| `Frontend/login.html` | Login form. |
| `Frontend/forgot-password.html` | Password recovery request form. |
| `Frontend/reset-password.html` | Set a new password from a legacy reset link. |
| `Frontend/recovery.html` | Account recovery using email or a saved backup code. |
| `Frontend/account-security.html` | Manage backup recovery codes. |
| `Frontend/dashboard.html` | Username, saved-note count, quiz progress, scores, and history. |
| `Frontend/flashcards.html` | Note library, flashcard generation, saved sets, sources, and review. |
| `Frontend/quiz.html` | Quiz generation, answer submission, grading, and review. |

## Frontend supporting files

| File | Purpose |
|---|---|
| `Frontend/script.js` | Sends API requests; handles sessions, notes, flashcards, quizzes, dashboard data, Gemini keys, and account forms. |
| `Frontend/style.css` | Shared styling for navigation, forms, dashboard, flashcards, quizzes, and responsive layouts. |

The frontend sends requests with `credentials: "include"` to use the Express session cookie. Protected pages check `/api/auth/me` and redirect to login when no valid session exists. Personal Gemini keys are attached only to `/api/ai/` requests in the `x-gemini-api-key` header. Flashcard review progress is kept in the current browser tab.

---

# Backend

The backend is in `Backend/`. It connects to MongoDB before listening, configures Express sessions and security middleware, serves the frontend, and mounts authentication, note, and AI routes.

## Backend folder structure

```text
Backend/
├── models/
│   ├── FlashcardSet.js
│   ├── Note.js
│   ├── Quiz.js
│   └── User.js
├── routes/
│   ├── ai.js
│   ├── auth.js
│   └── notes.js
├── scripts/
│   ├── createTestAccount.js
│   └── testEmailDelivery.js
├── services/
│   ├── emailService.js
│   ├── geminiService.js
│   └── recoveryCodes.js
├── utils/
│   └── aiValidation.js
├── package.json
├── package-lock.json
└── server.js
```

## Backend files and responsibilities

| File | Purpose |
|---|---|
| `Backend/server.js` | Configures Express, Helmet, request parsing, MongoDB sessions, API routes, health check, static frontend serving, and startup. |
| `Backend/routes/auth.js` | Handles account registration, login, logout, session validation, six-digit email password recovery, password reset, and authentication rate limits. |
| `Backend/routes/notes.js` | Lists, uploads, extracts text from, and deletes the signed-in user's notes. |
| `Backend/routes/ai.js` | Generates and saves flashcards and quizzes, validates ownership, grades answers, retrieves saved quizzes, supports quiz retakes, manages quiz deletion and attempt history, and returns dashboard progress. |
| `Backend/services/geminiService.js` | Sends schema-constrained Gemini requests, validates generated content, and performs optional Wikipedia research. |
| `Backend/utils/aiValidation.js` | Validates generation preferences, selected note input, and quiz answers. |
| `Backend/models/User.js` | User credentials and hashed password-reset token fields. |
| `Backend/models/Note.js` | Extracted note text, filename, title, and owner ID. |
| `Backend/models/FlashcardSet.js` | Saved flashcards, difficulty, owner ID, and sources. |
| `Backend/models/Quiz.js` | Quiz questions, server-side answer keys, sources, and attempts. |
| `Backend/scripts/createTestAccount.js` | Creates or resets the course demo account. |
| `Backend/scripts/testEmailDelivery.js` | Tests configured email delivery independently of the database. |
| `Backend/services/emailService.js` | Sends email through Brevo, Resend, or SMTP. |
| `Backend/services/recoveryCodes.js` | Supports account recovery and verification code handling. |

Uploaded files are processed in memory. The backend stores extracted note text, not the original file. Uploads are limited to 4 MB and extracted note text to 120,000 characters. Scanned PDFs need OCR before upload.

## Backend Development Contributions 

As the backend developer, I focused on account management,
database integration, email delivery, account recovery,
and quiz management functionality.

- Developing account registration and login functionality.
- Implementing secure password hashing using bcryptjs.
- Integrating MongoDB for user accounts and persistent sessions.
- Troubleshooting password recovery and email delivery issues.
- Integrating Brevo's HTTPS API to deliver recovery emails.
- Implementing six-digit password recovery codes with
  expiration and attempt limits.
- Restoring the Retake Quiz functionality.
- Implementing saved quiz deletion and quiz history management.
- Ensuring users can only access and delete their own quizzes.
- Updating dashboard statistics after deleting quiz attempts.
- Developing automated backend tests.
- Resolving GitHub merge conflicts and supporting deployment
  through Render.

---

## How the frontend and backend work together

### Account registration and login

1. A student submits the sign-up or login form.
2. `Frontend/script.js` sends the request to `/api/auth/`.
3. `Backend/routes/auth.js` validates the input and reads or writes the user in MongoDB.
4. Passwords are stored as bcrypt hashes.
5. On successful login, Express creates a session and sends the `studytrack.sid` cookie.
6. Protected pages check `/api/auth/me` before showing account-specific features. If optional email login verification is enabled, the user must first complete that verification before receiving an authenticated session.

Forgot Password sends a six-digit recovery code through the configured email provider (Brevo is the tested HTTPS option). Saved backup codes provide an alternative recovery method. Legacy password-reset links are single-use and expire after 30 minutes; only the reset-token hash is stored in MongoDB. See Account recovery and optional email login verification below.

### How to recover your password

If you forget your MindVault password:

1. Open the MindVault login page.
2. Select Forgot Password.
3. Enter the email address associated with your account.
4. Check your email for a six-digit recovery code.
5. Enter the recovery code on the recovery page.
6. Create and confirm your new password.
7. Return to the login page and sign in using your new password.

Recovery codes expire after 10 minutes and allow a maximum of five verification attempts. Each successful recovery code can only be used once. If the email does not arrive, check your spam or junk folder and confirm that you entered the correct registered email. MindVault uses Brevo's HTTPS API to deliver recovery emails. Users do not need their own Brevo account or API key.

### AI quiz generation

1. The student selects saved notes or provides supplemental study material and a topic.
2. The backend verifies ownership of selected notes and checks the request limits.
3. Gemini assesses note relevance and sufficiency and, when the notes support it, generates the requested questions as structured JSON.
4. If the notes are insufficient or unrelated, the UI offers the student an option to approve additional research. Approved research uses the topic to retrieve a short Wikipedia summary.
5. The backend validates the generated questions and saves the quiz, sources, and private answer key in MongoDB.
6. The browser receives the quiz questions and options. The answer key and explanations are withheld until submission.

### Flashcard generation

Flashcards use the same note ownership, relevance assessment, optional research, and response validation flow as quizzes. Saved sets and citations are scoped to their owner. Review progress is stored in the browser tab.

### Quiz grading and feedback

The student submits one selected option for each question. The backend validates the answers, grades them against the stored answer key, records the attempt, and returns the score and answer review. Gemini provides feedback and recommendations when available; if that optional request fails, the calculated grade and fallback recommendations are still returned.

### Retaking a previous quiz

MindVault allows students to retake previously generated
quizzes without requesting new questions from Gemini.

To retake a quiz:

1. Log into your MindVault account.
2. Navigate to the Dashboard.
3. Open Quiz History or Saved Quizzes.
4. Find the quiz you want to retake.
5. Select Retake Quiz.
6. Answer the questions and submit the quiz.

Each retake creates a separate attempt. Previous scores remain saved so students can track their improvement over time. Retaking a saved quiz does not require Gemini to generate another set of questions.

### Managing saved quizzes and quiz history

Students can manage their saved quizzes and previous attempts
directly from the Dashboard.

#### Delete a saved quiz

1. Navigate to the Saved Quizzes section.
2. Find the quiz you want to remove.
3. Select Delete Quiz.
4. Confirm the deletion.

Deleting a saved quiz permanently removes its questions
and all associated quiz attempts.

#### Delete an individual history entry

1. Navigate to Quiz History.
2. Find the quiz attempt you want to remove.
3. Select Delete History Entry.
4. Confirm the deletion.

This removes only the selected attempt. The saved quiz
and its other attempts remain available.

#### Clear all quiz history

1. Navigate to Quiz History.
2. Select Clear All History.
3. Confirm the action.

This removes previous quiz scores and attempts while
preserving saved quizzes for future practice.

#### Quiz management options

| Action | Saved quiz preserved | Previous attempts preserved |
|---|---|---|
| Retake Quiz | Yes | Yes |
| Delete History Entry | Yes | Except the selected attempt |
| Clear All History | Yes | No |
| Delete Quiz | No | No |

Dashboard statistics automatically update after deletion.

All deletion actions require confirmation and are permanent.
Users can only manage quizzes and attempts belonging to
their own accounts.

---

# Project Setup and Running Locally

## Requirements

- Node.js 20.19 or later and npm.
- A MongoDB database, such as MongoDB Atlas.
- A Google Gemini API key entered on the AI Quizzes page or configured as a server-wide fallback.
- IntelliJ IDEA Ultimate (the project can also be opened in another editor that supports Node.js).

## 1. Open the project in IntelliJ IDEA Ultimate

1. Extract the project ZIP.
2. Open IntelliJ IDEA Ultimate.
3. Select **File → Open** and choose the main `MindVault` folder, not just `Backend` or `Frontend`.
4. Open the built-in Terminal with **View → Tool Windows → Terminal** or `Alt + F12`.
5. In the terminal, change to the backend directory:

   ```powershell
   cd Backend
   ```

## 2. Install backend dependencies

From the `Backend/` directory, run:

```bash
npm install
```

## 3. Create the backend environment file

Create a file named `.env` directly inside the `Backend/` directory. The `.env` file is local configuration and must not be committed to GitHub.

Add the following variables and replace the placeholders with your own values:

```env
MONGO_URI=mongodb+srv://<database_username>:<url_encoded_database_password>@<cluster-host>/?retryWrites=true&w=majority&authSource=admin
DB_NAME=studytrack
SESSION_SECRET=<random_secret_at_least_32_characters>
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
GEMINI_GOOGLE_SEARCH_ENABLED=false
APP_URL=http://localhost:3000
EMAIL_PROVIDER=brevo
BREVO_API_KEY=
BREVO_FROM_EMAIL=
BREVO_FROM_NAME=MindVault
EMAIL_LOGIN_VERIFICATION=false
PORT=3000
NODE_ENV=development
```

Environment variable reference:

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string copied from the Atlas cluster's Connect → Drivers screen. Use the database user's credentials, not the Atlas website login. URL-encode special characters in the username or password. |
| `DB_NAME` | No | MongoDB database name. Defaults to `studytrack` to keep using the project's existing database. |
| `SESSION_SECRET` | Yes | Random secret used to sign Express sessions. Use at least 32 characters. |
| `GEMINI_API_KEY` | Recommended for deployment | Optional server-wide Gemini key. A student's personal key takes priority when supplied. |
| `GEMINI_MODEL` | No | Gemini model name. Defaults to `gemini-3.8-flash`. |
| `GEMINI_GOOGLE_SEARCH_ENABLED` | No | Defaults to `false`, using free public Wikipedia research. Set to `true` only when the Google project has Search grounding access; unavailable Search requests fall back to Wikipedia. |
| `APP_URL` | Required for password reset | Public origin used to create password-reset links, such as `https://mindvault.example.com`. Use the local URL shown above during development. |
| `EMAIL_PROVIDER` | For email delivery | Set to `brevo` or `resend` for HTTPS email delivery; defaults to `smtp` for legacy local settings. |
| `RESEND_API_KEY` | Required for Resend | Server-side API key for email delivery. |
| `BREVO_API_KEY` | Required for Brevo | Server-side transactional email API key. |
| `BREVO_FROM_EMAIL` | Required for Brevo | Bare verified sender email address. |
| `BREVO_FROM_NAME` | Optional | Sender display name; defaults to MindVault. |
| `EMAIL_LOGIN_VERIFICATION` | No | Keep `false` until email delivery, login verification, and backup recovery are tested. |
| `PASSWORD_RESET_FROM` | Required for Resend | Verified sender address/name accepted by Resend, for example `MindVault <no-reply@example.com>`. |
| `PORT` | No | Local server port. Defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` when deployed. Use `development` locally. |

Generate a session secret in the IntelliJ terminal:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `SESSION_SECRET` in `Backend/.env`.

For MongoDB Atlas, create a **Database User** with read/write access to the database selected by `DB_NAME`. Allow your computer's IP for local development and the Render service's outbound IP ranges for deployment in Atlas Network Access. The Atlas database username and password are separate from the credentials used to sign into the Atlas website. If the password contains special characters, URL-encode them in `MONGO_URI`.

## 4. Run the tests

Still inside `Backend/`, run:

```bash
npm test
```

The automated tests cover validation, Gemini request/response behavior, email-provider integration, password reset, backup recovery codes, and email login verification. Mocked tests do not verify live provider delivery, a live Gemini API key, or a live MongoDB connection.

## 5. Start the application

From `Backend/`, run:

```bash
npm run dev
```

For a normal start without the Node watch mode, use:

```bash
npm start
```

The server connects to MongoDB before it starts listening. When startup succeeds, it prints a message showing the local URL.

### Backend testing coverage

The backend test suite includes coverage for:

- Authentication and password recovery.
- Brevo HTTPS email integration.
- Recovery code validation and expiration.
- Quiz generation and answer validation.
- Quiz grading and history retrieval.
- Retrieving saved quizzes for retaking.
- Quiz ownership validation.
- Saved quiz deletion.
- Individual quiz attempt deletion.
- Clearing quiz history while preserving saved quizzes.
- Protection against outdated history deletion requests.

Password recovery was successfully tested locally, including
email delivery to multiple recipients. Quiz retake and
deletion functionality were also tested locally.

Automated tests should be rerun after code changes,
and features should be verified on the deployed website.
## 6. Open the website

Open a browser and visit:

```text
http://localhost:3000/
```

Do not open `Frontend/index.html` directly from the file system. The Express server serves the frontend and handles the API requests and session cookies.

Check the backend health endpoint at:

```text
http://localhost:3000/api/health
```

A successful response reports that the backend is working and the database status is `Connected`.

## 7. Course demonstration account

The project includes a script for the course-required demonstration account:

- Username: `test`
- Password: `test`

After configuring `Backend/.env`, run this from `Backend/`:

```bash
npm run seed:test-account
```

The script creates the account if it does not exist. If the `test` username already exists, it resets that account's password to `test`. Use this weak password only in a development or course demonstration database. Do not expose this account on a public production deployment.

---

# Authentication API

Authentication routes are mounted at `/api/auth`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/signup` | Create an account. |
| `POST` | `/api/auth/login` | Verify credentials and start a session. |
| `POST` | `/api/auth/forgot-password` | Legacy single-use password-reset link request. |
| `POST` | `/api/auth/reset-password` | Set a password using a valid reset token. |
| `GET` | `/api/auth/me` | Return the signed-in user. |
| `POST` | `/api/auth/logout` | Destroy the session and clear its cookie. |
| `POST` | `/api/auth/request-recovery-code` | Request a six-digit password recovery code by email. |
| `POST` | `/api/auth/recover-with-email-code` | Verify the recovery code and securely update the user's password. |

Signup validation requires a 3–30 character username using letters, numbers, or underscores; an email address up to 254 characters; and a password of at least 8 characters and no more than 72 UTF-8 bytes. Authentication and password-reset routes are rate-limited.

---

# AI API

All `/api/ai/` endpoints require a signed-in session. Requests can include a personal Gemini key in `x-gemini-api-key`; otherwise the server uses `GEMINI_API_KEY` when configured.

## Manage uploaded notes

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/notes` | List the signed-in user's notes. |
| `POST` | `/api/notes/upload` | Upload a PDF, TXT, or Markdown note as multipart field `note`. |
| `DELETE` | `/api/notes/:noteId` | Delete an owned note. |

The AI routes verify that selected notes belong to the signed-in user before using their text.

## Generate a quiz

`POST /api/ai/quizzes/generate`

Example request:

```json
{
  "topic": "Database systems",
  "studyMaterial": "A primary key uniquely identifies each row in a table.",
  "noteIds": [],
  "questionCount": 5,
  "difficulty": "medium"
}
```

The request accepts a topic of 1–120 characters, up to five saved note IDs, and supplemental study material. Combined study material is limited to 15,000 characters; supplemental text must contain at least 20 characters when no saved notes are selected. `questionCount` must be 5, 10, or 15, and `difficulty` must be `easy`, `medium`, or `hard`.

The response includes quiz and question IDs, question text, answer options, topic labels, and sources. Correct answers and explanations are not returned until the quiz is submitted.

## Quiz history and progress

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/ai/quizzes/history` | Retrieve recent quiz attempts and the best score. |
| `GET` | `/api/ai/quizzes/progress` | Retrieve attempt count, average score, and recommendations. |
| `GET` | `/api/ai/quizzes/saved` | Retrieve saved quizzes belonging to the signed-in user. |
| `GET` | `/api/ai/quizzes/:quizId/retake` | Retrieve saved quiz questions without exposing the answer key. |
| `DELETE` | `/api/ai/quizzes/:quizId` | Permanently delete an owned quiz and its associated attempts. |
| `DELETE` | `/api/ai/quizzes/:quizId/attempts/:attemptIndex?version=VERSION` | Delete an individual quiz attempt using its index and history version. |
| `DELETE` | `/api/ai/quizzes/history` | Clear all quiz attempts while preserving saved quizzes. |

All quiz management endpoints require an authenticated
session and validate quiz ownership.The history endpoint provides the attempt index and history
version needed to safely delete an individual attempt.

No additional MongoDB collections are required for quiz
management functionality.

## Generate and retrieve flashcards

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/ai/flashcards/generate` | Generate and save a set using a topic, selected notes and/or supplemental material, card count, and difficulty. |
| `GET` | `/api/ai/flashcards` | List the signed-in user's saved sets. |
| `GET` | `/api/ai/flashcards/:setId` | Retrieve an owned set and its sources. |

Flashcard generation accepts 5, 10, or 15 cards and uses the same topic, difficulty, note-selection, and material-size limits as quiz generation.

## Submit quiz answers

`POST /api/ai/quizzes/:quizId/submit`

Example request:

```json
{
  "answers": [
    {
      "questionId": "QUESTION_MONGODB_ID",
      "selectedOption": 0
    }
  ]
}
```

`selectedOption` is a zero-based index from 0 to 3. The submission must include one valid answer for every quiz question. The backend verifies quiz ownership, calculates the grade, saves the attempt, and returns the answer review and feedback.

## Health check

`GET /api/health` returns HTTP 200 when MongoDB is connected and HTTP 503 when it is disconnected.

---

# Gemini API Key Configuration

Students can enter a personal Gemini API key in the **Gemini API Key** section of `Frontend/quiz.html` or `Frontend/flashcards.html`. A key can be created in [Google AI Studio](https://aistudio.google.com/apikey).

- A personal key takes priority over the optional server key in `GEMINI_API_KEY`.
- The browser sends the personal key only to `/api/ai/` endpoints; the backend forwards it to Google in the `x-goog-api-key` header.
- Personal keys are stored in the current tab's `sessionStorage` and are not stored in the user record, quiz record, or Express session.
- Logout clears the browser's `sessionStorage`.

---

# MongoDB Data Model

Mongoose manages users, notes, flashcard sets, and quizzes in the database selected by `DB_NAME` (default: `studytrack`). `connect-mongo` stores Express sessions in the `sessions` collection.

## `users` collection

| Field | Type | Purpose |
|---|---|---|
| `username` | String | Required, unique, lowercase username. |
| `email` | String | Required, unique, lowercase email address. |
| `passwordHash` | String | bcrypt password hash. |
| `passwordResetTokenHash` | String | Optional hash of the one-time reset token. |
| `passwordResetExpiresAt` | Date | Expiration time for the reset token. |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps. |

## `notes` collection

Stores each owner's extracted note text, title, original filename, and creation time.

## `flashcardsets` collection

Stores the owner's generated cards, topic, difficulty, creation time, and web sources.

## `quizzes` collection

| Field | Type | Purpose |
|---|---|---|
| `userId` | ObjectId | Owner of the quiz. |
| `title`, `topic`, `difficulty` | String | Quiz title and study settings. |
| `questions` | Array | Question text, four options, server-side correct answer, explanation, and topic. |
| `sources` | Array | Web source titles and links used for the quiz. |
| `attempts` | Array | Submitted options, score, feedback, topics to improve, and recommendations. |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps. |

## `sessions` collection

Managed by `connect-mongo`. Stores Express session data used to keep users signed in. The personal Gemini key is not stored in this collection.

---

# Deployment Notes

The current server serves the frontend and backend from the same origin. Create a Render **Web Service** from the GitHub repository with these settings:

| Setting | Value |
|---|---|
| Root Directory | Repository root (leave blank) |
| Build Command | `cd Backend && npm install` |
| Start Command | `cd Backend && npm start` |
| Health Check Path | `/api/health` |

Add these environment variables in Render's service settings: `MONGO_URI`, `DB_NAME=studytrack`, `SESSION_SECRET` (at least 32 random characters), `NODE_ENV=production`, `APP_URL` (the deployed HTTPS origin), `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL` (a verified sender), `BREVO_FROM_NAME=MindVault`, and `EMAIL_LOGIN_VERIFICATION=false`. Set `GEMINI_API_KEY` to enable server-wide Gemini access. `PORT` is supplied by Render. `GEMINI_MODEL` is optional and defaults to `gemini-3.8-flash`. `GEMINI_GOOGLE_SEARCH_ENABLED` defaults to `false`; set it to `true` only for a Google API project with Search grounding access.

Keep the `Frontend/` directory beside `Backend/` in the repository: Render must include both directories because Express serves `../Frontend` at runtime. In MongoDB Atlas Network Access, allow the outbound IP ranges shown for the Render service. Render's Git integration can deploy pushes to the connected branch. See [Render's Node/Express deployment guide](https://render.com/docs/deploy-node-express-app), [monorepo guide](https://render.com/docs/monorepo-support), [Atlas connection guide](https://render.com/docs/connect-to-mongodb-atlas), and [outbound IP guide](https://render.com/docs/outbound-ip-addresses).

Configure the hosting environment with:

- `MONGO_URI`
- `DB_NAME=studytrack` (retain this value to use the existing database)
- `SESSION_SECRET`
- `NODE_ENV=production`
- `GEMINI_API_KEY` (optional server-wide fallback key)
- Optionally `GEMINI_MODEL`
- `APP_URL` (the deployed HTTPS origin, not localhost)
- `EMAIL_PROVIDER=brevo`
- `BREVO_API_KEY` (private transactional email API key)
- `BREVO_FROM_EMAIL` (verified sender)
- `BREVO_FROM_NAME=MindVault`
- `EMAIL_LOGIN_VERIFICATION=false` until recovery and login verification are fully tested

For Render Free, use an HTTPS email API (Brevo or Resend); standard SMTP ports are blocked. Resend requires a verified sending domain to send to other users. For local or paid-host SMTP use `EMAIL_PROVIDER=smtp` (the default), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `APP_URL`. `APP_BASE_URL` is a legacy fallback when `APP_URL` is not set. Do not set conflicting URL values.

The commands above run from the repository root. If you open a shell in `Backend/` instead, use `npm install` and `npm start` there.

In production, the server sets secure session cookies and trusts one reverse proxy because hosting platforms commonly terminate HTTPS at the proxy. Use HTTPS for the deployed site. Do not expose the `test` / `test` demonstration account on a public deployment; use an isolated development or course demonstration database.

---

## Notes and Current Scope

- Uploaded notes are limited to PDF, TXT, and Markdown files up to 4 MB; each extracted note is limited to 120,000 characters. Scanned image PDFs need OCR before upload.
- Free users get Wikipedia web research by default and need only one Gemini model-generation request for each set. Optional Google Search grounding requires a paid Gemini API project and falls back to Wikipedia when unavailable.
- The app does not yet generate a multi-week study roadmap.
- The dashboard loads persisted quiz attempts and uploaded-note counts for the signed-in user.
- Automated tests do not replace testing with a real MongoDB Atlas connection and a valid Gemini API key.

### Account recovery and optional email login verification

- Signed-in users should visit **Dashboard → Account Security**, re-enter their password, generate eight backup codes and store them privately. Only hashes are saved in MongoDB. Generating new codes replaces the old set. Each code is single-use for either recovery or login verification.
- **Forgot Password** now sends a six-digit email recovery code instead of a URL. Codes expire in ten minutes, allow five attempts, and requests are throttled. Existing reset links are still supported until expiry. Users with saved backup codes can instead choose **Use a saved backup code** and reset their password without email. Existing locked-out users with neither working email nor saved codes need an identity-verified support process; do not bypass authentication.
- The login verification feature is opt-in at the server: `EMAIL_LOGIN_VERIFICATION=false` (default). Enable `true` only after delivery is confirmed and users have saved backup codes. It requires a valid password and an email code or a backup code; no authenticated session is created before verification. Email verification is not phishing-resistant MFA. Use a dedicated authenticator/passkeys for stronger assurance.
- Email codes reuse `EMAIL_PROVIDER`, including Brevo or Resend HTTPS or SMTP where permitted. Codes remove dependency on email links, not on delivery. Preserve the existing `SESSION_SECRET`; changing it invalidates pending email codes.
- Resetting a password invalidates older authenticated sessions and outstanding reset/login challenges. No migration script is needed for the new optional User fields.


### Brevo HTTPS configuration (local and Render)

Verify the sender and activate transactional sending in Brevo first. A verified sender alone does not guarantee delivery; domain authentication is recommended, and provider/account restrictions may apply. Use the following private environment variables for Brevo:

```env
EMAIL_PROVIDER=brevo
BREVO_API_KEY=your_private_key
BREVO_FROM_EMAIL=your_verified_sender_email
BREVO_FROM_NAME=MindVault
```

Keep `APP_URL` set to the actual application origin and `EMAIL_LOGIN_VERIFICATION=false` until recovery and login have been tested. To test transport directly from the Backend directory, set `TEST_EMAIL` to a consenting recipient, then run `node scripts/testEmailDelivery.js`. Check the Brevo transactional logs and recipient inbox. Never publish API keys, recovery codes, or `.env` files. No database or account is needed for this direct test.

### Troubleshooting email delivery

If password recovery emails work locally but do not arrive
on the deployed website, check the Render configuration.

1. Sign into the Render dashboard.
2. Select the MindVault web service.
3. Open Environment.
4. Confirm that EMAIL_PROVIDER is set to brevo.
5. Confirm that BREVO_API_KEY contains a valid API key.
6. Confirm that BREVO_FROM_EMAIL is a verified Brevo sender.
7. Confirm that APP_URL matches the deployed website.
8. Save the environment changes, rebuild, and deploy.
9. Test password recovery on the deployed website.

Check Render logs and Brevo transactional email logs if
delivery problems continue. Local .env files are not transferred to GitHub or Render.
Production environment variables must be configured separately.
Never expose API keys, database passwords, session secrets,
or recovery codes in GitHub commits.

### Backend testing coverage

The backend test suite includes coverage for:

- Authentication and password recovery.
- Brevo HTTPS email integration.
- Recovery code validation and expiration.
- Quiz generation and answer validation.
- Quiz grading and history retrieval.
- Retrieving saved quizzes for retaking.
- Quiz ownership validation.
- Saved quiz deletion.
- Individual quiz attempt deletion.
- Clearing quiz history while preserving saved quizzes.
- Protection against outdated history deletion requests.

Password recovery was successfully tested locally, including
email delivery to multiple recipients. Quiz retake and
deletion functionality were also tested locally.

Automated tests should be rerun after code changes,
and features should be verified on the deployed website.
