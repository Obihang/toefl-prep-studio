import { QuestionReviewActions } from '../QuestionReviewActions';
import { MemoryTrainer } from './MemoryTrainer';
import { ListenRepeatSceneViewer } from './scenes/ListenRepeatSceneViewer';
import { StepProgressBar } from '../shared/StepProgressBar';
import { useAttemptTiming } from '../useAttemptTiming';
import { parseDialogueLine } from '../../utils/voices';
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { markUserAiRequest } from '../../utils/userActivity';
import { ListenRepeatTask } from '../../data/curatedQuestions';
import { Volume2, Mic, MicOff, Check, RefreshCw, ArrowRight, AlertCircle, Loader2, Headphones, Pause, RotateCcw, Play, ChevronDown, ChevronUp, MoreHorizontal } from 'lucide-react';
import { OfflineTranscriberModal } from '../shared/OfflineTranscriberModal';
import { checkModelCachedStatus, getWhisperModelChoice } from '../../utils/localWhisperStt';
import { stripPauseMarkers, speakWithCloudTTS, chunkTextForTTS, fetchCloudTtsAudio, stopSpeaking, createVoiceSession, VoiceSession, calculateSentenceMatch, transcribeAudioBlob, prefetchSpeechAudio, stripSpeakerAndFormatting, pickRandomVoice, inferGenderFromSpeaker, playRecordingBeep, prewarmMicrophoneStream } from '../../utils/audioSpeech';
import { filterWhisperHallucinations, detectFillerWords } from '../../utils/audio/fluencyMetrics';
import { SpeakingMetrics, calculateSpeakingMetrics } from '../../utils/speakingMetrics';
import { convertToScaledScore, convertScaledToBand6, savePracticeRecord } from '../../utils/scoreTracker';
import {
  scoreListenRepeatSentence,
  calculateListenRepeatSessionScore,
} from '../../utils/toeflScoring';
import { TaskSubtitleMeta, TaskReportButton, CollapsibleTaskInstructions } from '../shared/TaskHeaderMeta';
import { saveMistake } from '../../utils/mistakes';

interface Props {
  task: ListenRepeatTask;
  onNextTask?: () => void;
  onComplete?: (result: any) => void;
  keyboardShortcutHint?: string;
  activeCardHighlightClass?: string;
  coachMode?: boolean;
  narrator?: SpeechSynthesisVoice;
}

interface SentenceState {
  userInput: string;
  isRecording: boolean;
  scorePercent?: number;
  score5?: 0 | 1 | 2 | 3 | 4 | 5;
  descriptorLabel?: string;
  badgeColorClass?: string;
  bandScore?: number;
  wordBreakdown?: Array<{ word: string; status: 'matched' | 'missed' | 'extra' }>;
  metrics?: SpeakingMetrics;
  checked: boolean;
  fillerWordsCount?: number;
  fillerWordsList?: string[];
}

function repetitionItem(prompt: string, state: SentenceState, number: number) {
  const words = state.wordBreakdown || [];
  const missed = words.filter(w => w.status === 'missed').map(w => w.word);
  const extra = words.filter(w => w.status === 'extra').map(w => w.word);
  return {
    prompt, number,
    response: state.userInput.trim(),
    feedback: [
      'Score — ' + state.score5 + '/5 · ' + state.scorePercent + '% · ' + state.descriptorLabel,
      missed.length && 'Missed — ' + missed.join(', '),
      extra.length && 'Extra — ' + extra.join(', '),
    ].filter(Boolean).join('\n'),
  };
}

