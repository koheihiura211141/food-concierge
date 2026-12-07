// Focus the results rather than a pagination button below the cards.
export function scrollToSearchResults(main) {
  const head=main.querySelector('[aria-label="検索結果"] .section-head');
  const title=head?.querySelector('h2');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
  head?.scrollIntoView({block:'start',behavior:'instant'});
}
