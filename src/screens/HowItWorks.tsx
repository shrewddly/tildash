import { ACHIEVEMENTS, DIALOGUES, GRAMMAR, MODULES, READINGS, WORDS } from '../data';
import { ScreenHeader } from '../components/ui';
import { Mascot } from '../components/Mascot';
import { pluralLessons } from '../lib/format';
import { totalLessonCount } from '../lib/lessons';
import { navigate } from '../lib/router';

export function HowItWorksScreen() {
  const lessons = totalLessonCount();
  return (
    <div className="screen">
      <ScreenHeader title="Как это работает" subtitle="Короткое руководство по «Тильдашу»" backTo="/profile" />

      <section className="card about-hero">
        <Mascot mood="happy" size={112} />
        <div>
          <h2 className="about-title">Добро пожаловать!</h2>
          <p className="about-lead">
            «Тильдаш» — бесплатное офлайн-приложение для знакомства с крымскотатарским языком. Здесь всё устроено
            просто: короткие уроки, понятные объяснения и много практики.
          </p>
        </div>
      </section>

      <section className="card about-card">
        <h2 className="about-heading">1. Учебный путь</h2>
        <ul className="about-list">
          <li>
            <strong>{MODULES.length} модулей</strong> идут от алфавита к бытовым и культурным темам: приветствия,
            семья, числа, еда, дом, природа, время, тело, одежда, транспорт, город, профессии, погода, учёба, эмоции,
            праздники, история, география, технологии, кафе, спорт, отдых, сад, финансы и страны.
          </li>
          <li>
            В каждом модуле <strong>от 6 до 10 уроков</strong> — всего {pluralLessons(lessons)}. Уроки открываются по
            очереди, а пройденные можно повторять в любой момент.
          </li>
          <li>
            Внутри урока встречаются теория, слова, карточки, выбор ответа, письменный перевод, аудирование,
            сопоставление пар, сборка предложений и <strong>мини-игры со словами модуля</strong>: «Карточки»,
            «Паралар», «Викторина», «Догърумы?», а со среднего этапа — «Аралаш» и «Хафиза».
          </li>
          <li>
            <strong>Сложность растёт по этапам.</strong> На первом этапе в сборке 5 плиток, на втором — 6 и
            добавляется сборка слова из букв, на третьем — 7 плиток, письменный перевод фразы и игра «Хафиза».
          </li>
          <li>
            <strong>Слово дня</strong> поможет выучить ещё одно слово мимоходом, а после урока приложение сразу
            предложит перейти к следующему уроку или вернуться в меню «Обучение».
          </li>
        </ul>
      </section>

      <section className="card about-card">
        <h2 className="about-heading">2. Практика и повторение</h2>
        <ul className="about-list">
          <li>
            <strong>Сборка предложений.</strong> В наборе 5, 6 или 7 плиток по этапу: нужные слова и лишние. Соберите
            предложение по русскому переводу.
          </li>
          <li>
            <strong>Интервальное повторение.</strong> Каждый ответ обновляет карточку слова. Когда слово пора освежить,
            на главной появляется кнопка «Повторить слова».
          </li>
          <li>
            <strong>XP, серия и достижения.</strong> За урок дают опыт, за занятия несколько дней подряд растёт серия,
            а за успехи открываются достижения. Цель на день настраивается в профиле.
          </li>
        </ul>
      </section>

      <section className="card about-card">
        <h2 className="about-heading">3. Настройки под себя</h2>
        <ul className="about-list">
          <li>
            <strong>Два алфавита.</strong> Латинский и кириллический — переключаются в профиле мгновенно.
          </li>
          <li>
            <strong>Фото профиля.</strong> Можно загрузить фотографию: она обрезается до квадрата и хранится только на
            этом устройстве.
          </li>
          <li>
            <strong>Тема и звук.</strong> Светлая или тёмная тема, озвучивание слов встроенным синтезатором речи и
            скорость речи.
          </li>
          <li>
            <strong>Напоминания.</strong> Включите уведомления в профиле и выберите удобное время: приложение напомнит
            о повторении, цели дня и серии.
          </li>
          <li>
            <strong>Аккаунт.</strong> Его можно не создавать. Если создать локальный аккаунт, у него будет отдельный
            прогресс на этом устройстве.
          </li>
        </ul>
      </section>

      <section className="card about-card">
        <h2 className="about-heading">4. Офлайн и данные</h2>
        <ul className="about-list">
          <li>
            Приложение работает без интернета после первого открытия, не содержит рекламы, трекеров и сторонних
            запросов.
          </li>
          <li>
            Прогресс, настройки и фотография хранятся в памяти браузера на вашем устройстве. Если очистить данные
            сайта, они удалятся.
          </li>
        </ul>
        <div className="settings-links">
          <button type="button" className="btn btn-ghost btn-block" onClick={() => navigate('/profile')}>
            К настройкам
          </button>
        </div>
      </section>

      <p className="screen-footnote">
        Тильдаш · {WORDS.length} слов · {GRAMMAR.length} тем грамматики · {DIALOGUES.length} диалогов · {READINGS.length}{' '}
        текстов · {ACHIEVEMENTS.length} достижений
      </p>
    </div>
  );
}
