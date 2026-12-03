// The two verified news links of the Debrief_Screen (R13.4, R19.1). Each link
// is an anchor that opens in a new tab with `rel="noopener noreferrer"`, shown
// with its title and description, and with the language note while
// `languageNoteKey` is set (EN only). No other control leads to another
// origin. The Debrief_Screen passes `newsLinks` from the `getDebrief` result.
import type { NewsLinkView } from '../../engine';
import { t, type UiLanguage } from '../../locales/ui';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';

export type NewsLinksProps = {
  language: UiLanguage;
  links: readonly NewsLinkView[];
};

export function NewsLinks({ language, links }: NewsLinksProps) {
  return (
    <section className="debrief-news" data-testid="debrief-news" aria-labelledby="debrief-news-heading">
      <h2 id="debrief-news-heading" data-evidence="debrief-news-heading">
        {t(language, FLASHBACK_UI_KEYS.debriefNews)}
      </h2>
      <ul className="debrief-news-list">
        {links.map((link, index) => (
          <li key={link.url} className="debrief-news-item" data-testid="debrief-news-item">
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="debrief-news-link"
              data-evidence={`debrief-news-${index + 1}-title`}
            >
              {t(language, link.titleKey)}
            </a>
            <p data-evidence={`debrief-news-${index + 1}-description`}>{t(language, link.descriptionKey)}</p>
            {link.languageNoteKey !== null ? (
              <p data-testid="debrief-news-note" data-evidence={`debrief-news-${index + 1}-note`}>
                {t(language, link.languageNoteKey)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
