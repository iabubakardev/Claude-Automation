import React from 'react';
import {
  AbsoluteFill,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { Grade, Scene } from './types';

const gradeFilter: Record<Grade, string> = {
  none: 'none',
  warm: 'sepia(0.18) saturate(1.1) contrast(1.06) brightness(0.97)',
  cool: 'saturate(0.9) hue-rotate(-8deg) contrast(1.05)',
  punchy: 'saturate(1.3) contrast(1.12)',
  bw: 'grayscale(1) contrast(1.15)',
};

export const SceneMedia: React.FC<{
  scene: Scene;
  durationInFrames: number;
  kenBurns: boolean;
  grade: Grade;
}> = ({ scene, durationInFrames, kenBurns, grade }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Alternate zoom direction per scene so consecutive shots don't feel identical.
  const zoomIn = scene.id % 2 === 1;
  const maxZoom = scene.media === 'image' ? 1.14 : 1.06;
  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const scale = kenBurns ? (zoomIn ? 1 + (maxZoom - 1) * progress : maxZoom - (maxZoom - 1) * progress) : 1;
  const panX = kenBurns && scene.media === 'image' ? interpolate(progress, [0, 1], [zoomIn ? -1.5 : 1.5, 0]) : 0;

  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: `scale(${scale}) translateX(${panX}%)`,
    filter: gradeFilter[grade],
  };

  if (!scene.asset) {
    return <AbsoluteFill style={{ background: 'linear-gradient(135deg,#1b1b2f,#162447)' }} />;
  }

  const src = staticFile(scene.asset);

  if (scene.media === 'video') {
    const clipFrames = Math.max(1, Math.floor((scene.assetDuration ?? 9999) * fps) - 1);
    const video = <OffthreadVideo src={src} muted style={style} />;
    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: 'black' }}>
        {clipFrames < durationInFrames ? <Loop durationInFrames={clipFrames}>{video}</Loop> : video}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: 'black' }}>
      <Img src={src} style={style} />
    </AbsoluteFill>
  );
};
