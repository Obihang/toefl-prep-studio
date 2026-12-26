# 2026 TOEFL iBT Compliance Audit & Upgrade Report

**Date**: 2026-12-26  
**Branch**: `dev`  
**Repository**: `toefl-prep-studio`

---

## 1. Official ETS Sources Consulted
- ETS TOEFL iBT Test Overview (`https://www.ets.org/pdfs/toefl/toefl-ibt-test-overview.pdf`)
- ETS 2026 TOEFL iBT Section Blueprint & 1–6 Band Scoring Scale (CEFR A1–C2 aligned, 0.5 increments, transitional 0–120 concordance)
- ETS 2026 Speaking (*Listen and Repeat*, *Take an Interview*), Reading (*Complete the Words*, *Read in Daily Life*, *Read an Academic Passage*), Listening (*Listen and Choose a Response*, *Listen to a Conversation*, *Listen to an Announcement*, *Listen to an Academic Talk*), and Writing (*Build a Sentence*, *Write an Email*, *Write for an Academic Discussion*) specifications and rubrics.

---

## 2. Differences Discovered & Changes Implemented

### A. Speaking — Listen and Repeat (Highest Priority)
- **Before**: No visual scene illustration; 12/14 backup sets and both curated/mock sets began with `"Welcome to..."`; no scene metadata validation.
- **After**:
  - Built **13 reusable educational SVG scenes** (`src/components/tasks/scenes/sceneRegistry.tsx`) covering household appliances (including **Coffee Machine**: reservoir, filter, timer, drip tray, control panel, max water level, cleaning indicator), kitchen prep, transit station, museum gallery, sports complex, customer service, library floor, community center, campus services, music studio, workplace safety, lab equipment, and everyday kiosk.
  - Added **Safe Custom AI SVG Support** (`src/types/listenRepeatScene.ts`, `src/utils/sceneMetadataValidator.ts`, `SafeCustomSvgRenderer`): AI-generated questions are instructed (`src/server/geminiHandler.ts`) to create new `custom` SVG scenes using strictly allowlisted primitives (`rect`, `circle`, `ellipse`, `line`, `polygon`, `polyline`, `path`, `g`) with `zoneId`s and **zero `<text>` or `<script>` tags**—validated by `validateSceneMetadata()` before rendering or saving.
  - Integrated `ListenRepeatSceneViewer` into both `ListenRepeatView.tsx` and Full Mock `Audio.tsx`, with synchronized 7-step highlighting, zero text/transcript leakage in Exam Mode, graceful fallback (`inferFallbackScene`) for legacy Firebase items, and preserved Coach Mode & Memory Trainer.
  - Replaced all `"Welcome to..."` openings in `curatedQuestions.ts` (expanded to 6 diverse scenarios) and `mockExamSetsBank.ts` (all 3 mock sets).

### B. Speaking — Take an Interview
- **Before**: Isolated 4 questions lacking spoken intro/transitions; no interviewer visual; `handleToggleMic` initialized `45s` even in Coach Mode before effect override.
- **After**:
  - Added `InterviewerAvatar.tsx` with speaking/listening states in both `SpeakingInterviewView.tsx` and Full Mock `Audio.tsx`.
  - Added `spokenIntro` (Q1) and neutral prerecorded `transitionCue`s (Q2–Q4) across `curatedQuestions.ts`, `mockExamSetsBank.ts`, `taskNormalizer.ts`, and `geminiHandler.ts`—never falsely claiming to understand the user's previous response.
  - Diversified curated interviews beyond science/academic research (Reading Habits, Study Habits, Daily Commuting).
  - Fixed `handleToggleMic` timer initialization (`45s` Exam, `90s` Coach, `0s` prep).

### C. Reading, Listening & Writing Audits
- **Reading (`DailyLifeView.tsx`)**: Added realistic document-type visual framing (email, SMS/chat, schedule, campus notice, advertisement) and explicit `daily-life` quality checks in `questionValidator.ts`.
- **Listening (`ListeningDialogueView.tsx`, `ListeningAnnouncementView.tsx`, `ListeningAcademicTalkView.tsx`, `ListeningChooseResponseView.tsx`)**: Enforced Exam Mode (`!coachMode`) audio-once playback, hidden questions/script until audio completes, and preserved Coach Mode controls and Edge Neural TTS + IndexedDB caching. Added explicit `questionValidator.ts` checks for all listening task types.
- **Writing (`BuildSentenceView.tsx`, `WriteEmailView.tsx`, `AcademicDiscussionView.tsx`, `Writing.tsx`)**: Verified 10-item `Build a Sentence` runtime supplementation in `Writing.tsx`, added `alternativeTargets` support, verified `spellCheck={false}` in Exam Mode, and confirmed `~80–120w` (Email, 7m) and `≥100w` (Discussion, 10m) guidance.

### D. Scoring & Feedback
- Upgraded `localEvaluator.ts` Listen & Repeat diagnostic diffing to classify exact repetition, minor grammatical changes, missing articles/prepositions, missing modifiers, substituted content words, meaning-preserving substitutions, omissions, and repeated words—never penalizing punctuation, capitalization, or `|` chunk markers.
- Confirmed Interview evaluation never fabricates acoustic/pronunciation measurements from STT-only input and clearly labels scores as **Estimated Practice Score** (`SpeakingEvaluationCard.tsx`, `ExamEngine.tsx`).

### E. AI Generation & Bank Safety
- Updated `geminiHandler.ts` and `taskNormalizer.ts` so generated Listen & Repeat tasks include validated `sceneMetadata` (custom SVG or allowlisted template) and non-welcome progressive sentences, and Interviews include conversational `spokenIntro`/`transitionCue`s.
- Preserved FreeLLMAPI-only auditing, FreeLLMAPI-only generation option, 2-distinct-model consensus, and non-destructive Firebase handling.

---

## 3. Remaining Limitations & Manual Verification
- **Live Browser & Microphone Check**: Automated checks verified TypeScript, build, and logic simulations offline; live microphone + Edge Neural TTS playback on desktop/mobile should be verified in Brave/Chrome by the user.
- **Existing Firebase Records**: Legacy `questions` / `coach_questions` documents in Firestore without `sceneMetadata` will automatically use `inferFallbackScene()` at runtime; no live Firestore writes were performed.
- **FreeLLMAPI Live Batch**: User should test a live `Seed +5` Listen & Repeat batch with the local FreeLLMAPI bridge connected to observe real model-generated `customSvg` scenes.
