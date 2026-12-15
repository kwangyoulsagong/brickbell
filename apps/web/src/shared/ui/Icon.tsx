/** 24×24 안에 선 두께 2 로 그린 우리 아이콘 */
const PATHS = {
  undo: 'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'm16 5 4 4-4 4M20 9H10a6 6 0 0 0 0 12h3',
  shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3',
  brush: 'M4 20c3 0 5-1 5-4a3 3 0 0 0-5 0c0 2-1 3-1 4zM9 14 19 4l1 1-9 11',
  eraser: 'm9 20-5-5 9-10 7 7-8 8zM8 10l7 7M9 20h11',
  sticker: 'M12 3l2.6 5.6 6 .7-4.4 4.2 1.2 6L12 16.600l-5.400 2.900 1.200-6L3.400 9.300l6-.7z',
  letter: 'M5 6V4h14v2M12 4v16M9 20h6',
  mirror: 'M12 3v18M9 7 4 17h5zM15 7l5 10h-5z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  torso: 'M8 5h8l3 15H5zM10 5c0 3 4 3 4 0',
  face: 'M5 8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM9 10v1M15 10v1M9 14.500c2 2 4 2 6 0',
  hair: 'M5 20v-9a7 7 0 0 1 14 0v9h-3v-8c-4 0-6-1-7-3 0 2-.5 3-1 3v8z',
  hat: 'M3 17h18M6 17l1-9c3-2 7-2 10 0l1 9',
  cape: 'M8 4h8l4 16c-5-2-11-2-16 0zM8 4c1 3 7 3 8 0',
  legs: 'M6 4h12v16h-5v-9h-2v9H6z',
  hand: 'M7 20 18 9M15 4l5 5-3 3-5-5zM5 18l3 3',
  none: 'M5 5l14 14M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  close: 'M6 6l12 12M18 6 6 18',
  aim: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v3M12 19v3M2 12h3M19 12h3',
  restart: 'M4 4v5h5M5.500 15a7 7 0 1 0 1-7.500L4 9',
  previous: 'M15 5 8 12l7 7',
  next: 'm9 5 7 7-7 7',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
