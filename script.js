/* КРОН ТЕХЦЕНТР — логика NFC/QR-пульта, умного фильтра отзывов,
   отправки уведомлений в Telegram Bot API и генератора демо-ссылок. */

(function () {
  'use strict';

  var STORAGE_TG = 'kron_nfc_tg_cfg_v1';
  var STORAGE_BRAND = 'kron_nfc_brand_v2';
  var STORAGE_STATS = 'kron_nfc_stats_v1';

  var DEFAULT_BRAND = {
    name: 'КРОН',
    sub: 'ТЕХЦЕНТР',
    addr: 'ул. Промышленная, 18',
    hours: '09:00–21:00',
    phone: '+7 (800) 555-35-35',
    ya: 'https://yandex.ru/maps/',
    gis: 'https://2gis.ru/',
    tg: 'https://t.me/telegram',
    tips: 'https://netmonet.co/',
    wifiName: 'KRON_GUEST_5G',
    wifiPass: 'kron2027'
  };

  var RATE_LABELS = {
    1: '01 / Очень плохо',
    2: '02 / Есть замечания',
    3: '03 / Можно лучше',
    4: '04 / Хорошо',
    5: '05 / Отлично'
  };

  var state = {
    rating: 0,
    brand: Object.assign({}, DEFAULT_BRAND),
    tg: { token: '', chatId: '' },
    stats: { views: 0, pos: 0, maps: 0, neg: 0 }
  };

  /* ---------- Утилиты ---------- */
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function safeParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function loadStorage() {
    var savedTg = safeParse(localStorage.getItem(STORAGE_TG), null);
    if (savedTg && typeof savedTg === 'object') {
      state.tg.token = String(savedTg.token || '').trim();
      state.tg.chatId = String(savedTg.chatId || '').trim();
    }

    var savedBrand = safeParse(localStorage.getItem(STORAGE_BRAND), null);
    if (savedBrand && typeof savedBrand === 'object') {
      state.brand = Object.assign({}, DEFAULT_BRAND, savedBrand);
    }

    // URL-параметры имеют приоритет — для персональных демо-ссылок
    var params = new URLSearchParams(window.location.search);
    var mapKeys = ['name', 'sub', 'addr', 'hours', 'phone', 'ya', 'gis', 'tg', 'tips', 'wifiName', 'wifiPass'];
    mapKeys.forEach(function (key) {
      var val = params.get(key);
      if (val && val.trim()) {
        state.brand[key] = val.trim();
      }
    });

    var savedStats = safeParse(localStorage.getItem(STORAGE_STATS), null);
    if (savedStats && typeof savedStats === 'object') {
      state.stats = Object.assign({ views: 0, pos: 0, maps: 0, neg: 0 }, savedStats);
    }
    state.stats.views += 1;
    saveStats();
  }

  function saveStats() {
    try {
      localStorage.setItem(STORAGE_STATS, JSON.stringify(state.stats));
    } catch (err) {}
    renderStats();
  }

  function normalizePhoneHref(phone) {
    var cleaned = String(phone || '').replace(/[^\d+]/g, '');
    return cleaned ? 'tel:' + cleaned : 'tel:+78005553535';
  }

  function safeHttpUrl(url, fallback) {
    var trimmed = String(url || '').trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return fallback;
  }

  function pad2(num) {
    return num < 10 ? '0' + num : String(num);
  }

  /* ---------- Отрисовка бренда ---------- */
  function applyBrand() {
    var b = state.brand;
    document.title = b.name + ' ' + b.sub + ' — цифровая сервисная карта';

    $$('[data-bind="name"]').forEach(function (el) { el.textContent = b.name; });
    $$('[data-bind="sub"]').forEach(function (el) { el.textContent = b.sub; });
    $$('[data-bind="addr"], [data-bind="addrFooter"]').forEach(function (el) { el.textContent = b.addr; });
    $$('[data-bind="hours"], [data-bind="hoursFooter"]').forEach(function (el) { el.textContent = b.hours; });
    $$('[data-bind="hoursInline"]').forEach(function (el) { el.textContent = 'Ежедневно ' + b.hours; });
    $$('[data-bind="nameFooter"]').forEach(function (el) { el.textContent = (b.name + ' ' + b.sub).trim(); });
    $$('[data-bind="phone"]').forEach(function (el) { el.textContent = b.phone; });
    $$('[data-bind="wifiName"]').forEach(function (el) { el.textContent = b.wifiName; });
    $$('[data-bind="wifiPass"]').forEach(function (el) { el.textContent = b.wifiPass; });

    $('#yandexLink').href = safeHttpUrl(b.ya, DEFAULT_BRAND.ya);
    $('#gisLink').href = safeHttpUrl(b.gis, DEFAULT_BRAND.gis);
    $('#tgDirectLink').href = safeHttpUrl(b.tg, DEFAULT_BRAND.tg);
    $('#tipsLink').href = safeHttpUrl(b.tips, DEFAULT_BRAND.tips);
    $('#phoneLink').href = normalizePhoneHref(b.phone);

    $('#bName').value = b.name;
    $('#bSub').value = b.sub;
    $('#bAddr').value = b.addr;
    $('#bHours').value = b.hours;
    $('#bYa').value = b.ya;
    $('#bGis').value = b.gis;
    $('#bWifi').value = b.wifiName;
    $('#bPass').value = b.wifiPass;
    $('#bPhone').value = b.phone;
    $('#bTg').value = b.tg;

    renderStats();
  }

  /* ---------- Задержки появления модулей ---------- */
  function initMotionDelays() {
    $$('.rise').forEach(function (el) {
      var d = el.getAttribute('data-d');
      if (d) el.style.setProperty('--d', d + 'ms');
    });
  }

  /* ---------- Умный фильтр отзывов ---------- */
  var heroStars = $$('#heroStars .star');
  var heroHint = $('#heroRateHint');
  var stages = {
    idle: $('#stageIdle'),
    negative: $('#stageNeg'),
    sent: $('#stageSent'),
    positive: $('#stagePos')
  };

  function paintHeroStars(upTo) {
    heroStars.forEach(function (btn) {
      var val = parseInt(btn.getAttribute('data-value'), 10);
      btn.classList.toggle('is-lit', val <= upTo);
    });
    heroHint.textContent = upTo ? RATE_LABELS[upTo] : 'Нажмите на цифру';
  }

  function showStage(name) {
    Object.keys(stages).forEach(function (key) {
      var el = stages[key];
      if (key === name) {
        el.hidden = false;
        requestAnimationFrame(function () {
          el.classList.add('is-active');
        });
      } else {
        el.classList.remove('is-active');
        el.hidden = true;
      }
    });
  }

  function selectRating(value, shouldScrollMobile) {
    var score = Math.max(1, Math.min(5, parseInt(value, 10) || 0));
    state.rating = score;

    heroStars.forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-value'), 10);
      btn.setAttribute('aria-checked', String(v === score));
      btn.classList.toggle('is-lit', v <= score);
    });
    heroHint.textContent = RATE_LABELS[score];

    $$('.rerate__btn').forEach(function (btn) {
      var v = parseInt(btn.getAttribute('data-pick'), 10);
      btn.classList.toggle('is-current', v === score);
    });

    if (score <= 3) {
      $('#negScoreVal').textContent = pad2(score) + ' / 05';
      $('#negError').hidden = true;
      showStage('negative');
    } else {
      $('#posScoreVal').textContent = pad2(score) + ' / 05';
      state.stats.pos += 1;
      saveStats();
      showStage('positive');
    }

    if (shouldScrollMobile && window.innerWidth <= 1080) {
      var slot = $('#routerSlot');
      if (slot) {
        slot.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function initRating() {
    var canHover = window.matchMedia('(hover: hover)').matches;

    heroStars.forEach(function (btn) {
      var val = parseInt(btn.getAttribute('data-value'), 10);
      btn.addEventListener('click', function () {
        selectRating(val, true);
      });
      if (canHover) {
        btn.addEventListener('mouseenter', function () {
          paintHeroStars(val);
        });
      }
    });

    if (canHover) {
      $('#heroStars').addEventListener('mouseleave', function () {
        paintHeroStars(state.rating);
      });
    }

    $$('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectRating(btn.getAttribute('data-pick'), false);
      });
    });

    $('#resetFilterBtn').addEventListener('click', function () {
      state.rating = 0;
      paintHeroStars(0);
      heroStars.forEach(function (b) { b.setAttribute('aria-checked', 'false'); });
      $('#negForm').reset();
      showStage('idle');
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

  function buildNegativeMessage(score, issues, comment, contact) {
    return [
      'СРОЧНЫЙ СИГНАЛ / СЛУЖБА ЗАБОТЫ',
      'Сервис: ' + state.brand.name + ' (' + state.brand.addr + ')',
      'Оценка клиента: ' + score + ' из 5',
      'Причины: ' + (issues.length ? issues.join(', ') : 'не выбраны'),
      'Комментарий: ' + (comment || 'без текста'),
      'Контакт / авто: ' + (contact || 'не указан'),
      'Время: ' + formatTimeNow()
    ].join('\n');
  }

  function sendTelegramMessage(text) {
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

  function initNegativeForm() {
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
        errEl.textContent = 'Отметьте хотя бы одну причину или напишите пару слов, чтобы руководитель понял, что исправить.';
        errEl.hidden = false;
        $('#negComment').focus();
        return;
      }

      errEl.hidden = true;
      submitBtn.disabled = true;
      submitLabel.textContent = 'Отправляем сигнал...';

      var msg = buildNegativeMessage(state.rating || 2, issues, comment, contact);

      sendTelegramMessage(msg).then(function (result) {
        submitBtn.disabled = false;
        submitLabel.textContent = 'Отправить директору';

        state.stats.neg += 1;
        saveStats();

        $('#tgPreviewText').textContent = msg;

        if (result.sent) {
          $('#sentDeliveryBadge').textContent = 'Отправлено в реальный Telegram';
          $('#tgModeTag').textContent = 'Реальная доставка / OK';
        } else if (result.reason === 'not_configured') {
          $('#sentDeliveryBadge').textContent = 'Принято в демо-режиме';
          $('#tgModeTag').textContent = 'Демо-превью (бот не подключён)';
        } else {
          $('#sentDeliveryBadge').textContent = 'Принято (проверьте настройки Telegram)';
          $('#tgModeTag').textContent = 'Ошибка Telegram: ' + result.reason;
        }

        form.reset();
        showStage('sent');
      });
    });
  }

  /* ---------- Копирование Wi-Fi ---------- */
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

  function initWifiCopy() {
    var btn = $('#copyWifiBtn');
    var label = $('#copyWifiLabel');
    var status = $('#wifiStatus');
    var timer = null;

    btn.addEventListener('click', function () {
      var pass = state.brand.wifiPass;
      copyText(pass).then(function () {
        btn.classList.add('is-copied');
        label.textContent = 'Пароль скопирован';
        status.textContent = 'Откройте настройки Wi-Fi, выберите ' + state.brand.wifiName + ' и вставьте пароль.';
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove('is-copied');
          label.textContent = 'Скопировать пароль Wi-Fi';
        }, 2800);
      }).catch(function () {
        status.textContent = 'Пароль: ' + pass + ' (выделите и скопируйте вручную)';
      });
    });
  }

  /* ---------- Модальные окна и Панель владельца ---------- */
  function wireDialog(dialog) {
    $$('[data-close]', dialog).forEach(function (btn) {
      btn.addEventListener('click', function () { dialog.close(); });
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  function showStatus(el, text) {
    el.textContent = text;
    el.hidden = false;
  }

  function buildWeeklyReportText() {
    var s = state.stats;
    return [
      'ЕЖЕНЕДЕЛЬНЫЙ ОТЧЁТ / СЛУЖБА ЗАБОТЫ',
      'Сервис: ' + state.brand.name + ' (' + state.brand.addr + ')',
      '',
      'Открытий NFC / QR-карты: ' + s.views,
      'Высоких оценок (4–5): ' + s.pos,
      'Переходов на Яндекс.Карты и 2ГИС: ' + s.maps,
      'Негативных отзывов перехвачено в личку: ' + s.neg,
      '',
      'Сводка сформирована автоматически / ' + formatTimeNow()
    ].join('\n');
  }

  function renderStats() {
    $('#statViews').textContent = String(state.stats.views);
    $('#statPos').textContent = String(state.stats.pos);
    $('#statMaps').textContent = String(state.stats.maps);
    $('#statNeg').textContent = String(state.stats.neg);
    $('#weeklyReportText').textContent = buildWeeklyReportText();
  }

  function switchOwnerTab(tabName) {
    $$('#ownerDialog .tab').forEach(function (btn) {
      btn.setAttribute('aria-selected', String(btn.getAttribute('data-tab') === tabName));
    });
    $$('#ownerDialog .tabpanel').forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-panel') !== tabName;
    });
  }

  function initModals() {
    var priceDialog = $('#priceDialog');
    var ownerDialog = $('#ownerDialog');
    wireDialog(priceDialog);
    wireDialog(ownerDialog);

    $('#openPriceBtn').addEventListener('click', function () {
      priceDialog.showModal();
    });

    function openOwner(tabName) {
      $('#cfgBotToken').value = state.tg.token;
      $('#cfgChatId').value = state.tg.chatId;
      switchOwnerTab(tabName || 'tg');
      renderStats();
      ownerDialog.showModal();
    }

    $('#openOwnerTop').addEventListener('click', function () { openOwner('tg'); });
    $('#openOwnerFoot').addEventListener('click', function () { openOwner('brand'); });
    $('#openTgConfigBtn').addEventListener('click', function () { openOwner('tg'); });

    $$('#ownerDialog .tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchOwnerTab(btn.getAttribute('data-tab'));
      });
    });

    var tgStatus = $('#tgConfigStatus');
    $('#tgConfigForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.tg.token = $('#cfgBotToken').value.trim();
      state.tg.chatId = $('#cfgChatId').value.trim();
      try {
        localStorage.setItem(STORAGE_TG, JSON.stringify(state.tg));
      } catch (err) {}
      if (state.tg.token && state.tg.chatId) {
        showStatus(tgStatus, 'Подключение сохранено локально в браузере. Нажмите «Отправить тест в Telegram» для проверки.');
      } else {
        showStatus(tgStatus, 'Поля очищены — включён безопасный демо-режим без отправки.');
      }
    });

    $('#testTgBtn').addEventListener('click', function () {
      state.tg.token = $('#cfgBotToken').value.trim();
      state.tg.chatId = $('#cfgChatId').value.trim();
      if (!state.tg.token || !state.tg.chatId) {
        showStatus(tgStatus, 'Сначала введите Bot Token и Chat ID.');
        return;
      }
      showStatus(tgStatus, 'Отправляем тестовое сообщение в Telegram...');
      var testText = 'ТЕСТ ПОДКЛЮЧЕНИЯ\nСервис: ' + state.brand.name + '\nУведомления о негативных оценках работают корректно.\nВремя: ' + formatTimeNow();
      sendTelegramMessage(testText).then(function (res) {
        if (res.sent) {
          try {
            localStorage.setItem(STORAGE_TG, JSON.stringify(state.tg));
          } catch (err) {}
          showStatus(tgStatus, 'Готово — проверьте Telegram, тестовый сигнал доставлен.');
        } else {
          showStatus(tgStatus, 'Не удалось отправить: ' + res.reason + '. Проверьте токен, Chat ID и нажали ли вы Start в своём боте.');
        }
      });
    });

    var brandStatus = $('#brandStatus');
    $('#brandForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var next = {
        name: $('#bName').value.trim() || DEFAULT_BRAND.name,
        sub: $('#bSub').value.trim() || DEFAULT_BRAND.sub,
        addr: $('#bAddr').value.trim() || DEFAULT_BRAND.addr,
        hours: $('#bHours').value.trim() || DEFAULT_BRAND.hours,
        ya: $('#bYa').value.trim() || DEFAULT_BRAND.ya,
        gis: $('#bGis').value.trim() || DEFAULT_BRAND.gis,
        wifiName: $('#bWifi').value.trim() || DEFAULT_BRAND.wifiName,
        wifiPass: $('#bPass').value.trim() || DEFAULT_BRAND.wifiPass,
        phone: $('#bPhone').value.trim() || DEFAULT_BRAND.phone,
        tg: $('#bTg').value.trim() || DEFAULT_BRAND.tg,
        tips: state.brand.tips || DEFAULT_BRAND.tips
      };

      state.brand = next;
      try {
        localStorage.setItem(STORAGE_BRAND, JSON.stringify(next));
      } catch (err) {}
      applyBrand();

      var url = new URL(window.location.href.split('?')[0]);
      Object.keys(next).forEach(function (key) {
        if (next[key] && next[key] !== DEFAULT_BRAND[key]) {
          url.searchParams.set(key, next[key]);
        }
      });
      var shareUrl = url.toString();

      copyText(shareUrl).then(function () {
        showStatus(brandStatus, 'Применено. Персональная ссылка скопирована в буфер — можно сразу вставлять в WhatsApp или Telegram.');
      }).catch(function () {
        showStatus(brandStatus, 'Применено. Ссылка: ' + shareUrl);
      });
    });

    $('#resetBrandBtn').addEventListener('click', function () {
      state.brand = Object.assign({}, DEFAULT_BRAND);
      try {
        localStorage.removeItem(STORAGE_BRAND);
      } catch (err) {}
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      applyBrand();
      showStatus(brandStatus, 'Возвращены демо-данные КРОН ТЕХЦЕНТР.');
    });

    var reportStatus = $('#reportStatus');
    $('#sendReportBtn').addEventListener('click', function () {
      if (!state.tg.token || !state.tg.chatId) {
        showStatus(reportStatus, 'Сначала подключите Bot Token и Chat ID на вкладке «Telegram-бот».');
        return;
      }
      showStatus(reportStatus, 'Отправляем сводку в Telegram...');
      sendTelegramMessage(buildWeeklyReportText()).then(function (res) {
        if (res.sent) {
          showStatus(reportStatus, 'Еженедельный отчёт отправлен в Telegram.');
        } else {
          showStatus(reportStatus, 'Ошибка отправки: ' + res.reason);
        }
      });
    });

    $('#resetStatsBtn').addEventListener('click', function () {
      state.stats = { views: 1, pos: 0, maps: 0, neg: 0 };
      saveStats();
      showStatus(reportStatus, 'Счётчики обнулены.');
    });
  }

  /* ---------- Старт ---------- */
  loadStorage();
  applyBrand();
  initMotionDelays();
  initRating();
  initNegativeForm();
  initWifiCopy();
  initModals();
})();
