import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useAudioData, visualizeAudio } from '@remotion/media-utils';

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)' }} />
);

export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: 0.09, mixBlendMode: 'overlay' }}>
      <svg width="100%" height="100%">
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 30} />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

export const Letterbox: React.FC = () => {
  const { width, height } = useVideoConfig();
  const visible = width / 2.39;
  const bar = Math.max(0, (height - visible) / 2);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bar, background: 'black' }} />
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: bar, background: 'black' }} />
    </AbsoluteFill>
  );
};

export const Waveform: React.FC<{ audio: string; accent: string; top: number; heightPx: number }> = ({
  audio,
  accent,
  top,
  heightPx,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const src = staticFile(audio);
  const data = useAudioData(src);
  if (!data) return null;
  const bars = 48;
  const values = visualizeAudio({ fps, frame, audioData: data, numberOfSamples: 64 }).slice(0, bars);
  const barW = (width * 0.7) / bars;
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: width * 0.15,
        width: width * 0.7,
        height: heightPx,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {values.map((v, i) => {
        const h = Math.max(6, Math.min(1, Math.sqrt(v) * 1.6) * heightPx);
        return <div key={i} style={{ width: barW * 0.6, height: h, background: accent, borderRadius: barW }} />;
      })}
    </div>
  );
};
