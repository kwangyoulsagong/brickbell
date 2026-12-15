export function loadImage(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.fetchPriority = 'high';
  image.src = source;
  return image.decode().then(() => image);
}

/** 밝기만 있는 작은 그림에 고른 색을 입힌다 */
export function tintImage(image: HTMLImageElement, color: string): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), {
    width: image.naturalWidth,
    height: image.naturalHeight,
  });
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(image, 0, 0);
  return canvas;
}
