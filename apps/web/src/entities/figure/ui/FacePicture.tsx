'use client';

import { useEffect, useRef } from 'react';
import { drawFace, FACE_SIZE } from '../lib/faceDrawing';
import type { Face } from '../model/palette';

/** 고르기 전에 표정을 보여 준다. 3D 에 입히는 것과 같은 그림이다 */
export function FacePicture({ face, skin }: { face: Face; skin: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (context) drawFace(context, face);
  }, [face]);

  return (
    <canvas
      ref={canvasRef}
      width={FACE_SIZE}
      height={FACE_SIZE}
      aria-hidden="true"
      className="size-full rounded-full"
      style={{ backgroundColor: skin }}
    />
  );
}
