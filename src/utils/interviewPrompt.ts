export function interviewPrompt(q: {question: string; spokenIntro?: string; transitionCue?: string}, index: number) {
  const text = q.question.trim();
  const cues = [q.spokenIntro, q.transitionCue].filter((x): x is string => !!x && !text.toLowerCase().startsWith(x.trim().toLowerCase()));
  if (q.spokenIntro || q.transitionCue || /^(thank you|thanks|interesting|i see|good points|next,|finally|lastly|let['’]s|i['’]d like)/i.test(text))
    return [...cues, text].join(' ');
  const intro = index === 0 ? "Thank you for joining me. Let's start with your experience."
    : index === 3 ? "I have one last question for you."
    : /prefer|would you rather/i.test(text) ? "Now I'd like to hear about your preferences."
    : /think|agree|opinion|should/i.test(text) ? "Next, I'd like to hear your opinion."
    : "Let's explore that a little further.";
  return intro + ' ' + text;
}
