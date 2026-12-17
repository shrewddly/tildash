import type { Bilingual, Reading } from './types';

const ru = (text: string): Bilingual => ({ lat: text, cyr: text });

export const EXTRA_READINGS: Reading[] = [
  {
    id: 'rd-oquv',
    title: 'Menim oquvım',
    titleRu: 'Моя учёба',
    emoji: '📚',
    moduleId: 'oquv',
    paragraphs: [
      {
        lat: 'Men mektepte oqıym. Her kün saba erte turıp, mektepke ketem.',
        cyr: 'Мен мектепте окъуйым. Эр кюн саба эрте турып, мектепке кетем.',
        ru: 'Я учусь в школе. Каждый день я рано встаю и иду в школу.',
      },
      {
        lat: 'Derslerde biz oqıymız, yazamız ve suallerge cevap beremiz. Menim en süyümlü dersim — til dersi.',
        cyr: 'Дерслерде биз окъуймыз, язамыз ве суаллерге джевап беремиз. Меним энъ сюйюмли деерсим — тиль деерси.',
        ru: 'На уроках мы читаем, пишем и отвечаем на вопросы. Мой самый любимый урок — язык.',
      },
      {
        lat: 'Evde defterime vazifeni yazam ve lüğatnen yeni sözler ögrenem. İmtianğa azırlanmaq pek mühim.',
        cyr: 'Эвде дефтериме вазифени язам ве лугъатнен ени сёзлер огренем. Имтиангъа азырланмакъ пек мухим.',
        ru: 'Дома я записываю задание в тетрадь и по словарю учу новые слова. Готовиться к экзамену очень важно.',
      },
    ],
    glossary: [
      { lat: 'mektep', cyr: 'мектеп', ru: 'школа' },
      { lat: 'vazife', cyr: 'вазифе', ru: 'задание' },
      { lat: 'süyümlü', cyr: 'сюйюмли', ru: 'любимый' },
      { lat: 'mühim', cyr: 'мухим', ru: 'важный' },
    ],
    questions: [
      {
        id: 'rd-oquv-q1',
        question: 'Где учится рассказчик?',
        options: [ru('В школе — mektepte'), ru('На работе'), ru('В отеле')],
        answer: 0,
        explain: 'Men mektepte oqıym. — Я учусь в школе.',
      },
      {
        id: 'rd-oquv-q2',
        question: 'Какой урок рассказчик любит больше всего?',
        options: [ru('Урок языка — til dersi'), ru('Урок математики'), ru('Урок истории')],
        answer: 0,
        explain: 'Menim en süyümlü dersim — til dersi.',
      },
      {
        id: 'rd-oquv-q3',
        question: 'Что рассказчик делает дома?',
        options: [ru('Пишет задание и учит слова'), ru('Играет в футбол'), ru('Смотрит выставку')],
        answer: 0,
        explain: 'Evde defterime vazifeni yazam ve lüğatnen yeni sözler ögrenem.',
      },
    ],
  },
  {
    id: 'rd-kultura',
    title: 'Köyde bayram',
    titleRu: 'Праздник в селе',
    emoji: '🎉',
    moduleId: 'kultura',
    paragraphs: [
      {
        lat: 'Yaz künü bizim köyde büyük bayram oldı. Er kes meydanğa cıyıldı.',
        cyr: 'Яз кюню бизим кёйде буюк байрам олды. Эр кес мейдангъа джыйылды.',
        ru: 'Летним днём в нашем селе был большой праздник. Все собрались на площади.',
      },
      {
        lat: 'Sazlar çalındı, yırlar aytıldı, milliy oyunlar oynandı. Balalar ve qartlar bile şad oldılar.',
        cyr: 'Сазлар чалынды, йырлар айтылды, миллий оюнлар ойналды. Балалар ве къартлар биле шад олдылар.',
        ru: 'Играли на инструментах, пели песни, танцевали национальные танцы. И дети, и старики были рады.',
      },
      {
        lat: 'Aqşam teatrda sergi de bar edi. Biz resimlerge baqtıq ve sanatnıñ güzelligini kördyk.',
        cyr: 'Акъшам театрда серги де бар эди. Биз ресимлерге бакътыкъ ве санатнынъ гузеллигини корьдик.',
        ru: 'Вечером в театре была также выставка. Мы посмотрели картины и увидели красоту искусства.',
      },
    ],
    glossary: [
      { lat: 'bayram', cyr: 'байрам', ru: 'праздник' },
      { lat: 'meydan', cyr: 'мейдан', ru: 'площадь' },
      { lat: 'saz', cyr: 'саз', ru: 'музыкальный инструмент' },
      { lat: 'güzellik', cyr: 'гузеллик', ru: 'красота' },
    ],
    questions: [
      {
        id: 'rd-kultura-q1',
        question: 'Где прошёл праздник?',
        options: [ru('В селе на площади'), ru('В городе в отеле'), ru('На стадионе')],
        answer: 0,
        explain: 'Bizim köyde büyük bayram oldı. Er kes meydanğa cıyıldı.',
      },
      {
        id: 'rd-kultura-q2',
        question: 'Что было вечером в театре?',
        options: [ru('Выставка — sergi'), ru('Экзамен'), ru('Футбольный матч')],
        answer: 0,
        explain: 'Aqşam teatrda sergi de bar edi.',
      },
      {
        id: 'rd-kultura-q3',
        question: 'Кто радовался празднику?',
        options: [ru('И дети, и старики'), ru('Только дети'), ru('Только гости')],
        answer: 0,
        explain: 'Balalar ve qartlar bile şad oldılar.',
      },
    ],
  },
  {
    id: 'rd-cografiya',
    title: 'Qırım — bizim yarımadamız',
    titleRu: 'Крым — наш полуостров',
    emoji: '🗺️',
    moduleId: 'cografiya',
    paragraphs: [
      {
        lat: 'Qırım — Qara deñizde büyük yarımada. Onıñ üstünde dağlar, töpeler ve güzel dereler bar.',
        cyr: 'Къырым — Къара денъизде буюк ярымада. Онынъ устюнде дагълар, тёпелер ве гузель дерелер бар.',
        ru: 'Крым — большой полуостров в Чёрном море. На нём есть горы, холмы и красивые ручьи.',
      },
      {
        lat: 'Şimalde tüz yerler, cenüpte deñiz ve plâjlar. Haritada bu bölge pek meşhur körüne.',
        cyr: 'Шимальде туз ерлер, дженюпте денъиз ве пляжлар. Харитада бу больге пек мешхур корюне.',
        ru: 'На севере равнины, на юге море и пляжи. На карте этот регион выглядит очень известным.',
      },
      {
        lat: 'Turistler şelalelerni, mağaralarnı ve qadimiy abidelerini ziyaret ete. Biz de öz yarımadamıznı sevemiz.',
        cyr: 'Туристлер шелялелерни, магъараларны ве къадимий абиделерини зиярет эте. Биз де озюмиз ярымадамызны севемиз.',
        ru: 'Туристы посещают водопады, пещеры и древние памятники. Мы тоже любим наш полуостров.',
      },
    ],
    glossary: [
      { lat: 'yarımada', cyr: 'ярымада', ru: 'полуостров' },
      { lat: 'tüz', cyr: 'туз', ru: 'ровный, равнина' },
      { lat: 'bölge', cyr: 'больге', ru: 'регион' },
      { lat: 'ziyaret etmek', cyr: 'зиярет этмек', ru: 'посещать' },
    ],
    questions: [
      {
        id: 'rd-cografiya-q1',
        question: 'Где находится Крым?',
        options: [ru('В Чёрном море'), ru('В озере'), ru('На севере океана')],
        answer: 0,
        explain: 'Qırım — Qara deñizde büyük yarımada.',
      },
      {
        id: 'rd-cografiya-q2',
        question: 'Что находится на юге полуострова?',
        options: [ru('Море и пляжи'), ru('Только горы'), ru('Пустыня')],
        answer: 0,
        explain: 'Cenüpte deñiz ve plâjlar.',
      },
      {
        id: 'rd-cografiya-q3',
        question: 'Что посещают туристы?',
        options: [ru('Водопады, пещеры и памятники'), ru('Заводы и банки'), ru('Школы и экзамены')],
        answer: 0,
        explain: 'Turistler şelalelerni, mağaralarnı ve qadimiy abidelerini ziyaret ete.',
      },
    ],
  },
  {
    id: 'rd-dunya',
    title: 'Dünya ve dostluq',
    titleRu: 'Мир и дружба',
    emoji: '🌍',
    moduleId: 'dunya',
    paragraphs: [
      {
        lat: 'Dünyada çoq memleket ve halq bar. Er bir memleketniñ öz tili, bayrağı ve qanunı bar.',
        cyr: 'Дюньяда чокъ мемлекет ве халкъ бар. Эр бир мемлекетнинъ оз тили, байрагъы ве къануны бар.',
        ru: 'В мире много стран и народов. У каждой страны свой язык, флаг и закон.',
      },
      {
        lat: 'Yabancı memleketke barmaq içün viza kerek. Elçiler ve tercimeler halqlar arasında kömek ete.',
        cyr: 'Ябанджы мемлекетке бармакъ ичюн виза керек. Эльчилер ве терджимелер халкълар арасында кёмек эте.',
        ru: 'Чтобы поехать в чужую страну, нужна виза. Послы и переводчики помогают между народами.',
      },
      {
        lat: 'Dostluq ve tınçlıq — er keske kerek. Biz başqa tillerni ögrenemiz ve dostlar tapamız.',
        cyr: 'Достлукъ ве тынчлыкъ — эр кеске керек. Биз башкъа тиллерни огренемиз ве достлар тапамыз.',
        ru: 'Дружба и мир нужны всем. Мы учим другие языки и находим друзей.',
      },
    ],
    glossary: [
      { lat: 'memleket', cyr: 'мемлекет', ru: 'страна' },
      { lat: 'halq', cyr: 'халкъ', ru: 'народ' },
      { lat: 'bayraq', cyr: 'байракъ', ru: 'флаг' },
      { lat: 'tercime', cyr: 'терджиме', ru: 'перевод' },
    ],
    questions: [
      {
        id: 'rd-dunya-q1',
        question: 'Что есть у каждой страны?',
        options: [ru('Свой язык, флаг и закон'), ru('Только флаг'), ru('Только президент')],
        answer: 0,
        explain: 'Er bir memleketniñ öz tili, bayrağı ve qanunı bar.',
      },
      {
        id: 'rd-dunya-q2',
        question: 'Что нужно, чтобы поехать в чужую страну?',
        options: [ru('Виза — viza'), ru('Словарь — lüğat'), ru('Мяч — top')],
        answer: 0,
        explain: 'Yabancı memleketke barmaq içün viza kerek.',
      },
      {
        id: 'rd-dunya-q3',
        question: 'Что нужно всем людям?',
        options: [ru('Дружба и мир'), ru('Война'), ru('Границы')],
        answer: 0,
        explain: 'Dostluq ve tınçlıq — er keske kerek.',
      },
    ],
  },
];
