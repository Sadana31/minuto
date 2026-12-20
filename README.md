# Minuto

Upload a syllabus PDF. Minuto finds the high-coverage topics, spreads them across your days, and teaches them in short, in-depth lessons (explanations, flashcards, 3 quiz questions and a written question), and brings them back with multiple-choice recall.

    React (localhost:5173) -> Cognito (sign in) -> API Gateway -> Lambda -> DynamoDB
    PDF -> S3 -> Step Functions: extract (Textract or Bedrock) -> analyse (Bedrock) -> prioritise and save

## 0. Try the screens first (no AWS needed)

Install Node.js 22 or newer, then:

    cd frontend
    npm install
    npm run demo        # http://localhost:5173, sample data only (any email/password; codes are 123456)
    npm test            # smoke test of the whole demo app

## 1. Create your AWS account

1. Sign up at https://aws.amazon.com/free and choose the **Free plan**. New customers get $100 in credits, and can earn up to $100 more. It lasts 6 months or until the credits run out. There is no separate student requirement. If you have had an AWS account before, you are not eligible.
2. Turn on **MFA** for the root user (account menu > Security credentials).
3. **Billing and Cost Management > Budgets > Create budget**: use the zero-spend template, or a $5 monthly budget, with your email. Credits can hide spend, so also check the credit balance on the Billing home page.
4. Set the console region to **US East (N. Virginia), us-east-1**.
5. Open **Amazon Bedrock > Playground**, pick **Nova Lite** and send "hello". If this fails, fix it before deploying (new accounts can have restricted quotas; open a support case).

## 2. Install the tools

| Tool | macOS | Windows |
|---|---|---|
| AWS CLI (2.32.0 or newer) | `brew install awscli` | `winget install Amazon.AWSCLI` |
| AWS SAM CLI | `brew install aws-sam-cli` | `winget install Amazon.SAM-CLI` |
| esbuild (used by `sam build`) | `npm install -g esbuild` | same |

Linux: follow the AWS install pages for both CLIs.

## 3. Connect your AWS credentials

Never paste keys into the code, `.env`, GitHub or a chat. The frontend needs no AWS keys at all.

**Recommended: browser sign-in (temporary credentials)**

    aws login                 # choose region us-east-1, finish in the browser
    aws sts get-caller-identity

If you sign in as an IAM user rather than root, attach the `SignInLocalDevelopmentAccess` policy to it. A session lasts up to 12 hours; run `aws login` again afterwards.

If `sam deploy` says it cannot find credentials, add this to `~/.aws/config` (Windows: `%USERPROFILE%\.aws\config`):

    [profile minuto]
    credential_process = aws configure export-credentials --profile default --format process
    region = us-east-1

then add `--profile minuto` to the `sam` commands.

**Fallback: access keys.** In IAM, create a user for development (not root), give it deploy permissions (`AdministratorAccess` is the simple choice for a personal learning account), create an access key, and run `aws configure`. Delete the key when the hackathon ends.

## 4. Deploy the backend

    cd backend
    npm install
    npm test
    npm run typecheck
    cd ../infrastructure
    sam build
    sam deploy           # review the change list, answer y

Copy the three **Outputs** (ApiUrl, UserPoolClientId, Region).

## 5. Connect the frontend

    cd ../frontend
    cp .env.example .env.local     # Windows: copy .env.example .env.local

Put the outputs into `.env.local`:

    VITE_API_URL=<ApiUrl>
    VITE_COGNITO_CLIENT_ID=<UserPoolClientId>
    VITE_AWS_REGION=<Region>

Then `npm run dev`. Create an account, enter the emailed code, add a subject, and upload a small PDF (start with 5 to 10 pages).

## Textract and the free plan

AWS's service list for its new sign-up experience puts **Textract on the Paid plan only**. So `ExtractionMode` defaults to `auto`: Textract is tried first, and if your account cannot use it, Bedrock reads the PDF directly. That path is limited to **4.5 MB** per PDF. You can force either:

    sam deploy --parameter-overrides ExtractionMode=bedrock

## Useful settings

- `DailyUploadLimit=10` changes how many syllabus PDFs one user can analyse per day (default 5).
- `ModelId` changes the Bedrock model (default `amazon.nova-lite-v1:0`, called inside us-east-1). Other regions or models may need an inference profile ID.

## Cost guards built in

5 documents per user per day (`DailyUploadLimit`), a document length cap, lessons generated once and cached, API throttling, uploads deleted after 30 days. Anyone who can reach your API can sign up, so delete the stack when you are done.

## If something fails

- Upload shows "Failed": Step Functions console > the Minuto state machine > the execution.
- API error: CloudWatch > Log groups > `/aws/lambda/minuto-...`.
- CORS error: open the app at exactly `http://localhost:5173`.

## Delete everything

Empty the S3 bucket in the console (its name starts with `minuto-bucket`), then `sam delete` from `infrastructure/`.

## Design notes and what is not built

- Priority is `0.30C + 0.25B + 0.20D + 0.15E + 0.10R`. Without past exam questions, E is dropped and the other weights are rescaled.
- Recall falls on days 1, 3, 7 and 14. A weak answer repeats or restarts the ladder.
- One DynamoDB table; recall fields live on the topic item.
- Not built: EventBridge and SNS reminders (due reviews are worked out when you open the app), Amplify hosting, and a separate auth Lambda (Cognito handles auth).

## What is in the app

- **Lessons:** warm-up, in-depth explanation (sections, key points, example, analogy, common mistakes), flashcards, 3 MCQs and one written question. No timers. Read any lesson aloud with text to speech (browser voices, free).
- **Recall:** lists every completed lesson. Each has an MCQ quiz that moves its review schedule (days 1, 3, 7, 14). "Recall for 30 seconds" is a timed quick-fire round across all lessons.
- **Arcade:** Daily spin, Memory Match (built from your flashcards) and the 30-second blitz. XP from games never changes your streak.
- **Settings:** 7 themes plus a custom accent colour, text size, reduced motion, sound effects, voice and speed, usage and limits.
- **Account:** sign up, confirm, sign in, **forgot password** (Cognito emails a code).
- **No duplicate subjects:** names are compared ignoring case and extra spaces, in the browser and on the server.

Lessons created before this version have no quiz, so they are rewritten (once) the next time you open them, and then appear in Recall.

See `AWS_USAGE.md` for where each AWS service is used in the code and how to check your limits.

After pulling these changes run `sam build && sam deploy` again: there are new API routes, a new `DailyUploadLimit` parameter, and `MinSessionSeconds` is gone.
