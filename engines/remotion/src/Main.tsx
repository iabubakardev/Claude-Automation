import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Timeline } from './types';
import { SceneMedia } from './SceneMedia';
import { Captions } from './Captions';
import { Grain, Letterbox, Vignette, Waveform } from './Overlays';
import { useFontFamily } from './fonts';

const FadeIn: React.FC<{ frames: number; children: React.ReactNode }> = ({ frames, children }) => {
  const frame = useCurrentFrame();
  const opacity = frames > 0 ? interpolate(frame, [0, frames], [0, 1], { extrapolateRight: 'clamp' }) : 1;
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

const TextCard: React.FC<{ text: string; font: string; accent: string; big?: boolean }> = ({ text, font, accent, big }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14 } });
  const unit = Math.min(width, height);
  return (
    <AbsoluteFill style={{ justifyContent: big ? 'center' : 'flex-start', alignItems: 'center', paddingTop: big ? 0 : height * 0.08 }}>
      <div
        style={{
          fontFamily: font,
          fontWeight: 800,
          fontSize: unit * (big ? 0.08 : 0.05),
          color: 'white',
          textAlign: 'center',
          maxWidth: width * 0.85,
          opacity: s,
          transform: `translateY(${(1 - s) * 30}px)`,
          textShadow: '0 4px 24px rgba(0,0,0,0.7)',
          borderBottom: `${unit * 0.006}px solid ${accent}`,
          paddingBottom: unit * 0.01,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

/** Podcast audiogram layout: blurred background, square cover, waveform, captions. */
const Audiogram: React.FC<{ t: Timeline; font: string }> = ({ t, font }) => {
  const { width, height } = useVideoConfig();
  const cover = t.scenes.find((s) => s.asset)?.asset;
  const c = t.styleConfig;
  const coverSize = Math.min(width, height) * 0.42;
  return (
    <AbsoluteFill style={{ backgroundColor: '#0d0d14' }}>
      {cover ? (
        <Img src={staticFile(cover)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(40px) brightness(0.35)', transform: 'scale(1.2)' }} />
      ) : null}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: height * 0.08 }}>
        {cover ? (
          <Img src={staticFile(cover)} style={{ width: coverSize, height: coverSize, objectFit: 'cover', borderRadius: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }} />
        ) : null}
        {t.title ? (
          <div style={{ fontFamily: font, fontWeight: 800, color: 'white', fontSize: Math.min(width, height) * 0.045, marginTop: 28, textAlign: 'center', maxWidth: width * 0.85 }}>
            {t.title}
          </div>
        ) : null}
      </AbsoluteFill>
      <Waveform audio={t.audio} accent={c.accent} top={height * 0.66} heightPx={height * 0.1} />
      <Captions words={t.words} mode={c.captions} font={font} accent={c.accent} letterbox={false} bottomOffset={height * 0.06} />
    </AbsoluteFill>
  );
};

export const Main: React.FC<Timeline> = (t) => {
  const { fps } = useVideoConfig();
  const c = t.styleConfig;
  const font = useFontFamily(c.font);
  const fade = c.transition === 'crossfade' ? Math.round(fps * 0.6) : 0;
  const total = Math.ceil(t.duration * fps);

  if (c.overlay === 'waveform') {
    return (
      <AbsoluteFill>
        {t.audio ? <Audio src={staticFile(t.audio)} /> : null}
        <Audiogram t={t} font={font} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: 'black' }}>
      {t.audio ? <Audio src={staticFile(t.audio)} /> : null}

      {t.scenes.map((scene, i) => {
        const from = Math.round(scene.start * fps);
        const isLast = i === t.scenes.length - 1;
        const end = isLast ? total : Math.round(scene.end * fps) + fade; // overlap into next scene for crossfade
        const dur = Math.max(1, end - from);
        return (
          <Sequence key={scene.id} from={from} durationInFrames={dur} name={`Scene ${scene.id}`}>
            <FadeIn frames={i === 0 ? 0 : fade}>
              <SceneMedia scene={scene} durationInFrames={dur} kenBurns={c.kenBurns} grade={c.grade} />
            </FadeIn>
            {scene.headline ? <TextCard text={scene.headline} font={font} accent={c.accent} /> : null}
          </Sequence>
        );
      })}

      {c.overlay === 'vignette' ? <Vignette /> : null}
      {c.overlay === 'grain' ? <Grain /> : null}
      {c.letterbox ? <Letterbox /> : null}

      {t.title ? (
        <Sequence from={0} durationInFrames={Math.round(fps * 3)} name="Title">
          <TextCard text={t.title} font={font} accent={c.accent} big />
        </Sequence>
      ) : null}

      <Captions words={t.words} mode={c.captions} font={font} accent={c.accent} letterbox={c.letterbox} />
    </AbsoluteFill>
  );
};
