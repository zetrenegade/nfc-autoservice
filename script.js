/* KRON AUTO — Мультинишевое одноэкранное NFC/QR мини-приложение со шторками,
   умным фильтром в Telegram Bot API, быстрой записью и встроенным генератором QR-кода. */

(function () {
  'use strict';

  var STORAGE_TG = 'kron_nfc_tg_cfg_v1';
  var STORAGE_BRAND = 'kron_nfc_brand_v4';
  var STORAGE_STATS = 'kron_nfc_stats_v1';

  var NICHES = {
    auto: {
      defaultAccent: '#E2C185',
      useCarPhoto: true,
      tileTitle: 'Быстрая запись',
      tileSub: 'Ответим за\u00A05\u00A0минут',
      bookingTitle: 'Быстрая запись',
      bookingPlaceholder: 'Марка авто или VIN (необязательно)',
      bookingNote: 'Приёмщик отвечает ежедневно с\u00A009:00 до\u00A021:00',
      negContactPlaceholder: 'Телефон или госномер (необязательно)',
      negChips: [
        'Задержали выдачу',
        'Качество работ',
        'Цена не\u00A0совпала',
        'Общение приёмщика',
        'Чистота в\u00A0салоне',
        'Долгое ожидание'
      ],
      bookingItems: [
        { topic: 'Плановое ТО (масло и фильтры)', title: 'Плановое ТО', sub: 'Замена масла, фильтров и\u00A0проверка жидкостей' },
        { topic: 'Диагностика (стук, ошибка или проверка ходовой)', title: 'Диагностика и\u00A0ходовая', sub: 'Проверка ошибок, подвески или постороннего шума' },
        { topic: 'Шиномонтаж или сход-развал', title: 'Шиномонтаж / сход-развал', sub: 'Сезонная переобувка, балансировка, углы колёс' },
        { topic: 'Расчёт стоимости ремонта и запчастей', title: 'Расчёт ремонта по\u00A0VIN', sub: 'Подберём запчасти и\u00A0назовём точную цену в\u00A0чате' }
      ]
    },
    flowers: {
      defaultAccent: '#E3A5A8',
      useCarPhoto: false,
      tileTitle: 'Заказать букет',
      tileSub: 'Фото перед доставкой',
      bookingTitle: 'Заказ букета',
      bookingPlaceholder: 'Повод, бюджет или время доставки (необязательно)',
      bookingNote: 'Флорист отвечает в\u00A0рабочие часы, обычно за\u00A05\u00A0минут',
      negContactPlaceholder: 'Телефон или номер заказа (необязательно)',
      negChips: [
        'Свежесть цветов',
        'Сборка букета',
        'Задержка доставки',
        'Общение флориста',
        'Не\u00A0совпало с\u00A0фото',
        'Цена выше ожидания'
      ],
      bookingItems: [
        { topic: 'Собрать букет под мой бюджет', title: 'Букет под бюджет', sub: 'Подберём свежие цветы и\u00A0пришлём фото перед отправкой' },
        { topic: 'Доставка букета сегодня', title: 'Доставка сегодня', sub: 'Укажите адрес и\u00A0время — привезём бережно' },
        { topic: 'Композиция в коробке или корзине', title: 'Композиция в\u00A0коробке', sub: 'Для подарка, дня рождения или мероприятия' },
        { topic: 'Что свежее сегодня в наличии', title: 'Свежая поставка дня', sub: 'Флорист покажет, какие цветы есть прямо сейчас' }
      ]
    },
    barber: {
      defaultAccent: '#E89B5B',
      useCarPhoto: false,
      tileTitle: 'Быстрая запись',
      tileSub: 'Подберём окно сегодня',
      bookingTitle: 'Запись к\u00A0мастеру',
      bookingPlaceholder: 'Имя мастера или удобный день (необязательно)',
      bookingNote: 'Администратор подтвердит время в\u00A0течение 10\u00A0минут',
      negContactPlaceholder: 'Телефон для связи (необязательно)',
      negChips: [
        'Результат работы',
        'Ожидание мастера',
        'Общение на\u00A0ресепшене',
        'Цена не\u00A0совпала',
        'Чистота и\u00A0комфорт',
        'Перенесли запись'
      ],
      bookingItems: [
        { topic: 'Стрижка и укладка', title: 'Стрижка', sub: 'Подберём удобное окно к\u00A0мастеру' },
        { topic: 'Оформление бороды / уход', title: 'Борода и\u00A0уход', sub: 'Моделирование, тонирование или комплексный уход' },
        { topic: 'Окрашивание или маникюр', title: 'Окрашивание / ногти', sub: 'Уточним длительность и\u00A0подберём дату' },
        { topic: 'Подобрать мастера и услугу', title: 'Подобрать мастера', sub: 'Напишите пожелания — посоветуем специалиста' }
      ]
    },
    dental: {
      defaultAccent: '#8FB8E8',
      useCarPhoto: false,
      tileTitle: 'Запись на\u00A0приём',
      tileSub: 'Ответим за\u00A05\u00A0минут',
      bookingTitle: 'Запись в\u00A0клинику',
      bookingPlaceholder: 'Удобный день или короткий вопрос врачу',
      bookingNote: 'Администратор клиники ответит в\u00A0рабочие часы',
      negContactPlaceholder: 'Телефон для связи (необязательно)',
      negChips: [
        'Ожидание приёма',
        'Общение врача',
        'Работа ресепшена',
        'Цена выше плана',
        'Дискомфорт на\u00A0приёме',
        'Сложно записаться'
      ],
      bookingItems: [
        { topic: 'Первичная консультация и осмотр', title: 'Консультация врача', sub: 'Осмотр и\u00A0понятный план лечения без лишнего' },
        { topic: 'Профессиональная гигиена и чистка', title: 'Профгигиена и\u00A0чистка', sub: 'Ультразвук, AirFlow и\u00A0полировка эмали' },
        { topic: 'Острая боль — нужен срочный приём', title: 'Острая боль / срочно', sub: 'Постараемся найти ближайшее окно сегодня' },
        { topic: 'Уточнить стоимость лечения', title: 'Уточнить стоимость', sub: 'Опишите задачу — сориентируем по\u00A0этапам' }
      ]
    },
    cafe: {
      defaultAccent: '#E89B5B',
      useCarPhoto: false,
      tileTitle: 'Бронь и\u00A0заказ',
      tileSub: 'Написать бариста / зал',
      bookingTitle: 'Бронь и\u00A0предзаказ',
      bookingPlaceholder: 'Время и количество гостей (необязательно)',
      bookingNote: 'Отвечаем в\u00A0чате в\u00A0часы работы заведения',
      negContactPlaceholder: 'Телефон для связи (необязательно)',
      negChips: [
        'Вкус напитка / блюда',
        'Долгая подача',
        'Общение персонала',
        'Чистота в\u00A0зале',
        'Температура заказа',
        'Порция или цена'
      ],
      bookingItems: [
        { topic: 'Забронировать столик', title: 'Забронировать стол', sub: 'Укажите время и\u00A0число гостей — закрепим место' },
        { topic: 'Заказ с собой к точному времени', title: 'Заказ с\u00A0собой', sub: 'Приготовим кофе и\u00A0еду прямо к\u00A0вашему приходу' },
        { topic: 'Десерты или торты на заказ', title: 'Выпечка на\u00A0заказ', sub: 'Обсудим набор к\u00A0празднику или встрече' },
        { topic: 'Вопрос по меню и составу', title: 'Вопросы по\u00A0меню', sub: 'Альтернативное молоко, аллергены или новинки' }
      ]
    },
    general: {
      defaultAccent: '#9BC48B',
      useCarPhoto: false,
      tileTitle: 'Быстрая связь',
      tileSub: 'Ответим за\u00A05\u00A0минут',
      bookingTitle: 'Быстрая заявка',
      bookingPlaceholder: 'Короткий комментарий (необязательно)',
      bookingNote: 'Отвечаем ежедневно в\u00A0рабочее время',
      negContactPlaceholder: 'Телефон для связи (необязательно)',
      negChips: [
        'Качество услуги',
        'Долгое ожидание',
        'Общение персонала',
        'Цена не\u00A0совпала',
        'Чистота и\u00A0сервис',
        'Сложно связаться'
      ],
      bookingItems: [
        { topic: 'Записаться на удобное время', title: 'Записаться на\u00A0визит', sub: 'Подберём ближайшее свободное окно' },
        { topic: 'Задать вопрос менеджеру', title: 'Задать вопрос', sub: 'Поможем с\u00A0выбором и\u00A0подскажем детали' },
        { topic: 'Уточнить стоимость услуги', title: 'Уточнить стоимость', sub: 'Расскажите задачу — быстро рассчитаем' },
        { topic: 'Срочный или особый заказ', title: 'Срочный запрос', sub: 'Обсудим индивидуальные условия напрямую' }
      ]
    }
  };

  var DEFAULT_BRAND = {
    niche: 'auto',
    accent: '#E2C185',
    name: 'KRON AUTO',
    rating: '4.9',
    status: 'Открыто',
    addr: 'ул. Промышленная, 18',
    phone: '+7 (800) 555-35-35',
    ya: 'https://yandex.ru/maps/',
    gis: 'https://2gis.ru/',
    tg: 'https://t.me/telegram',
    ig: 'https://instagram.com/',
    tips: 'https://netmonet.co/',
    wifiName: 'KRON_5G',
    wifiPass: 'kron2027',
    bonus: ''
  };

  var RATE_HINTS = {
    1: 'Очень плохо',
    2: 'Есть замечания',
    3: 'Можно лучше',
    4: 'Хорошо',
    5: 'Отлично'
  };

  var state = {
    rating: 0,
    brand: Object.assign({}, DEFAULT_BRAND),
    tg: { token: '', chatId: '' },
    stats: { views: 0, pos: 0, maps: 0, neg: 0 }
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function safeParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }

  function safeHttpUrl(url, fallback) {
    var s = String(url || '').trim();
    return /^https?:\/\//i.test(s) ? s : fallback;
  }

  function normalizeTel(phone) {
    var cleaned = String(phone || '').replace(/[^\d+]/g, '');
    return cleaned ? 'tel:' + cleaned : 'tel:+78005553535';
  }

  function hexToRgba(hex, alpha) {
    var h = String(hex || '#E2C185').replace('#', '');
    if (h.length !== 6) h = 'E2C185';
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function lightenHex(hex, amount) {
    var h = String(hex || '#E2C185').replace('#', '');
    if (h.length !== 6) return '#EED19A';
    var r = Math.min(255, parseInt(h.slice(0, 2), 16) + amount);
    var g = Math.min(255, parseInt(h.slice(2, 4), 16) + amount);
    var b = Math.min(255, parseInt(h.slice(4, 6), 16) + amount);
    return '#' + [r, g, b].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  function applyAccentColor(hex) {
    var valid = /^#[0-9a-f]{6}$/i.test(hex) ? hex.toUpperCase() : '#E2C185';
    var root = document.documentElement.style;
    root.setProperty('--gold', valid);
    root.setProperty('--gold-hi', lightenHex(valid, 18));
    root.setProperty('--gold-soft', hexToRgba(valid, 0.15));
    root.setProperty('--border-gold', hexToRgba(valid, 0.36));

    $$('#accentSwatches .swatch').forEach(function (btn) {
      var match = (btn.getAttribute('data-accent') || '').toUpperCase() === valid;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-checked', String(match));
    });
  }

  function buildPrefilledChatUrl(baseUrl, message) {
    var clean = safeHttpUrl(baseUrl, DEFAULT_BRAND.tg);
    try {
      var u = new URL(clean);
      u.searchParams.set('text', message);
      return u.toString();
    } catch (e) {
      return clean;
    }
  }

  var toastTimer = null;
  function showToast(text) {
    var el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  function buildShareUrl(brandObj) {
    var b = brandObj || state.brand;
    var base = window.location.href.split('?')[0].split('#')[0];
    if (!/^https?:\/\//i.test(base)) {
      base = 'https://zetrenegade.github.io/nfc-autoservice/';
    }
    var url = new URL(base);
    Object.keys(b).forEach(function (k) {
      if (b[k] && b[k] !== DEFAULT_BRAND[k]) {
        url.searchParams.set(k, b[k]);
      }
    });
    return url.toString();
  }

  function renderQR() {
    var box = $('#qrContainer');
    if (!box || !window.QRGen) return;
    var shareUrl = buildShareUrl(state.brand);
    var svg = window.QRGen.toSVG(shareUrl, '#141312', '#F5F1E9');
    if (svg) {
      box.innerHTML = svg;
    } else {
      box.textContent = 'Ссылка слишком длинная для QR';
    }
  }

  /* ---------- Загрузка состояния и URL-параметров ---------- */
  function loadState() {
    var tg = safeParse(localStorage.getItem(STORAGE_TG), null);
    if (tg && typeof tg === 'object') {
      state.tg.token = String(tg.token || '').trim();
      state.tg.chatId = String(tg.chatId || '').trim();
    }

    var savedBrand = safeParse(localStorage.getItem(STORAGE_BRAND), null);
    if (savedBrand && typeof savedBrand === 'object') {
      state.brand = Object.assign({}, DEFAULT_BRAND, savedBrand);
    }

    var params = new URLSearchParams(window.location.search);
    var keys = ['niche', 'accent', 'name', 'rating', 'status', 'addr', 'phone', 'ya', 'gis', 'tg', 'ig', 'tips', 'wifiName', 'wifiPass', 'bonus'];
    var urlNiche = params.get('niche');
    var urlAccent = params.get('accent');

    keys.forEach(function (k) {
      var val = params.get(k);
      if (val !== null && val.trim() !== '') {
        state.brand[k] = val.trim();
      }
    });

    if (!NICHES[state.brand.niche]) state.brand.niche = 'auto';
    if (urlNiche && NICHES[urlNiche] && !urlAccent) {
      state.brand.accent = NICHES[urlNiche].defaultAccent;
    }

    var stats = safeParse(localStorage.getItem(STORAGE_STATS), null);
    if (stats && typeof stats === 'object') {
      state.stats = Object.assign({ views: 0, pos: 0, maps: 0, neg: 0 }, stats);
    }
    state.stats.views += 1;
    saveStats();
  }

  function saveStats() {
    try { localStorage.setItem(STORAGE_STATS, JSON.stringify(state.stats)); } catch (e) {}
    renderStats();
  }

  /* ---------- Рендер элементов, зависящих от ниши ---------- */
  function applyNicheContent() {
    var cfg = NICHES[state.brand.niche] || NICHES.auto;

    $('#heroImg').hidden = !cfg.useCarPhoto;
    $('#heroArt').hidden = cfg.useCarPhoto;

    $('#bookingTileTitle').textContent = cfg.tileTitle;
    $('#bookingTileSub').textContent = cfg.tileSub;
    $('#bookingTitle').textContent = cfg.bookingTitle;
    $('#bookCarInput').placeholder = cfg.bookingPlaceholder;
    $('#bookingSheet .sheet__note').textContent = cfg.bookingNote;
    $('#negContact').placeholder = cfg.negContactPlaceholder;

    // Чипы причин негатива под нишу
    var chipsBox = $('#issueChips');
    chipsBox.innerHTML = '';
    cfg.negChips.forEach(function (labelText) {
      var lbl = document.createElement('label');
      lbl.className = 'chip';
      var inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.value = labelText.replace(/\u00A0/g, ' ');
      var span = document.createElement('span');
      span.textContent = labelText;
      lbl.appendChild(inp);
      lbl.appendChild(span);
      chipsBox.appendChild(lbl);
    });

    // Сценарии быстрой записи под нишу
    var list = $('#bookList');
    list.innerHTML = '';
    cfg.bookingItems.forEach(function (item) {
      var a = document.createElement('a');
      a.className = 'book-item';
      a.setAttribute('data-topic', item.topic);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.innerHTML =
        '<span class="book-item__text"><strong></strong><span></span></span>' +
        '<svg class="ico ico--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
      a.querySelector('strong').textContent = item.title;
      a.querySelector('.book-item__text span').textContent = item.sub;
      list.appendChild(a);
    });

    updateBookingLinks();
  }

  function updateBookingLinks() {
    var extra = ($('#bookCarInput') ? $('#bookCarInput').value.trim() : '');
    var b = state.brand;
    $$('#bookList .book-item').forEach(function (link) {
      var topic = link.getAttribute('data-topic') || 'Обращение';
      var msg = 'Здравствуйте! Пишу в «' + b.name + '»: ' + topic + '.';
      if (extra) msg += ' Детали: ' + extra + '.';
      link.href = buildPrefilledChatUrl(b.tg, msg);
    });
  }

  /* ---------- Применение бренда на экран ---------- */
  function applyBrand() {
    var b = state.brand;
    document.title = b.name + ' — сервисная карта';

    applyAccentColor(b.accent);
    applyNicheContent();

    $$('[data-bind="name"]').forEach(function (el) { el.textContent = b.name; });
    $$('[data-bind="rating"]').forEach(function (el) { el.textContent = b.rating; });
    $$('[data-bind="status"]').forEach(function (el) { el.textContent = b.status; });
    $$('[data-bind="addr"]').forEach(function (el) { el.textContent = b.addr; });
    $$('[data-bind="wifiName"]').forEach(function (el) { el.textContent = b.wifiName; });

    $('#igLink').href = safeHttpUrl(b.ig, DEFAULT_BRAND.ig);
    $('#tgTopLink').href = safeHttpUrl(b.tg, DEFAULT_BRAND.tg);
    $('#tipsLink').href = safeHttpUrl(b.tips, DEFAULT_BRAND.tips);
    $('#routeLink').href = safeHttpUrl(b.ya, DEFAULT_BRAND.ya);
    $('#yandexLink').href = safeHttpUrl(b.ya, DEFAULT_BRAND.ya);
    $('#gisLink').href = safeHttpUrl(b.gis, DEFAULT_BRAND.gis);
    $('#phoneLink').href = normalizeTel(b.phone);

    if (b.bonus && b.bonus.trim()) {
      $('#bonusText').textContent = b.bonus.trim();
      $('#bonusBox').hidden = false;
    } else {
      $('#bonusBox').hidden = true;
    }

    $('#bNiche').value = b.niche;
    $('#bName').value = b.name;
    $('#bRating').value = b.rating;
    $('#bAddr').value = b.addr;
    $('#bStatus').value = b.status;
    $('#bWifi').value = b.wifiName;
    $('#bPass').value = b.wifiPass;
    $('#bYa').value = b.ya;
    $('#bGis').value = b.gis;
    $('#bTg').value = b.tg;
    $('#bIg').value = b.ig;
    $('#bPhone').value = b.phone;
    $('#bTips').value = b.tips;
    $('#bBonus').value = b.bonus;

    renderQR();
    renderStats();
  }

  /* ---------- Шторки (<dialog>) ---------- */
  function wireSheet(dialog) {
    $$('[data-close]', dialog).forEach(function (btn) {
      btn.addEventListener('click', function () { dialog.close(); });
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  /* ---------- Умный фильтр отзывов в шторке ---------- */
  var heroStars = $$('#heroStars .star');
  var heroHint = $('#heroRateHint');
  var fbSheet = $('#feedbackSheet');

  function paintHeroStars(upTo) {
    heroStars.forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-value'), 10);
      btn.classList.toggle('is-lit', v <= upTo);
    });
    heroHint.textContent = upTo ? RATE_HINTS[upTo] : '';
  }

  function openFeedbackBranch(score, openModal) {
    var val = Math.max(1, Math.min(5, parseInt(score, 10) || 5));
    state.rating = val;

    heroStars.forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-value'), 10);
      btn.setAttribute('aria-checked', String(v === val));
      btn.classList.toggle('is-lit', v <= val);
    });
    heroHint.textContent = RATE_HINTS[val];

    $('#sheetScoreBadge').textContent = val + ' / 5';
    $$('#feedbackSheet .rerate__btn').forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-pick'), 10);
      btn.classList.toggle('is-current', v === val);
    });

    $('#posSheetTitle').textContent = 'Спасибо за\u00A0оценку';
    $('#branchNeg').hidden = val > 3;
    $('#branchPos').hidden = val <= 3;
    $('#branchSent').hidden = true;
    $('#negError').hidden = true;

    if (val >= 4) {
      state.stats.pos += 1;
      saveStats();
    }

    if (openModal && !fbSheet.open) {
      fbSheet.showModal();
      fbSheet.focus();
    }
  }

  function initRating() {
    var canHover = window.matchMedia('(hover: hover)').matches;

    heroStars.forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-value'), 10);
      btn.addEventListener('click', function () {
        openFeedbackBranch(v, true);
      });
      if (canHover) {
        btn.addEventListener('mouseenter', function () { paintHeroStars(v); });
      }
    });

    if (canHover) {
      $('#heroStars').addEventListener('mouseleave', function () { paintHeroStars(state.rating); });
    }

    $$('#feedbackSheet [data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openFeedbackBranch(btn.getAttribute('data-pick'), false);
      });
    });

    $('#goMapsAnyway').addEventListener('click', function () {
      $('#posSheetTitle').textContent = 'Оставить отзыв на\u00A0картах';
      $('#branchNeg').hidden = true;
      $('#branchPos').hidden = false;
    });

    $('#yandexLink').addEventListener('click', function () {
      state.stats.maps += 1;
      saveStats();
    });

    $('#gisLink').addEventListener('click', function () {
      state.stats.maps += 1;
      saveStats();
    });
  }

  /* ---------- Telegram Bot API ---------- */
  function formatTimeNow() {
    var d = new Date();
    return d.toLocaleDateString('ru-RU') + ', ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  function buildNegMsg(score, issues, comment, contact) {
    return [
      'СРОЧНЫЙ СИГНАЛ / СЛУЖБА ЗАБОТЫ',
      'Заведение: ' + state.brand.name + ' (' + state.brand.addr + ')',
      'Оценка клиента: ' + score + ' из 5',
      'Причины: ' + (issues.length ? issues.join(', ') : 'не выбраны'),
      'Комментарий: ' + (comment || 'без текста'),
      'Контакт: ' + (contact || 'анонимно'),
      'Время: ' + formatTimeNow()
    ].join('\n');
  }

  function sendTelegram(text) {
    var token = state.tg.token;
    var chatId = state.tg.chatId;
    if (!token || !chatId) {
      return Promise.resolve({ sent: false, reason: 'not_configured' });
    }
    var endpoint = 'https://api.telegram.org/bot' + encodeURIComponent(token) + '/sendMessage';
    var body = new URLSearchParams();
    body.append('chat_id', chatId);
    body.append('text', text);

    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: body.toString()
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok || !data.ok) {
            return { sent: false, reason: data.description || ('HTTP ' + res.status) };
          }
          return { sent: true };
        });
      })
      .catch(function (err) {
        return { sent: false, reason: err && err.message ? err.message : 'Сетевая ошибка' };
      });
  }

  function initNegForm() {
    var form = $('#negForm');
    var errEl = $('#negError');
    var submitBtn = $('#negSubmit');
    var submitLabel = $('#negSubmitLabel');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var issues = $$('#issueChips input:checked').map(function (el) { return el.value; });
      var comment = $('#negComment').value.trim();
      var contact = $('#negContact').value.trim();

      if (!issues.length && !comment) {
        errEl.textContent = 'Отметьте причину или напишите пару слов, чтобы руководитель понял, что исправить.';
        errEl.hidden = false;
        $('#negComment').focus();
        return;
      }

      errEl.hidden = true;
      submitBtn.disabled = true;
      submitLabel.textContent = 'Отправляем...';

      var msg = buildNegMsg(state.rating || 2, issues, comment, contact);

      sendTelegram(msg).then(function (res) {
        submitBtn.disabled = false;
        submitLabel.textContent = 'Отправить руководителю';

        state.stats.neg += 1;
        saveStats();

        $('#tgPreviewText').textContent = msg;
        if (res.sent) {
          $('#tgModeTag').textContent = 'Отправлено в Telegram';
        } else if (res.reason === 'not_configured') {
          $('#tgModeTag').textContent = 'Демо-превью';
        } else {
          $('#tgModeTag').textContent = 'Ошибка: ' + res.reason;
        }

        form.reset();
        $('#branchNeg').hidden = true;
        $('#branchSent').hidden = false;
      });
    });
  }

  /* ---------- Wi-Fi в 1 касание ---------- */
  function initWifiTile() {
    var tile = $('#wifiTile');
    var sub = $('#wifiTileSub');
    var timer = null;

    tile.addEventListener('click', function () {
      var pass = state.brand.wifiPass;
      copyText(pass).then(function () {
        tile.classList.add('is-copied');
        sub.textContent = 'Пароль скопирован';
        showToast('Пароль «' + pass + '» скопирован — сеть ' + state.brand.wifiName);
        clearTimeout(timer);
        timer = setTimeout(function () {
          tile.classList.remove('is-copied');
          sub.textContent = state.brand.wifiName + ' / 1 касание';
        }, 2600);
      }).catch(function () {
        showToast('Wi-Fi: ' + state.brand.wifiName + ' / Пароль: ' + pass);
      });
    });
  }

  /* ---------- Отчёт и панель владельца ---------- */
  function buildWeeklyReport() {
    var s = state.stats;
    return [
      'ЕЖЕНЕДЕЛЬНЫЙ ОТЧЁТ / СЛУЖБА ЗАБОТЫ',
      'Заведение: ' + state.brand.name + ' (' + state.brand.addr + ')',
      '',
      'Открытий NFC / QR-карты: ' + s.views,
      'Высоких оценок (4–5): ' + s.pos,
      'Переходов на Яндекс.Карты и 2ГИС: ' + s.maps,
      'Перехвачено негатива в личку: ' + s.neg,
      '',
      'Сводка / ' + formatTimeNow()
    ].join('\n');
  }

  function renderStats() {
    $('#statViews').textContent = String(state.stats.views);
    $('#statPos').textContent = String(state.stats.pos);
    $('#statMaps').textContent = String(state.stats.maps);
    $('#statNeg').textContent = String(state.stats.neg);
    $('#weeklyReportText').textContent = buildWeeklyReport();
  }

  function showStatus(el, text) {
    el.textContent = text;
    el.hidden = false;
  }

  function initModals() {
    var bookingSheet = $('#bookingSheet');
    var ownerSheet = $('#ownerSheet');
    wireSheet(fbSheet);
    wireSheet(bookingSheet);
    wireSheet(ownerSheet);

    $('#openBookingBtn').addEventListener('click', function () {
      updateBookingLinks();
      bookingSheet.showModal();
      bookingSheet.focus();
    });

    $('#bookCarInput').addEventListener('input', updateBookingLinks);

    function switchTab(name) {
      $$('#ownerSheet .tab').forEach(function (t) {
        t.setAttribute('aria-selected', String(t.getAttribute('data-tab') === name));
      });
      $$('#ownerSheet .tabpanel').forEach(function (p) {
        p.hidden = p.getAttribute('data-panel') !== name;
      });
      if (name === 'brand') renderQR();
    }

    function openOwner(tabName) {
      $('#cfgBotToken').value = state.tg.token;
      $('#cfgChatId').value = state.tg.chatId;
      switchTab(tabName || 'tg');
      renderStats();
      ownerSheet.showModal();
      ownerSheet.focus();
    }

    $('#openOwnerBtn').addEventListener('click', function () { openOwner('tg'); });
    $('#openTgFromSent').addEventListener('click', function () {
      fbSheet.close();
      openOwner('tg');
    });

    $$('#ownerSheet .tab').forEach(function (t) {
      t.addEventListener('click', function () { switchTab(t.getAttribute('data-tab')); });
    });

    // Живой переключатель ниши и цвета акцента прямо внутри формы
    $('#bNiche').addEventListener('change', function () {
      var n = $('#bNiche').value;
      if (NICHES[n]) {
        state.brand.niche = n;
        state.brand.accent = NICHES[n].defaultAccent;
        applyAccentColor(state.brand.accent);
        applyNicheContent();
      }
    });

    $$('#accentSwatches .swatch').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var col = btn.getAttribute('data-accent');
        if (col) {
          state.brand.accent = col;
          applyAccentColor(col);
        }
      });
    });

    var tgStatus = $('#tgConfigStatus');
    $('#tgConfigForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.tg.token = $('#cfgBotToken').value.trim();
      state.tg.chatId = $('#cfgChatId').value.trim();
      try { localStorage.setItem(STORAGE_TG, JSON.stringify(state.tg)); } catch (err) {}
      showStatus(tgStatus, state.tg.token && state.tg.chatId
        ? 'Подключение сохранено локально в браузере.'
        : 'Поля очищены — включён демо-режим.');
    });

    $('#testTgBtn').addEventListener('click', function () {
      state.tg.token = $('#cfgBotToken').value.trim();
      state.tg.chatId = $('#cfgChatId').value.trim();
      if (!state.tg.token || !state.tg.chatId) {
        showStatus(tgStatus, 'Введите Bot Token и Chat ID.');
        return;
      }
      showStatus(tgStatus, 'Отправляем тест...');
      var testText = 'ТЕСТ ПОДКЛЮЧЕНИЯ\nЗаведение: ' + state.brand.name + '\nУведомления работают.\nВремя: ' + formatTimeNow();
      sendTelegram(testText).then(function (res) {
        if (res.sent) {
          try { localStorage.setItem(STORAGE_TG, JSON.stringify(state.tg)); } catch (err) {}
          showStatus(tgStatus, 'Готово — проверьте Telegram, тест доставлен.');
        } else {
          showStatus(tgStatus, 'Ошибка: ' + res.reason + '. Проверьте токен, Chat ID и нажали ли Start в боте.');
        }
      });
    });

    var brandStatus = $('#brandStatus');
    $('#brandForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var chosenNiche = $('#bNiche').value;
      var next = {
        niche: NICHES[chosenNiche] ? chosenNiche : 'auto',
        accent: state.brand.accent || DEFAULT_BRAND.accent,
        name: $('#bName').value.trim() || DEFAULT_BRAND.name,
        rating: $('#bRating').value.trim() || DEFAULT_BRAND.rating,
        addr: $('#bAddr').value.trim() || DEFAULT_BRAND.addr,
        status: $('#bStatus').value.trim() || DEFAULT_BRAND.status,
        wifiName: $('#bWifi').value.trim() || DEFAULT_BRAND.wifiName,
        wifiPass: $('#bPass').value.trim() || DEFAULT_BRAND.wifiPass,
        ya: $('#bYa').value.trim() || DEFAULT_BRAND.ya,
        gis: $('#bGis').value.trim() || DEFAULT_BRAND.gis,
        tg: $('#bTg').value.trim() || DEFAULT_BRAND.tg,
        ig: $('#bIg').value.trim() || DEFAULT_BRAND.ig,
        phone: $('#bPhone').value.trim() || DEFAULT_BRAND.phone,
        tips: $('#bTips').value.trim() || DEFAULT_BRAND.tips,
        bonus: $('#bBonus').value.trim()
      };
      state.brand = next;
      try { localStorage.setItem(STORAGE_BRAND, JSON.stringify(next)); } catch (err) {}
      applyBrand();

      var shareUrl = buildShareUrl(next);
      copyText(shareUrl).then(function () {
        showStatus(brandStatus, 'Применено! Ссылка скопирована в буфер, а QR-код ниже уже обновлён.');
      }).catch(function () {
        showStatus(brandStatus, 'Применено. Ссылка: ' + shareUrl);
      });
    });

    $('#resetBrandBtn').addEventListener('click', function () {
      state.brand = Object.assign({}, DEFAULT_BRAND);
      try { localStorage.removeItem(STORAGE_BRAND); } catch (err) {}
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      applyBrand();
      showStatus(brandStatus, 'Возвращены демо-данные KRON AUTO.');
    });

    $('#downloadQrBtn').addEventListener('click', function () {
      if (!window.QRGen) return;
      var shareUrl = buildShareUrl(state.brand);
      var svg = window.QRGen.toSVG(shareUrl, '#141312', '#FFFFFF');
      if (!svg) return;
      var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      var dlUrl = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var slug = state.brand.name.toLowerCase().replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-|-$/g, '') || 'service';
      a.href = dlUrl;
      a.download = 'qr-' + slug + '.svg';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(dlUrl); }, 1000);
    });

    var reportStatus = $('#reportStatus');
    $('#sendReportBtn').addEventListener('click', function () {
      if (!state.tg.token || !state.tg.chatId) {
        showStatus(reportStatus, 'Сначала подключите Bot Token и Chat ID на вкладке «Telegram-бот».');
        return;
      }
      showStatus(reportStatus, 'Отправляем сводку...');
      sendTelegram(buildWeeklyReport()).then(function (res) {
        showStatus(reportStatus, res.sent ? 'Отчёт отправлен в Telegram.' : 'Ошибка: ' + res.reason);
      });
    });

    $('#resetStatsBtn').addEventListener('click', function () {
      state.stats = { views: 1, pos: 0, maps: 0, neg: 0 };
      saveStats();
      showStatus(reportStatus, 'Счётчики обнулены.');
    });
  }

  /* ---------- Старт ---------- */
  loadState();
  applyBrand();
  initRating();
  initNegForm();
  initWifiTile();
  initModals();
})();
