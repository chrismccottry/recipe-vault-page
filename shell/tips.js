/*
 * Tips (コツ), shared by the tips screen and the end of a recipe screen.
 *
 * The data is `tips` in page-index.json, built from the vault's tips.md:
 *   [{ topic, topic_en, items: [{ ja, en, source }] }]
 * A topic whose name is a page tag (揚げ物 and so on) also belongs at the end of
 * every recipe carrying that tag. Chris chose the layout on 2026-12-01 from
 * page/design/tips-mockup.html: home 案A, recipe end 案B.
 *
 * `source` is "name, detail, URL", several joined with " ; ". Only the name is
 * shown, linked to the URL. A creator who already has recipes in the vault is
 * shown under the cook name the rest of the page uses (Joshua Weissman ->
 * ジョシュア), in both languages, because the cook row and the recipe subtitle
 * stay Japanese in English mode too. Found by matching a source's video against
 * a recipe thumbnail. Nothing is translated by hand: a name with no match stays
 * as written. One creator with two sources on a tip shows once.
 */

import { t, pair } from './i18n.js';
import { el } from './ui.js';

/** Every tip, counted across topics. */
export function tipCount(idx) {
  return ((idx && idx.tips) || []).reduce((n, topic) => n + topic.items.length, 0);
}

/** The topics that belong on a recipe with these page tags, in tips.md order. */
export function topicsFor(idx, tags) {
  const want = new Set(tags || []);
  return ((idx && idx.tips) || []).filter(topic => want.has(topic.topic));
}

/** 揚げ物のコツ / Frying tips */
export function topicTitle(topic) {
  return t(topic.topic + 'のコツ', (topic.topic_en || topic.topic) + ' tips');
}

/** 8件 / 8 tips */
export function tipsLabel(n) {
  return t(n + '件', n + (n === 1 ? ' tip' : ' tips'));
}

function videoId(url) {
  const m = String(url || '').match(/(?:[?&]v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function parseSources(src) {
  return String(src || '').split(' ; ').map(part => ({
    name: part.split(',')[0].trim(),
    url: (part.match(/https?:\/\/\S+/) || [''])[0]
  }));
}

/*
 * name -> the vault's Japanese cook name, built once per index. A name counts as
 * known if ANY of its sources is a video that is also a recipe in the vault, so
 * one creator is never shown under two names on the same screen.
 */
const cookNames = new WeakMap();
function cookNameMap(idx) {
  if (cookNames.has(idx)) return cookNames.get(idx);
  const byVideo = new Map();
  for (const r of idx.recipes || []) {
    // thumb is https://i.ytimg.com/vi/<11-char id>/hqdefault.jpg
    const m = String(r.thumb || '').match(/\/vi\/([A-Za-z0-9_-]{11})\//);
    if (m && r.cook) byVideo.set(m[1], r.cook);
  }
  const map = new Map();
  for (const topic of idx.tips || []) {
    for (const tip of topic.items) {
      for (const s of parseSources(tip.source)) {
        const cook = byVideo.get(videoId(s.url));
        if (cook && !map.has(s.name)) map.set(s.name, cook);
      }
    }
  }
  cookNames.set(idx, map);
  return map;
}

function sourceLine(idx, src) {
  const names = cookNameMap(idx);
  const kids = [];
  // One creator shows once, linked to their first source: two Weissman videos
  // read as "ジョシュア ↗・ジョシュア ↗" otherwise. tips.md keeps every source.
  const shown = new Set();
  parseSources(src).forEach(s => {
    const name = names.get(s.name) || s.name;
    if (shown.has(name)) return;
    if (shown.size) kids.push(t('・', ', '));
    shown.add(name);
    kids.push(s.url
      ? el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' },
          name, el('span', { 'aria-hidden': 'true', text: ' ↗' }))
      : name);
  });
  return el('p', { class: 'tip-src' }, t('出典：', 'Source: '), kids);
}

/** A list of tips, each with its source underneath. */
export function tipList(idx, items) {
  return el('ul', { class: 'tips-list' }, items.map(tip =>
    el('li', { class: 'tip' },
      el('p', { class: 'tip-text', text: pair(tip) }),
      sourceLine(idx, tip.source))));
}
