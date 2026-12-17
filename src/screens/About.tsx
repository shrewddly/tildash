import { ACHIEVEMENTS, DIALOGUES, GRAMMAR, MODULES, READINGS, WORDS } from '../data';
import { LogoMark, Pill, ScreenHeader } from '../components/ui';
import { Mascot } from '../components/Mascot';
import { pluralLessons } from '../lib/format';
import { totalLessonCount } from '../lib/lessons';
import { navigate } from '../lib/router';

export function AboutScreen() {
  return (
    <div className="screen">
      <ScreenHeader title="О приложении" subtitle="Тильдаш — друг языка" backTo="/profile" />

      <section className="card about-hero">
        <Mascot mood="happy" size={128} />
        <div>
          <h2 className="about-title">Тильдаш</h2>
          <p className="about-lead">
            Бесплатное офлайн-приложение для знакомства с крымскотатарским языком. Название происходит от
            крымскотатарских слов <em>til</em> (язык) и <em>dost</em> (друг): «Тильдаш» — друг языка. Талисман — тюльпан
            Лале, один из символов крымской земли.
          </p>
        </div>
      </section>

      <section className="card about-card">
        <h2 className="about-heading">Что внутри</h2>
        <ul className="about-list">
          <li>
            <strong>
              {MODULES.length} модулей и {pluralLessons(totalLessonCount())}
            </strong>{' '}
            — от алфавита до учёбы, культуры, путешествий и стран: короткие шаги, карточки, выбор ответа,
            аудирование, сборка слов и фраз, письменный перевод и сопоставление пар.
          </li>
          <li>
            <strong>{WORDS.length} слов</strong> в словаре с латиницей, кириллицей, русской транскрипцией, примерами и
            заметками.
          </li>
          <li>
            <strong>{GRAMMAR.length} тем грамматики</strong> с объяснениями по-русски, таблицами, примерами и{' '}
            <strong>тренажёрами с пропусками</strong> в уроках.
          </li>
          <li>
            <strong>{DIALOGUES.length} диалогов</strong> и <strong>{READINGS.length} текстов для чтения</strong> с
            переводом, словариком и вопросами на понимание.
          </li>
          <li>
            <strong>6 мини-игр встроены в уроки</strong> и используют слова текущего модуля; новые игры открываются по
            мере роста этапа. Всего <strong>{ACHIEVEMENTS.length} достижений</strong>.
          </li>
          <li>
            <strong>Интервальное повторение, свободная практика и повторы ошибок</strong>: алгоритм подсказывает,
            какие слова пора повторить; смешанная практика собирает выученные слова и фразы; в конце урока слова с
            ошибками повторяются ещё раз.
          </li>
          <li>
            <strong>История прогресса по модулям</strong>: точность ответов, пройденные уроки, выученные слова и
            слабые темы с точностью ниже 70%.
          </li>
        </ul>
      </section>

      <section className="card about-card">
        <h2 className="about-heading">Как это работает</h2>
        <ul className="about-list">
          <li>
            <strong>Без интернета.</strong> После первого открытия приложение кэшируется и работает офлайн. В нём нет
            рекламы, аналитики, трекеров и сторонних CDN.
          </li>
          <li>
            <strong>Аккаунт по желанию.</strong> Можно учиться без регистрации: прогресс хранится в памяти браузера на
            вашем устройстве и никуда не передаётся. Аккаунт с электронной почтой и паролем тоже создаётся локально и
            хранит свой прогресс отдельно — без серверов и синхронизации между устройствами. Пароль сохраняется только в
            виде необратимого хеша.
          </li>
          <li>
            <strong>Без платежей.</strong> Все функции доступны бесплатно и без подписок.
          </li>
          <li>
            <strong>Озвучивание.</strong> Слова, примеры, диалоги и тексты читает крымскотатарский голос: записи сделаны
            заранее, входят в офлайн-кэш и не требуют сети. Если запись недоступна, включается запасной синтезатор речи
            браузера (Web Speech API) по русской транскрипции. Там, где нет ни записей, ни синтезатора, задания на слух
            работают как задания на память.
          </li>
          <li>
            <strong>Технологии.</strong> React, TypeScript, Vite, обычный CSS и service worker. Шрифт Rubik
            распространяется по лицензии SIL Open Font License и поставляется вместе с приложением.
          </li>
        </ul>
      </section>

      <section className="card about-card about-legal">
        <h2 className="about-heading">Оригинальность и правовая информация</h2>
        <p>
          «Тильдаш» — самостоятельная учебная разработка. Название, талисман Лале, логотип, оформление, тексты уроков,
          словарные статьи, диалоги, рассказы, упражнения, игры и программный код созданы специально для этого
          приложения и не копируют содержания, графики или дизайна других образовательных продуктов.
        </p>
        <p>
          Приложение не связано с сервисами Laf et / Laf et QRM, QRM Station или иными коммерческими школами, не
          аффилировано с ними и не использует их названия, логотипы, изображения, тексты или иные материалы. Функции
          (уроки, карточки, игры, повторение слов) являются общепринятыми для учебных приложений и реализованы здесь
          самостоятельно, с нуля.
        </p>
        <p>
          Учебные материалы носят ознакомительный характер и не заменяют систематического обучения с преподавателем или
          носителем языка. Замеченные неточности можно исправить в исходном коде: весь контент лежит в папке{' '}
          <code>src/data</code>.
        </p>
        <div className="settings-links">
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/legal/terms')}>
            Пользовательское соглашение
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/legal/privacy')}>
            Политика конфиденциальности
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/legal/consent')}>
            Согласие на обработку персональных данных
          </button>
        </div>
        <div className="about-badges">
          <Pill tone="green">Без рекламы</Pill>
          <Pill tone="teal">Без аналитики</Pill>
          <Pill tone="coral">Без подписок</Pill>
          <Pill tone="lavender">Офлайн</Pill>
        </div>
      </section>

      <section className="about-signature">
        <LogoMark size={30} />
        <span>Тильдаш · версия 1.0.0 · лицензия MIT</span>
      </section>

      <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/profile')}>
        Назад в профиль
      </button>
    </div>
  );
}
