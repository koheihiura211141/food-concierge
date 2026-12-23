export {scaleAmount} from '../recipe-amount.js';
import {format} from '../food-service.js';
import {mountRecipeShopping} from './recipe-shopping.js';

export function mountServings(host, base, price, render, initial=base) {
  const controls = document.createElement('div');
  controls.className = 'serving-controls';
  controls.innerHTML = '<div class="actions"><button type="button" class="btn secondary" aria-label="人数を減らす">−</button><strong></strong><button type="button" class="btn secondary" aria-label="人数を増やす">＋</button><button type="button" class="btn secondary">元に戻す</button></div><p role="status"></p><p class="small muted"></p>';
  host.querySelector('h2').after(controls);
  const [minus,plus,reset] = controls.querySelectorAll('button');
  const [total,note] = controls.querySelectorAll('p');
  let count = initial;
  function update(next) {
    count = next;
    minus.disabled = count <= 1;
    plus.disabled = count >= 1000;
    reset.disabled = note.hidden = count === base;
    controls.querySelector('strong').textContent = count+'人分';
    total.textContent = count+'人分の材料費' + (Number.isFinite(price) ? '　約'+format(price*count)+'円' : '　未取得');
    note.textContent = '元の分量は'+base+'人分です。作り方の記載は元のままです。加熱時間や味付けは量に合わせて調整してください。';
    host.querySelector('.recipe-shopping')?.remove();
    mountRecipeShopping(host,render(count/base,count));
  }
  minus.onclick = () => update(Math.max(1,count-1));
  plus.onclick = () => update(Math.min(1000,count+1));
  reset.onclick = () => update(base);
  update(initial);
}
