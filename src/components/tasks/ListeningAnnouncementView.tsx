import { QuestionReviewActions } from '../QuestionReviewActions';
import type { ReviewAttempt } from '../../utils/questionReview';
import { useAttemptTiming } from '../useAttemptTiming';
import { choiceDetail } from '../../utils/dailyProgress';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  CheckCircle2,
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  Headphones,
  Megaphone,
  Loader2,
  Keyboard,
} from 'lucide-react';
import {
  speakWithCloudTTS,
  stopSpeaking,
  prefetchSpeechAudio,
  stripSpeakerAndFormatting,
  fetchCloudTtsAudio,
  chunkTextForTTS,
  pickRandomVoice,
} from '../../utils/audioSpeech';
import { convertToScaledScore, convertScaledToBand6, savePracticeRecord } from '../../utils/scoreTracker';
import { auth } from '../../firebase';
import { saveMistake } from '../../utils/mistakes';
import { inferListeningQuestionType } from '../../utils/taskNormalizer';
import { TaskSubtitleMeta, TaskReportButton } from '../shared/TaskHeaderMeta';

interface QuestionItem {
  q: string;
  options: string[];
  answer: number;
  why?: string;
  explanation?: string;
  questionType?: string;
  audioExcerpt?: string;
}

export interface ListeningAnnouncementTask {
  id?: string;
  title: string;
  context?: string;
  speakerName?: string;
  speakerGender?: 'male' | 'female';
  script?: string;
  announcement?: string;
  text?: string;
  level?: string;
  difficulty?: string;
  topic?: string;
  questions: QuestionItem[];
}

interface Props {
  task: ListeningAnnouncementTask;
  onNextTask?: () => void;
  onComplete?: (result: number) => void;
  leftColumnClassName?: string;
  rightColumnClassName?: string;
  footerBarClassName?: string;
  coachMode?: boolean;
  announcer?: SpeechSynthesisVoice;
}

