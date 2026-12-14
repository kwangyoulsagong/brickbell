/** SetCard 와 같은 크기의 빈 카드 */
export function SetCardSkeleton() {
  return (
    <div aria-hidden="true" className="bg-surface-card rounded-xl px-2 pt-2 pb-4">
      <div className="bg-default aspect-4/3 w-full rounded-md" />
      <div className="px-1 md:px-2">
        <div className="bg-default mt-3 h-5 w-24 rounded-sm" />
        <div className="bg-default mt-1 mb-7 h-5 w-4/5 rounded-sm" />
        <div className="bg-default h-5 w-20 rounded-sm" />
      </div>
    </div>
  );
}
