/** 브릭 하나와 스터드 하나가 종 모양이 된다. 아래 점은 종추다. 로고 색은 다크에서도 바꾸지 않는다. */
export function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#1e8e4e" />
      <path d="M24 11h16a2 2 0 0 1 2 2v5H22v-5a2 2 0 0 1 2-2z" fill="#fff" />
      <path d="M18 46c0-6 1-11 2-16 1.5-6 6-11 12-11s10.5 5 12 11c1 5 2 10 2 16z" fill="#fff" />
      <rect x="10" y="44" width="44" height="9" rx="3" fill="#fff" />
      <circle cx="32" cy="58" r="4.5" fill="#ff7a1a" />
    </svg>
  );
}
