/*
 * The tips screen (#/tips): every cooking tip (コツ), grouped by topic.
 *
 * Reached from the 料理のコツ pill on home and from the ほかのコツも見る link at
 * the end of a recipe. Tips come from the vault's tips.md through page-index.json,
 * so this screen costs no request of its own: getIndex() is memoised.
 * Design record: AI OS brainstorms/2026-12-01-recipe-vault-tips-area.md.
 */

import { getIndex } from '../shell/api.js';
import { t } from '../shell/i18n.js';
import { el, fill, showLoading, backLink, screenTitle, setLede, setTitle } from '../shell/ui.js';
import { hrefHome } from '../shell/router.js';
import { tipCount, tipList, tipsLabel } from '../shell/tips.js';

export async function mount(outlet) {
  const title = t('料理のコツ', 'Cooking tips');
  setLede('');
  setTitle(title);
  showLoading(outlet);

  const idx = await getIndex();      // throwing here is fine: the router draws the error
  const topics = (idx.tips || []).filter(topic => topic.items.length);
  const n = tipCount(idx);

  fill(outlet,
    backLink(hrefHome(), t('ホーム', 'Home')),
    screenTitle(title, n ? tipsLabel(n) : ''),
    topics.length
      ? topics.flatMap(topic => [
          el('h2', { class: 'tips-topic', text: t(topic.topic, topic.topic_en || topic.topic) }),
          tipList(idx, topic.items)
        ])
      : el('div', { class: 'shell-empty' },
          el('p', { class: 'shell-empty-title', text: t('まだありません', 'Nothing yet') }),
          el('p', { class: 'shell-empty-note',
            text: t('コツはこれから増えていきます。', 'More tips are on the way.') }))
  );
}