export const ListenRepeatView: React.FC<Props> = ({
  task: sourceTask,
  onNextTask,
  onComplete,
  coachMode = false,
}) => {
  const sentences = useMemo(() => sourceTask.sentences.map(stripPauseMarkers), [sourceTask.sentences]);
  const task = { ...sourceTask, sentences };
  const [states, setStates] = useState<SentenceState[]>(() =>
    task.sentences.map(() => ({
      userInput: '',
      isRecording: false,
      checked: false,
    }))
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [, setStep] = useState<'practice' | 'done'>('practice');
  const [activeAudioIdx, setActiveAudioIdx] = useState<number | null>(null);
  const [loadingAudioIdx, setLoadingAudioIdx] = useState<number | null>(null);
  const [activeMicIdx, setActiveMicIdx] = useState<number | null>(null);
  const [micStatus, setMicStatus] = useState<'idle' | 'listening' | 'transcribing'>('idle');
  const [showPromptText, setShowPromptText] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'practice' | 'review'>('practice');
  const [expandedReviewIdx, setExpandedReviewIdx] = useState<number | null>(0);
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [audioSpeed, setAudioSpeed] = useState<number>(1.0);
  const [autoStart, setAutoStart] = useState(true);
  const autoStartRef = useRef(autoStart);
  autoStartRef.current = autoStart;
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [responseTimeLeft, setResponseTimeLeft] = useState(10);
  const [transcribeSeconds, setTranscribeSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioBlobs, setAudioBlobs] = useState<Record<number, Blob>>({});
  const [transcribeErrors, setTranscribeErrors] = useState<Record<number, string | null>>({});
  const [audioErrors, setAudioErrors] = useState<Record<number, string | null>>({});

  const [isTranscriberModalOpen, setIsTranscriberModalOpen] = useState(false);
  const [isAnyModelCached, setIsAnyModelCached] = useState<boolean>(true);
  const [playingRecordingIdx, setPlayingRecordingIdx] = useState<number | null>(null);
  const { submitTime, isPaused } = useAttemptTiming(activeAudioIdx !== null || loadingAudioIdx !== null || activeMicIdx !== null || micStatus !== 'idle' || playingRecordingIdx !== null);

  useEffect(() => {
    const checkCached = async () => {
      const active = getWhisperModelChoice();
      const isCached = await checkModelCachedStatus(active);
      setIsAnyModelCached(isCached);
    };
    checkCached();
  }, [isTranscriberModalOpen]);

  const activePlayingKeyRef = useRef<string | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const recordingAudioRef = useRef<HTMLAudioElement | null>(null);
  const playbackSessionIdRef = useRef<number>(0);
  const taskSessionIdRef = useRef<number>(0);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const viewModeRef = useRef<'practice' | 'review'>(viewMode);
  viewModeRef.current = viewMode;
  const voiceSessionRef = useRef<VoiceSession | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const blobsRef = useRef<Record<number, Blob>>({});
  const hasCompletedRef = useRef<boolean>(false);

  const clearPendingAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const stopAllAudio = useCallback(() => {
    playbackSessionIdRef.current++;
    clearPendingAutoAdvance();
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
        activeAudioRef.current.src = '';
      } catch {}
      activeAudioRef.current = null;
    }
    if (recordingAudioRef.current) {
      try {
        recordingAudioRef.current.pause();
        recordingAudioRef.current.currentTime = 0;
      } catch {}
      recordingAudioRef.current = null;
    }
    activePlayingKeyRef.current = null;
    setActiveAudioIdx(null);
    setLoadingAudioIdx(null);
    setPlayingRecordingIdx(null);
    stopSpeaking();
  }, []);

  useEffect(() => {
    taskSessionIdRef.current++;
    clearPendingAutoAdvance();
    hasCompletedRef.current = false;
    blobsRef.current = {};
    setCurrentIndex(0);
    setStep('practice');
    setShowPromptText(false);
    setViewMode('practice');
    setExpandedReviewIdx(0);
    setShowMoreMenu(false);
    setStates(
      task.sentences.map(() => ({
        userInput: '',
        isRecording: false,
        checked: false,
      }))
    );
    setAudioBlobs({});
    return () => {
      taskSessionIdRef.current++;
      clearPendingAutoAdvance();
      stopAllAudio();
    };
  }, [task.id, stopAllAudio, clearPendingAutoAdvance, JSON.stringify(task.sentences), coachMode]);

  const speakerName = (task as any).speakerName || 'Narrator';

  // Pick ONE locked neural voice for the cohesive single-speaker scenario across all 7 sentences
  const sentenceVoices = useMemo(() => {
    const explicitGender = (task as any).speakerGender;
    const inferred =
      explicitGender === 'male' || explicitGender === 'female'
        ? explicitGender
        : inferGenderFromSpeaker(`${speakerName} ${task.title || ''}`);
    const lockedVoice = pickRandomVoice(inferred || undefined);
    return (task.sentences || []).map(() => lockedVoice);
  }, [task.id, task.title, speakerName, (task as any).speakerGender, task.sentences]);

  // Silent background pre-synthesis so clicking "Hear sentence" is INSTANT (0 ms delay)
  useEffect(() => {
    if (!task?.sentences || task.sentences.length === 0) return;
    let cancelled = false;

    const firstSentence = task.sentences[0];
    const firstVoice = sentenceVoices[0] || pickRandomVoice();
    if (firstSentence) {
      const firstChunks = chunkTextForTTS(firstSentence);
      if (firstChunks.length > 0) {
        fetchCloudTtsAudio(firstChunks[0], firstVoice.gender, firstVoice.voiceId).catch(() => {});
      }
    }

    (async () => {
      for (let idx = 0; idx < task.sentences.length; idx++) {
        if (cancelled) break;
        const sentence = task.sentences[idx];
        const vInfo = sentenceVoices[idx] || firstVoice;
        await prefetchSpeechAudio(sentence, vInfo.voiceId, vInfo.gender).catch(() => {});
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [task.id, task.title, sentenceVoices]);

  useEffect(() => {
    return () => {
      if (voiceSessionRef.current) {
        voiceSessionRef.current.abort();
      }
    };
  }, []);

  const getSentenceResponseSeconds = useCallback(
    (idx: number) => {
      const s = task.sentences[idx] || '';
      const words = s.trim().split(/\s+/).filter(Boolean).length;
      if (words <= 9) return 8;
      if (words <= 13) return 10;
      return 12;
    },
    [task.sentences]
  );

  // Live timer for recording duration and 8-12s TOEFL response countdown
  useEffect(() => {
    let interval: any = null;
    if (micStatus === 'listening' && activeMicIdx !== null) {
      const allowedSec = getSentenceResponseSeconds(activeMicIdx);
      setRecordingSeconds(0);
      setResponseTimeLeft(allowedSec);
      let remaining = allowedSec;
      const targetIdx = activeMicIdx;
      interval = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
        remaining -= 1;
        setResponseTimeLeft(Math.max(0, remaining));
        if (remaining <= 0) {
          clearInterval(interval);
          handleToggleMicRef.current(targetIdx);
        }
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => clearInterval(interval);
  }, [micStatus, activeMicIdx, getSentenceResponseSeconds]);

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

  const handlePlay = async (index: number) => {
    setCurrentIndex(index);
    const itemKey = `sentence_${index}`;
    const wasPlayingThis = activePlayingKeyRef.current === itemKey;
    stopAllAudio();
    if (wasPlayingThis) {
      return;
    }
    activePlayingKeyRef.current = itemKey;
    const currentSession = ++playbackSessionIdRef.current;

    setLoadingAudioIdx(index);
    setAudioErrors((prev) => ({ ...prev, [index]: null }));

    const rawSentence = task.sentences[index];
    const parsed = parseDialogueLine(rawSentence);
    const cleanSentence = parsed.spokenText || stripSpeakerAndFormatting(rawSentence);
    const effSpeaker = parsed.speakerName || speakerName;
    const assignedVoice = sentenceVoices[index] || pickRandomVoice();
    const effGender = assignedVoice.gender;
    const voice = assignedVoice.voiceId;
    const audioClips = (task as any).audioClips;
    const audioUrl = (task as any).audioUrl;

    const savedClipUrl = Array.isArray(audioClips) && audioClips[index]?.url
      ? audioClips[index].url
      : (index === 0 ? audioUrl : null);

    if (savedClipUrl && savedClipUrl.startsWith('https://') && savedClipUrl.includes('blob.vercel-storage.com')) {
      setLoadingAudioIdx(null);
      setActiveAudioIdx(index);
      try {
        await new Promise<void>((resolve, reject) => {
          if (playbackSessionIdRef.current !== currentSession) {
            resolve();
            return;
          }
          const audio = new Audio(savedClipUrl);
          audio.loop = false;
          activeAudioRef.current = audio;
          audio.playbackRate = coachMode ? audioSpeed : 1.0;
          audio.onended = async () => {
            if (activeAudioRef.current === audio) activeAudioRef.current = null;
            if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
            setActiveAudioIdx(null);
            resolve();
            if (
              playbackSessionIdRef.current === currentSession &&
              autoStartRef.current &&
              viewModeRef.current === 'practice'
            ) {
              void prewarmMicrophoneStream();
              await playRecordingBeep();
              if (
                playbackSessionIdRef.current === currentSession &&
                viewModeRef.current === 'practice'
              ) {
                handleToggleMicRef.current(index);
              }
            }
          };
          audio.onerror = () => {
            if (activeAudioRef.current === audio) activeAudioRef.current = null;
            if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
            setActiveAudioIdx(null);
            reject(new Error('Saved audio playback error'));
          };
          audio.play().catch((err) => {
            if (activeAudioRef.current === audio) activeAudioRef.current = null;
            if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
            setActiveAudioIdx(null);
            reject(err);
          });
        });
      } catch (err: any) {
        if (playbackSessionIdRef.current === currentSession) {
          activePlayingKeyRef.current = null;
          setActiveAudioIdx(null);
          setAudioErrors((prev) => ({ ...prev, [index]: err?.message || String(err) }));
        }
      }
      return;
    }

    // Pre-warm next sentence's first chunk in parallel if available
    if (index + 1 < task.sentences.length) {
      const nextSentence = task.sentences[index + 1];
      const nextVoice = sentenceVoices[index + 1] || assignedVoice;
      const nextChunks = chunkTextForTTS(nextSentence);
      if (nextChunks.length > 0) {
        fetchCloudTtsAudio(nextChunks[0], nextVoice.gender, nextVoice.voiceId).catch(() => {});
      }
    }

    if (playbackSessionIdRef.current !== currentSession) return;

    const voiceName = voice;
    try {
      await speakWithCloudTTS(
        cleanSentence,
        effGender,
        {
          rate: coachMode ? audioSpeed : 0.9,
          voice: voiceName,
          voiceName,
          gender: effGender,
          speaker: effSpeaker,
          onStart: () => {
            if (playbackSessionIdRef.current === currentSession) {
              setLoadingAudioIdx(null);
              setActiveAudioIdx(index);
            }
          },
          onEnd: async () => {
            if (playbackSessionIdRef.current === currentSession) {
              if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
              setActiveAudioIdx(null);
              setLoadingAudioIdx(null);
              if (autoStartRef.current && viewModeRef.current === 'practice') {
                void prewarmMicrophoneStream();
                await playRecordingBeep();
                if (
                  playbackSessionIdRef.current === currentSession &&
                  viewModeRef.current === 'practice'
                ) {
                  handleToggleMicRef.current(index);
                }
              }
            }
          },
          onError: (err) => {
            if (playbackSessionIdRef.current === currentSession) {
              if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
              setActiveAudioIdx(null);
              setLoadingAudioIdx(null);
              setAudioErrors((prev) => ({ ...prev, [index]: err?.message || String(err) }));
            }
          },
        },
        voiceName
      );
    } catch (err: any) {
      if (playbackSessionIdRef.current === currentSession) {
        if (activePlayingKeyRef.current === itemKey) activePlayingKeyRef.current = null;
        setActiveAudioIdx(null);
        setLoadingAudioIdx(null);
        setAudioErrors((prev) => ({ ...prev, [index]: err?.message || String(err) }));
      }
    }
  };

  const handleRestartSentence = async (index: number) => {
    stopSpeaking();
    setActiveAudioIdx(null);
    handlePlay(index);
  };

  const handlePlayUserRecording = (index: number) => {
    const itemKey = `user_rec_${index}`;
    const wasPlayingThis = activePlayingKeyRef.current === itemKey;
    stopAllAudio();
    if (wasPlayingThis) {
      return;
    }

    const blob = audioBlobs[index];
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.loop = false;
    activePlayingKeyRef.current = itemKey;
    recordingAudioRef.current = audio;
    setPlayingRecordingIdx(index);

    audio.onended = () => {
      if (recordingAudioRef.current === audio) {
        recordingAudioRef.current = null;
      }
      if (activePlayingKeyRef.current === itemKey) {
        activePlayingKeyRef.current = null;
      }
      setPlayingRecordingIdx(null);
      URL.revokeObjectURL(url);
    };

    audio.onerror = () => {
      if (recordingAudioRef.current === audio) {
        recordingAudioRef.current = null;
      }
      if (activePlayingKeyRef.current === itemKey) {
        activePlayingKeyRef.current = null;
      }
      setPlayingRecordingIdx(null);
      URL.revokeObjectURL(url);
    };

    audio.play().catch(() => {
      if (recordingAudioRef.current === audio) {
        recordingAudioRef.current = null;
      }
      if (activePlayingKeyRef.current === itemKey) {
        activePlayingKeyRef.current = null;
      }
      setPlayingRecordingIdx(null);
      URL.revokeObjectURL(url);
    });
  };

  const stopCurrentRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
  };

  const stopSpeechRecognition = async (indexToSave: number = currentIndex) => {
    if (voiceSessionRef.current) {
      const activeSession = voiceSessionRef.current;
      voiceSessionRef.current = null;
      try {
        const result = await activeSession.stop();
        if (result.audioBlob) {
          blobsRef.current[indexToSave] = result.audioBlob;
          setAudioBlobs((prev) => ({ ...prev, [indexToSave]: result.audioBlob! }));
        }
      } catch {}
      setActiveMicIdx(null);
      setMicStatus('idle');
      setAudioLevel(0);
    }
  };

  const advanceSentence = async () => {
    const lastIdx = Math.max(0, task.sentences.length - 1);
    const isActivelyRecording =
      mediaRecorderRef.current?.state === 'recording' || Boolean(voiceSessionRef.current);

    if (currentIndex >= lastIdx) {
      stopCurrentRecording();
      await stopSpeechRecognition(currentIndex);
      setStep('done');
      if (!isActivelyRecording && !hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onComplete?.({ blobs: { ...blobsRef.current }, states });
      } else if (isActivelyRecording && !mediaRecorderRef.current && !hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onComplete?.({ blobs: { ...blobsRef.current }, states });
      }
      return;
    }

    stopCurrentRecording();
    await stopSpeechRecognition(currentIndex);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleToggleMic = async (index: number) => {
    setMicError(null);
    markUserAiRequest();
    setCurrentIndex(index);

    // If currently recording this item, stop and finalize transcript
    if (activeMicIdx === index && voiceSessionRef.current) {
      const activeSession = voiceSessionRef.current;
      voiceSessionRef.current = null;
      setMicStatus('transcribing');
      let alignedTranscript = '';
      try {
        const result = await activeSession.stop();
        if (result.audioBlob) {
          blobsRef.current[index] = result.audioBlob;
          setAudioBlobs((prev) => ({ ...prev, [index]: result.audioBlob! }));
        }
        if (result.error) {
          setTranscribeErrors((prev) => ({ ...prev, [index]: result.error! }));
        } else {
          setTranscribeErrors((prev) => ({ ...prev, [index]: null }));
          const { transcript: cleanRes } = filterWhisperHallucinations(result.transcript || '', []);
          if (cleanRes.trim()) {
            const { alignHomophonesAndPhonetics } = await import('../../utils/phoneticMatcher');
            const aligned = alignHomophonesAndPhonetics(cleanRes, task.sentences[index]);
            alignedTranscript = aligned;
            const metrics = result.metrics;
            setStates((prev) => {
              const next = [...prev];
              next[index] = {
                ...next[index],
                userInput: aligned,
                metrics: metrics || next[index].metrics,
                fillerWordsCount: metrics?.fillerCount ?? result.fillerWordsCount ?? 0,
                fillerWordsList: metrics?.fillerWords || result.fillerWordsList || [],
              };
              return next;
            });
          } else {
            setStates((prev) => {
              const next = [...prev];
              next[index] = {
                ...next[index],
                userInput: '',
              };
              return next;
            });
          }
        }
      } catch (err: any) {
        setMicError(err.message || 'Error processing speech recording');
      } finally {
        setActiveMicIdx(null);
        setMicStatus('idle');
        setAudioLevel(0);
      }
      if (alignedTranscript.trim() || autoStartRef.current) {
        await handleCheck(index, alignedTranscript);
      }
      return;
    }

    // If currently recording another item, stop it first and preserve its blob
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

    delete blobsRef.current[index];
    setAudioBlobs({ ...blobsRef.current });
    // Immediately clear old text and previous check score so item starts fresh
    setStates((prev) => {
      const next = [...prev];
      next[index] = {
        userInput: '',
        isRecording: false,
        checked: false,
        scorePercent: undefined,
        bandScore: undefined,
        wordBreakdown: undefined,
        metrics: undefined,
        fillerWordsCount: undefined,
        fillerWordsList: undefined,
      };
      return next;
    });

    const session = createVoiceSession({
      onTranscriptUpdate: (text) => {
        setStates((prev) => {
          const next = [...prev];
          next[index] = { ...next[index], userInput: text };
          return next;
        });
      },
      onAudioLevel: (lvl) => setAudioLevel(lvl),
      onQuietWarning: (warning) => setMicError(warning),
      onDeviceDisconnected: (msg) => setMicError(msg),
      onNotice: (notice) => setMicError(notice),
      onStatusChange: (status, errorMsg) => {
        if (status === 'listening' || status === 'waiting_for_voice') {
          setMicStatus('listening');
          setStates((prev) => {
            const next = [...prev];
            if (next[index]) next[index] = { ...next[index], isRecording: true };
            return next;
          });
        } else if (status === 'processing') {
          setMicStatus('transcribing');
        } else if (status === 'idle') {
          setMicStatus('idle');
          setAudioLevel(0);
        } else if (status === 'error') {
          setMicStatus('idle');
          setActiveMicIdx(null);
          setAudioLevel(0);
          if (errorMsg) {
            setMicError(errorMsg);
          }
        }
      },
    });

    voiceSessionRef.current = session;
    setActiveMicIdx(index);

    try {
      await session.start();
    } catch (err: any) {
      setActiveMicIdx(null);
      setMicStatus('idle');
      setAudioLevel(0);
      setMicError(err.message || 'Could not start microphone');
      voiceSessionRef.current = null;
    }
  };


  const lastCheck = useRef<ReturnType<typeof submitTime> | null>(null);
  const handleCheck = async (index: number, customTranscript?: string) => {
    const timing = submitTime();
    // If mic is running, stop it first and await its audioBlob before finalizing
    if (activeMicIdx === index && voiceSessionRef.current) {
      await stopSpeechRecognition(index);
    }

    const target = task.sentences[index];
    const user = customTranscript !== undefined ? customTranscript : states[index].userInput;
    const { percentage, wordStatuses } = calculateSentenceMatch(target, user);
    const rubric = scoreListenRepeatSentence(percentage, wordStatuses);

    if (percentage < 95 && user.trim().length > 0) {
      const missedWords = wordStatuses
        .filter((w) => w.status === 'missed')
        .map((w) => w.word)
        .join(', ');
      saveMistake(
        `${task.title} — Sentence ${index + 1}`,
        'Listen and Repeat',
        user.trim(),
        target,
        missedWords
          ? `Missed or mispronounced words: ${missedWords} (${percentage}% match — ${rubric.descriptorLabel})`
          : `Accuracy: ${percentage}% (${rubric.descriptorLabel})`
      );
    }

    lastCheck.current = timing;
    const checkedState = {
      userInput: user,
      scorePercent: percentage,
      score5: rubric.score5,
      descriptorLabel: rubric.descriptorLabel,
      badgeColorClass: rubric.badgeColorClass,
      wordBreakdown: wordStatuses,
      checked: true,
    };
    setStates((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...checkedState };
      return next;
    });

    // Check if all checked to save record and invoke onComplete once
    const allChecked = states.every((s, i) => (i === index ? true : s.checked));
    if (allChecked && !hasCompletedRef.current) {
      hasCompletedRef.current = true;
      const updatedSentenceScores = task.sentences.map((_, i) => {
        if (i === index) {
          return { score5: rubric.score5, accuracyPercent: percentage };
        }
        const st = states[i];
        return st?.checked
          ? { score5: st.score5 ?? 0, accuracyPercent: st.scorePercent ?? 0 }
          : null;
      });
      const sessionResult = calculateListenRepeatSessionScore(updatedSentenceScores);

      const formattedRepetition = task.sentences
        .map((sent, i) => {
          const spoken = i === index ? user : states[i]?.userInput || '';
          const pct = i === index ? percentage : states[i]?.scorePercent ?? 0;
          const sc5 = i === index ? rubric.score5 : states[i]?.score5 ?? 0;
          const desc = i === index ? rubric.descriptorLabel : states[i]?.descriptorLabel ?? 'No / Unrelated Response';
          return `Sentence ${i + 1} [Score ${sc5}/5 · ${pct}% · ${desc}]: "${spoken.trim() || '(No response)'}"`;
        })
        .join('\n');
      const targetModelText = task.sentences
        .map((sent, i) => `Sentence ${i + 1}: "${sent}"`)
        .join('\n');

      savePracticeRecord({
        taskType: 'listen-repeat',
        taskTitle: task.title,
        section: 'Speaking',
        score: sessionResult.totalRawScore35,
        maxScore: sessionResult.maxRawScore35,
        scaledScore30: sessionResult.scaledScore30,
        bandScore6: sessionResult.overallBand,
        ...timing,
        studentResponse: formattedRepetition,
        speakingItems: task.sentences.map((prompt, i) => repetitionItem(prompt, i === index ? { ...states[i], ...checkedState } : states[i], i + 1)),
        feedbackSummary: `Listen & Repeat: Band ${sessionResult.overallBand.toFixed(1)}/6.0 (${sessionResult.cefrLevel}) · Cumulative Rubric Score ${sessionResult.totalRawScore35}/${sessionResult.maxRawScore35} (Avg ${sessionResult.avgScore5.toFixed(1)}/5.0) · ${sessionResult.overallAccuracyPercent}% Word Accuracy`,
        modelAnswer: targetModelText,
      }, undefined, blobsRef.current);
      onComplete?.({
        blobs: { ...blobsRef.current },
        scaledScore: sessionResult.scaledScore30,
        bandScore6: sessionResult.overallBand,
        totalRawScore35: sessionResult.totalRawScore35,
        avgScore5: sessionResult.avgScore5,
        avgPercent: sessionResult.overallAccuracyPercent,
      });
      const sessionAtCheck = taskSessionIdRef.current;
      clearPendingAutoAdvance();
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        if (taskSessionIdRef.current !== sessionAtCheck || isPaused()) return;
        setViewMode('review');
        setExpandedReviewIdx(0);
      }, 150);
    } else if (autoStartRef.current && index + 1 < task.sentences.length) {
      // Auto-advance to the next sentence when Auto-Flow is active
      const sessionAtCheck = taskSessionIdRef.current;
      const nextIdx = index + 1;
      setCurrentIndex(nextIdx);
      clearPendingAutoAdvance();
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        autoAdvanceTimerRef.current = null;
        if (
          taskSessionIdRef.current !== sessionAtCheck ||
          isPaused() ||
          viewModeRef.current !== 'practice'
        ) {
          return;
        }
        handlePlay(nextIdx);
      }, 500);
    }
  };

  // Press Enter while recording to immediately stop recording, transcribe, and evaluate
  const handleToggleMicRef = useRef(handleToggleMic);
  handleToggleMicRef.current = handleToggleMic;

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

  const handleResetItem = (index: number) => {
    if (activeMicIdx === index && voiceSessionRef.current) {
      voiceSessionRef.current.abort();
      setActiveMicIdx(null);
      setMicStatus('idle');
    }
    setStates((prev) => {
      const next = [...prev];
      next[index] = { userInput: '', isRecording: false, checked: false };
      return next;
    });
    setTranscribeErrors((prev) => ({ ...prev, [index]: null }));
  };

  const handleRetryTranscription = async (index: number) => {
    const blob = audioBlobs[index];
    if (!blob) return;
    setActiveMicIdx(index);
    setMicStatus('transcribing');
    setMicError(null);
    try {
      const targetSentence = task.sentences[index];
      const { transcript, words, durationMs } = await transcribeAudioBlob(blob, undefined, targetSentence);
      if (transcript.trim()) {
        const metrics = calculateSpeakingMetrics(words, transcript, (durationMs || 0) / 1000);
        setStates((prev) => {
          const next = [...prev];
          next[index] = { ...next[index], userInput: transcript.trim(), metrics };
          return next;
        });
        setTranscribeErrors((prev) => ({ ...prev, [index]: null }));
      }
    } catch (err: any) {
      const errCode = err?.message === 'TRANSCRIPTION_TIMEOUT' ? 'TRANSCRIPTION_TIMEOUT' : 'TRANSCRIPTION_FAILED';
      setTranscribeErrors((prev) => ({ ...prev, [index]: errCode }));
      setMicError(
        errCode === 'TRANSCRIPTION_TIMEOUT'
          ? 'Transcription timed out (20s). Audio is preserved. Click Retry transcription or type your repetition.'
          : 'Audio transcription failed. Audio is preserved. Click Retry transcription or type your repetition.'
      );
    } finally {
      setActiveMicIdx(null);
      setMicStatus('idle');
    }
  };

  const completedCount = states.filter((s) => s.checked).length;
  const sessionSummary = useMemo(() => {
    const items = task.sentences.map((_, idx) => {
      const s = states[idx];
      if (!s || !s.checked) return null;
      const fallbackRubric = scoreListenRepeatSentence(s.scorePercent ?? 0, s.wordBreakdown);
      return {
        score5: s.score5 ?? fallbackRubric.score5,
        accuracyPercent: s.scorePercent ?? 0,
      };
    });
    return calculateListenRepeatSessionScore(items);
  }, [states, task.sentences]);

  const [training, setTraining] = useState(false);
  if (coachMode && training) return <MemoryTrainer onExit={() => setTraining(false)} />;

  const activeIdx = Math.min(
    activeMicIdx !== null ? activeMicIdx : activeAudioIdx !== null ? activeAudioIdx : currentIndex,
    Math.max(0, task.sentences.length - 1),
  );
  const activeState = states[activeIdx] || { userInput: '', isRecording: false, checked: false };
  const isActiveAudioPlaying = activeAudioIdx === activeIdx;
  const isActiveRecording = activeMicIdx === activeIdx && micStatus === 'listening';
  const isActiveTranscribing = activeMicIdx === activeIdx && micStatus === 'transcribing';
  const isBusy =
    activeAudioIdx !== null ||
    loadingAudioIdx !== null ||
    activeMicIdx !== null ||
    micStatus !== 'idle';
  const allSentencesChecked = task.sentences.length > 0 && states.every((s) => s.checked);
  const canEnterReview = !isBusy && (coachMode ? completedCount > 0 : allSentencesChecked);
  const activeTargetSentence = task.sentences[activeIdx] || '';
  const activeGuide = sourceTask.sentences[activeIdx] || activeTargetSentence;
  const activeWordCount = activeTargetSentence.split(/\s+/).filter(Boolean).length;

  const handleResetPractice = () => {
    taskSessionIdRef.current++;
    if (voiceSessionRef.current) {
      voiceSessionRef.current.abort();
      voiceSessionRef.current = null;
    }
    setActiveMicIdx(null);
    setMicStatus('idle');
    stopAllAudio();
    hasCompletedRef.current = false;
    setStates(
      task.sentences.map(() => ({
        userInput: '',
        isRecording: false,
        checked: false,
      })),
    );
    setAudioBlobs({});
    blobsRef.current = {};
    setCurrentIndex(0);
    setShowPromptText(false);
    setViewMode('practice');
    setExpandedReviewIdx(0);
  };

  const handleStartAutoFlow = () => {
    taskSessionIdRef.current++;
    stopAllAudio();
    hasCompletedRef.current = false;
    setStates(
      task.sentences.map(() => ({
        userInput: '',
        isRecording: false,
        checked: false,
      })),
    );
    setAudioBlobs({});
    blobsRef.current = {};
    setCurrentIndex(0);
    setShowPromptText(false);
    setViewMode('practice');
    setAutoStart(true);
    autoStartRef.current = true;
    handlePlay(0);
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Offline Transcriber Model Modal */}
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
            extra={`Speaker: ${speakerName} · ${task.sentences.length} Sentences`}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {(canEnterReview || viewMode === 'review') && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setViewMode('practice')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  viewMode === 'practice'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Practice
              </button>
              <button
                type="button"
                disabled={!canEnterReview}
                onClick={() => {
                  clearPendingAutoAdvance();
                  setViewMode('review');
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  viewMode === 'review'
                    ? 'bg-white text-teal-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Review ({completedCount}/{task.sentences.length})
              </button>
            </div>
          )}

          {viewMode === 'practice' && (
            <button
              type="button"
              onClick={handleStartAutoFlow}
              disabled={isBusy}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{completedCount > 0 ? 'Restart Set' : 'Start Practice'}</span>
            </button>
          )}

          {/* Compact More Menu for Secondary Controls */}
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
              <div className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-30 space-y-2.5 text-xs">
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
                  <>
                    <div className="border-t border-slate-100 pt-2 space-y-1.5">
                      <span className="block font-semibold text-slate-700">Playback Speed</span>
                      <div className="grid grid-cols-3 gap-1">
                        {[
                          { rate: 0.85, label: '0.85x' },
                          { rate: 1.0, label: '1.0x' },
                          { rate: 1.15, label: '1.15x' },
                        ].map((sp) => (
                          <button
                            key={sp.rate}
                            type="button"
                            onClick={() => setAudioSpeed(sp.rate)}
                            className={`py-1 rounded-md font-semibold border cursor-pointer ${
                              audioSpeed === sp.rate
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowPromptText((prev) => !prev);
                        setShowMoreMenu(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold cursor-pointer"
                    >
                      {showPromptText ? 'Hide Coach Guide' : 'Show Coach Guide'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        stopAllAudio();
                        setShowMoreMenu(false);
                        setTraining(true);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Memory Trainer · 6–18 words
                    </button>
                  </>
                )}

                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      handleResetPractice();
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

      {micError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="font-semibold block mb-0.5">Microphone Notice</strong>
            <span>{micError}</span>
          </div>
          <button
            type="button"
            onClick={() => setMicError(null)}
            className="text-amber-700 hover:text-amber-900 text-xs font-semibold px-2 py-1 rounded-md hover:bg-amber-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {viewMode === 'practice' ? (
        <div className="space-y-4">
          {/* Compact Horizontal Numbered Progress Row Above the Visual */}
          <StepProgressBar
            itemLabel="Sentence"
            currentIndex={activeIdx}
            disabled={isBusy}
            readOnly={!coachMode}
            steps={task.sentences.map((_, sIdx) => ({
              completed: Boolean(states[sIdx]?.checked),
            }))}
            onSelect={
              coachMode
                ? (idx) => {
                    if (!isBusy) {
                      clearPendingAutoAdvance();
                      setCurrentIndex(idx);
                    }
                  }
                : undefined
            }
          />

          {/* Stable Synchronized Visual Scene Illustration */}
          <ListenRepeatSceneViewer
            sceneMetadata={(task as { sceneMetadata?: unknown }).sceneMetadata}
            topic={task.topic}
            title={task.title}
            sentences={task.sentences}
            activeIndex={activeIdx}
            isPlaying={isActiveAudioPlaying}
            isRecording={isActiveRecording}
            coachMode={Boolean(coachMode)}
          />

          {/* Single Active Item Control Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Sentence {activeIdx + 1} of {task.sentences.length}
                </span>
                {coachMode && (
                  <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {activeWordCount} words
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isActiveAudioPlaying ? (
                  <span className="text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-md">
                    Playing prompt…
                  </span>
                ) : isActiveRecording ? (
                  <span className="text-xs font-mono font-bold text-rose-800 bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-md">
                    0:{String(responseTimeLeft).padStart(2, "0")} left
                  </span>
                ) : isActiveTranscribing ? (
                  <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                    Transcribing… {transcribeSeconds}s
                  </span>
                ) : activeState.checked ? (
                  <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                    Recorded ✓
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">0s prep · Ready</span>
                )}
              </div>
            </div>

            {audioErrors[activeIdx] && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <span>Audio failure: {audioErrors[activeIdx]}</span>
                <button
                  type="button"
                  onClick={() => handlePlay(activeIdx)}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  Retry Audio
                </button>
              </div>
            )}

            {/* Coach-only opt-in prosody guide (never shown in Exam Mode before completion) */}
            {coachMode && showPromptText && (
              <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-lg text-sm text-slate-800 font-medium leading-relaxed">
                {activeGuide.includes("|") ? (
                  <div>
                    &ldquo;
                    {activeGuide.split("|").map((chunk, cIdx, arr) => (
                      <React.Fragment key={cIdx}>
                        <span>{chunk.trim()}</span>
                        {cIdx < arr.length - 1 && (
                          <span className="mx-1.5 inline-flex items-center px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono font-bold text-xs">
                            |
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                    &rdquo;
                  </div>
                ) : (
                  <div>&ldquo;{activeTargetSentence}&rdquo;</div>
                )}
              </div>
            )}

            {/* Recording Mic Level Meter */}
            {isActiveRecording && (
              <div className="flex items-center justify-between gap-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2 rounded-lg">
                <span className="font-semibold text-rose-900">
                  Speak clearly — press Enter or Stop when finished
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-24 h-2.5 bg-slate-200 rounded-full overflow-hidden p-0.5 border border-slate-300">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        audioLevel > 15 ? "bg-emerald-500" : audioLevel > 5 ? "bg-teal-500" : "bg-slate-400"
                      }`}
                      style={{ width: `${Math.max(6, Math.min(100, audioLevel))}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-slate-600 w-8 text-right">
                    {audioLevel}%
                  </span>
                </div>
              </div>
            )}

            {/* Coach Mode typing fallback (hidden in Exam Mode) */}
            {coachMode && (
              <input
                type="text"
                value={activeState.userInput}
                disabled={isActiveTranscribing}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                autoComplete="off"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (isActiveRecording) {
                      handleToggleMic(activeIdx);
                    } else if (activeState.userInput.trim() && !isActiveTranscribing) {
                      handleCheck(activeIdx);
                    }
                  }
                }}
                onChange={(e) =>
                  setStates((prev) => {
                    const next = [...prev];
                    next[activeIdx] = { ...next[activeIdx], userInput: e.target.value, checked: false };
                    return next;
                  })
                }
                placeholder={
                  isActiveRecording
                    ? "Listening... press Enter to stop & transcribe"
                    : "Speak into your mic or type your repetition here (Coach Mode)..."
                }
                className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-teal-600 outline-hidden"
              />
            )}

            {/* Primary Item Actions */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handlePlay(activeIdx)}
                  disabled={loadingAudioIdx === activeIdx || isActiveRecording || isActiveTranscribing}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                    isActiveAudioPlaying
                      ? "bg-amber-500 text-slate-950 border-amber-500"
                      : "bg-teal-50 text-teal-900 border-teal-200 hover:bg-teal-100"
                  }`}
                >
                  {loadingAudioIdx === activeIdx ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isActiveAudioPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isActiveAudioPlaying ? "Stop Audio" : "Hear Prompt"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleMic(activeIdx)}
                  disabled={isActiveTranscribing}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                    isActiveRecording
                      ? "bg-rose-600 border-rose-600 text-white animate-pulse hover:bg-rose-700"
                      : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {isActiveRecording ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Stop (Enter)</span>
                    </>
                  ) : isActiveTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                      <span>Transcribing…</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-slate-600" />
                      <span>Speak</span>
                    </>
                  )}
                </button>

                {audioBlobs[activeIdx] && transcribeErrors[activeIdx] && (
                  <button
                    type="button"
                    onClick={() => handleRetryTranscription(activeIdx)}
                    disabled={isActiveRecording || isActiveTranscribing}
                    className="px-3 py-2 text-xs font-semibold rounded-lg border border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry STT</span>
                  </button>
                )}

                {coachMode && !activeState.checked && activeState.userInput.trim() && (
                  <button
                    type="button"
                    onClick={() => handleCheck(activeIdx)}
                    disabled={isActiveRecording || isActiveTranscribing}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Check</span>
                  </button>
                )}
              </div>

              {canEnterReview && (
                <button
                  type="button"
                  onClick={() => {
                    clearPendingAutoAdvance();
                    setViewMode("review");
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <span>View Session Review</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Separate Post-Set Review */
        <div id="listen-repeat-cumulative-result" className="space-y-4">
          <QuestionReviewActions recordings={audioBlobs} record={{
            taskType: 'listen-repeat',
            taskTitle: task.title,
            section: 'Speaking',
            score: sessionSummary.totalRawScore35,
            maxScore: sessionSummary.maxRawScore35,
            scaledScore30: sessionSummary.scaledScore30,
            bandScore6: sessionSummary.overallBand,
            ...(lastCheck.current ?? { timeSpentSeconds: 0 }),
            speakingItems: states.flatMap((st, i) => st.checked ? [repetitionItem(task.sentences[i], st, i + 1)] : []),
            feedbackSummary: completedCount + '/' + task.sentences.length + ' completed · ' +
              sessionSummary.overallAccuracyPercent + '% word accuracy · ' + sessionSummary.performanceDescriptor,
          }} />
          <div className="bg-white border-2 border-teal-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Listen and Repeat · Estimated Practice Score
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Session Review ({sessionSummary.completedSentences} / {sessionSummary.totalSentences} Completed)
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <span className="px-3 py-1.5 rounded-lg bg-teal-900 text-white font-mono font-bold text-sm">
                  Band {sessionSummary.overallBand.toFixed(1)} / 6.0
                </span>
                <span className="px-2.5 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 font-semibold text-xs">
                  {sessionSummary.cefrLevel} · {sessionSummary.performanceDescriptor}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Est. Band</div>
                <div className="text-lg font-bold font-mono text-teal-800 mt-0.5">
                  {sessionSummary.overallBand.toFixed(1)} / 6.0
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Rubric Score</div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                  {sessionSummary.totalRawScore35} / {sessionSummary.maxRawScore35}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Scaled</div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                  {sessionSummary.scaledScore30} / 30
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Word Accuracy</div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                  {sessionSummary.overallAccuracyPercent}%
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Per-Item Breakdown & Recording Playback */}
          <div className="space-y-2.5">
            {task.sentences.map((targetSentence, idx) => {
              const st = states[idx];
              if (!allSentencesChecked && !st?.checked) return null;
              const isExpanded = expandedReviewIdx === idx;
              const sentenceRubric = st?.checked
                ? scoreListenRepeatSentence(st.scorePercent ?? 0, st.wordBreakdown)
                : null;
              const itemScore5 = st?.checked ? (st.score5 ?? sentenceRubric?.score5 ?? 0) : 0;
              const itemDescriptor = st?.checked
                ? (st.descriptorLabel || sentenceRubric?.descriptorLabel || "Reviewed")
                : "Not Attempted";

              return (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedReviewIdx(isExpanded ? null : idx)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-slate-500 shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {targetSentence}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-900 border border-teal-200">
                        {itemScore5}/5
                      </span>
                      <span className="hidden sm:inline text-xs text-slate-500">
                        {itemDescriptor}
                      </span>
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
                        <span>{st?.userInput?.trim() || "(No response recorded)"}</span>
                      </div>

                      {st?.wordBreakdown && (
                        <div className="flex flex-wrap gap-1.5">
                          {st.wordBreakdown.map((wb, wIdx) => (
                            <span
                              key={wIdx}
                              className={`px-2 py-0.5 rounded font-mono ${
                                wb.status === "matched"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                  : wb.status === "extra"
                                  ? "bg-amber-100 text-amber-900 border border-amber-300"
                                  : "bg-rose-100 text-rose-800 border border-rose-300 line-through"
                              }`}
                            >
                              {wb.status === "extra" ? `+ ${wb.word}` : wb.word}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <button
                          type="button"
                          onClick={() => handlePlay(idx)}
                          className="px-2.5 py-1.5 rounded-lg border border-teal-200 bg-teal-50 text-teal-900 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Hear Target</span>
                        </button>
                        {audioBlobs[idx] && (
                          <button
                            type="button"
                            onClick={() => handlePlayUserRecording(idx)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            {playingRecordingIdx === idx ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-teal-700" />
                            )}
                            <span>{playingRecordingIdx === idx ? "Stop" : "My Voice"}</span>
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
        {completedCount > 0 && (
          <button
            type="button"
            onClick={handleResetPractice}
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
              handleResetPractice();
              onNextTask();
            }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
          >
            Next Speaking Exercise
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
