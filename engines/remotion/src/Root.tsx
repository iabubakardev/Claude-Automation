import React from 'react';
import { Composition, CalculateMetadataFunction } from 'remotion';
import { Main } from './Main';
import { defaultTimeline, Timeline } from './types';

const calculateMetadata: CalculateMetadataFunction<Timeline> = ({ props }) => {
  const fps = props.fps || 30;
  return {
    fps,
    width: props.width,
    height: props.height,
    durationInFrames: Math.max(1, Math.ceil(props.duration * fps)),
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Main"
      component={Main}
      defaultProps={defaultTimeline}
      calculateMetadata={calculateMetadata}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={150}
    />
  );
};
