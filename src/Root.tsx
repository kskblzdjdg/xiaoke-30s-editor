import React from 'react';
import { Composition } from 'remotion';
import { XiaoKeEditor } from './XiaoKeEditor';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DURATION_IN_FRAMES, FPS } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="XiaoKeEditor"
      component={XiaoKeEditor}
      durationInFrames={DURATION_IN_FRAMES}
      fps={FPS}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
    />
  );
};
