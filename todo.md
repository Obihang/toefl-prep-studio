# TODO — TOEFL Prep Studio (`dev`)

- [ ] **Manual Browser & Mic Verification**: Test Listen & Repeat (synchronized SVG scene + 7-step highlighting, zero text leakage in Exam Mode) and Take an Interview (interviewer avatar + spoken intro/transitions + 45s timer) with a real microphone on desktop & mobile.
- [ ] **Live FreeLLMAPI Generation Check**: Connect FreeLLMAPI bridge in Settings → Data & Question Bank, run `Seed +5` on Listen & Repeat, and inspect the AI-generated `customSvg` scene in Exam Mode.
- [ ] **Non-Destructive Firebase Audit**: Run Dev Admin Question Audit (FreeLLMAPI-only) on exported Firestore tasks to identify any legacy `"Welcome to..."` Listen & Repeat sets before approving any cloud updates.
