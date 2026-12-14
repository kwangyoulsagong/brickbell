/** 1978–2025. 한 해뿐이면 2021 하나만 쓴다. */
export function formatYears(firstYear: number, lastYear: number): string {
  return firstYear === lastYear ? `${firstYear}` : `${firstYear}–${lastYear}`;
}
