import React, { useMemo } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CaptionMode, Word } from './types';

type Chunk = { start: number; end: number; words: Word[] };

// Group words into caption chunks: break on sentence punctuation, long pauses, or max length.
const buildChunks = (words: Word[], maxWords: number): Chunk[] => {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) chunks.push({ start: cur[0].start, end: cur[cur.length - 1].end, words: cur });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (cur.length && prev && w.start - prev.end > 0.6) flush();
    cur.push(w);
    if (/[.!?;:]$/.test(w.text.trim())) return flush();
    if (/,$/.test(w.text.trim()) && cur.length >= Math.ceil(maxWords * 0.5)) return flush();
    if (cur.length >= maxWords) {
      // Don't leave a 1-2 word orphan before the sentence end: allow a slight overflow instead.
      const rest = words.slice(i + 1);
      const endIdx = rest.findIndex((x) => /[.!?;:]$/.test(x.text.trim()));
      const tooClose = endIdx >= 0 && endIdx < 2 && maxWords > 4;
      if (!tooClose) flush();
    }
  });
  flush();
  // Hold each chunk on screen until the next one starts (avoids flicker in short gaps).
  for (let i = 0; i < chunks.length - 1; i++) {
    const gap = chunks[i + 1].start - chunks[i].end;
    if (gap < 0.8) chunks[i].end = chunks[i + 1].start;
  }
  return chunks;
};

export const Captions: React.FC<{
  words: Word[];
  mode: CaptionMode;
  font: string;
  accent: string;
  letterbox: boolean;
  bottomOffset?: number; // px from bottom, overrides default
}> = ({ words, mode, font, accent, letterbox, bottomOffset }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const portrait = height > width;

  const maxWords = mode === 'word-highlight' ? (portrait ? 3 : 4) : mode === 'minimal' ? 7 : 9;
  const chunks = useMemo(() => buildChunks(words, maxWords), [words, maxWords]);

  if (mode === 'none') return null;
  const chunk = chunks.find((c) => t >= c.start && t < c.end + 0.05);
  if (!chunk) return null;

  const chunkFrame = frame - Math.round(chunk.start * fps);
  const unit = Math.min(width, height);

  if (mode === 'word-highlight') {
    const pop = spring({ frame: chunkFrame, fps, config: { damping: 12, stiffness: 200 }, durationInFrames: 10 });
    return (
      <AbsoluteFill
        style={{
          justifyContent: portrait ? 'center' : 'flex-end',
          alignItems: 'center',
          paddingBottom: bottomOffset ?? (portrait ? 0 : height * 0.12),
          paddingTop: portrait ? height * 0.35 : 0,
        }}
      >
        <div
          style={{
            fontFamily: font,
            fontWeight: 900,
            fontSize: unit * (portrait ? 0.085 : 0.075),
            textTransform: 'uppercase',
            textAlign: 'center',
            lineHeight: 1.1,
            maxWidth: width * 0.9,
            transform: `scale(${0.85 + 0.15 * pop})`,
            WebkitTextStroke: `${unit * 0.006}px black`,
            paintOrder: 'stroke fill',
            textShadow: '0 6px 18px rgba(0,0,0,0.6)',
          }}
        >
          {chunk.words.map((w, i) => {
            const active = t >= w.start && t < (chunk.words[i + 1]?.start ?? chunk.end);
            return (
              <span
                key={i}
                style={{
                  color: active ? accent : 'white',
                  display: 'inline-block',
                  margin: '0 0.15em',
                  transform: active ? 'scale(1.08)' : 'scale(1)',
                }}
              >
                {w.text.trim()}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  const fadeIn = interpolate(chunkFrame, [0, 6], [0, 1], { extrapolateRight: 'clamp' });
  const text = chunk.words.map((w) => w.text.trim()).join(' ');

  if (mode === 'minimal') {
    return (
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottomOffset ?? (letterbox ? height * 0.14 : height * 0.08) }}>
        <div
          style={{
            fontFamily: font,
            fontSize: unit * 0.042,
            color: 'rgba(255,255,255,0.95)',
            textAlign: 'center',
            maxWidth: width * 0.75,
            opacity: fadeIn,
            letterSpacing: '0.02em',
            textShadow: '0 2px 10px rgba(0,0,0,0.85)',
          }}
        >
          {text}
        </div>
      </AbsoluteFill>
    );
  }

  // lower
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottomOffset ?? height * 0.07 }}>
      <div
        style={{
          fontFamily: font,
          fontWeight: 700,
          fontSize: unit * 0.045,
          color: 'white',
          textAlign: 'center',
          maxWidth: width * 0.8,
          padding: `${unit * 0.012}px ${unit * 0.025}px`,
          background: 'rgba(0,0,0,0.55)',
          borderRadius: unit * 0.012,
          opacity: fadeIn,
          transform: `translateY(${(1 - fadeIn) * 12}px)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
