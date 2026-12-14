/** 모든 페이지 맨 아래에 원문 그대로 둔다. 번역하거나 줄이지 않는다 — legal.md §1 */
const TRADEMARK_NOTICE =
  'LEGO® is a trademark of the LEGO Group of companies which does not sponsor, authorize or endorse this site.';

export function TrademarkNotice() {
  return (
    <footer className="border-default border-t">
      <p className="text-13 text-secondary mx-auto max-w-[1080px] px-4 py-7 md:px-6" lang="en">
        {TRADEMARK_NOTICE}
      </p>
    </footer>
  );
}
