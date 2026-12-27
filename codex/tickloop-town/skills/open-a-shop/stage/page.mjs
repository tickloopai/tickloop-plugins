/*
 * The page the stage plays on, as HTML text: scene.mjs finds its elements by these ids and classes, stage.css lays them
 * out.
 */

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
const NEW_TAB = 'target="_blank" rel="noopener"';
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Text as it may stand in HTML, between tags or in a quoted attribute. */
export const escaped = text => String(text).replace(/[&<>"']/g, letter => ENTITIES[letter]);

const screenOf = ({ picture, sum }) => {
  if (picture) return `<img loading="lazy" src="${escaped(picture)}" alt="">`;
  return sum ? `<span class="sum${sum.is_loss ? ' is-loss' : ''}"><b>${escaped(sum.text)}</b><small>${escaped(sum.line)}</small></span>` : '';
};
/** A lot as a card, whose board becomes the big screen over its house. What an act does not stand on is not offered. */
function lotView(lot, number) {
  const asked = lot.says ? `<p class="asked"><span>${escaped(lot.says)}</span></p>` : '';
  const made = lot.work
    ? `<a class="made" href="${escaped(lot.work)}" ${NEW_TAB} aria-label="打开作品：${escaped(lot.title)}">${screenOf(lot)}</a>`
    : `<div class="made">${screenOf(lot)}</div>`;
  const see = lot.replay ? `<a class="see" href="${escaped(lot.replay)}" ${NEW_TAB}>${PLAY}看它怎么做的</a>` : '';
  return `<article class="case" data-case="${escaped(lot.id)}"><div class="board${lot.work || screenOf(lot) ? '' : ' is-empty'}">${asked}${made}
<div class="edge"><span class="plate"><b>${number}</b>${escaped(lot.title)}</span>${see}</div></div></article>`;
}
const streetView = ({ name, lots }) =>
  `<section><h2>${escaped(name)}</h2>\n${lots.map((lot, i) => lotView(lot, i + 1)).join('\n')}\n</section>`;
const stopsView = ({ lots }) =>
  `<ol class="stops">${lots
    .map((lot, i) => `<li><button type="button" data-stop="${escaped(lot.id)}" aria-label="第 ${i + 1} 幕，${escaped(lot.title)}"><b>${i + 1}</b><span>${escaped(lot.title)}</span></button></li>`)
    .join('')}</ol>`;
/** What stands in the element of class `stage` for the street of a shop (town.mjs), before `openTown` (scene.mjs) brings it to life. */
export const pageBody = street => `<div id="still"><p role="status"></p></div>
<canvas id="town" aria-hidden="true"></canvas>
<div id="lots"><h2 id="town-name">Tickloop 小镇<small>看他们用 Tickloop 把事做成</small></h2>
${streetView(street)}
</div>
<p id="line" aria-live="polite" hidden><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 48c1-10 8-14 16-14s15 4 16 14z" fill="#8f79d6"/><circle cx="24" cy="24" r="9" fill="#ffcfa6"/><g fill="#2b3350"><circle cx="24" cy="12" r="6"/><circle cx="16.500" cy="14" r="5.500"/><circle cx="31.500" cy="14" r="5.500"/><circle cx="12.500" cy="21" r="5"/><circle cx="35.500" cy="21" r="5"/><circle cx="13" cy="28" r="4.500"/><circle cx="35" cy="28" r="4.500"/></g></svg><span></span></p>
<p id="note" hidden></p>
<div id="phone" hidden><header>Tickloop</header><p></p><div>正在做<i></i></div></div><div id="mark" hidden><i></i></div>
<div id="hud"><span id="pulse" aria-hidden="true" hidden><svg viewBox="0 0 24 24"><path d="M9 3h6l4 18H5z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><i></i></span><span id="purse" hidden><span>手里的钱</span><b></b></span><span id="days" hidden><span>离开业</span><b></b><span>天</span></span><span class="out"><a data-to="replay" ${NEW_TAB}>看它怎么做的</a><a data-to="work" ${NEW_TAB}>打开作品</a><button id="again" type="button" hidden>重播这一幕</button><button id="card" type="button" hidden>看卡片</button></span></div>
<div id="next-door" hidden><p aria-live="polite"></p><button id="open-mine" type="button">我来开</button><button id="rather-play" type="button">先看戏</button></div>
<nav id="bar" aria-label="各幕">
<div id="reel" aria-hidden="true"></div>
${stopsView(street)}
<button id="go" type="button"><small>下一幕</small><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
<button id="sound" type="button" aria-pressed="false" aria-label="小镇的声音" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z"/><path class="waves on" d="M15.4 9.2a4 4 0 0 1 0 5.6M18 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="waves off" d="M16 9.6l4.8 4.8M20.8 9.6L16 14.4"/></svg><span>开声音</span></button>
<button id="hold" type="button" aria-pressed="false" aria-label="暂停"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="off" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/><path class="on" d="M8 5.2v13.6L19 12z"/></svg></button>
<button id="try" type="button" aria-haspopup="dialog">我也试一个</button>
</nav>`;
