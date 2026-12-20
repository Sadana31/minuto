# Where AWS is used in Minuto, and how to check your limits

## Services and the code that uses them

| Service | What it does here | Where in the code |
|---|---|---|
| **Cognito** (sign-in) | Sign up, confirm, sign in, refresh, **forgot password** | `frontend/src/services/auth.ts` (`cognito()` calls the public Cognito API, `signUp`, `confirm`, `forgotPassword`, `resetPassword`). Defined in `infrastructure/template.yaml` (`UserPool`, `UserPoolClient`). The API checks the token in the `Api` resource (`Auth` > `Cognito`). |
| **API Gateway** (HTTP API) | Every `/subjects`, `/sessions`, `/recall`, `/games`, `/usage` call | `infrastructure/template.yaml` (`Api`, and each function's `Events`). Throttle: `DefaultRouteSettings` (10 requests/s). Request routing: `backend/shared/http.ts`. |
| **Lambda** | One function per area | `backend/functions/*/index.ts`; each is declared in `template.yaml` as `*Function`. |
| **DynamoDB** | One table for everything (subjects, topics, lessons, stats, usage counters) | Client: `backend/shared/db.ts` (`DynamoDBDocumentClient`). Table: `template.yaml` (`Table`). |
| **Bedrock** (Nova Lite) | Writes lessons (explanations, 3 MCQs, flashcards), grades the written answer, reads syllabus text | Client: `backend/shared/bedrock.ts` (`ConverseCommand`). Lessons: `backend/shared/lesson.ts` (two parallel calls). Grading: `backend/functions/active-recall/index.ts` (`POST /recall/submit`). Syllabus: `backend/functions/syllabus-analysis/index.ts`. Model id: `ModelId` parameter in `template.yaml`. |
| **S3** | Stores uploaded PDFs, extracted text, analysis JSON | Upload URL and checks: `backend/functions/syllabus-upload/index.ts` (`getSignedUrl`, `HeadObjectCommand`). Read/write: `document-extraction`, `syllabus-analysis`, `topic-prioritization`. Bucket: `template.yaml` (`Bucket`, deleted after 30 days). Browser PUT: `frontend/src/services/api.ts` (`processSyllabus`). |
| **Textract** | Optional PDF text extraction (falls back to Bedrock) | `backend/functions/document-extraction/index.ts`. Mode: `ExtractionMode` parameter. |
| **Step Functions** | Pipeline: extract, analyse, prioritise, save | Started in `syllabus-upload/index.ts` (`StartExecutionCommand`). Definition: `template.yaml` (`Pipeline`). |
| **CloudWatch Logs** | Lambda and pipeline logs | Automatic; pipeline log group in `template.yaml` (`PipelineLogs`). |

**Not AWS:** text to speech uses the browser's own voices (`frontend/src/services/speech.ts`), so it is free. Amazon Polly would be the AWS alternative if you want higher-quality voices later.

## How to check how much of your limits are left

**In the app:** Settings, then "Usage and limits". It shows uploads left today (the app's own daily cost guard), AI calls and tokens used today, and lessons written. Backend: `GET /usage` in `backend/functions/rewards/index.ts`. Change the daily upload cap with `sam deploy --parameter-overrides DailyUploadLimit=10`.

**In the AWS console (your account's real limits):**

1. **Credits left:** Billing and Cost Management, then Credits (also on the Billing home page).
2. **Bedrock quotas:** Service Quotas, then Amazon Bedrock, then your model's requests per minute and tokens per minute.
3. **Bedrock use over time:** CloudWatch, then Metrics, then Bedrock (`InputTokenCount`, `OutputTokenCount`, `Invocations`).
4. **Spend alerts:** Billing, then Budgets.
5. **Free-tier usage:** Billing, then Free tier.
6. **API throttling:** `DefaultRouteSettings` in `template.yaml` (10 requests/s, burst 20).

Cost notes: a lesson is generated once per topic (2 Bedrock calls) and then cached. MCQ quizzes, blitz, flashcards, games and the daily spin cost no Bedrock calls at all. Only the written-answer check costs one call.
