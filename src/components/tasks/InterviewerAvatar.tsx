import React from 'react';
import { Mic, Volume2, UserRound } from 'lucide-react';

export interface InterviewerAvatarProps {
  interviewerName?: string;
  interviewerGender?: 'male' | 'female' | 'unknown';
  state: 'idle' | 'speaking' | 'listening';
  questionNumber: number;
  totalQuestions: number;
}

export const InterviewerAvatar: React.FC<InterviewerAvatarProps> = ({
  interviewerName = 'Interviewer',
  state,
  questionNumber,
  totalQuestions,
}) => {
  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';

  return (
    <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-700/60 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="relative shrink-0">
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center border-2 transition-all ${
              isSpeaking
                ? 'bg-teal-600/30 border-teal-400 ring-4 ring-teal-400/25'
                : isListening
                ? 'bg-rose-600/25 border-rose-400 ring-4 ring-rose-400/20'
                : 'bg-slate-700/70 border-slate-500'
            }`}
          >
            <UserRound className="w-6 h-6 sm:w-7 sm:h-7 text-slate-100" />
          </div>
          {isSpeaking && (
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-teal-500 border-2 border-slate-900 flex items-center justify-center animate-pulse">
              <Volume2 className="w-3 h-3 text-white" />
            </span>
          )}
          {isListening && (
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-rose-500 border-2 border-slate-900 flex items-center justify-center animate-pulse">
              <Mic className="w-3 h-3 text-white" />
            </span>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-bold text-white truncate">
              {interviewerName}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-700 text-slate-200">
              Question {questionNumber} of {totalQuestions}
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-0.5">
            {isSpeaking
              ? 'Speaking — listen carefully to the question...'
              : isListening
              ? 'Listening — speak your response clearly...'
              : 'TOEFL Virtual Interviewer · Prerecorded Sequence'}
          </p>
        </div>
      </div>

      {/* Subtle animated waveform bars when speaking/listening */}
      <div className="hidden sm:flex items-center gap-1 h-7 shrink-0" aria-hidden="true">
        {[0.5, 0.9, 0.65, 1.0, 0.55].map((h, i) => (
          <span
            key={i}
            className={`w-1 rounded-full transition-all ${
              isSpeaking
                ? 'bg-teal-400 animate-pulse'
                : isListening
                ? 'bg-rose-400 animate-pulse'
                : 'bg-slate-600'
            }`}
            style={{
              height: isSpeaking || isListening ? `${Math.round(h * 24)}px` : '6px',
              animationDelay: `${i * 110}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
};
