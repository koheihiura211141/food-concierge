// Focus the results rather than a pagination button below the cards.
export function scrollToSearchResults(main) {
  const head=main.querySelector('[aria-label="検索結果"] .section-head');
  const title=head?.querySelector('h2');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
  head?.scrollIntoView({block:'start',behavior:'instant'});
}

export function paginationItems(total,current,slots=7){
  if(total<=slots)return Array.from({length:total},(_,i)=>i+1);
  const radius=(slots-5)/2;
  const start=Math.max(2,Math.min(current-radius,total-slots+3));
  const end=Math.min(total-1,Math.max(current+radius,slots-2));
  return [1,...(start>2?['…']:[]),...Array.from({length:end-start+1},(_,i)=>start+i),...(end<total-1?['…']:[]),total];
}
export function paginationMarkup(total,current,attribute='data-page'){
  const render=slots=>paginationItems(total,current,slots).map(page=>page==='…'
    ?'<span class="pagination-gap" aria-hidden="true">…</span>'
    :'<button type="button" '+attribute+'="'+page+'" '+(page===current?'aria-current="page"':'')+'>'+page+'</button>').join('');
  return '<span class="pagination-wide">'+render(7)+'</span><span class="pagination-compact">'+render(5)+'</span>';
}
