import { pictureProjector, type BuildStage } from '@/entities/brick';
import {
  angleOf,
  boundsOfPicture,
  drawPicture,
  freshBodyOf,
  insertsOf,
  type Angle,
  type InstructionScenes,
  type PictureStyle,
} from '../model/instructions';
import type { InstructionPlan, Picture } from '../model/plan';
import type { RenderPicture } from './drawPages';
import { overlayOf, screenBoxOf } from './overlay';

const NO_OVERLAY = { outlines: [], arrows: [] };

/**
 * 설명서 창과 PDF 가 같이 쓰는 그리기. 단계마다 가려지지 않는 각도를 한 번만 찾는다.
 * 50,000개 작품은 단계가 수천 개라 창을 열 때 모두 찾지 않고 볼 때 찾는다
 */
export function createStageRenderer(stage: BuildStage, plan: InstructionPlan, scenes: InstructionScenes, start: Angle) {
  const angles = new Map<string, Angle & { isTurned: boolean }>();
  const angleFor = (picture: Picture, style: PictureStyle) => {
    if (style !== 'step') return { ...start, isTurned: false };
    const key = `${picture.sceneId}:${picture.freshFrom}:${picture.count}`;
    const known = angles.get(key);
    if (known) return known;
    const found = angleOf(plan, scenes, picture, start);
    angles.set(key, found);
    return found;
  };

  const render: RenderPicture = (picture, style, width, height) => {
    const bounds = boundsOfPicture(plan, scenes, picture);
    const angle = angleFor(picture, style);
    stage.show('still', drawPicture(plan, scenes, picture, style));
    const canvas = stage.takePicture(width, height, bounds, angle);
    const project = pictureProjector(bounds, angle, width, height);
    return {
      canvas,
      overlay: style === 'step' ? overlayOf(insertsOf(plan, scenes, picture), project) : NO_OVERLAY,
      isTurned: angle.isTurned,
      freshBox: style === 'step' ? screenBoxOf(freshBodyOf(plan, scenes, picture), project) : null,
    };
  };

  return { render, angleFor, bounds: (picture: Picture) => boundsOfPicture(plan, scenes, picture) };
}

export type StageRenderer = ReturnType<typeof createStageRenderer>;