export const ListeningAnnouncementView: React.FC<Props> = ({
  task,
  onNextTask,
  onComplete,
  leftColumnClassName = 'lg:sticky lg:top-6 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto',
  rightColumnClassName = 'lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-2 scroll-smooth',
  footerBarClassName = 'flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200',
  coachMode = false,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [listeningAudioFinished, setListeningAudioFinished] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playCount, setPlayCount] = useState(0);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<number>(0);
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0);
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});

  const [playingExcerptIdx, setPlayingExcerptIdx] = useState<number | null>(null);
  const [loadingExcerptIdx, setLoadingExcerptIdx] = useState<number | null>(null);
  const [review, setReview] = useState<ReviewAttempt | null>(null);
  const { submitTime } = useAttemptTiming(isPlaying || isLoadingAudio || playingExcerptIdx !== null || loadingExcerptIdx !== null);

  const playbackSessionRef = useRef(0);

  const scriptText = task.script || task.announcement || task.text || '';
  const cleanScript = stripSpeakerAndFormatting(scriptText);
  const speakerName = task.speakerName || 'Campus Speaker';
  const gender: 'male' | 'female' = task.speakerGender === 'female' ? 'female' : 'male';
  const voiceName = useMemo(() => pickRandomVoice(gender).voiceId, [task.id, task.title, gender]);

  // Reset state on task change and pre-warm audio chunk on mount
  useEffect(() => {
    setSelectedAnswers({});
    setSubmitted(false);
    setListeningAudioFinished(false);
    setShowTranscript(false);
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setPlayingExcerptIdx(null);
    setLoadingExcerptIdx(null);
    setPlayCount(0);
    setActiveQuestionIdx(0);
    setRevealedHints({});
    setCheckedQuestions({});
    if (cleanScript) {
      prefetchSpeechAudio(cleanScript, voiceName, gender).catch(() => {});
    }
    task.questions?.forEach((q) => {
      if (q?.audioExcerpt) {
        const cleanEx = stripSpeakerAndFormatting(q.audioExcerpt);
        if (cleanEx) {
          prefetchSpeechAudio(cleanEx, voiceName, gender).catch(() => {});
        }
      }
    });
    return () => {
      stopSpeaking();
    };
  }, [task.id, task.title, cleanScript, voiceName, gender, task.questions]);

  const handlePlayExcerpt = async (qIdx: number, rawExcerpt: string) => {
    const cleanEx = stripSpeakerAndFormatting(rawExcerpt);
    if (!cleanEx) return;

    if (playingExcerptIdx === qIdx) {
      playbackSessionRef.current++;
      stopSpeaking();
      setPlayingExcerptIdx(null);
      setLoadingExcerptIdx(null);
      return;
    }

    const currentSession = ++playbackSessionRef.current;
    stopSpeaking();
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setPlayingExcerptIdx(null);
    setLoadingExcerptIdx(qIdx);

    try {
      const chunks = chunkTextForTTS(cleanEx);
      if (chunks.length > 0) {
        await fetchCloudTtsAudio(chunks[0], gender, voiceName);
      }
      if (playbackSessionRef.current !== currentSession) return;

      await speakWithCloudTTS(
        cleanEx,
        gender,
        {
          rate: coachMode ? audioSpeed : 0.95,
          voice: voiceName,
          voiceName,
          gender,
          onStart: () => {
            if (playbackSessionRef.current === currentSession) {
              setLoadingExcerptIdx(null);
              setPlayingExcerptIdx(qIdx);
            }
          },
          onEnd: () => {
            if (playbackSessionRef.current === currentSession) {
              setPlayingExcerptIdx(null);
              setLoadingExcerptIdx(null);
            }
          },
          onError: () => {
            if (playbackSessionRef.current === currentSession) {
              setPlayingExcerptIdx(null);
              setLoadingExcerptIdx(null);
            }
          },
        },
        voiceName
      );
    } catch {
      if (playbackSessionRef.current === currentSession) {
        setPlayingExcerptIdx(null);
        setLoadingExcerptIdx(null);
      }
    }
  };

  const handlePlayAudio = async () => {
    if (isPlaying) {
      playbackSessionRef.current++;
      stopSpeaking();
      setIsPlaying(false);
      setIsLoadingAudio(false);
      return;
    }

    const currentSession = ++playbackSessionRef.current;
    setIsLoadingAudio(true);

    try {
      const chunks = chunkTextForTTS(cleanScript);
      if (chunks.length > 0) {
        await fetchCloudTtsAudio(chunks[0], gender, voiceName);
      }

      if (playbackSessionRef.current !== currentSession) return;

      await speakWithCloudTTS(cleanScript, gender, {
        rate: coachMode ? audioSpeed : 0.95,
        voice: voiceName,
        voiceName,
        gender,
        onStart: () => {
          if (playbackSessionRef.current === currentSession) {
            setIsLoadingAudio(false);
            setIsPlaying(true);
            setPlayCount((prev) => prev + 1);
          }
        },
        onEnd: () => {
          if (playbackSessionRef.current === currentSession) {
            setIsPlaying(false);
            setIsLoadingAudio(false);
            setListeningAudioFinished(true);
          }
        },
        onError: () => {
          if (playbackSessionRef.current === currentSession) {
            setIsPlaying(false);
            setIsLoadingAudio(false);
          }
        },
      });
    } catch {
      if (playbackSessionRef.current === currentSession) {
        setIsPlaying(false);
        setIsLoadingAudio(false);
      }
    }
  };

  const handleSelect = (qIdx: number, optIdx: number) => {
    if (submitted) return;
    setActiveQuestionIdx(qIdx);
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const calculateScore = useCallback(() => {
    let correct = 0;
    task.questions.forEach((q, i) => {
      if (selectedAnswers[i] === q.answer) correct++;
    });
    return correct;
  }, [task.questions, selectedAnswers]);

  const handleSubmit = useCallback(() => {
    if (submitted || Object.keys(selectedAnswers).length === 0) return;
    setSubmitted(true);
    setShowTranscript(true);

    const correctCount = calculateScore();
    const total = task.questions.length;
    const scaledScore = convertToScaledScore(correctCount, total);

    task.questions.forEach((q, i) => {
      if (selectedAnswers[i] !== q.answer) {
        saveMistake(
          `${task.title} — ${q.q}`,
          'Listening Announcement',
          q.options[selectedAnswers[i]] ?? 'No answer',
          q.options[q.answer],
          q.why || q.explanation || 'Directly stated in the announcement.'
        );
      }
    });

    const attempt: ReviewAttempt = {
      reviewContext: scriptText,
      answers: task.questions.map((q, i) => choiceDetail(q, selectedAnswers[i])),
      taskType: 'listening-announcement',
      taskTitle: task.title,
      section: 'Listening',
      score: correctCount,
      maxScore: total,
      scaledScore30: scaledScore,
      bandScore6: convertScaledToBand6(scaledScore, 'Listening'),
      ...submitTime(),
      feedbackSummary: `Scored ${correctCount}/${total} on campus announcement listening (${Math.round((correctCount / total) * 100)}%)`,
    };
    setReview(attempt);
    savePracticeRecord(attempt);

    onComplete?.(scaledScore);
  }, [submitted, selectedAnswers, calculateScore, task.questions, task.title, onComplete]);

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setListeningAudioFinished(false);
    setShowTranscript(false);
    stopSpeaking();
    setIsPlaying(false);
    setActiveQuestionIdx(0);
    setRevealedHints({});
    setCheckedQuestions({});
  };

  const score = submitted ? calculateScore() : 0;
  const total = task.questions.length;
  const allAnswered = task.questions.every((_, i) => selectedAnswers[i] !== undefined);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          (target.tagName === 'INPUT' && (target as HTMLInputElement).type !== 'radio'))
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!submitted && Object.keys(selectedAnswers).length > 0) {
          handleSubmit();
        }
        return;
      }

      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
        if (submitted) return;
        if (allAnswered && activeQuestionIdx >= total - 1) {
          e.preventDefault();
          handleSubmit();
        } else if (selectedAnswers[activeQuestionIdx] !== undefined) {
          e.preventDefault();
          const nextIdx = Math.min(total - 1, activeQuestionIdx + 1);
          setActiveQuestionIdx(nextIdx);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [submitted, selectedAnswers, allAnswered, activeQuestionIdx, total, handleSubmit]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{task.title}</h2>
          <TaskSubtitleMeta
            task={task}
            extra={`Speaker: ${speakerName} (${gender}) · ${task.questions.length} Questions`}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
            <Keyboard className="w-3.5 h-3.5 text-slate-400" />
            <span><strong className="font-semibold text-slate-800">Enter</strong>: Next item</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span><strong className="font-semibold text-teal-800">Ctrl + Enter</strong>: Submit</span>
          </div>
          <TaskReportButton task={task} />
        </div>
      </div>

      {/* Grid: Audio Card on Left, Questions on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Announcement Player */}
        <div className={`space-y-4 ${leftColumnClassName}`}>
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
                  Campus Announcement Audio
                </div>
                <div className="text-sm font-medium text-slate-200">{task.context || 'University Broadcast'}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-700/60 mb-5">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                <span>Announcer: <strong className="text-white">{speakerName}</strong></span>
                <span className="capitalize text-slate-400">{gender} voice</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Listen carefully to the announcement. In the real exam, questions are answered without full script access until completion.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                onClick={handlePlayAudio}
                disabled={!coachMode && !isPlaying && (playCount > 0 || listeningAudioFinished)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all shadow-md ${
                  !coachMode && !isPlaying && (playCount > 0 || listeningAudioFinished)
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-70'
                    : isPlaying
                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 animate-pulse cursor-pointer'
                    : 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                }`}
                title={!coachMode && !isPlaying && playCount > 0 ? 'Exam Mode: Audio can only be played once' : undefined}
              >
                {isLoadingAudio ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pause Audio</span>
                  </>
                ) : !coachMode && (playCount > 0 || listeningAudioFinished) ? (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Audio Played (1/1)</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{playCount > 0 ? 'Replay Announcement' : 'Play Announcement'}</span>
                  </>
                )}
              </button>

              {(coachMode || submitted) && (
                <button
                  onClick={() => setShowTranscript(!showTranscript)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-lg border border-slate-700/60 transition-colors cursor-pointer"
                >
                  {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showTranscript ? 'Hide Script' : 'Show Script'}
                </button>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-teal-400" />
                <span>
                  {isPlaying
                    ? `Playing (${speakerName})...`
                    : playCount > 0
                    ? `Played ${playCount} time${playCount > 1 ? 's' : ''}`
                    : 'Ready to play — click Play Announcement'}
                </span>
              </div>

              {coachMode && (
                <div className="inline-flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5 text-[11px]">
                  {[
                    { rate: 0.85, label: '0.85x Slow' },
                    { rate: 1.0, label: '1.0x Normal' },
                    { rate: 1.15, label: '1.15x Fast' },
                  ].map((sp) => (
                    <button
                      key={sp.rate}
                      type="button"
                      onClick={() => setAudioSpeed(sp.rate)}
                      className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                        audioSpeed === sp.rate
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Script Reveal */}
            {(coachMode || submitted) && showTranscript && (
              <div className="mt-4 p-4 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-slate-200 leading-relaxed font-normal">
                <div className="text-[11px] font-semibold text-teal-400 uppercase tracking-wider mb-1">
                  Full Announcement Transcript:
                </div>
                &ldquo;{cleanScript}&rdquo;
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Comprehension Questions */}
        <div className={`space-y-5 ${rightColumnClassName}`}>
          {!listeningAudioFinished && !submitted && !coachMode ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
              <p className="text-sm text-slate-700 font-medium leading-relaxed">
                🎧 Listen to the audio track completely. In Exam Mode, the audio plays once and comprehension questions will appear automatically once the audio finishes.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Comprehension Questions</span>
                <span className="text-xs text-slate-500 font-mono">
                  {Object.keys(selectedAnswers).length}/{total} Answered
                </span>
              </div>

          {task.questions.map((q, qIdx) => {
            const userChoice = selectedAnswers[qIdx];
            const isCorrect = userChoice === q.answer;
            const skillBadge = inferListeningQuestionType(q.q, q.questionType, Boolean(q.audioExcerpt));
            const showEval = submitted || Boolean(coachMode && checkedQuestions[qIdx]);

            return (
              <div
                key={qIdx}
                className={`bg-white border rounded-xl p-5 shadow-xs transition-colors ${
                  showEval
                    ? isCorrect
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-rose-200 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-md bg-slate-100 text-slate-700 text-xs font-bold shrink-0">
                      {qIdx + 1}
                    </span>
                    <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                      {skillBadge}
                    </span>
                  </div>
                  {coachMode && !submitted && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) => ({
                            ...prev,
                            [qIdx]: !prev[qIdx],
                          }))
                        }
                        className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                      >
                        {revealedHints[qIdx] ? 'Hide Hint' : '💡 Coach Hint'}
                      </button>
                      {userChoice !== undefined && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextChecked = !checkedQuestions[qIdx];
                            setCheckedQuestions((prev) => ({
                              ...prev,
                              [qIdx]: nextChecked,
                            }));
                            if (nextChecked && userChoice !== q.answer) {
                              saveMistake(
                                `${task.title} — ${q.q}`,
                                'Listening Announcement',
                                q.options[userChoice] ?? 'No answer',
                                q.options[q.answer],
                                q.why || q.explanation || 'Directly stated in the announcement.'
                              );
                            }
                          }}
                          className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                        >
                          {checkedQuestions[qIdx] ? 'Hide Check' : '✓ Check Question'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {coachMode && revealedHints[qIdx] && !submitted && (
                  <div className="mb-3 p-3 rounded-lg bg-indigo-50/80 border border-indigo-200 text-xs text-indigo-950 leading-relaxed">
                    <strong className="font-bold text-indigo-900">🎓 Announcement Listening Tip:</strong>{' '}
                    {(() => {
                      const rawHint = (q as any).hint;
                      if (typeof rawHint === 'string') return rawHint;
                      if (rawHint && typeof rawHint === 'object') {
                        return String(rawHint.text || rawHint.hint || rawHint.tip || rawHint.strategy || JSON.stringify(rawHint));
                      }
                      return String(q.why || q.explanation || '');
                    })()}
                  </div>
                )}

                {q.audioExcerpt && (
                  <div className="mb-3.5 p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-200 font-medium">
                      <Headphones className="w-4 h-4 text-teal-400 shrink-0" />
                      <span>🎧 Listen again to part of the announcement</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlayExcerpt(qIdx, q.audioExcerpt!)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                        playingExcerptIdx === qIdx
                          ? 'bg-amber-500 text-slate-950 animate-pulse'
                          : 'bg-teal-500 hover:bg-teal-400 text-slate-950'
                      }`}
                    >
                      {loadingExcerptIdx === qIdx ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Loading...</span>
                        </>
                      ) : playingExcerptIdx === qIdx ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Stop Excerpt</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play Excerpt</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="mb-3.5">
                  <p className="text-sm font-semibold text-slate-900 leading-snug">{q.q}</p>
                </div>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = userChoice === optIdx;
                    const isRightOption = q.answer === optIdx;

                    let optionClasses =
                      'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 text-slate-800';

                    if (showEval) {
                      if (isRightOption) {
                        optionClasses = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium';
                      } else if (isSelected && !isRightOption) {
                        optionClasses = 'border-rose-400 bg-rose-50 text-rose-900';
                      } else {
                        optionClasses = 'border-slate-200 bg-white text-slate-400 opacity-60';
                      }
                    } else if (isSelected) {
                      optionClasses = 'border-teal-700 bg-teal-50/60 text-teal-900 font-medium ring-1 ring-teal-700';
                    }

                    return (
                      <label
                        key={optIdx}
                        onClick={() => handleSelect(qIdx, optIdx)}
                        className={`flex items-start gap-3 p-3 rounded-lg border text-xs sm:text-sm cursor-pointer transition-all ${optionClasses}`}
                      >
                        <input
                          type="radio"
                          name={`la-question-${qIdx}`}
                          checked={isSelected}
                          onChange={() => handleSelect(qIdx, optIdx)}
                          disabled={submitted}
                          className="mt-0.5 text-teal-700 focus:ring-teal-700 shrink-0"
                        />
                        <span className="leading-snug">{opt}</span>
                      </label>
                    );
                  })}
                </div>

                {showEval && (
                  <div className="mt-3.5 pt-3 border-t border-slate-200/80 text-xs leading-relaxed">
                    <div className="flex items-start gap-1.5 text-slate-700">
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <strong className={isCorrect ? 'text-emerald-700' : 'text-slate-800'}>
                          {isCorrect ? 'Correct!' : 'Official Explanation:'}
                        </strong>{' '}
                        <span>{q.why || q.explanation || 'Directly stated in the announcement.'}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Action Bar */}
          <div className={footerBarClassName}>
            {!submitted ? (
              <button
                onClick={handleSubmit}
                disabled={!allAnswered}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:hover:bg-teal-700 rounded-lg shadow-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Submit Answers
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retake
                </button>
                {onNextTask && (
                  <button
                    onClick={onNextTask}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Next Announcement
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {submitted && (
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-lg whitespace-nowrap shrink-0">
                <span className="whitespace-nowrap">
                  Score: <strong className="font-mono text-slate-900">{score}</strong>/{total}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="whitespace-nowrap">
                  Est. Scaled: <strong className="font-mono text-teal-800 whitespace-nowrap">Band {convertScaledToBand6(convertToScaledScore(score, total), 'Listening').toFixed(1)} / 6.0</strong>
                </span>
              </div>
            )}
            {submitted && review && <QuestionReviewActions record={review} />}
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
