import React, { useMemo } from 'react';
import { Volume2, Mic } from 'lucide-react';
import {
  SCENE_ZONES,
  inferFallbackScene,
  validateSceneMetadata,
} from '../../../utils/sceneMetadataValidator';
import type { SceneTemplateId } from '../../../types/listenRepeatScene';
import { SCENE_REGISTRY, SafeCustomSvgRenderer } from './sceneRegistry';

export interface ListenRepeatSceneViewerProps {
  sceneMetadata?: unknown;
  topic?: string;
  title?: string;
  sentences?: string[];
  activeIndex: number;
  isPlaying: boolean;
  isRecording: boolean;
  coachMode?: boolean;
}

export const ListenRepeatSceneViewer: React.FC<ListenRepeatSceneViewerProps> = ({
  sceneMetadata,
  topic,
  title,
  sentences,
  activeIndex,
  isPlaying,
  isRecording,
  coachMode = false,
}) => {
  const resolved = useMemo(() => {
    const validated = validateSceneMetadata(sceneMetadata);
    if (validated) return validated;
    return inferFallbackScene(topic, title, sentences);
  }, [sceneMetadata, topic, title, sentences]);

  const totalSteps = Math.max(
    sentences?.length || 0,
    resolved.sentenceHighlights.length,
    7,
  );
  const clampedIndex = Math.max(0, Math.min(activeIndex, resolved.sentenceHighlights.length - 1));
  const activeHighlight = resolved.sentenceHighlights[clampedIndex];
  const activeZoneId = activeHighlight?.zoneId;

  const focusBox = useMemo(() => {
    if (activeHighlight?.focusBox) return activeHighlight.focusBox;
    if (resolved.sceneId !== 'custom') {
      const zones = SCENE_ZONES[resolved.sceneId as SceneTemplateId];
      const match = zones?.find((z) => z.id === activeZoneId);
      if (match) return match.focusBox;
    }
    return undefined;
  }, [activeHighlight, resolved.sceneId, activeZoneId]);

  const SceneComponent =
    resolved.sceneId !== 'custom'
      ? SCENE_REGISTRY[resolved.sceneId as SceneTemplateId]
      : undefined;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
      {/* Top status bar — zero text/transcript leakage in Exam Mode */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
            Visual Context · Item {activeIndex + 1} of {totalSteps}
          </span>
          {coachMode && resolved.theme && (
            <span className="text-xs text-teal-700 font-medium bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
              {resolved.theme}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isPlaying && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full animate-pulse">
              <Volume2 className="w-3.5 h-3.5" />
              Listening...
            </span>
          )}
          {!isPlaying && isRecording && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-full animate-pulse">
              <Mic className="w-3.5 h-3.5" />
              Repeat Now
            </span>
          )}
        </div>
      </div>

      {/* Responsive SVG Scene Canvas + Synchronized Highlight Overlay */}
      <div className="relative w-full max-w-xl mx-auto rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
        {resolved.sceneId === 'custom' && resolved.customSvg ? (
          <SafeCustomSvgRenderer spec={resolved.customSvg} activeZoneId={activeZoneId} />
        ) : SceneComponent ? (
          <SceneComponent activeZoneId={activeZoneId} />
        ) : null}

        {/* Animated Focus Ring Overlay */}
        {focusBox && (
          <svg
            viewBox="0 0 400 250"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <rect
              x={focusBox.x}
              y={focusBox.y}
              width={focusBox.w}
              height={focusBox.h}
              rx={10}
              fill="none"
              stroke={isRecording ? '#e11d48' : '#0d9488'}
              strokeWidth={3}
              strokeDasharray={activeHighlight?.action === 'pulse' ? '6 4' : undefined}
              className="transition-all duration-300"
            />
            <rect
              x={Math.max(0, focusBox.x - 3)}
              y={Math.max(0, focusBox.y - 3)}
              width={focusBox.w + 6}
              height={focusBox.h + 6}
              rx={12}
              fill="none"
              stroke={isRecording ? 'rgba(225,29,72,0.3)' : 'rgba(13,148,136,0.3)'}
              strokeWidth={4}
              className={isPlaying || isRecording ? 'animate-pulse' : ''}
            />
          </svg>
        )}
      </div>

      {/* 7-step visual continuity dots */}
      <div className="flex items-center justify-center gap-1.5 pt-0.5" aria-label="Sentence progress">
        {Array.from({ length: totalSteps }, (_, idx) => {
          const isCurrent = idx === activeIndex;
          const isDone = idx < activeIndex;
          return (
            <span
              key={idx}
              className={`h-2 rounded-full transition-all ${
                isCurrent
                  ? 'w-6 bg-teal-600'
                  : isDone
                  ? 'w-2.5 bg-teal-300'
                  : 'w-2.5 bg-slate-200'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
