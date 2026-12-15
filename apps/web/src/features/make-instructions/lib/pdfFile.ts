/** A4 세로. 1pt 는 1/72인치다 */
export const A4 = { width: 595.28, height: 841.89 } as const;

export interface PdfPage {
  jpeg: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
}

const encoder = new TextEncoder();

/**
 * JPEG 그림 한 장이 한 쪽인 PDF 를 만든다. 글자도 그림에 그려 넣었다.
 * 한글 글꼴을 PDF 에 담으면 2MB 가 넘고, PDF 라이브러리도 받아야 한다.
 */
export function writePdf(pages: readonly PdfPage[]): Blob {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;
  const write = (chunk: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof chunk === 'string' ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (number: number, body: () => void) => {
    offsets[number] = length;
    write(`${number} 0 obj\n`);
    body();
    write('\nendobj\n');
  };

  // 1 은 목차, 2 는 쪽 묶음, 그 뒤로 쪽마다 쪽 · 그림 · 그리는 순서 셋씩
  const pageNumber = (index: number) => 3 + index * 3;
  write('%PDF-1.4\n%âãÏÓ\n');
  object(1, () => write('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, () =>
    write(
      `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${pageNumber(index)} 0 R`).join(' ')}] >>`,
    ),
  );
  pages.forEach(({ jpeg, width, height }, index) => {
    const [page, image, content] = [pageNumber(index), pageNumber(index) + 1, pageNumber(index) + 2];
    const drawing = `q ${A4.width} 0 0 ${A4.height} 0 0 cm /Picture Do Q`;
    object(page, () =>
      write(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.width} ${A4.height}] /Resources << /XObject << /Picture ${image} 0 R >> >> /Contents ${content} 0 R >>`,
      ),
    );
    object(image, () => {
      write(
        `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      );
      write(jpeg);
      write('\nendstream');
    });
    object(content, () => write(`<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`));
  });

  const table = length;
  const count = pageNumber(pages.length);
  write(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let number = 1; number < count; number++) write(`${String(offsets[number] ?? 0).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
