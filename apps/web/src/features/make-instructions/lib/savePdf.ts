import { drawPages, loadPageFonts, PAGE, type DrawPicture, type PageProgress } from './drawPages';
import { writePdf, type PdfPage } from './pdfFile';
import type { Instructions } from '../model/instructions';

const JPEG_QUALITY = 0.86;

function toJpeg(canvas: HTMLCanvasElement): Promise<PdfPage> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('쪽 그림을 만들지 못했다'));
          return;
        }
        blob.arrayBuffer().then((buffer) => resolve({ jpeg: new Uint8Array(buffer), ...PAGE }), reject);
      },
      'image/jpeg',
      JPEG_QUALITY,
    ),
  );
}

/** 한 장씩 그리면서 사이사이 쉰다. 100장을 만드는 동안 화면이 멈추지 않는다 */
const rest = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** 그만두면 null */
export async function makePdf(
  instructions: Instructions,
  drawPicture: DrawPicture,
  onProgress: (progress: PageProgress) => void,
  isCancelled: () => boolean,
): Promise<Blob | null> {
  await loadPageFonts(instructions);
  const pages: PdfPage[] = [];
  const isFinished = await drawPages(
    instructions,
    drawPicture,
    async (page, progress) => {
      pages.push(await toJpeg(page));
      onProgress(progress);
      await rest();
    },
    isCancelled,
  );
  return isFinished ? writePdf(pages) : null;
}
