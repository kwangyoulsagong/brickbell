/** SetCard 와 같은 크기의 빈 카드 */
export function SetCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="bg-surface-card aspect-4/3 w-full rounded-lg" />
      <div className="bg-surface-card mt-3 h-5 w-24 rounded-sm" />
      <div className="bg-surface-card mt-1 h-5 w-4/5 rounded-sm" />
      <div className="bg-surface-card mt-1 h-5 w-20 rounded-sm" />
    </div>
  );
}
