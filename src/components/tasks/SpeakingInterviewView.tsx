import { QuestionReviewActions } from '../QuestionReviewActions';
import { gradingDetails, type ReviewAttempt } from '../../utils/questionReview';
import { interviewPrompt } from '../../utils/interviewPrompt';
import { useAttemptTiming } from '../useAttemptTiming';
import { InterviewerAvatar } from './InterviewerAvatar';
import { StepProgressBar } from '../shared/StepProgressBar';
import { parseDialogueLine } from '../../utils/voices';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { markUserAiRequest } from '../../utils/userActivity';
import { SpeakingInterviewTask } from '../../data/curatedQuestions';
import { Mic, Play, Sparkles, AlertCircle, ArrowRight, Loader2, Headphones, Zap, RotateCcw, MoreHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { OfflineTranscriberModal } from '../shared/OfflineTranscriberModal';
import { checkModelCachedStatus, getWhisperModelChoice } from '../../utils/localWhisperStt';
import {
  speakWithCloudTTS,
  chunkTextForTTS,
  fetchCloudTtsAudio,
  stopSpeaking,
  createVoiceSession,
  VoiceSession,
  playChime,
  playRecordingBeep,
  prewarmMicrophoneStream,
  transcribeAudioBlob,
  prefetchSpeechAudio,
  stripSpeakerAndFormatting,
  getPracticeVoice,
  inferGenderFromSpeaker,
} from '../../utils/audioSpeech';
import { filterWhisperHallucinations, detectFillerWords } from '../../utils/audio/fluencyMetrics';
import { calculateSpeakingMetrics, SpeakingMetrics } from '../../utils/speakingMetrics';
import { savePracticeRecord } from '../../utils/scoreTracker';
import { saveMistake } from '../../utils/mistakes';
import { getApiHeaders, hasAnyStoredApiKey } from '../../utils/apiKey';
import { safeFetchJson } from '../../utils/apiHelper';
import { evaluateLocally, mergeAiAndLocalEvaluation } from '../../utils/localEvaluator';
import { SpeakingControls } from '../views/speaking/SpeakingControls';
import { SpeakingEvaluationCard } from '../views/speaking/SpeakingEvaluationCard';
import { TaskSubtitleMeta, TaskReportButton, CollapsibleTaskInstructions } from '../shared/TaskHeaderMeta';

interface Props {
  task: SpeakingInterviewTask;
  coachMode?: boolean;
  onNextTask?: () => void;
  onComplete?: (result: any) => void;
  onOpenApiKeySettings?: () => void;
  localGraderLabel?: string;
  aiGraderLabel?: string;
  apiKeyPromptText?: string;
  keyboardShortcutHint?: string;
  activeCardHighlightClass?: string;
  interviewer?: SpeechSynthesisVoice;
}

export const SpeakingInterviewView: React.FC<Props> = ({
  task,
  coachMode = false,
  onNextTask,
  onComplete,
  onOpenApiKeySettings,
}) => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [, setStep] = useState<'idle' | 'speaking' | 'done'>('idle');
  const [answers, setAnswers] = useState<Record<string | number, any>>({});
  const answersRef = useRef<Record<string | number, any>>({});
  const [showPromptText, setShowPromptText] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'practice' | 'review'>('practice');
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [expandedReviewIdx, setExpandedReviewIdx] = useState<number | null>(0);

  const [activeAudioIdx, setActiveAudioIdx] = useState<number | null>(null);
  const [loadingAudioIdx, setLoadingAudioIdx] = useState<number | null>(null);
  const [activeMicIdx, setActiveMicIdx] = useState<number | null>(null);
  const [micStatus, setMicStatus] = useState<'idle' | 'listening' | 'transcribing'>('idle');

  const [autoStart, setAutoStart] = useState(true);
  const autoStartRef = useRef(autoStart);
  autoStartRef.current = autoStart;

  const [timeLeft, setTimeLeft] = useState<number>(coachMode ? 90 : 45);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcribeSeconds, setTranscribeSeconds] = useState(0);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalSeconds, setEvalSeconds] = useState(0);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [evaluationResult, setEvaluationResult] = useState<any>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [isBenchmarkOpen, setIsBenchmarkOpen] = useState(true);
  const [audioBlobs, setAudioBlobs] = useState<Record<number, Blob>>({});
  const [transcribeErrors, setTranscribeErrors] = useState<Record<number, string | null>>({});
  const [audioErrors, setAudioErrors] = useState<Record<number, string | null>>({});

  const [isTranscriberModalOpen, setIsTranscriberModalOpen] = useState(false);
  const [isAnyModelCached, setIsAnyModelCached] = useState<boolean>(true);

  const blobsRef = useRef<Record<number, Blob>>({});
  const hasCompletedRef = useRef<boolean>(false);
  const gradingRef = useRef(false);

  useEffect(() => {
    const checkCached = async () => {
      const active = getWhisperModelChoice();
      const isCached = await checkModelCachedStatus(active);
      setIsAnyModelCached(isCached);
    };
    checkCached();
  }, [isTranscriberModalOpen]);

  const [playingRecordingQIndex, setPlayingRecordingQIndex] = useState<number | null>(null);
  const { submitTime, isPaused } = useAttemptTiming(activeAudioIdx !== null || loadingAudioIdx !== null || activeMicIdx !== null || micStatus !== 'idle' || playingRecordingQIndex !== null);
  const activePlayingKeyRef = useRef<string | null>(null);
  const questionAudioRef = useRef<HTMLAudioElement | null>(null);
  const recordingAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackSessionIdRef = useRef<number>(0);
  const taskSessionIdRef = useRef<number>(0);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const viewModeRef = useRef<'practice' | 'review'>(viewMode);
  viewModeRef.current = viewMode;
  const voiceSessionRef = useRef<VoiceSession | null>(null);

  const clearPendingAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const stopAllAudio = useCallback(() => {
    playbackSessionIdRef.current++;
    clearPendingAutoAdvance();
    if (recordingAudioRef.current) {
      try {
        recordingAudioRef.current.pause();
        recordingAudioRef.current.currentTime = 0;
      } catch {}
      recordingAudioRef.current = null;
    }
    if (questionAudioRef.current) {
      try {
        questionAudioRef.current.pause();
        questionAudioRef.current.currentTime = 0;
      } catch {}
      questionAudioRef.current = null;
    }
    activePlayingKeyRef.current = null;
    setActiveAudioIdx(null);
    setLoadingAudioIdx(null);
    setPlayingRecordingQIndex(null);
    stopSpeaking();
  }, []);

  // Always start 100% clean on mount or task change (no old draft restoration across reloads)
  useEffect(() => {
    taskSessionIdRef.current++;
    gradingRef.current = false;
    setIsEvaluating(false);
    clearPendingAutoAdvance();
    hasCompletedRef.current = false;
    blobsRef.current = {};
    setCurrentQIndex(0);
    setStep('idle');
    setEvaluationResult(null);
    setEvalError(null);
    setShowPromptText(false);
    setViewMode('practice');
    setExpandedReviewIdx(0);
    setShowMoreMenu(false);
    setTranscribeErrors({});
    answersRef.current = {};
    setAnswers({});
    setAudioBlobs({});
    // Clean up any legacy draft keys
    try {
      const draftStorageKey = `toefl_draft_speaking_interview_${task.id || task.title}`;
      localStorage.removeItem(draftStorageKey);
    } catch {}
    return () => {
      taskSessionIdRef.current++;
      clearPendingAutoAdvance();
      stopAllAudio();
    };
  }, [task.id, task.title, stopAllAudio, clearPendingAutoAdvance, coachMode]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const interviewerName = (task as any).interviewerName || 'Interviewer';
  const interviewerVoiceInfo = useMemo(() => {
    const explicitGender = (task as any).interviewerGender;
    const inferred =
      explicitGender === 'male' || explicitGender === 'female'
        ? explicitGender
        : inferGenderFromSpeaker(`${interviewerName} ${task.context || ''}`);
    return getPracticeVoice(inferred || undefined);
  }, [task.id, task.title, interviewerName, (task as any).interviewerGender, task.context]);

  const interviewerGender = interviewerVoiceInfo.gender;
  const interviewerVoice = interviewerVoiceInfo.voiceId;

  // Silent background pre-synthesis of interviewer questions using the SAME single interviewer voice
  useEffect(() => {
    if (!task?.questions || task.questions.length === 0) return;
    let cancelled = false;

    const firstQ = task.questions[0] && interviewPrompt(task.questions[0], 0);
    if (firstQ) {
      const firstChunks = chunkTextForTTS(firstQ);
      if (firstChunks.length > 0) {
        fetchCloudTtsAudio(firstChunks[0], interviewerGender, interviewerVoice).catch(() => {});
      }
    }

    (async () => {
      for (const [index, q] of task.questions.entries()) {
        if (cancelled) break;
        await prefetchSpeechAudio(interviewPrompt(q, index), interviewerVoice, interviewerGender).catch(() => {});
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [task.id, task.title, interviewerVoice, interviewerGender, task.questions]);

  // Stop audio/timers/voice session on unmount
  useEffect(() => {
    return () => {
      if (voiceSessionRef.current) {
        voiceSessionRef.current.abort();
      }
      stopAllAudio();
    };
  }, [stopAllAudio]);

  // Live 45s TOEFL response countdown timer while recording
  const handleToggleMicRef = useRef<(qIdx: number) => Promise<void>>(async () => {});

  useEffect(() => {
    let interval: any = null;
    if (micStatus === 'listening' && activeMicIdx !== null) {
      const allowedSec = coachMode
        ? Math.max(90, task.questions[activeMicIdx]?.responseTimeSeconds || 90)
        : task.questions[activeMicIdx]?.responseTimeSeconds || 45;
      setRecordingSeconds(0);
      setTimeLeft(allowedSec);
      let remaining = allowedSec;
      const targetIdx = activeMicIdx;
      interval = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
        remaining -= 1;
        setTimeLeft(Math.max(0, remaining));
        if (remaining <= 0) {
          clearInterval(interval);
          handleToggleMicRef.current(targetIdx);
        }
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => clearInterval(interval);
  }, [micStatus, activeMicIdx, task.questions, coachMode]);

  // Live timer for transcription duration
  useEffect(() => {
    let interval: any = null;
    if (micStatus === 'transcribing') {
      setTranscribeSeconds(0);
      interval = setInterval(() => setTranscribeSeconds((s) => s + 1), 1000);
    } else {
      setTranscribeSeconds(0);
    }
    return () => clearInterval(interval);
  }, [micStatus]);

  // Live timer for evaluation duration
  useEffect(() => {
    let interval: any = null;
    if (isEvaluating) {
      setEvalSeconds(0);
      interval = setInterval(() => setEvalSeconds((s) => s + 1), 1000);
    } else {
      setEvalSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isEvaluating]);

  const handlePlayQuestion = async (qIdx: number) => {
    setCurrentQIndex(qIdx);

    const itemKey = `question_${qIdx}`;
    const wasPlayingThis = activePlayingKeyRef.current === itemKey;
    stopAllAudio();
    if (wasPlayingThis) {
      return;
    }

    // If currently recording another question, stop it first
    if (voiceSessionRef.current && activeMicIdx !== null) {
      try {
        voiceSessionRef.current.abort();
      } catch {}
      voiceSessionRef.current = null;
      setActiveMicIdx(null);
      setMicStatus('idle');
      setAudioLevel(0);
    }

    activePlayingKeyRef.current = itemKey;
    const currentSession = ++playbackSessionIdRef.current;

    setLoadingAudioIdx(qIdx);
    setAudioErrors((prev) => ({ ...prev, [qIdx]: null }));

    const targetQ = task.questions[qIdx];
    if (!targetQ) return;
    const parsed = parseDialogueLine(targetQ.question);
    const qMeta = targetQ as typeof targetQ & { spokenIntro?: string; transitionCue?: string };
    const cleanQ = interviewPrompt({...qMeta, question: parsed.spokenText || stripSpeakerAndFormatting(targetQ.question)}, qIdx);
    const effGender = interviewerGender;
    const voice = interviewerVoice;

    // Pre-warm next question's first chunk in parallel if available
    const nextItem = task.questions[qIdx + 1] as
      | (typeof targetQ & { spokenIntro?: string; transitionCue?: string })
      | undefined;
    if (nextItem?.question) {
      const nextFull = interviewPrompt(nextItem, qIdx + 1);
      const nextChunks = chunkTextForTTS(nextFull);
      if (nextChunks.length > 0) {
        fetchCloudTtsAudio(nextChunks[0], effGender, voice).catch(() => {});
      }
    }

    if (playbackSessionIdRef.current !== currentSession) return;

    try {
      await speakWithCloudTTS(
        cleanQ,
        effGender,
        {
          rate: 0.95,
          voice,
          voiceName: voice,
          gender: effGender,
          speaker: interviewerName,
          onStart: () => {
            if (playbackSessionIdRef.current === currentSession) {
              setLoadingAudioIdx(null);
              setActiveAudioIdx(qIdx);
            }
          },
          onEnd: async () => {
            if (playbackSessionIdRef.current === currentSession) {
              if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
              setActiveAudioIdx(null);
              setLoadingAudioIdx(null);
              if (autoStartRef.current && viewModeRef.current === 'practice') {
                void prewarmMicrophoneStream();
                if (coachMode) await playRecordingBeep();
                if (
                  playbackSessionIdRef.current === currentSession &&
                  viewModeRef.current === 'practice'
                ) {
                  handleToggleMicRef.current(qIdx);
                }
              }
            }
          },
          onError: (err) => {
            if (playbackSessionIdRef.current === currentSession) {
              if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
              setActiveAudioIdx(null);
              setLoadingAudioIdx(null);
              setAudioErrors((prev) => ({ ...prev, [qIdx]: err?.message || String(err) }));
            }
          },
        },
        voice
      );
    } catch (err: any) {
      if (playbackSessionIdRef.current === currentSession) {
        if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
        setActiveAudioIdx(null);
        setLoadingAudioIdx(null);
        setAudioErrors((prev) => ({ ...prev, [qIdx]: err?.message || String(err) }));
      }
    }
  };

  const complete = (responses: Record<string | number, any>) =>
    task.questions.length > 0 && task.questions.every((_, i) =>
      typeof responses[i] === 'string' && responses[i].trim().length > 0);

  const handleEvaluateAI = async (
    mode: 'local' | 'ai' = hasAnyStoredApiKey() ? 'ai' : 'local',
    overrideAnswers?: Record<string | number, any>
  ) => {
    const effectiveAnswers = overrideAnswers || answersRef.current;
    if (!complete(effectiveAnswers) || gradingRef.current || isPaused()) return;
    gradingRef.current = true;
    const gradeSession = taskSessionIdRef.current;
    clearPendingAutoAdvance();
    const timing = submitTime();
    if (mode === 'ai') markUserAiRequest();
    setIsEvaluating(true);
    setEvalError(null);

    const submissionData = task.questions.map((q, i) => {
      const rawResp = typeof effectiveAnswers[i] === 'string' ? effectiveAnswers[i] : '';
      const { transcript: response } = filterWhisperHallucinations(rawResp, []);
      const fillerWords = ['um', 'uh', 'like', 'er', 'ah', 'actually', 'basically'];
      const words = response.toLowerCase().match(/\b\w+\b/g) || [];
      const metrics = effectiveAnswers[`metrics_${i}`] as SpeakingMetrics | undefined;
      const fillerCount = metrics?.fillerWordCount ?? words.filter((w) => fillerWords.includes(w)).length;
      const wordCount = words.length;
      const timeInMinutes = (q.responseTimeSeconds || 45) / 60;
      const wpm =
        metrics?.wpm !== undefined
          ? metrics.wpm
          : timeInMinutes > 0
          ? Math.round(wordCount / timeInMinutes)
          : 0;

      return {
        question: q.question,
        transcript: response,
        studentResponse: response,
        fillerCount,
        wpm,
      };
    });

    const avgWpm = Math.round(
      submissionData.reduce((acc, s) => acc + (s.wpm || 120), 0) / (submissionData.length || 1)
    );
    const totalPauses = submissionData.reduce((acc, _, i) => {
      const m = effectiveAnswers[`metrics_${i}`] as SpeakingMetrics | undefined;
      return acc + (m?.pauseCount || 0);
    }, 0);
    const maxPause = Math.max(
      ...submissionData.map(
        (_, i) => (effectiveAnswers[`metrics_${i}`] as SpeakingMetrics | undefined)?.longestPauseSeconds || 0
      ),
      0
    );
    const totalFillers = submissionData.reduce((acc, s) => acc + (s.fillerCount || 0), 0);

    const localBaseline = evaluateLocally(
      'speaking-interview',
      {
        title: task.title,
        context: task.context,
        questions: task.questions.map((q) => q.question),
      },
      submissionData,
      {
        task,
        submissionData,
        wpm: avgWpm,
        pauseCount: totalPauses,
        longestPause: maxPause,
        fillerCount: totalFillers,
      }
    );

    let evalData: any = null;

    if (mode === 'local' || !hasAnyStoredApiKey()) {
      evalData = localBaseline;
    } else {
      try {
        const json = await safeFetchJson('/api/evaluate-response', {
          method: 'POST',
          headers: getApiHeaders(),
          body: JSON.stringify({
            taskType: 'speaking-interview',
            promptData: {
              title: task.title,
              context: task.context,
              questions: task.questions.map((q) => q.question),
            },
            studentResponse: submissionData,
          }),
        });

        if (json.success && json.data) {
          evalData = mergeAiAndLocalEvaluation(json.data, localBaseline);
        } else {
          evalData = localBaseline;
        }
      } catch (err: any) {
        console.warn('[SpeakingInterview] Network error, running local rubric evaluator:', err);
        evalData = localBaseline;
      }
    }

    if (taskSessionIdRef.current !== gradeSession) return;
    if (evalData) {
      const scaled = evalData.scaledScore ?? localBaseline.scaledScore;
      const band6 = evalData.bandScore6 ?? localBaseline.bandScore6;

      const formattedTranscript = submissionData
        .map(
          (s, idx) =>
            `Q${idx + 1}: ${s.question}\nResponse: ${s.studentResponse?.trim() || '(No response recorded)'}`
        )
        .join('\n\n');

      const review: ReviewAttempt = {
        ...gradingDetails(evalData),
        taskType: 'speaking-interview',
        taskTitle: task.title,
        section: 'Speaking',
        score: scaled,
        maxScore: 30,
        scaledScore30: scaled,
        bandScore6: band6,
        ...timing,
        studentResponse: formattedTranscript,
        speakingItems: submissionData.map((item, i) => ({
          prompt: item.question,
          response: item.studentResponse?.trim() || '',
          feedback: [
            evalData.questionScores?.[i] != null && 'Score — ' + evalData.questionScores[i] + '/5',
            item.wpm > 0 && item.wpm + ' words/min (estimated)',
            'Filler count — ' + item.fillerCount,
          ].filter(Boolean).join(' · '),
        })),
        feedbackSummary:
          evalData.summary ||
          `Speaking Interview: Band ${band6.toFixed(1)}/6.0 · Raw Rubric: ${
            evalData.rawRubricScore ?? evalData.bandScore
          }/5.0 (${evalData.performanceLevel})`,
        grammarErrors: Array.isArray(evalData.corrections)
          ? evalData.corrections
          : Array.isArray(evalData.grammarErrors)
          ? evalData.grammarErrors
          : [],
        modelAnswer: evalData.modelBand6Rewrite || evalData.exemplar || '',
      };
      setEvaluationResult({ ...evalData, submissionData, review });

      if (Array.isArray(evalData.corrections)) {
        for (const correction of evalData.corrections) {
          if (correction?.original && correction?.corrected) {
            await saveMistake(
              `${task.title} (Speaking Interview)`,
              'Take an Interview',
              correction.original,
              correction.corrected,
              correction.explanation || 'Speaking grammar & lexical refinement'
            );
            if (taskSessionIdRef.current !== gradeSession) return;
          }
        }
      }

      savePracticeRecord(review, undefined, blobsRef.current);

      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onComplete?.(scaled);
      }

      setViewMode('review');
      setExpandedReviewIdx(0);
    }
    gradingRef.current = false;
    setIsEvaluating(false);
  };

  const advanceAfterAnswer = (qIdx: number, sessionAtStop: number) => {
    if (isPaused() || !answersRef.current[qIdx]?.trim()) return;
    // Auto-Flow advancement to next question (Q1 -> Q2 -> Q3 -> Q4) or final evaluation
    if (autoStartRef.current && taskSessionIdRef.current === sessionAtStop) {
      if (qIdx + 1 < task.questions.length) {
        const nextIdx = qIdx + 1;
        setCurrentQIndex(nextIdx);
        clearPendingAutoAdvance();
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          autoAdvanceTimerRef.current = null;
          if (
            taskSessionIdRef.current !== sessionAtStop ||
            isPaused() ||
            viewModeRef.current !== 'practice'
          ) {
            return;
          }
          handlePlayQuestion(nextIdx);
        }, 500);
      } else if (qIdx >= task.questions.length - 1) {
        const allAttemptedNow = complete(answersRef.current);
        if (allAttemptedNow) {
          setStep('done');
          setViewMode('review');
          clearPendingAutoAdvance();
          autoAdvanceTimerRef.current = window.setTimeout(() => {
            autoAdvanceTimerRef.current = null;
            if (
              taskSessionIdRef.current !== sessionAtStop ||
              isPaused()
            ) {
              return;
            }
            handleEvaluateAI(hasAnyStoredApiKey() ? 'ai' : 'local', answersRef.current);
          }, 300);
        }
      }
    }
  };

  const handleToggleMic = async (qIdx: number) => {
    setMicNotice(null);
    markUserAiRequest();
    setCurrentQIndex(qIdx);

    // If currently recording this question, stop and finalize transcript
    if (activeMicIdx === qIdx && voiceSessionRef.current) {
      const sessionAtStop = taskSessionIdRef.current;
      const activeSession = voiceSessionRef.current;
      voiceSessionRef.current = null;
      setMicStatus('transcribing');

      let finalTranscript = '';
      let finalMetrics: SpeakingMetrics | undefined = undefined;
      let sttFailed = false;
      let sttErrorMessage = '';

      try {
        const result = await activeSession.stop();
        if (taskSessionIdRef.current !== sessionAtStop) return;
        if (result.audioBlob) {
          blobsRef.current[qIdx] = result.audioBlob;
          setAudioBlobs((prev) => ({
            ...prev,
            [qIdx]: result.audioBlob!,
          }));
        }

        const { transcript: cleanedFromSession } = filterWhisperHallucinations(
          result.transcript || '',
          []
        );
        finalTranscript = cleanedFromSession.trim();
        finalMetrics = result.metrics;

        // If session returned empty transcript but we have a non-silent audio blob, run transcribeAudioBlob
        if (!finalTranscript && !result.isSilent && result.audioBlob && result.audioBlob.size > 500) {
          try {
            const sttRes = await transcribeAudioBlob(result.audioBlob);
            if (taskSessionIdRef.current !== sessionAtStop) return;
            const { transcript: cleanedStt } = filterWhisperHallucinations(
              sttRes.transcript || '',
              sttRes.words || []
            );
            if (cleanedStt.trim()) {
              finalTranscript = cleanedStt.trim();
              finalMetrics =
                sttRes.metrics ||
                calculateSpeakingMetrics(
                  sttRes.words || [],
                  finalTranscript,
                  (sttRes.durationMs || 0) / 1000,
                  task.questions[qIdx]?.responseTimeSeconds || 45
                );
            }
          } catch (sttErr: any) {
            if (taskSessionIdRef.current !== sessionAtStop) return;
            sttFailed = true;
            sttErrorMessage =
              sttErr?.message ||
              'Speech transcription failed. Your audio was saved — click Retry STT or re-record.';
            console.warn('[SpeakingInterview] transcribeAudioBlob fallback notice:', sttErr);
          }
        }

        // Fall back to any live transcript already in answersRef if non-empty and not a hallucination
        if (!finalTranscript) {
          const existingLive =
            typeof answersRef.current[qIdx] === 'string' ? answersRef.current[qIdx] : '';
          const { transcript: cleanedExisting } = filterWhisperHallucinations(existingLive, []);
          finalTranscript = cleanedExisting.trim();
        }

        if (!finalTranscript && !result.isSilent) {
          sttFailed = true;
          sttErrorMessage = result.error || sttErrorMessage || 'No transcript returned. Retry or record again.';
        }

        if (taskSessionIdRef.current !== sessionAtStop) return;

        if (sttFailed && !finalTranscript) {
          setTranscribeErrors((prev) => ({ ...prev, [qIdx]: sttErrorMessage }));
          setMicNotice(sttErrorMessage);
        } else {
          setTranscribeErrors((prev) => ({ ...prev, [qIdx]: null }));
          const updatedAnswers = {
            ...answersRef.current,
            [qIdx]: finalTranscript,
            ...(finalMetrics ? { [`metrics_${qIdx}`]: finalMetrics } : {}),
          };
          answersRef.current = updatedAnswers;
          setAnswers(updatedAnswers);
        }
      } catch (err: any) {
        if (taskSessionIdRef.current !== sessionAtStop) return;
        sttFailed = true;
        sttErrorMessage = err?.message || 'Failed to process voice recording';
        setTranscribeErrors((prev) => ({ ...prev, [qIdx]: sttErrorMessage }));
        setMicNotice(sttErrorMessage);
      } finally {
        if (taskSessionIdRef.current !== sessionAtStop) return;
        setActiveMicIdx(null);
        setMicStatus('idle');
        setAudioLevel(0);
        setStep('idle');
        playChime(440, 250);
      }

      // Do NOT auto-advance or auto-grade a partial interview after a technical transcription failure
      if (sttFailed) {
        return;
      }

      advanceAfterAnswer(qIdx, sessionAtStop);
      return;
    }

    // If currently recording another question, stop it first and preserve its blob
    if (voiceSessionRef.current && activeMicIdx !== null) {
      const prevIdx = activeMicIdx;
      const prevSession = voiceSessionRef.current;
      voiceSessionRef.current = null;
      try {
        const prevResult = await prevSession.stop();
        if (prevResult.audioBlob) {
          blobsRef.current[prevIdx] = prevResult.audioBlob;
          setAudioBlobs((prev) => ({ ...prev, [prevIdx]: prevResult.audioBlob! }));
        }
      } catch {}
      setAudioLevel(0);
    }

    // Stop any playing question audio before opening the mic
    stopAllAudio();

    delete blobsRef.current[qIdx];
    setAudioBlobs({ ...blobsRef.current });
    // Clear old text and metrics for this question so it starts fresh
    const clearedAnswers = {
      ...answersRef.current,
      [qIdx]: '',
      [`metrics_${qIdx}`]: undefined,
    };
    answersRef.current = clearedAnswers;
    setAnswers(clearedAnswers);

    const baseSec = task.questions[qIdx]?.responseTimeSeconds || 45;
    const allowedSec = coachMode ? Math.max(90, baseSec) : baseSec;
    setTimeLeft(allowedSec);
    setStep('speaking');

    const session = createVoiceSession({
      onTranscriptUpdate: (transcript) => {
        const { transcript: cleanedLive } = filterWhisperHallucinations(transcript, []);
        setAnswers((prev) => {
          const next = {
            ...prev,
            [qIdx]: cleanedLive,
          };
          answersRef.current = next;
          return next;
        });
      },
      onAudioLevel: (lvl) => setAudioLevel(lvl),
      onQuietWarning: (warning) => setMicNotice(warning),
      onDeviceDisconnected: (msg) => setMicNotice(msg),
      onNotice: (notice) => setMicNotice(notice),
      onStatusChange: (status, errorMsg) => {
        if (status === 'listening' || status === 'waiting_for_voice') {
          setMicStatus('listening');
        } else if (status === 'processing') {
          setMicStatus('transcribing');
        } else if (status === 'idle') {
          setMicStatus('idle');
          setAudioLevel(0);
        } else if (status === 'error') {
          setMicStatus('idle');
          setActiveMicIdx(null);
          setAudioLevel(0);
          if (errorMsg) setMicNotice(errorMsg);
        }
      },
    });

    voiceSessionRef.current = session;
    setActiveMicIdx(qIdx);

    try {
      await session.start();
    } catch (err: any) {
      voiceSessionRef.current = null;
      setActiveMicIdx(null);
      setMicStatus('idle');
      setAudioLevel(0);
      setMicNotice(err.message || 'Microphone could not be accessed. You can type your response.');
    }
  };

  handleToggleMicRef.current = handleToggleMic;

  const handlePlayUserRecording = (qIndex: number) => {
    const itemKey = `user_rec_${qIndex}`;
    const wasPlayingThis = activePlayingKeyRef.current === itemKey;
    stopAllAudio();
    if (wasPlayingThis) {
      return;
    }

    const blob = audioBlobs[qIndex] || blobsRef.current[qIndex];
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.loop = false;
    activePlayingKeyRef.current = itemKey;
    recordingAudioRef.current = audio;
    setPlayingRecordingQIndex(qIndex);

    audio.onended = () => {
      if (recordingAudioRef.current === audio) {
        recordingAudioRef.current = null;
      }
      if (activePlayingKeyRef.current === itemKey) {
        activePlayingKeyRef.current = null;
      }
      setPlayingRecordingQIndex(null);
      URL.revokeObjectURL(url);
    };

    audio.onerror = () => {
      if (recordingAudioRef.current === audio) {
        recordingAudioRef.current = null;
      }
      if (activePlayingKeyRef.current === itemKey) {
        activePlayingKeyRef.current = null;
      }
      setPlayingRecordingQIndex(null);
      URL.revokeObjectURL(url);
    };

    audio.play().catch(() => {
      if (recordingAudioRef.current === audio) {
        recordingAudioRef.current = null;
      }
      if (activePlayingKeyRef.current === itemKey) {
        activePlayingKeyRef.current = null;
      }
      setPlayingRecordingQIndex(null);
      URL.revokeObjectURL(url);
    });
  };

  // Press Enter while recording to immediately stop recording and trigger transcription
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey && activeMicIdx !== null && micStatus === 'listening') {
        e.preventDefault();
        e.stopPropagation();
        handleToggleMicRef.current(activeMicIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeMicIdx, micStatus]);

  const activeIdx = Math.min(
    activeMicIdx !== null ? activeMicIdx : activeAudioIdx !== null ? activeAudioIdx : currentQIndex,
    Math.max(0, task.questions.length - 1),
  );
  const qItem = task.questions[activeIdx];
  const isAudioPlayingThis = activeAudioIdx === activeIdx;
  const isLoadingAudioThis = loadingAudioIdx === activeIdx;
  const isRecordingThis = activeMicIdx === activeIdx && micStatus === "listening";
  const isTranscribingThis = activeMicIdx === activeIdx && micStatus === "transcribing";
  const isBusy =
    activeAudioIdx !== null ||
    loadingAudioIdx !== null ||
    activeMicIdx !== null ||
    playingRecordingQIndex !== null ||
    micStatus !== "idle";
  const qAnswer = typeof answers[activeIdx] === "string" ? answers[activeIdx] : "";
  const answeredCount = task.questions.filter((_, i) => typeof answers[i] === "string" && answers[i].trim().length > 0).length;
  const allQuestionsAttempted = task.questions.length > 0 && answeredCount === task.questions.length;
  const canEnterReview = !isBusy && (coachMode ? answeredCount > 0 : allQuestionsAttempted);

  const handleRetryTranscription = async (qIdx: number) => {
    const blob = blobsRef.current[qIdx];
    if (!blob) return;
    const sessionAtRetry = taskSessionIdRef.current;
    setActiveMicIdx(qIdx);
    setMicStatus('transcribing');
    setMicNotice(null);
    try {
      const sttRes = await transcribeAudioBlob(blob);
      if (taskSessionIdRef.current !== sessionAtRetry) return;
      const { transcript: cleaned } = filterWhisperHallucinations(
        sttRes.transcript || '',
        sttRes.words || [],
      );
      const finalTranscript = cleaned.trim();
      if (!finalTranscript) {
        const msg = 'No clear speech detected during retry. Please re-record this question.';
        setTranscribeErrors((prev) => ({ ...prev, [qIdx]: msg }));
        setMicNotice(msg);
      } else {
        const finalMetrics =
          sttRes.metrics ||
          calculateSpeakingMetrics(
            sttRes.words || [],
            finalTranscript,
            (sttRes.durationMs || 0) / 1000,
            task.questions[qIdx]?.responseTimeSeconds || 45,
          );
        setTranscribeErrors((prev) => ({ ...prev, [qIdx]: null }));
        const updated = {
          ...answersRef.current,
          [qIdx]: finalTranscript,
          [`metrics_${qIdx}`]: finalMetrics,
        };
        answersRef.current = updated;
        setAnswers(updated);
        advanceAfterAnswer(qIdx, sessionAtRetry);
      }
    } catch (err: any) {
      if (taskSessionIdRef.current !== sessionAtRetry) return;
      const msg = err?.message || 'Retry transcription failed.';
      setTranscribeErrors((prev) => ({ ...prev, [qIdx]: msg }));
      setMicNotice(msg);
    } finally {
      if (taskSessionIdRef.current !== sessionAtRetry) return;
      setActiveMicIdx(null);
      setMicStatus('idle');
    }
  };

  const rawFormula = (qItem as any)?.speakingFormula;
  const rawVocab = (qItem as any)?.topicVocabulary || (qItem as any)?.topicVocab;
  const vocabList: any[] = Array.isArray(rawVocab)
    ? rawVocab
    : ["empirical evidence", "practical implementation", "long-term sustainability", "measurable impact"];
  const rawStarters = (qItem as any)?.sentenceStarters;
  const startersList: any[] = Array.isArray(rawStarters)
    ? rawStarters
    : [
        "From my perspective, the most compelling factor is...",
        "To illustrate this with a concrete example,...",
      ];

  const handleResetInterview = () => {
    taskSessionIdRef.current++;
    gradingRef.current = false;
    setIsEvaluating(false);
    if (voiceSessionRef.current) {
      voiceSessionRef.current.abort();
      voiceSessionRef.current = null;
    }
    setActiveMicIdx(null);
    setMicStatus('idle');
    stopAllAudio();
    hasCompletedRef.current = false;
    setTranscribeErrors({});
    setAnswers({});
    answersRef.current = {};
    setAudioBlobs({});
    blobsRef.current = {};
    setEvaluationResult(null);
    setEvalError(null);
    setShowPromptText(false);
    setCurrentQIndex(0);
    setViewMode("practice");
    setExpandedReviewIdx(0);
  };

  const handleStartAutoFlow = () => {
    taskSessionIdRef.current++;
    gradingRef.current = false;
    setIsEvaluating(false);
    stopAllAudio();
    hasCompletedRef.current = false;
    setTranscribeErrors({});
    setAnswers({});
    answersRef.current = {};
    setAudioBlobs({});
    blobsRef.current = {};
    setEvaluationResult(null);
    setEvalError(null);
    setShowPromptText(false);
    setCurrentQIndex(0);
    setViewMode("practice");
    setAutoStart(true);
    autoStartRef.current = true;
    handlePlayQuestion(0);
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <OfflineTranscriberModal
        isOpen={isTranscriberModalOpen}
        onClose={() => setIsTranscriberModalOpen(false)}
        onModelChanged={() => {
          const active = getWhisperModelChoice();
          checkModelCachedStatus(active).then(setIsAnyModelCached);
        }}
      />

      {/* Compact Header & Primary Action */}
      <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
            {task.title}
          </h2>
          <TaskSubtitleMeta
            task={task}
            extra={`Interviewer: ${interviewerName} · ${task.questions.length} Questions (0s Prep · ${coachMode ? "90s" : "45s"})`}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {(canEnterReview || viewMode === "review") && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setViewMode("practice")}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  viewMode === "practice"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Practice
              </button>
              <button
                type="button"
                disabled={!canEnterReview}
                onClick={() => {
                  clearPendingAutoAdvance();
                  setViewMode("review");
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  viewMode === "review"
                    ? "bg-white text-teal-800 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Review ({answeredCount}/{task.questions.length})
              </button>
            </div>
          )}

          {viewMode === "practice" && (
            <button
              type="button"
              onClick={handleStartAutoFlow}
              disabled={isBusy}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{answeredCount > 0 ? "Restart Interview" : "Start Interview"}</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu((prev) => !prev)}
              aria-expanded={showMoreMenu}
              aria-label="More options"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
              <span>More</span>
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-30 space-y-2.5 text-xs">
                <label className="flex items-center justify-between gap-2 cursor-pointer select-none py-1">
                  <span className="font-semibold text-slate-800">Auto-Flow Sequence</span>
                  <input
                    type="checkbox"
                    checked={autoStart}
                    onChange={(e) => setAutoStart(e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                </label>

                {coachMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPromptText((prev) => !prev);
                      setShowMoreMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold cursor-pointer"
                  >
                    {showPromptText ? "Hide Coach Guide" : "Show Coach Guide"}
                  </button>
                )}

                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      handleResetInterview();
                      setShowMoreMenu(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Attempt</span>
                  </button>
                )}

                <div className="border-t border-slate-100 pt-2">
                  <TaskReportButton task={task} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {!isAnyModelCached && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Offline Whisper speech model not downloaded yet (~75MB / ~245MB).</span>
          </div>
          <button
            type="button"
            onClick={() => setIsTranscriberModalOpen(true)}
            className="px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            Download Model
          </button>
        </div>
      )}

      {micNotice && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="font-semibold block mb-0.5">Microphone Notice</strong>
            <span>{micNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setMicNotice(null)}
            className="text-amber-700 hover:text-amber-900 text-xs font-semibold px-2 py-1 rounded-md hover:bg-amber-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {viewMode === "practice" && qItem ? (
        <div className="space-y-4">
          {/* Compact Horizontal Numbered Progress Row Above the Visual */}
          <StepProgressBar
            itemLabel="Question"
            currentIndex={activeIdx}
            disabled={isBusy}
            readOnly={!coachMode}
            steps={task.questions.map((_, i) => ({
              completed: typeof answers[i] === "string" && answers[i].trim().length > 0,
            }))}
            onSelect={
              coachMode
                ? (idx) => {
                    if (!isBusy) {
                      clearPendingAutoAdvance();
                      setCurrentQIndex(idx);
                    }
                  }
                : undefined
            }
          />

          {/* Stable Virtual Interviewer Avatar */}
          <InterviewerAvatar
            interviewerName={interviewerName}
            interviewerGender={interviewerGender}
            state={
              activeAudioIdx !== null
                ? "speaking"
                : micStatus === "listening"
                ? "listening"
                : "idle"
            }
            questionNumber={activeIdx + 1}
            totalQuestions={task.questions.length}
          />

          {/* Single Active Question Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
            <SpeakingControls
              currentQIndex={activeIdx}
              totalQuestions={task.questions.length}
              currentQ={qItem}
              isPlayingAudio={isAudioPlayingThis}
              isLoadingAudio={isLoadingAudioThis}
              audioError={audioErrors[activeIdx] || null}
              onHearQuestion={() => handlePlayQuestion(activeIdx)}
              timeLeft={
                isRecordingThis
                  ? timeLeft
                  : coachMode
                  ? Math.max(90, qItem.responseTimeSeconds || 90)
                  : qItem.responseTimeSeconds || 45
              }
              hasRecording={Boolean(audioBlobs[activeIdx])}
              isPlayingRecording={playingRecordingQIndex === activeIdx}
              onPlayUserRecording={() => handlePlayUserRecording(activeIdx)}
              isTranscribing={isTranscribingThis}
              isRecording={isRecordingThis}
              transcribeSeconds={transcribeSeconds}
              onManualMicToggle={() => handleToggleMic(activeIdx)}
              audioLevel={audioLevel}
              recordingSeconds={recordingSeconds}
              showPromptText={Boolean(coachMode && showPromptText)}
              hasAnswerText={Boolean(qAnswer.trim())}
            />

            {/* Coach-only opt-in guide (hidden until requested; never shown in Exam Mode) */}
            {coachMode && showPromptText && (
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5 text-xs">
                <div className="font-bold text-indigo-950 flex items-center justify-between gap-2">
                  <span>3-Step Speaking Formula &amp; Coaching Guide</span>
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                    90s Coach Timer
                  </span>
                </div>
                {typeof rawFormula === "string" && rawFormula ? (
                  <p className="text-indigo-900 leading-relaxed font-medium">{rawFormula}</p>
                ) : (
                  <p className="text-indigo-900 leading-relaxed font-medium">
                    Step 1: Direct Claim (5s) → Step 2: Concrete Reason &amp; Example (25s) → Step 3: Broader Conclusion (15s).
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {vocabList.map((v, vIdx) => (
                    <span
                      key={vIdx}
                      className="px-2 py-0.5 bg-white border border-indigo-200 text-indigo-900 rounded font-medium"
                    >
                      {typeof v === "string" ? v : v?.word || v?.phrase}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {startersList.map((st, sIdx) => {
                    const starterText = typeof st === "string" ? st : st?.text || "";
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => {
                          const updated = {
                            ...answersRef.current,
                            [activeIdx]: `${qAnswer ? qAnswer + " " : ""}${starterText} `,
                          };
                          answersRef.current = updated;
                          setAnswers(updated);
                        }}
                        className="px-2.5 py-1 rounded bg-white hover:bg-indigo-100 border border-indigo-200 text-indigo-900 font-medium cursor-pointer"
                      >
                        + {starterText}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Coach-only typing fallback (hidden in Exam Mode) */}
            {coachMode && (
              <textarea
                rows={3}
                value={qAnswer}
                disabled={isTranscribingThis}
                spellCheck={false}
                onChange={(e) => {
                  const updated = { ...answersRef.current, [activeIdx]: e.target.value };
                  answersRef.current = updated;
                  setAnswers(updated);
                }}
                placeholder="Speak into your mic or edit your transcript here (Coach Mode)..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-teal-600 outline-hidden"
              />
            )}

            {audioBlobs[activeIdx] && transcribeErrors[activeIdx] && (
              <div className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-900">
                <span>Your recording is preserved. Retry transcription or re-record this question.</span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleRetryTranscription(activeIdx)}
                  className="px-2.5 py-1 rounded-md bg-amber-800 hover:bg-amber-900 text-white font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Retry STT
                </button>
              </div>
            )}

            {!isBusy && qAnswer.trim() && activeIdx + 1 < task.questions.length && (
              <button type="button" className="button secondary" onClick={() => {
                clearPendingAutoAdvance();
                setCurrentQIndex(activeIdx + 1);
              }}>Next question</button>
            )}
            {canEnterReview && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearPendingAutoAdvance();
                    setViewMode("review");
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <span>Review &amp; Score Interview ({answeredCount}/{task.questions.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Separate Post-Set Review */
        <div id="interview-evaluation-result" className="space-y-4">
          {!evaluationResult && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-slate-900">
                  TOEFL Speaking Diagnostic Evaluation
                </h4>
                <p className="text-xs text-slate-500">
                  Submit your responses across all {task.questions.length} questions for rubric scores, grammar feedback, and model answers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEvaluateAI("local")}
                  disabled={isEvaluating || !allQuestionsAttempted}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>Instant Local Grader</span>
                </button>
                {hasAnyStoredApiKey() && (
                  <button
                    type="button"
                    onClick={() => handleEvaluateAI("ai")}
                    disabled={isEvaluating || !allQuestionsAttempted}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    {isEvaluating ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Scoring… {evalSeconds}s</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-teal-200" />
                        <span>Deep AI Grader</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {evalError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{evalError}</span>
            </div>
          )}

          {evaluationResult?.review && <QuestionReviewActions recordings={audioBlobs} record={evaluationResult.review} />}
          <SpeakingEvaluationCard
            evaluationResult={evaluationResult}
            task={task}
            interviewResponses={answers}
            userTranscripts={answers}
            isBenchmarkOpen={isBenchmarkOpen}
            onToggleBenchmark={() => setIsBenchmarkOpen(!isBenchmarkOpen)}
          />

          {/* Expandable Per-Question Review with Audio Playback */}
          <div className="space-y-2.5">
            {task.questions.map((item, idx) => {
              const isExpanded = expandedReviewIdx === idx;
              const ans = typeof answers[idx] === "string" ? answers[idx].trim() : "";
              if (!allQuestionsAttempted && !ans) return null;
              const qScore = Array.isArray(evaluationResult?.questionScores)
                ? evaluationResult.questionScores[idx]
                : undefined;

              return (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedReviewIdx(isExpanded ? null : idx)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-slate-500 shrink-0">
                        Q{idx + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {item.question}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {qScore !== undefined && (
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-900 border border-teal-200">
                          {qScore}/5
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2.5 text-xs">
                      <div className="text-slate-700">
                        <strong className="text-slate-900">Your Transcript: </strong>
                        <span>{ans || "(No response recorded)"}</span>
                      </div>
                      {item.sampleAnswer && (
                        <div className="text-teal-900 bg-teal-50/70 border border-teal-200 rounded-lg p-2.5">
                          <strong className="block mb-0.5">Sample Response:</strong>
                          <span>{item.sampleAnswer}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        {audioBlobs[idx] && (
                          <button
                            type="button"
                            onClick={() => handlePlayUserRecording(idx)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 text-teal-700" />
                            <span>{playingRecordingQIndex === idx ? "Stop" : "My Voice"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="pt-2 flex items-center justify-end gap-3 flex-wrap">
        {answeredCount > 0 && (
          <button
            type="button"
            onClick={handleResetInterview}
            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        )}
        {onNextTask && (
          <button
            type="button"
            onClick={() => {
              handleResetInterview();
              onNextTask();
            }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
          >
            Next Interview Set
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
