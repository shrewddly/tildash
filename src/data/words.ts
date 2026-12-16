import type { ModuleId, Word } from './types';

const w = (
  id: string,
  moduleId: ModuleId,
  lat: string,
  cyr: string,
  ru: string,
  pron: string,
  emoji?: string,
  extra?: Pick<Word, 'example' | 'note'>,
): Word => ({ id, moduleId, lat, cyr, ru, pron, emoji, ...extra });

/**
 * Словарь курса A1. Каждое слово хранится сразу в двух алфавитах:
 * латиница (lat) и кириллица (cyr), плюс приблизительное произношение
 * русскими буквами (pron) — оно используется для озвучивания.
 */
export const WORDS: Word[] = [
  // ── Селям! Приветствия и вежливость ────────────────────────────────
  w('selam', 'selam', 'Selâm', 'Селям', 'Привет', 'селям', '👋', {
    note: 'Универсальное приветствие. Традиционно говорят «Selâm aleyküm!», отвечают «Aleyküm selâm!».',
    example: { lat: 'Selâm, dostlar!', cyr: 'Селям, достлар!', ru: 'Привет, друзья!' },
  }),
  w('meraba', 'selam', 'Meraba', 'Мераба', 'Привет (разговорное)', 'мераба', '😊'),
  w('sabanyz-hayir', 'selam', 'Sabañız hayır', 'Сабанъыз хайыр', 'Доброе утро', 'сабанъыз хайыр', '🌅', {
    note: 'Буквально: «пусть ваше утро будет добрым». Форма вежливая — подходит и одному человеку, и нескольким.',
  }),
  w('hos-keldiniz', 'selam', 'Hoş keldiñiz', 'Хош кельдинъиз', 'Добро пожаловать', 'хош кельдинъиз', '🎉', {
    note: 'Буквально: «хорошо, что вы пришли».',
  }),
  w('sag-oluniz', 'selam', 'Sağ oluñız', 'Сагъ олунъыз', 'Спасибо', 'сагъ олунъыз', '🙏', {
    note: 'Вежливая благодарность. Близкому другу говорят короче: «Sağ ol!»',
    example: { lat: 'Sağ oluñız!', cyr: 'Сагъ олунъыз!', ru: 'Спасибо!' },
  }),
  w('afu-etiniz', 'selam', 'Afu etiñiz', 'Афу этинъиз', 'Извините', 'афу этинъиз', '🙇', {
    example: { lat: 'Afu etiñiz!', cyr: 'Афу этинъиз!', ru: 'Извините!' },
  }),
  w('sagliginen-qaliniz', 'selam', 'Sağlıqnen qalıñız', 'Сагълыкънен къалынъыз', 'До свидания', 'сагълыкънен къалынъыз', '👋', {
    note: 'Буквально: «оставайтесь с здоровьем». Говорят тому, кто остаётся.',
  }),
  w('ebet', 'selam', 'Ebet', 'Эбет', 'Да', 'эбет', '✅'),
  w('yoq', 'selam', 'Yoq', 'Ёкъ', 'Нет', 'ёкъ', '❌'),
  w('yahshi', 'selam', 'Yahşı', 'Яхшы', 'Хорошо, ладно; хороший', 'яхшы', '👍'),

  // ── Танышув. Знакомство ─────────────────────────────────────────────
  w('men', 'tanisuv', 'Men', 'Мен', 'Я', 'мен', '🙋'),
  w('sen', 'tanisuv', 'Sen', 'Сен', 'Ты', 'сен', '👤'),
  w('siz', 'tanisuv', 'Siz', 'Сиз', 'Вы', 'сиз', '👥'),
  w('dost', 'tanisuv', 'Dost', 'Дост', 'Друг', 'дост', '🤝'),
  w('ad', 'tanisuv', 'Ad', 'Ад', 'Имя', 'ад', '🏷️'),
  w('menim-adim', 'tanisuv', 'Menim adım…', 'Меним адым…', 'Меня зовут…', 'меним адым', '📛', {
    note: 'Буквально: «моё имя…».',
    example: { lat: 'Menim adım Aynur.', cyr: 'Меним адым Айнур.', ru: 'Меня зовут Айнур.' },
  }),
  w('senin-adin-ne', 'tanisuv', 'Seniñ adıñ ne?', 'Сенинъ адынъ не?', 'Как тебя зовут?', 'сенинъ адынъ не', '❓', {
    note: 'Обращение на «ты».',
  }),
  w('sizin-adiniz-ne', 'tanisuv', 'Siziñ adıñız ne?', 'Сизинъ адынъыз не?', 'Как Вас зовут?', 'сизинъ адынъыз не', '❔', {
    note: 'Вежливое обращение на «вы».',
  }),
  w('talebe', 'tanisuv', 'Talebe', 'Талебе', 'Ученик, студент', 'талебе', '🎓', {
    example: { lat: 'Men talebem.', cyr: 'Мен талебем.', ru: 'Я студент.' },
  }),
  w('qayda', 'tanisuv', 'Qayda?', 'Къайда?', 'Где?', 'къайда', '📍', {
    example: { lat: 'Qayda yaşaysıñ?', cyr: 'Къайда яшайсынъ?', ru: 'Где ты живёшь?' },
  }),
  w('yashamaq', 'tanisuv', 'Yaşamaq', 'Яшамакъ', 'Жить', 'яшамакъ', '🏠', {
    note: 'Словарная форма глагола оканчивается на -maq/-mek.',
  }),
  w('yashayym', 'tanisuv', 'Men … yaşayım', 'Мен … яшайым', 'Я живу (где-то)', 'яшайым', '🏡', {
    example: { lat: 'Men Qırımda yaşayım.', cyr: 'Мен Къырымда яшайым.', ru: 'Я живу в Крыму.' },
  }),
  w('vatan', 'tanisuv', 'Vatan', 'Ватан', 'Родина', 'ватан', '❤️'),
  w('qirim', 'tanisuv', 'Qırım', 'Къырым', 'Крым', 'къырым', '🌄'),

  // ── Къоранта. Семья ─────────────────────────────────────────────────
  w('qoranta', 'qoranta', 'Qoranta', 'Къоранта', 'Семья', 'къоранта', '👨‍👩‍👧‍👦', {
    note: 'Также говорят «aile» (аиле).',
    example: { lat: 'Menim qorantam.', cyr: 'Меним къорантам.', ru: 'Моя семья.' },
  }),
  w('ana', 'qoranta', 'Ana', 'Ана', 'Мама, мать', 'ана', '👩', {
    example: { lat: 'Bu menim anam.', cyr: 'Бу меним анам.', ru: 'Это моя мама.' },
  }),
  w('baba', 'qoranta', 'Baba', 'Баба', 'Папа, отец', 'баба', '👨', {
    example: { lat: 'Bu menim babam.', cyr: 'Бу меним бабам.', ru: 'Это мой папа.' },
  }),
  w('qardash', 'qoranta', 'Qardaş', 'Къардаш', 'Младший брат или младшая сестра', 'къардаш', '🧒', {
    note: 'Старшего брата называют «ağa», старшую сестру — «abla».',
    example: { lat: 'Menim qardaşım bar.', cyr: 'Меним къардашым бар.', ru: 'У меня есть брат (сестра).' },
  }),
  w('aga', 'qoranta', 'Ağa', 'Агъа', 'Старший брат', 'агъа', '👦'),
  w('abla', 'qoranta', 'Abla', 'Абла', 'Старшая сестра', 'абла', '👧'),
  w('qiz', 'qoranta', 'Qız', 'Къыз', 'Девочка; дочь', 'къыз', '🎀'),
  w('ogul', 'qoranta', 'Oğul', 'Огъул', 'Сын', 'огъул', '👦'),
  w('bala', 'qoranta', 'Bala', 'Бала', 'Ребёнок', 'бала', '🧸'),
  w('qartbaba', 'qoranta', 'Qartbaba', 'Къартбаба', 'Дедушка', 'къартбаба', '👴'),
  w('qartana', 'qoranta', 'Qartana', 'Къартана', 'Бабушка', 'къартана', '👵'),
  w('torun', 'qoranta', 'Torun', 'Торун', 'Внук, внучка', 'торун', '🪁'),

  // ── Сайылар. Числа ──────────────────────────────────────────────────
  w('bir', 'sayilar', 'Bir', 'Бир', 'Один (1)', 'бир', undefined, {
    example: { lat: 'bir kitap', cyr: 'бир китап', ru: 'одна книга' },
  }),
  w('eki', 'sayilar', 'Eki', 'Эки', 'Два (2)', 'эки', undefined, {
    example: { lat: 'eki alma', cyr: 'эки алма', ru: 'два яблока' },
  }),
  w('uch', 'sayilar', 'Üç', 'Учь', 'Три (3)', 'учь', undefined, {
    example: { lat: 'üç qardaş', cyr: 'учь къардаш', ru: 'три брата' },
  }),
  w('dort', 'sayilar', 'Dört', 'Дёрт', 'Четыре (4)', 'дёрт', undefined, {
    example: { lat: 'dört oda', cyr: 'дёрт ода', ru: 'четыре комнаты' },
  }),
  w('besh', 'sayilar', 'Beş', 'Беш', 'Пять (5)', 'беш', undefined, {
    example: { lat: 'beş kitap', cyr: 'беш китап', ru: 'пять книг' },
  }),
  w('alty', 'sayilar', 'Altı', 'Алты', 'Шесть (6)', 'алты', undefined, {
    example: { lat: 'altı kün', cyr: 'алты кюн', ru: 'шесть дней' },
  }),
  w('yedi', 'sayilar', 'Yedi', 'Еди', 'Семь (7)', 'еди', undefined, {
    example: { lat: 'yedi kün', cyr: 'еди кюн', ru: 'семь дней' },
  }),
  w('sekiz', 'sayilar', 'Sekiz', 'Секиз', 'Восемь (8)', 'секиз', undefined, {
    example: { lat: 'sekiz saat', cyr: 'секиз саат', ru: 'восемь часов' },
  }),
  w('doqquz', 'sayilar', 'Doqquz', 'Докъуз', 'Девять (9)', 'докъуз', undefined, {
    example: { lat: 'doqquz adam', cyr: 'докъуз адам', ru: 'девять человек' },
  }),
  w('on', 'sayilar', 'On', 'Он', 'Десять (10)', 'он', undefined, {
    example: { lat: 'on adam', cyr: 'он адам', ru: 'десять человек' },
  }),
  w('yigirmi', 'sayilar', 'Yigirmi', 'Йигирми', 'Двадцать (20)', 'йигирми', undefined, {
    example: { lat: 'yigirmi kün', cyr: 'йигирми кюн', ru: 'двадцать дней' },
  }),
  w('otuz', 'sayilar', 'Otuz', 'Отуз', 'Тридцать (30)', 'отуз', undefined, {
    example: { lat: 'otuz kün', cyr: 'отуз кюн', ru: 'тридцать дней' },
  }),
  w('qirq', 'sayilar', 'Qırq', 'Къыркъ', 'Сорок (40)', 'къыркъ', undefined, {
    example: { lat: 'qırq adam', cyr: 'къыркъ адам', ru: 'сорок человек' },
  }),
  w('elli', 'sayilar', 'Elli', 'Элли', 'Пятьдесят (50)', 'элли', undefined, {
    example: { lat: 'elli adam', cyr: 'элли адам', ru: 'пятьдесят человек' },
  }),
  w('altmish', 'sayilar', 'Altmış', 'Алтмыш', 'Шестьдесят (60)', 'алтмыш', undefined, {
    example: { lat: 'altmış kün', cyr: 'алтмыш кюн', ru: 'шестьдесят дней' },
  }),
  w('yetmish', 'sayilar', 'Yetmiş', 'Етмиш', 'Семьдесят (70)', 'етмиш', undefined, {
    example: { lat: 'yetmiş kün', cyr: 'етмиш кюн', ru: 'семьдесят дней' },
  }),
  w('seksen', 'sayilar', 'Seksen', 'Сексен', 'Восемьдесят (80)', 'сексен', undefined, {
    example: { lat: 'seksen adam', cyr: 'сексен адам', ru: 'восемьдесят человек' },
  }),
  w('doqsan', 'sayilar', 'Doqsan', 'Докъсан', 'Девяносто (90)', 'докъсан', undefined, {
    example: { lat: 'doqsan kün', cyr: 'докъсан кюн', ru: 'девяносто дней' },
  }),
  w('yuz', 'sayilar', 'Yüz', 'Юз', 'Сто (100)', 'юз', undefined, {
    example: { lat: 'yüz yıl', cyr: 'юз йыл', ru: 'сто лет' },
  }),
  w('bin', 'sayilar', 'Biñ', 'Бинъ', 'Тысяча (1000)', 'бинъ', undefined, {
    example: { lat: 'biñ yıl', cyr: 'бинъ йыл', ru: 'тысяча лет' },
  }),

  // ── Ренклер. Цвета ──────────────────────────────────────────────────
  w('aq', 'renkler', 'Aq', 'Акъ', 'Белый', 'акъ', '⚪', {
    example: { lat: 'aq qar', cyr: 'акъ къар', ru: 'белый снег' },
  }),
  w('qara', 'renkler', 'Qara', 'Къара', 'Чёрный', 'къара', '⚫', {
    example: { lat: 'qara qave', cyr: 'къара къаве', ru: 'чёрный кофе' },
  }),
  w('qirmizi', 'renkler', 'Qırmızı', 'Къырмызы', 'Красный', 'къырмызы', '🔴', {
    note: 'Также говорят «qızıl» (къызыл).',
    example: { lat: 'qırmızı alma', cyr: 'къырмызы алма', ru: 'красное яблоко' },
  }),
  w('sari', 'renkler', 'Sarı', 'Сары', 'Жёлтый', 'сары', '🟡', {
    example: { lat: 'sarı küneş', cyr: 'сары кунеш', ru: 'жёлтое солнце' },
  }),
  w('yeshil', 'renkler', 'Yeşil', 'Ешиль', 'Зелёный', 'ешиль', '🟢', {
    example: { lat: 'yeşil bağça', cyr: 'ешиль багъча', ru: 'зелёный сад' },
  }),
  w('mavi', 'renkler', 'Mavi', 'Мавы', 'Голубой', 'мавы', '🔵', {
    example: { lat: 'mavi deñiz', cyr: 'мавы денъиз', ru: 'голубое море' },
  }),
  w('kok', 'renkler', 'Kök', 'Кок', 'Синий (цвет неба)', 'кок', '🌊', {
    note: 'Слово «kök» также означает «небо».',
  }),
  w('mor', 'renkler', 'Mor', 'Мор', 'Фиолетовый', 'мор', '🟣'),
  w('gulgyuli', 'renkler', 'Gülgüli', 'Гульгюли', 'Розовый', 'гульгюли', '🌸'),
  w('qonur', 'renkler', 'Qoñur', 'Къонъур', 'Коричневый', 'къонъур', '🟤'),
  w('boz', 'renkler', 'Boz', 'Боз', 'Серый', 'боз', '🩶'),
  w('portaqal', 'renkler', 'Portaqal', 'Портакъал', 'Оранжевый', 'портакъал', '🟠', {
    note: 'Также «portaqal tüsü» — оранжевый цвет. Слово «portaqal» значит и «апельсин».',
  }),

  // ── Аш. Еда и напитки ───────────────────────────────────────────────
  w('ash', 'ash', 'Aş', 'Аш', 'Еда, кушанье', 'аш', '🍽️', {
    example: { lat: 'Aş pek güzel!', cyr: 'Аш пек гузель!', ru: 'Еда очень вкусная!' },
  }),
  w('et', 'ash', 'Et', 'Эт', 'Мясо', 'эт', '🥩', {
    example: { lat: 'et ve palaw', cyr: 'эт ве палав', ru: 'мясо и плов' },
  }),
  w('sut', 'ash', 'Süt', 'Сют', 'Молоко', 'сют', '🥛', {
    example: { lat: 'süt ve qave', cyr: 'сют ве къаве', ru: 'молоко и кофе' },
  }),
  w('chay', 'ash', 'Çay', 'Чай', 'Чай', 'чай', '🍵', {
    example: { lat: 'Men çay içem.', cyr: 'Мен чай ичем.', ru: 'Я пью чай.' },
  }),
  w('qave', 'ash', 'Qave', 'Къаве', 'Кофе', 'къаве', '☕', {
    note: 'Кофе — один из традиционных напитков крымских татар.',
    example: { lat: 'Men qave içem.', cyr: 'Мен къаве ичем.', ru: 'Я пью кофе.' },
  }),
  w('suv', 'ash', 'Suv', 'Сув', 'Вода', 'сув', '💧', {
    example: { lat: 'suv ve çay', cyr: 'сув ве чай', ru: 'вода и чай' },
  }),
  w('otmek', 'ash', 'Ötmek', 'Ётмек', 'Хлеб', 'ётмек', '🍞', {
    example: { lat: 'ötmek ve peynir', cyr: 'ётмек ве пейнир', ru: 'хлеб и сыр' },
  }),
  w('yymyrta', 'ash', 'Yımırta', 'Йымырта', 'Яйцо', 'йымырта', '🥚', {
    example: { lat: 'yımırta ve peynir', cyr: 'йымырта ве пейнир', ru: 'яйцо и сыр' },
  }),
  w('alma', 'ash', 'Alma', 'Алма', 'Яблоко', 'алма', '🍎', {
    example: { lat: 'qırmızı alma', cyr: 'къырмызы алма', ru: 'красное яблоко' },
  }),
  w('uzum', 'ash', 'Üzüm', 'Юзюм', 'Виноград', 'юзюм', '🍇', {
    example: { lat: 'Qırım üzümi', cyr: 'Къырым юзюми', ru: 'крымский виноград' },
  }),
  w('nar', 'ash', 'Nar', 'Нар', 'Гранат', 'нар', '🍎', {
    example: { lat: 'Nar — qırmızı meyva.', cyr: 'Нар — къырмызы мейва.', ru: 'Гранат — красный фрукт.' },
  }),
  w('sheker', 'ash', 'Şeker', 'Шекер', 'Сахар', 'шекер', '🍬', {
    example: { lat: 'çay ve şeker', cyr: 'чай ве шекер', ru: 'чай и сахар' },
  }),
  w('tuz', 'ash', 'Tuz', 'Туз', 'Соль', 'туз', '🧂', {
    example: { lat: 'tuz ve ötmek', cyr: 'туз ве ётмек', ru: 'соль и хлеб' },
  }),
  w('peynir', 'ash', 'Peynir', 'Пейнир', 'Сыр', 'пейнир', '🧀', {
    example: { lat: 'sarı peynir', cyr: 'сары пейнир', ru: 'жёлтый сыр' },
  }),
  w('qatyq', 'ash', 'Qatıq', 'Къатыкъ', 'Катык (кисломолочный продукт)', 'къатыкъ', '🥣', {
    note: 'Густой кисломолочный продукт, похожий на йогурт; традиционная часть крымскотатарского стола.',
    example: { lat: 'qatıq ve ötmek', cyr: 'къатыкъ ве ётмек', ru: 'катык и хлеб' },
  }),
  w('palaw', 'ash', 'Palaw', 'Палав', 'Плов', 'палав', '🍚', {
    example: { lat: 'et ve palaw', cyr: 'эт ве палав', ru: 'мясо и плов' },
  }),
  w('borek', 'ash', 'Börek', 'Бёрек', 'Бёрек (пирожок)', 'бёрек', '🥟', {
    note: 'Пирожок из тонкого теста — одно из самых известных блюд крымскотатарской кухни.',
    example: { lat: 'sıcaq börek', cyr: 'сыджакъ бёрек', ru: 'горячий бёрек' },
  }),
  w('chorba', 'ash', 'Çorba', 'Чорба', 'Суп', 'чорба', '🍲', {
    example: { lat: 'sıcaq çorba', cyr: 'сыджакъ чорба', ru: 'горячий суп' },
  }),
  w('qarpyz', 'ash', 'Qarpız', 'Къарпыз', 'Арбуз', 'къарпыз', '🍉', {
    example: { lat: 'qarpız ve qavun', cyr: 'къарпыз ве къавын', ru: 'арбуз и дыня' },
  }),
  w('qavun', 'ash', 'Qavun', 'Къавын', 'Дыня', 'къавын', '🍈', {
    example: { lat: 'Qırım qavunı', cyr: 'Къырым къавыны', ru: 'крымская дыня' },
  }),

  // ── Эв. Дом ─────────────────────────────────────────────────────────
  w('ev', 'ev', 'Ev', 'Эв', 'Дом', 'эв', '🏠', {
    example: { lat: 'Menim evim.', cyr: 'Меним эвим.', ru: 'Мой дом.' },
  }),
  w('oda', 'ev', 'Oda', 'Ода', 'Комната', 'ода', '🛋️', {
    example: { lat: 'üç oda', cyr: 'учь ода', ru: 'три комнаты' },
  }),
  w('qapy', 'ev', 'Qapı', 'Къапы', 'Дверь', 'къапы', '🚪', {
    example: { lat: 'qapı ve pencere', cyr: 'къапы ве пенджере', ru: 'дверь и окно' },
  }),
  w('pencere', 'ev', 'Pencere', 'Пенджере', 'Окно', 'пенджере', '🪟', {
    example: { lat: 'böyük pencere', cyr: 'буюк пенджере', ru: 'большое окно' },
  }),
  w('masa', 'ev', 'Masa', 'Маса', 'Стол', 'маса', '🍽️', {
    example: { lat: 'masa ve stul', cyr: 'маса ве стул', ru: 'стол и стул' },
  }),
  w('stul', 'ev', 'Stul', 'Стул', 'Стул', 'стул', '🪑', {
    example: { lat: 'stul ve masa', cyr: 'стул ве маса', ru: 'стул и стол' },
  }),
  w('kitap', 'ev', 'Kitap', 'Китап', 'Книга', 'китап', '📚', {
    example: { lat: 'Men kitap oqıyım.', cyr: 'Мен китап окъуйым.', ru: 'Я читаю книгу.' },
  }),
  w('yataq', 'ev', 'Yataq', 'Ятакъ', 'Кровать; спальня', 'ятакъ', '🛏️', {
    example: { lat: 'yataq odası', cyr: 'ятакъ одасы', ru: 'спальня' },
  }),
  w('ashane', 'ev', 'Aşhane', 'Ашхане', 'Кухня', 'ашхане', '🍳', {
    note: 'Буквально: «дом еды».',
    example: { lat: 'Aşhane temiz.', cyr: 'Ашхане темиз.', ru: 'Кухня чистая.' },
  }),
  w('bagcha', 'ev', 'Bağça', 'Багъча', 'Сад', 'багъча', '🌳', {
    example: { lat: 'bağçada', cyr: 'багъчада', ru: 'в саду' },
  }),
  w('divar', 'ev', 'Divar', 'Дивар', 'Стена', 'дивар', '🧱', {
    example: { lat: 'aq divar', cyr: 'акъ дивар', ru: 'белая стена' },
  }),
  w('anahtar', 'ev', 'Anahtar', 'Анахтар', 'Ключ', 'анахтар', '🔑', {
    example: { lat: 'anahtar ve qapı', cyr: 'анахтар ве къапы', ru: 'ключ и дверь' },
  }),
  w('saat', 'ev', 'Saat', 'Саат', 'Час; часы', 'саат', '⏰', {
    example: { lat: 'saat beş', cyr: 'саат беш', ru: 'пять часов' },
  }),

  // ── Табиат. Природа и животные ──────────────────────────────────────
  w('deniz', 'tabiat', 'Deñiz', 'Денъиз', 'Море', 'денъиз', '🌊', {
    example: { lat: 'mavi deñiz', cyr: 'мавы денъиз', ru: 'голубое море' },
  }),
  w('dagh', 'tabiat', 'Dağ', 'Дагъ', 'Гора', 'дагъ', '⛰️', {
    example: { lat: 'yüksek dağ', cyr: 'юксек дагъ', ru: 'высокая гора' },
  }),
  w('orman', 'tabiat', 'Orman', 'Орман', 'Лес', 'орман', '🌲', {
    example: { lat: 'ormanda', cyr: 'орманда', ru: 'в лесу' },
  }),
  w('yrmak', 'tabiat', 'Irmaq', 'Ырмакъ', 'Река', 'ырмакъ', '🏞️', {
    example: { lat: 'uzun ırmaq', cyr: 'узун ырмакъ', ru: 'длинная река' },
  }),
  w('gol', 'tabiat', 'Göl', 'Гёль', 'Озеро', 'гёль', '💦', {
    example: { lat: 'göl yanında', cyr: 'гёль янында', ru: 'у озера' },
  }),
  w('yaghmur', 'tabiat', 'Yağmur', 'Ягъмур', 'Дождь', 'ягъмур', '🌧️', {
    example: { lat: 'Yağmur yağa.', cyr: 'Ягъмур ягъа.', ru: 'Идёт дождь.' },
  }),
  w('qar', 'tabiat', 'Qar', 'Къар', 'Снег', 'къар', '❄️', {
    example: { lat: 'aq qar', cyr: 'акъ къар', ru: 'белый снег' },
  }),
  w('kunesh', 'tabiat', 'Küneş', 'Кунеш', 'Солнце', 'кунеш', '☀️', {
    example: { lat: 'sarı küneş', cyr: 'сары кунеш', ru: 'солнце' },
  }),
  w('ay', 'tabiat', 'Ay', 'Ай', 'Луна; месяц', 'ай', '🌙', {
    example: { lat: 'Küneş ve ay', cyr: 'Кунеш ве ай', ru: 'Солнце и луна' },
  }),
  w('jyldyz', 'tabiat', 'Yıldız', 'Йылдыз', 'Звезда', 'йылдыз', '⭐', {
    example: { lat: 'kökte yıldız', cyr: 'кокте йылдыз', ru: 'звезда в небе' },
  }),
  w('at', 'tabiat', 'At', 'Ат', 'Лошадь', 'ат', '🐎', {
    example: { lat: 'qara at', cyr: 'къара ат', ru: 'чёрная лошадь' },
  }),
  w('balyq', 'tabiat', 'Balıq', 'Балыкъ', 'Рыба', 'балыкъ', '🐟', {
    example: { lat: 'deñizde balıq', cyr: 'денъизде балыкъ', ru: 'рыба в море' },
  }),
  w('qush', 'tabiat', 'Quş', 'Къуш', 'Птица', 'къуш', '🐦', {
    example: { lat: 'Quşlar kökte uça.', cyr: 'Къушлар кокте уча.', ru: 'Птицы летают в небе.' },
  }),
  w('kopek', 'tabiat', 'Köpek', 'Кёпек', 'Собака', 'кёпек', '🐕', {
    example: { lat: 'köpek ve mışıq', cyr: 'кёпек ве мышыкъ', ru: 'собака и кошка' },
  }),
  w('myshyq', 'tabiat', 'Mışıq', 'Мышыкъ', 'Кошка', 'мышыкъ', '🐈', {
    example: { lat: 'Mışıq süt içe.', cyr: 'Мышыкъ сют иче.', ru: 'Кошка пьёт молоко.' },
  }),
  w('qoy', 'tabiat', 'Qoy', 'Къой', 'Овца', 'къой', '🐑', {
    example: { lat: 'aq qoy', cyr: 'акъ къой', ru: 'белая овца' },
  }),
  w('sighyr', 'tabiat', 'Sığır', 'Сыгъыр', 'Корова', 'сыгъыр', '🐄', {
    example: { lat: 'sığır ve qoy', cyr: 'сыгъыр ве къой', ru: 'корова и овца' },
  }),
  w('ayuv', 'tabiat', 'Ayuv', 'Аюв', 'Медведь', 'аюв', '🐻', {
    example: { lat: 'böyük ayuv', cyr: 'буюк аюв', ru: 'большой медведь' },
  }),
  w('tilki', 'tabiat', 'Tilki', 'Тильки', 'Лиса', 'тильки', '🦊', {
    example: { lat: 'Tilki ormanda yaşay.', cyr: 'Тильки орманда яшай.', ru: 'Лиса живёт в лесу.' },
  }),
  w('chechek', 'tabiat', 'Çeçek', 'Чечек', 'Цветок', 'чечек', '🌷', {
    example: { lat: 'güzel çeçek', cyr: 'гузель чечек', ru: 'красивый цветок' },
  }),
  w('aghach', 'tabiat', 'Ağaç', 'Агъач', 'Дерево', 'агъач', '🌳', {
    example: { lat: 'Ağaçta alma bar.', cyr: 'Агъачта алма бар.', ru: 'На дереве есть яблоко.' },
  }),

  // ── Вакъыт. Время и дни недели ─────────────────────────────────────
  w('bugun', 'vaqit', 'Bugün', 'Бугюн', 'Сегодня', 'бугюн', '📅', {
    example: { lat: 'Bugün bazar.', cyr: 'Бугюн базар.', ru: 'Сегодня воскресенье.' },
  }),
  w('yarin', 'vaqit', 'Yarın', 'Ярын', 'Завтра', 'ярын', '⏭️', {
    example: { lat: 'Yarın bazarertesi.', cyr: 'Ярын базарэртеси.', ru: 'Завтра понедельник.' },
  }),
  w('tunevin', 'vaqit', 'Tünevin', 'Тюневин', 'Вчера', 'тюневин', '⏮️', {
    example: { lat: 'Tünevin cuma edi.', cyr: 'Тюневин джума эди.', ru: 'Вчера была пятница.' },
  }),
  w('kun', 'vaqit', 'Kün', 'Кюн', 'День', 'кюн', '🌞', {
    example: { lat: 'yedi kün', cyr: 'еди кюн', ru: 'семь дней' },
  }),
  w('afta', 'vaqit', 'Afta', 'Афта', 'Неделя', 'афта', '🗓️', {
    example: { lat: 'bir afta', cyr: 'бир афта', ru: 'одна неделя' },
  }),
  w('yyl', 'vaqit', 'Yıl', 'Йыл', 'Год', 'йыл', '📆', {
    example: { lat: 'yüz yıl', cyr: 'юз йыл', ru: 'сто лет' },
  }),
  w('saba', 'vaqit', 'Saba', 'Саба', 'Утро', 'саба', '🌅', {
    example: { lat: 'Sabañız hayır!', cyr: 'Сабанъыз хайыр!', ru: 'Доброе утро!' },
  }),
  w('aqsham', 'vaqit', 'Aqşam', 'Акъшам', 'Вечер', 'акъшам', '🌆', {
    example: { lat: 'aqşam ve gece', cyr: 'акъшам ве гедже', ru: 'вечер и ночь' },
  }),
  w('gece', 'vaqit', 'Gece', 'Гедже', 'Ночь', 'гедже', '🌙', {
    example: { lat: 'kün ve gece', cyr: 'кюн ве гедже', ru: 'день и ночь' },
  }),
  w('bazarertesi', 'vaqit', 'Bazarertesi', 'Базарэртеси', 'Понедельник', 'базарэртеси', '1️⃣', {
    note: 'Буквально: «после воскресенья».',
    example: { lat: 'Yarın bazarertesi.', cyr: 'Ярын базарэртеси.', ru: 'Завтра понедельник.' },
  }),
  w('sali', 'vaqit', 'Salı', 'Салы', 'Вторник', 'салы', '2️⃣', {
    example: { lat: 'Bugün salı.', cyr: 'Бугюн салы.', ru: 'Сегодня вторник.' },
  }),
  w('charshenbe', 'vaqit', 'Çarşenbe', 'Чаршенбе', 'Среда', 'чаршенбе', '3️⃣', {
    example: { lat: 'Yarın çarşenbe.', cyr: 'Ярын чаршенбе.', ru: 'Завтра среда.' },
  }),
  w('cumaqshami', 'vaqit', 'Cumaqşamı', 'Джумаакъшамы', 'Четверг', 'джумаакъшамы', '4️⃣', {
    note: 'В разговорной речи также «першембе».',
    example: { lat: 'Bugün cumaqşamı.', cyr: 'Бугюн джумаакъшамы.', ru: 'Сегодня четверг.' },
  }),
  w('cuma', 'vaqit', 'Cuma', 'Джума', 'Пятница', 'джума', '5️⃣', {
    example: { lat: 'Tünevin cuma edi.', cyr: 'Тюневин джума эди.', ru: 'Вчера была пятница.' },
  }),
  w('cumartesi', 'vaqit', 'Cumartesi', 'Джумаэртеси', 'Суббота', 'джумаэртеси', '6️⃣', {
    note: 'Буквально: «после пятницы».',
    example: { lat: 'Yarın cumartesi.', cyr: 'Ярын джумаэртеси.', ru: 'Завтра суббота.' },
  }),
  w('bazar', 'vaqit', 'Bazar', 'Базар', 'Воскресенье', 'базар', '7️⃣', {
    note: 'Воскресенье — день отдыха: «Bazar — raatlıq künü».',
    example: { lat: 'Bugün bazar.', cyr: 'Бугюн базар.', ru: 'Сегодня воскресенье.' },
  }),
];

export const WORD_MAP: Record<string, Word> = Object.fromEntries(WORDS.map((word) => [word.id, word]));

export function getWord(id: string): Word {
  const word = WORD_MAP[id];
  if (!word) throw new Error(`Неизвестное слово: ${id}`);
  return word;
}

export function wordsOfModule(moduleId: ModuleId): Word[] {
  return WORDS.filter((word) => word.moduleId === moduleId);
}

/** Все слова в выбранной графике. */
export function wordText(word: Word, script: 'lat' | 'cyr'): string {
  return script === 'lat' ? word.lat : word.cyr;
}

/** Латинский id слова → строка на нужной графике. */
export function textOf(wordId: string, script: 'lat' | 'cyr'): string {
  return wordText(getWord(wordId), script);
}
