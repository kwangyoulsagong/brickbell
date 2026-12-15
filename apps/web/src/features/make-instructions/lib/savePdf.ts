import { drawPages, loadPageFonts, PAGE, type PageProgress } from './drawPages';
import { writePdf, type PdfPage } from './pdfFile';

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

type PdfOptions = Omit<Parameters<typeof drawPages>[0], 'onPage'> & { onProgress: (progress: PageProgress) => void };

/** 그만두면 null */
export async function makePdf({ onProgress, ...options }: PdfOptions): Promise<Blob | null> {
  await loadPageFonts(options.plan);
  const pages: PdfPage[] = [];
  const isFinished = await drawPages({
    ...options,
    onPage: async (page, progress) => {
      pages.push(await toJpeg(page));
      onProgress(progress);
      await rest();
    },
  });
  return isFinished ? writePdf(pages) : null;
}
