/* ==========================================================================
   KARCIANKA — Krok 3: Główny kontroler aplikacji
   Plik: app.js
   Spina moduły:
   - KarciankaPlayers  (players.js)
   - KarciankaAudio    (audio.js)
   - KarciankaFX       (fx.js)
   - KarciankaPenalties & KarciankaBreaks (penalties.js)
   - KarciankaEvents   (zdarzenia.js)
   ========================================================================== */
(function (global) {
  'use strict';

  const Players = global.KarciankaPlayers;
  const Audio = global.KarciankaAudio;
  const FX = global.KarciankaFX;
  const Penalties = global.KarciankaPenalties;
  const Breaks = global.KarciankaBreaks;
  const Events = global.KarciankaEvents;

  const STORAGE_SETTINGS_KEY = 'karcianka_settings_v2';

  const DECKS = [
    {
      id: 'chill',
      file: 'chill.txt',
      level: 1,
      age: null,
      name: 'Na rozgrzewkę',
      desc: 'Luźne pytania i proste zadania na początek spotkania, bez presji.',
      longDesc: 'Poziom 1 (najłagodniejszy). Świetny start na rozluźnienie atmosfery — zero krępujących pytań, same przyjemne zadania i rozgrzewka przed mocniejszymi taliami.',
      icon: '🧊',
      color: '#2dd4bf',
      glow: 'rgba(45, 212, 191, 0.28)',
      soft: 'rgba(45, 212, 191, 0.11)',
      fallback: `P | Jaki był najbardziej absurdalny zakup w Twoim życiu?\nW | [30s] {gracz}, wymień 8 rzeczy, które zabrałbyś na bezludną wyspę.\nW | [tajne] [30s] {gracz}, pokaż bez słów, że próbujesz otworzyć bardzo oporny słoik!`
    },
    {
      id: 'impreza',
      file: 'impreza.txt',
      level: 2,
      age: null,
      name: 'Domówka',
      desc: 'Klasyczne wyzwania, śmiech i rozkręcenie towarzystwa.',
      longDesc: 'Poziom 2. Klasyczne imprezowe karty nastawione na interakcję, humor i wspólne akcje przy stole — działają świetnie w większej ekipie.',
      icon: '⚡',
      color: '#c084fc',
      glow: 'rgba(192, 132, 252, 0.28)',
      soft: 'rgba(192, 132, 252, 0.11)',
      fallback: `P | Kto przy tym stole najgorzej kłamie i dlaczego?\nW | {gracz}, zamień się miejscem z {cel} na 2 rundy.`
    },
    {
      id: 'szczere',
      file: 'szczere.txt',
      level: 3,
      age: null,
      name: 'Szczere rozmowy',
      desc: 'Pytania, które wyciągają prawdziwe opinie i ciekawe historie.',
      longDesc: 'Poziom 3. Głębsze i bardziej osobiste tematy — idealne, gdy chcecie lepiej się poznać i usłyszeć szczere odpowiedzi bez żartowania na boku.',
      icon: '👁️',
      color: '#60a5fa',
      glow: 'rgba(96, 165, 250, 0.28)',
      soft: 'rgba(96, 165, 250, 0.11)',
      fallback: `P | Jaką jedną rzecz w sobie najbardziej chciałbyś zmienić?\nP | Czego najbardziej żałujesz, że nie powiedziałeś komuś na czas?`
    },
    {
      id: 'pary',
      file: 'pary.txt',
      level: 4,
      age: null,
      name: 'W parach i duetach',
      desc: 'Zadania i pytania w dwójkach — wspólne akcje albo mały pojedynek.',
      longDesc: 'Poziom 4. Karty wykorzystujące {gracz} i {cel} — zgranie w dwójce, szybkie pojedynki i zadania angażujące jednocześnie dwie osoby.',
      icon: '🤝',
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.28)',
      soft: 'rgba(56, 189, 248, 0.11)',
      fallback: `P | {gracz} i {cel}: kto z was lepiej zna drugą osobę i dlaczego?\nW | [20s] {gracz} i {cel}, wymieńcie się miejscami i zróbcie identyczną minę.`
    },
    {
      id: 'hardcore',
      file: 'hardcore.txt',
      level: 5,
      age: '16+',
      name: 'Mocne akcje',
      desc: 'Bardziej odważne wyzwania i ostrzejsze pytania dla zgranej ekipy.',
      longDesc: 'Poziom 5 (oznaczenie 16+). Ostrzejszy humor, trudniejsze dylematy i odważniejsze zadania — zalecane dla ekipy, która dobrze się zna.',
      icon: '🔥',
      color: '#fb923c',
      glow: 'rgba(251, 146, 60, 0.34)',
      soft: 'rgba(251, 146, 60, 0.13)',
      fallback: `P | Jaka była Twoja najbardziej ryzykowna decyzja w tym roku?\nW | {gracz}, oddaj telefon {cel} na 60 sekund bez żadnego tłumaczenia.`
    },
    {
      id: 'dorosli',
      file: 'dorosli.txt',
      level: 6,
      age: '18+',
      name: 'Tylko dla dorosłych',
      desc: 'Najostrzejsze karty i odważne tematy wyłącznie dla pełnoletnich graczy.',
      longDesc: 'Poziom 6 (oznaczenie 18+). Najwyższy stopień intensywności i tematy wyłącznie dla pełnoletnich — można wyłączyć jednym kliknięciem w filtrze „Bez 18+”.',
      icon: '🔞',
      color: '#fb7185',
      glow: 'rgba(251, 113, 133, 0.38)',
      soft: 'rgba(251, 113, 133, 0.15)',
      fallback: `P | Jaka jest najbardziej nieprzyzwoita rzecz, jaką kiedykolwiek zrobiłeś?\nW | {gracz}, wybierz {cel} i odpowiedz szczerze na jedno dowolne pytanie.`
    }
  ];

  const SEASON_LABELS = {
    christmas: '🎅 Wesołych Świąt!',
    winter: '❄️ Zimowy klimat',
    newyear: '🥂 Szczęśliwego Nowego Roku!',
    valentine: '✨ Walentynki',
    spring: '🌿 Wiosenny klimat',
    summer: '☀️ Letni klimat',
    autumn: '🍂 Jesienny klimat',
    halloween: '🎃 Halloween'
  };

  function loadSavedSettings() {
    const defaults = {
      cardMode: 'choose',
      turnMode: 'order',
      scoring: 'on',
      eventsMode: 'medium',
      assistLowest: 'off'
    };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_SETTINGS_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return defaults;
      const evMap = { normal: 'medium', often: 'high' };
      const evVal = evMap[saved.eventsMode] || saved.eventsMode;
      return {
        cardMode: saved.cardMode === 'random' ? 'random' : 'choose',
        turnMode: saved.turnMode === 'random' ? 'random' : 'order',
        scoring: saved.scoring === 'off' ? 'off' : 'on',
        eventsMode: ['off', 'low', 'medium', 'high'].includes(evVal) ? evVal : 'medium',
        assistLowest: saved.assistLowest === 'on' ? 'on' : 'off'
      };
    } catch (e) {
      return defaults;
    }
  }

  const state = {
    players: Players ? Players.loadPlayers() : [],
    selectedDecks: new Set(['chill', 'impreza']),
    expandedDecks: new Set(),
    settings: loadSavedSettings(),
    rawDecks: {},
    parsedDecks: {},
    rawEvents: '',
    parsedEvents: [],
    pool: [],
    eventPool: [],
    initialPoolSize: 0,
    playedCount: 0,
    history: [],
    scores: {},
    playerStats: {},
    pausedPlayers: {},
    activeRules: [],
    lastTurnWasEvent: false,
    currentPlayerIndex: 0,
    round: 1,
    streak: 0,
    bestStreak: 0,
    currentCard: null,
    currentTarget: null,
    currentThemeSnapshot: { themeObj: null, vignette: '', moodId: 'lobby' },
    isFlipped: false,
    isExitingCard: false,
    secretRevealed: false,
    isSummaryOpen: false,
    isBreakOpen: false,
    isManualPause: false,
    pausedFromView: null, // 'choice' | 'card'
    activePanelDeck: 'chill',
    timerIntervals: [],
    clockInterval: null,
    advDraft: {
      editingId: null,
      name: '',
      emoji: '',
      color: Players ? Players.COLOR_PALETTE[0] : '#f3f4f6',
      font: 'default'
    },
    pendingPenalty: null,
    penaltySpinHandle: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    if (Players && Players.escapeHtml) return Players.escapeHtml(str);
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(state.settings));
    } catch (e) {}
  }

  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2900);
  }

  function formatElapsed(ms) {
    const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0');
    const secs = (totalSec % 60).toString().padStart(2, '0');
    return hrs > 0 ? `${hrs}:${mins}:${secs}` : `${mins}:${secs}`;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function getActivePlayerObj() {
    if (state.players.length === 0) return { id: 'guest', name: 'Gracz', emoji: '', color: '#f3f4f6', font: 'default' };
    return state.players[state.currentPlayerIndex] || state.players[0];
  }

  function getActivePlayerName() {
    return getActivePlayerObj().name;
  }

  function renderPlayerHTML(playerOrName, variant) {
    if (Players && Players.renderPlayerHTML) {
      const obj = typeof playerOrName === 'string'
        ? (Players.findPlayer(state.players, playerOrName) || playerOrName)
        : playerOrName;
      return Players.renderPlayerHTML(obj, { variant: variant || 'inline' });
    }
    const name = typeof playerOrName === 'string' ? playerOrName : (playerOrName && playerOrName.name) || 'Gracz';
    return escapeHtml(name);
  }

  function getRandomTargetObj(activePlayerObj, excludeName) {
    const activeName = activePlayerObj ? activePlayerObj.name : '';
    let others = state.players.filter(p => p.name !== activeName);
    if (others.length > 1 && excludeName) {
      const filtered = others.filter(p => p.name !== excludeName);
      if (filtered.length > 0) others = filtered;
    }
    if (others.length === 0) {
      return { id: 'fallback_target', name: 'osoba po Twojej lewej', emoji: '', color: '#f3f4f6', font: 'default' };
    }
    return others[Math.floor(Math.random() * others.length)];
  }

  /* ========================================================================
     SYNCHRONIZACJA Z MOTYWAMI ZE STRONY GŁÓWNEJ (/motywy.js)
     Nie wymaga żadnych zmian w plikach strony głównej.
     ======================================================================== */

  function normalizeSeasonId(raw) {
    const s = String(raw || '').toLowerCase().trim();
    if (!s || s === 'none' || s === 'off' || s === 'default') return '';
    if (s.includes('christ') || s.includes('swiet') || s.includes('święt') || s.includes('xmas') || s.includes('mikolaj') || s.includes('mikołaj')) return 'christmas';
    if (s.includes('newyear') || s.includes('sylwest') || s.includes('nowy')) return 'newyear';
    if (s.includes('winter') || s.includes('zim') || s.includes('snieg') || s.includes('śnieg')) return 'winter';
    if (s.includes('hallow') || s.includes('dyni')) return 'halloween';
    if (s.includes('autumn') || s.includes('jesie')) return 'autumn';
    if (s.includes('valentin') || s.includes('walent')) return 'valentine';
    if (s.includes('spring') || s.includes('wiosn') || s.includes('easter') || s.includes('wielkanoc')) return 'spring';
    if (s.includes('summer') || s.includes('lat') || s.includes('wakacj')) return 'summer';
    return '';
  }

  function detectSeasonFromCalendar() {
    const now = new Date();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    if (m === 12 && d >= 1 && d <= 26) return 'christmas';
    if (m === 12 && d >= 27) return 'newyear';
    if (m === 1 && d <= 3) return 'newyear';
    if (m === 2 && d >= 10 && d <= 16) return 'valentine';
    if (m === 10 && d >= 24) return 'halloween';
    if (m === 11 && d <= 2) return 'halloween';
    if (m === 1 || m === 2 || m === 12) return 'winter';
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    return 'autumn';
  }

  function syncSeasonalTheme() {
    const root = document.documentElement;
    const attrSeason = root.getAttribute('data-season') || document.body.getAttribute('data-season');
    let seasonId = '';
    let customLabel = '';

    if (attrSeason !== null) {
      seasonId = normalizeSeasonId(attrSeason);
    } else {
      // Sprawdź ewentualny baner wstrzyknięty przez /motywy.js
      const banner = document.querySelector('#season-banner, #motyw-banner, #theme-banner, .season-banner, .motyw-banner, .theme-banner, .seasonal-banner, [data-season-banner], [data-motyw-banner]');
      if (banner && banner.textContent) {
        const txt = banner.textContent.trim();
        seasonId = normalizeSeasonId(txt);
        if (txt.length > 0 && txt.length <= 36) customLabel = txt;
      }
      if (!seasonId) {
        seasonId = detectSeasonFromCalendar();
      }
    }

    if (seasonId) {
      root.setAttribute('data-karcianka-season', seasonId);
    } else {
      root.removeAttribute('data-karcianka-season');
    }

    const badge = $('seasonPillBadge');
    if (badge) {
      const label = customLabel || SEASON_LABELS[seasonId] || '';
      if (label) {
        badge.textContent = label;
        badge.classList.add('visible');
      } else {
        badge.classList.remove('visible');
      }
    }
  }

  function observeExternalThemes() {
    syncSeasonalTheme();
    if (typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(() => syncSeasonalTheme());
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-season', 'class'] });
      obs.observe(document.body, { childList: true, attributes: true, attributeFilter: ['data-season', 'class'] });
    }
    setTimeout(syncSeasonalTheme, 650);
  }

  /* ========================================================================
     MODALE I DRAWERY
     ======================================================================== */

  function openModal(id) {
    const el = $(id);
    if (el) el.classList.add('open');
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.classList.remove('open');
  }

  function openDrawer(id) {
    const el = $(id);
    if (el) el.classList.add('open');
  }

  function closeDrawer(id) {
    const el = $(id);
    if (el) el.classList.remove('open');
  }

  function hasAnyModalOpen() {
    return Boolean(document.querySelector('.modal-backdrop.open, .drawer-backdrop.open'));
  }

  global.openModal = openModal;
  global.closeModal = closeModal;
  global.openDrawer = openDrawer;
  global.closeDrawer = closeDrawer;

  /* ========================================================================
     PEŁNY EKRAN, DŹWIĘK I PRZYCISK PAUZY
     ======================================================================== */

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function updateFullscreenUI() {
    const btn = $('btnFullscreen');
    const icon = $('fullscreenIcon');
    if (!btn || !icon) return;
    const active = isFullscreenActive();
    btn.classList.toggle('is-active', active);
    btn.title = active ? 'Wyjdź z pełnego ekranu' : 'Pełny ekran';
    btn.setAttribute('aria-label', btn.title);
    icon.innerHTML = active
      ? '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>'
      : '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>';
  }

  async function toggleFullscreen() {
    if (Audio) Audio.click();
    const docEl = document.documentElement;
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;

    if (!req) {
      showToast('Twoja przeglądarka blokuje pełny ekran — użyj „Dodaj do ekranu głównego”.');
      return;
    }

    try {
      if (isFullscreenActive()) {
        if (exit) await exit.call(document);
      } else {
        await req.call(docEl);
      }
    } catch (e) {
      showToast('Nie udało się przełączyć pełnego ekranu w tej przeglądarce.');
    }
    updateFullscreenUI();
  }

  document.addEventListener('fullscreenchange', updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

  function updateSoundUI() {
    const btn = $('btnSound');
    const icon = $('soundIcon');
    if (!btn || !icon) return;
    const on = Audio ? Audio.isEnabled() : true;
    btn.classList.toggle('off-state', !on);
    btn.title = on ? 'Wycisz dźwięk' : 'Włącz dźwięk';
    btn.setAttribute('aria-label', btn.title);
    icon.innerHTML = on
      ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'
      : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
  }

  function updatePauseButtonUI() {
    const btn = $('btnPause');
    const icon = $('pauseIcon');
    const lbl = $('pauseLabel');
    if (!btn || !icon) return;

    const paused = state.isBreakOpen;
    btn.classList.toggle('is-paused', paused);
    btn.title = paused ? 'Wznów rozgrywkę' : 'Pauza — zatrzymaj grę i zegar';
    btn.setAttribute('aria-label', btn.title);
    if (lbl) lbl.textContent = paused ? 'Wznów' : 'Pauza';
    icon.innerHTML = paused
      ? '<polygon points="6 4 20 12 6 20 6 4"/>'
      : '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
  }

  /* ========================================================================
     ROZWIJANE OPISY (KLIKNIĘCIE STRZAŁKI ▾ + PRZYTRZYMANIE ~450 ms)
     ======================================================================== */

  function toggleExpandBlock(containerEl) {
    if (!containerEl) return false;
    const desc = containerEl.querySelector('.expand-desc');
    const trigger = containerEl.querySelector('.info-trigger');
    if (!desc) return false;
    const willOpen = !desc.classList.contains('open');
    desc.classList.toggle('open', willOpen);
    if (trigger) {
      trigger.classList.toggle('expanded', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }
    if (Audio) Audio.expand();
    return willOpen;
  }

  function attachLongPressInfo(targetEl, onLongPress) {
    if (!targetEl || targetEl.dataset.lpBound === '1') return;
    targetEl.dataset.lpBound = '1';

    let timer = null;
    let startX = 0;
    let startY = 0;

    function cancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      targetEl.classList.remove('is-holding-info');
    }

    targetEl.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest('button, input, select, textarea, a')) return;
      startX = e.clientX;
      startY = e.clientY;
      targetEl.classList.add('is-holding-info');
      timer = setTimeout(() => {
        timer = null;
        targetEl.classList.remove('is-holding-info');
        targetEl.dataset.suppressClickUntil = String(Date.now() + 420);
        if (navigator.vibrate) navigator.vibrate(14);
        onLongPress();
      }, 450);
    });

    targetEl.addEventListener('pointermove', (e) => {
      if (!timer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel();
    });

    targetEl.addEventListener('pointerup', cancel);
    targetEl.addEventListener('pointercancel', cancel);
    targetEl.addEventListener('pointerleave', cancel);
  }

  function bindAllSettingDescriptions() {
    document.querySelectorAll('.setting-item').forEach(item => {
      const trigger = item.querySelector('.info-trigger');
      if (trigger && trigger.dataset.bound !== '1') {
        trigger.dataset.bound = '1';
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleExpandBlock(item);
        });
      }
      attachLongPressInfo(item, () => toggleExpandBlock(item));
    });
  }

  /* ========================================================================
     SYNCHRONIZACJA USTAWIEŃ (LOBBY + WYSUWANY PANEL W TRAKCIE GRY)
     ======================================================================== */

  function syncAllSettingsUI() {
    const animMode = FX ? FX.getMode() : 'full';
    const penEnabled = Penalties ? (Penalties.isEnabled() ? 'on' : 'off') : 'off';
    const breakMode = Breaks ? Breaks.getBreakMode() : 'auto';

    document.querySelectorAll('.seg-control').forEach(ctrl => {
      const key = ctrl.dataset.setting;
      let val = state.settings[key];
      if (key === 'animMode') val = animMode;
      else if (key === 'penaltiesEnabled') val = penEnabled;
      else if (key === 'breakMode') val = breakMode;

      ctrl.querySelectorAll('.seg-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.val === val);
      });
    });

    const evLabel = $('eventsSubLabel');
    if (evLabel) {
      const freqMeta = Events && Events.EVENT_FREQUENCIES[state.settings.eventsMode];
      const pctText = freqMeta ? `${Math.round(freqMeta.chance * 100)}%` : '';
      evLabel.textContent = `${state.parsedEvents.length} kart specjalnych` + (pctText ? ` • szansa: ${pctText}` : '');
    }

    const penLabel = $('penaltiesSubLabel');
    if (penLabel && Penalties) {
      const summary = Penalties.getCountsSummary();
      const modeTxt = Penalties.getConfig().scaleMode === 'tiered' ? 'wg poziomu' : 'wspólna pula';
      penLabel.textContent = Penalties.isEnabled()
        ? `Aktywne: ${summary.totalEnabled} kar (${modeTxt})`
        : `Wyłączone (${summary.totalEnabled} gotowych kar w puli)`;
    }

    const brLabel = $('breaksSubLabel');
    if (brLabel && Breaks) {
      const m = Breaks.BREAK_MODES.find(x => x.id === breakMode);
      brLabel.textContent = m ? m.desc : 'Krótkie mini-podsumowania między etapami';
    }

    const inGame = document.body.classList.contains('in-game');
    if (inGame) {
      const btnScore = $('btnScore');
      if (btnScore) {
        btnScore.style.display = (state.settings.scoring === 'on' && state.players.length > 0) ? 'inline-flex' : 'none';
      }
      updateMetaBar();
      refreshActionBarButtons();
    }
  }

  /* ========================================================================
     ŁADOWANIE TALII I ZDARZEŃ (.txt)
     ======================================================================== */

  function parseDeckText(text, deckId) {
    const lines = String(text || '').split(/\r?\n/);
    const cards = [];
    for (let line of lines) {
      line = line.trim();
      if (!line || line.startsWith('#')) continue;
      let type = 'P';
      let content = line;
      const match = line.match(/^([PWpw])\s*\|\s*(.+)$/);
      if (match) {
        type = match[1].toUpperCase();
        content = match[2].trim();
      }
      let secret = false;
      if (/\[tajne\]/i.test(content)) {
        secret = true;
        content = content.replace(/\[tajne\]/gi, '').trim();
      }
      let timer = 0;
      const tMatch = content.match(/\[(\d+)s\]/i);
      if (tMatch) {
        timer = parseInt(tMatch[1], 10);
        content = content.replace(tMatch[0], '').trim();
      }
      if (content) cards.push({ deckId, type, text: content, timer, secret, isEvent: false });
    }
    return cards;
  }

  async function loadAllDecks(ignoreLocal = false) {
    await Promise.all(DECKS.map(async (deck) => {
      const localKey = 'karcianka_deck_' + deck.id;
      const localSaved = !ignoreLocal ? localStorage.getItem(localKey) : null;
      if (localSaved !== null) {
        state.rawDecks[deck.id] = localSaved;
      } else {
        try {
          const res = await fetch(deck.file + '?v=' + Date.now());
          if (!res.ok) throw new Error('Brak pliku');
          state.rawDecks[deck.id] = await res.text();
        } catch (e) {
          state.rawDecks[deck.id] = deck.fallback;
        }
      }
      state.parsedDecks[deck.id] = parseDeckText(state.rawDecks[deck.id], deck.id);
    }));

    const evLocal = !ignoreLocal ? localStorage.getItem('karcianka_deck_zdarzenia') : null;
    if (evLocal !== null) {
      state.rawEvents = evLocal;
    } else {
      try {
        const res = await fetch('zdarzenia.txt?v=' + Date.now());
        if (!res.ok) throw new Error('Brak zdarzenia.txt');
        state.rawEvents = await res.text();
      } catch (e) {
        state.rawEvents = Events ? Events.FALLBACK_EVENTS : '';
      }
    }
    state.parsedEvents = Events ? Events.parseEventsText(state.rawEvents) : [];

    renderDecksGrid();
    syncAllSettingsUI();
  }

  function renderDecksGrid() {
    const grid = $('decksGrid');
    if (!grid) return;
    grid.innerHTML = '';
    let totalSelected = 0;

    DECKS.forEach(deck => {
      const cards = state.parsedDecks[deck.id] || [];
      const count = cards.length;
      const pCount = cards.filter(c => c.type === 'P').length;
      const wCount = cards.filter(c => c.type === 'W').length;
      const selected = state.selectedDecks.has(deck.id);
      const isExpanded = state.expandedDecks.has(deck.id);
      if (selected) totalSelected += count;

      const ageClass = deck.age === '18+' ? 'deck-age-18' : 'deck-age-16';
      const ageBadge = deck.age ? `<span class="deck-age ${ageClass}">${escapeHtml(deck.age)}</span>` : '';

      const el = document.createElement('div');
      el.className = 'deck-card' + (selected ? ' selected' : '');
      el.style.setProperty('--d-color', deck.color);
      el.style.setProperty('--d-glow', deck.glow);
      el.style.setProperty('--d-soft', deck.soft);
      el.innerHTML = `
        <div class="deck-top">
          <span class="deck-icon">${deck.icon}</span>
          <div class="deck-top-right">
            <button type="button" class="info-trigger ${isExpanded ? 'expanded' : ''}" aria-label="Opis kategorii" aria-expanded="${isExpanded ? 'true' : 'false'}" title="Pokaż opis kategorii">
              <svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <span class="deck-check">${selected ? '✓' : ''}</span>
          </div>
        </div>
        <div class="deck-name">${escapeHtml(deck.name)}</div>
        <div class="deck-desc">${escapeHtml(deck.desc)}</div>
        <div class="deck-badges">
          <span class="deck-count">${count} kart</span>
          ${ageBadge}
        </div>
        <div class="expand-desc ${isExpanded ? 'open' : ''}">
          <div class="expand-desc-inner">
            <div class="expand-desc-body">
              ${escapeHtml(deck.longDesc)}<br>
              <strong>Skład talii:</strong> ${pCount} pytań • ${wCount} wyzwań.
            </div>
          </div>
        </div>
      `;

      const infoBtn = el.querySelector('.info-trigger');
      infoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.expandedDecks.has(deck.id)) state.expandedDecks.delete(deck.id);
        else state.expandedDecks.add(deck.id);
        toggleExpandBlock(el);
      });

      attachLongPressInfo(el, () => {
        if (state.expandedDecks.has(deck.id)) state.expandedDecks.delete(deck.id);
        else state.expandedDecks.add(deck.id);
        toggleExpandBlock(el);
      });

      el.addEventListener('click', () => {
        const suppressUntil = Number(el.dataset.suppressClickUntil || 0);
        if (Date.now() < suppressUntil) return;
        if (Audio) Audio.click();
        if (state.selectedDecks.has(deck.id)) state.selectedDecks.delete(deck.id);
        else state.selectedDecks.add(deck.id);
        renderDecksGrid();
      });

      grid.appendChild(el);
    });

    if ($('totalSelectedCards')) $('totalSelectedCards').textContent = `${totalSelected} kart`;
    if ($('headerTotalCards')) $('headerTotalCards').textContent = `🃏 ${totalSelected} kart w puli`;
    if ($('btnStart')) $('btnStart').disabled = totalSelected === 0;
  }

  /* ========================================================================
     GRACZE — PROSTA LISTA + ZAAWANSOWANY MODAL PERSONALIZACJI
     ======================================================================== */

  function renderPlayers() {
    const chips = $('playerChips');
    const hint = $('noPlayersHint');
    const label = $('playerCountLabel');
    const headerCount = $('headerPlayerCount');
    if (!chips) return;

    chips.innerHTML = '';
    const count = state.players.length;
    const countTxt = count + (count === 1 ? ' osoba' : (count >= 2 && count <= 4 ? ' osoby' : ' osób'));
    if (label) label.textContent = countTxt;
    if (headerCount) headerCount.textContent = `👥 ${countTxt}`;
    if (hint) hint.style.display = count ? 'none' : 'block';

    state.players.forEach(player => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.innerHTML = `
        <button type="button" class="chip-name-btn" title="Kliknij, aby edytować styl gracza">
          ${renderPlayerHTML(player, 'chip')}
        </button>
        <button type="button" class="chip-remove-btn" aria-label="Usuń gracza">×</button>
      `;
      chip.querySelector('.chip-name-btn').onclick = () => {
        if (Audio) Audio.click();
        openAdvancedPlayersModal(player.id);
      };
      chip.querySelector('.chip-remove-btn').onclick = () => {
        if (Players) Players.removePlayer(state.players, player.id);
        if (Audio) Audio.click();
        renderPlayers();
      };
      chips.appendChild(chip);
    });
  }

  function addPlayerFromQuickInput() {
    const inp = $('playerInput');
    if (!inp || !Players) return;
    const res = Players.createPlayer({ name: inp.value }, state.players);
    if (!res.ok) {
      if (Audio) Audio.error();
      showToast(res.error);
      return;
    }
    state.players.push(res.player);
    Players.savePlayers(state.players);
    inp.value = '';
    if (Audio) Audio.click();
    renderPlayers();
  }

  function resetAdvDraft() {
    state.advDraft = {
      editingId: null,
      name: '',
      emoji: '',
      color: Players ? Players.COLOR_PALETTE[0] : '#f3f4f6',
      font: 'default'
    };
  }

  function updateAdvPreview() {
    const previewEl = $('advPlayerPreview');
    const titleEl = $('advFormTitle');
    const saveBtn = $('btnAdvSavePlayer');
    const cancelBtn = $('btnAdvCancelEdit');
    if (!previewEl) return;

    const sample = {
      name: state.advDraft.name.trim() || 'Przykładowy nick',
      emoji: state.advDraft.emoji,
      color: state.advDraft.color,
      font: state.advDraft.font
    };
    previewEl.innerHTML = renderPlayerHTML(sample, 'inline');

    const editing = Boolean(state.advDraft.editingId);
    if (titleEl) titleEl.textContent = editing ? 'Edycja istniejącego gracza' : 'Dodaj nowego gracza';
    if (saveBtn) saveBtn.textContent = editing ? 'Zapisz zmiany' : 'Dodaj gracza';
    if (cancelBtn) cancelBtn.style.display = editing ? 'inline-block' : 'none';
  }

  function renderAdvEditorControls() {
    if (!Players) return;
    const nameInp = $('advPlayerName');
    const customEmojiInp = $('advCustomEmoji');
    const customColorInp = $('advCustomColor');
    if (nameInp) nameInp.value = state.advDraft.name;
    if (customEmojiInp) customEmojiInp.value = state.advDraft.emoji;
    if (customColorInp) customColorInp.value = state.advDraft.color;

    const emojiGrid = $('advEmojiGrid');
    if (emojiGrid) {
      emojiGrid.innerHTML = '';
      Players.EMOJI_PALETTE.forEach(em => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'emoji-opt' + (state.advDraft.emoji === em ? ' active' : '');
        btn.textContent = em || '—';
        btn.title = em ? `Wybierz ${em}` : 'Bez emoji';
        btn.onclick = () => {
          state.advDraft.emoji = em;
          if (customEmojiInp) customEmojiInp.value = em;
          if (Audio) Audio.click();
          renderAdvEditorControls();
        };
        emojiGrid.appendChild(btn);
      });
    }

    const colorGrid = $('advColorGrid');
    if (colorGrid) {
      colorGrid.innerHTML = '';
      Players.COLOR_PALETTE.forEach(hex => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'color-swatch' + (state.advDraft.color.toLowerCase() === hex.toLowerCase() ? ' active' : '');
        btn.style.backgroundColor = hex;
        btn.setAttribute('aria-label', 'Kolor ' + hex);
        btn.onclick = () => {
          state.advDraft.color = hex;
          if (customColorInp) customColorInp.value = hex;
          if (Audio) Audio.click();
          renderAdvEditorControls();
        };
        colorGrid.appendChild(btn);
      });
    }

    const fontGrid = $('advFontGrid');
    if (fontGrid) {
      fontGrid.innerHTML = '';
      Players.FONT_STYLES.forEach(f => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'font-opt' + (state.advDraft.font === f.id ? ' active' : '');
        btn.textContent = f.label;
        btn.style.fontFamily = f.family;
        btn.style.fontWeight = f.weight;
        btn.style.fontStyle = f.style;
        btn.style.textTransform = f.transform;
        btn.onclick = () => {
          state.advDraft.font = f.id;
          if (Audio) Audio.click();
          renderAdvEditorControls();
        };
        fontGrid.appendChild(btn);
      });
    }

    const listEl = $('advPlayersList');
    if (listEl) {
      listEl.innerHTML = '';
      if (state.players.length === 0) {
        listEl.innerHTML = '<div style="font-size:0.8rem;color:var(--text-muted);">Brak dodanych graczy. Możesz dodać pierwszego powyżej.</div>';
      } else {
        state.players.forEach(p => {
          const row = document.createElement('div');
          row.className = 'player-manage-row';
          row.innerHTML = `
            <div>${renderPlayerHTML(p, 'inline')}</div>
            <div class="player-manage-actions">
              <button type="button" class="btn-outline" style="padding:5px 10px;font-size:0.74rem;" data-edit>Edytuj</button>
              <button type="button" class="btn-outline" style="padding:5px 10px;font-size:0.74rem;color:#fca5a5;" data-del>Usuń</button>
            </div>
          `;
          row.querySelector('[data-edit]').onclick = () => {
            state.advDraft = {
              editingId: p.id,
              name: p.name,
              emoji: p.emoji,
              color: p.color,
              font: p.font
            };
            if (Audio) Audio.click();
            renderAdvEditorControls();
            if ($('advPlayerName')) $('advPlayerName').focus();
          };
          row.querySelector('[data-del]').onclick = () => {
            Players.removePlayer(state.players, p.id);
            if (state.advDraft.editingId === p.id) resetAdvDraft();
            if (Audio) Audio.click();
            renderPlayers();
            renderAdvEditorControls();
          };
          listEl.appendChild(row);
        });
      }
    }

    updateAdvPreview();
  }

  function openAdvancedPlayersModal(editPlayerId) {
    resetAdvDraft();
    if (editPlayerId) {
      const existing = Players && Players.findPlayer(state.players, editPlayerId);
      if (existing) {
        state.advDraft = {
          editingId: existing.id,
          name: existing.name,
          emoji: existing.emoji,
          color: existing.color,
          font: existing.font
        };
      }
    }
    renderAdvEditorControls();
    openModal('modalPlayersAdv');
  }

  function saveAdvPlayer() {
    if (!Players) return;
    if (state.advDraft.editingId) {
      const res = Players.updatePlayer(state.players, state.advDraft.editingId, {
        name: state.advDraft.name,
        emoji: state.advDraft.emoji,
        color: state.advDraft.color,
        font: state.advDraft.font
      });
      if (!res.ok) {
        if (Audio) Audio.error();
        showToast(res.error);
        return;
      }
      if (Audio) Audio.toggle(true);
      showToast(`Zapisano profil gracza ${res.player.name}.`);
      resetAdvDraft();
    } else {
      const res = Players.createPlayer(state.advDraft, state.players);
      if (!res.ok) {
        if (Audio) Audio.error();
        showToast(res.error);
        return;
      }
      state.players.push(res.player);
      Players.savePlayers(state.players);
      if (Audio) Audio.toggle(true);
      showToast(`Dodano gracza ${res.player.name}.`);
      resetAdvDraft();
    }
    renderPlayers();
    renderAdvEditorControls();
  }

  /* ========================================================================
     KONFIGURATOR KAR ZA ODRZUCENIE + MODAL LOSOWANIA KARY
     ======================================================================== */

  function renderPenaltyConfigurator() {
    if (!Penalties) return;
    const cfg = Penalties.getConfig();
    const summary = Penalties.getCountsSummary();

    const summaryEl = $('penaltyConfigSummary');
    if (summaryEl) {
      summaryEl.innerHTML =
        `Aktywne kary: <b>${summary.totalEnabled}</b> ` +
        `(Lekkie: ${summary.byTier.light} • Średnie: ${summary.byTier.medium} • Mocne: ${summary.byTier.heavy})`;
    }

    document.querySelectorAll('#penaltyTierSeg .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === cfg.scaleMode);
    });
    document.querySelectorAll('#penaltyRerollSeg .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.val === (cfg.allowReroll ? 'on' : 'off'));
    });

    const groupsWrap = $('penaltyGroupsContainer');
    if (groupsWrap) {
      groupsWrap.innerHTML = '';
      Penalties.PRESET_GROUPS.forEach(grp => {
        const stats = Penalties.getGroupStats(grp.id);
        const card = document.createElement('div');
        card.className = 'preset-group-card';
        card.innerHTML = `
          <div class="preset-group-head">
            <div>
              <div class="preset-group-title">${grp.icon} ${escapeHtml(grp.label)} <span style="color:var(--text-muted);font-weight:500;">(${stats.selected}/${stats.total})</span></div>
              <div class="preset-group-desc">${escapeHtml(grp.desc)}</div>
            </div>
            <button type="button" class="btn-outline" style="padding:5px 10px;font-size:0.72rem;" data-toggle-group>
              ${stats.allSelected ? 'Odznacz grupę' : 'Zaznacz całą grupę'}
            </button>
          </div>
          <div class="preset-chips-list"></div>
        `;

        card.querySelector('[data-toggle-group]').onclick = () => {
          Penalties.setGroupSelection(grp.id, !stats.allSelected);
          if (Audio) Audio.click();
          renderPenaltyConfigurator();
          syncAllSettingsUI();
        };

        const list = card.querySelector('.preset-chips-list');
        Penalties.PRESETS.filter(p => p.group === grp.id).forEach(preset => {
          const isSel = Penalties.isPresetSelected(preset.id);
          const tierMeta = Penalties.TIERS[preset.tier] || Penalties.TIERS.medium;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'preset-chip' + (isSel ? ' selected' : '');
          btn.innerHTML = `
            <span>${isSel ? '✓ ' : ''}${escapeHtml(preset.text)}</span>
            <span class="tier-tag tier-${preset.tier}">${escapeHtml(tierMeta.label)}</span>
          `;
          btn.onclick = () => {
            Penalties.togglePreset(preset.id);
            if (Audio) Audio.click();
            renderPenaltyConfigurator();
            syncAllSettingsUI();
          };
          list.appendChild(btn);
        });

        groupsWrap.appendChild(card);
      });
    }

    const customList = $('customPenaltyList');
    if (customList) {
      customList.innerHTML = '';
      if (cfg.customPenalties.length === 0) {
        customList.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);">Brak własnych kar — możesz dodać jedną lub kilka naraz (po przecinku albo w nowych liniach).</div>';
      } else {
        cfg.customPenalties.forEach(item => {
          const tierLabel = item.tier === 'all' ? 'Wszystkie' : (Penalties.TIERS[item.tier]?.label || 'Średnie');
          const row = document.createElement('div');
          row.className = 'custom-penalty-row';
          row.innerHTML = `
            <span style="flex:1;line-height:1.35;">${escapeHtml(item.text)}</span>
            <span class="tier-tag tier-${item.tier}">${escapeHtml(tierLabel)}</span>
            <button type="button" class="chip-remove-btn" aria-label="Usuń własną karę">×</button>
          `;
          row.querySelector('.chip-remove-btn').onclick = () => {
            Penalties.removeCustomPenalty(item.id);
            if (Audio) Audio.click();
            renderPenaltyConfigurator();
            syncAllSettingsUI();
          };
          customList.appendChild(row);
        });
      }
    }
  }

  function openPenaltyConfigurator() {
    renderPenaltyConfigurator();
    openModal('modalPenaltyConfig');
  }

  function handleAddCustomPenalties() {
    if (!Penalties) return;
    const inp = $('customPenaltyInput');
    const tierSel = $('customPenaltyTier');
    if (!inp) return;
    const res = Penalties.addCustomPenalties(inp.value, tierSel ? tierSel.value : 'all', { splitCommas: true });

    if (res.added.length > 0) {
      inp.value = '';
      if (Audio) Audio.toggle(true);
      let msg = `Dodano ${res.added.length} ${res.added.length === 1 ? 'własną karę' : 'własne kary'}.`;
      if (res.rejected.length > 0) msg += ` Odrzucono ${res.rejected.length} (filtr słów).`;
      showToast(msg);
    } else if (res.rejected.length > 0) {
      if (Audio) Audio.error();
      showToast(res.rejected[0].reason || 'Treść kary została zablokowana przez filtr.');
    } else if (res.duplicates.length > 0) {
      if (Audio) Audio.error();
      showToast('Taka kara znajduje się już na liście.');
    }

    renderPenaltyConfigurator();
    syncAllSettingsUI();
  }

  function triggerPenaltyFlow(card, playerObj, targetObj, afterDoneCb, opts) {
    if (!Penalties || !Penalties.isEnabled()) {
      afterDoneCb(false);
      return;
    }

    const forceTiered = Boolean(opts && opts.forceTiered);
    const tier = (opts && opts.forceTier) || Penalties.getTierForCard(card, DECKS);
    const poolInfo = Penalties.getPoolForTier(tier, forceTiered);
    if (poolInfo.items.length === 0) {
      showToast('Kary są włączone, ale wszystkie presety zostały odznaczone.');
      afterDoneCb(false);
      return;
    }

    state.pendingPenalty = {
      tier,
      forceTiered,
      playerObj,
      targetObj,
      currentId: null,
      afterDoneCb
    };

    const playerLine = $('penaltyPlayerLine');
    if (playerLine) {
      playerLine.innerHTML = `Kara dla: ${renderPlayerHTML(playerObj, 'inline')}`;
    }

    openModal('modalPenaltyReveal');
    runPenaltySpinOnce();
  }

  function runPenaltySpinOnce() {
    const pp = state.pendingPenalty;
    if (!pp || !Penalties) return;

    if (state.penaltySpinHandle) {
      state.penaltySpinHandle.cancel();
      state.penaltySpinHandle = null;
    }

    const box = $('penaltyBox');
    const textEl = $('penaltyRevealText');
    const badgeEl = $('penaltyTierBadge');
    const btnReroll = $('btnRerollPenalty');
    const btnAccept = $('btnAcceptPenalty');

    if (box) {
      box.classList.remove('is-revealed');
      box.classList.add('is-spinning');
    }
    if (btnReroll) btnReroll.disabled = true;
    if (btnAccept) btnAccept.disabled = true;

    state.penaltySpinHandle = Penalties.runRevealSpin(pp.tier, pp.currentId, {
      forceTiered: pp.forceTiered,
      onTick: (sampleText) => {
        if (textEl) textEl.textContent = sampleText;
      },
      onComplete: (result) => {
        state.penaltySpinHandle = null;
        if (!result.ok) {
          closeModal('modalPenaltyReveal');
          const cb = pp.afterDoneCb;
          state.pendingPenalty = null;
          if (cb) cb(false);
          return;
        }

        pp.currentId = result.id;
        const meta = result.tierMeta;

        if (badgeEl) {
          const modeNote = (Penalties.getConfig().scaleMode === 'tiered' || pp.forceTiered)
            ? `Poziom: ${meta.label}`
            : 'Kara za odrzucenie';
          badgeEl.textContent = `${meta.icon} ${modeNote}`;
          badgeEl.style.color = meta.color;
          badgeEl.style.borderColor = meta.color;
        }

        if (box) {
          box.classList.remove('is-spinning');
          box.style.borderColor = meta.color;
          void box.offsetWidth;
          box.classList.add('is-revealed');
        }

        if (textEl) {
          textEl.innerHTML = Penalties.formatPenaltyHTML(result.text, pp.playerObj, pp.targetObj);
        }

        if (btnReroll) {
          btnReroll.style.display = result.canReroll ? 'inline-block' : 'none';
          btnReroll.disabled = false;
        }
        if (btnAccept) btnAccept.disabled = false;
      }
    });
  }

  /* ========================================================================
     MOTYWY KARTY, TEMPO, STATYSTYKI, PRZERWY I RĘCZNA PAUZA
     ======================================================================== */

  function setTheme(themeObj, vignetteClass = '', moodId = 'lobby', saveSnapshot = true) {
    if (saveSnapshot) {
      state.currentThemeSnapshot = { themeObj, vignette: vignetteClass, moodId };
    }
    const r = document.documentElement.style;
    const vig = $('dramaVignette');
    if (vig) vig.className = 'drama-vignette';

    if (!themeObj) {
      r.setProperty('--accent', '#e5e7eb');
      r.setProperty('--accent-glow', 'rgba(229, 231, 235, 0.14)');
      r.setProperty('--accent-soft', 'rgba(255, 255, 255, 0.06)');
      if (FX) FX.setMood(moodId, '#e5e7eb');
      return;
    }

    r.setProperty('--accent', themeObj.color);
    r.setProperty('--accent-glow', themeObj.glow);
    r.setProperty('--accent-soft', themeObj.soft);
    if (vig && vignetteClass && FX && FX.isFull()) vig.classList.add(vignetteClass);
    if (FX) FX.setMood(moodId, themeObj.color);
  }

  function updateTempoBar() {
    const avgEl = $('tempoAvgLabel');
    const etaEl = $('tempoEtaLabel');
    const elapsedMs = Breaks ? Breaks.getActiveElapsedMs() : 0;
    const elapsedSec = Math.max(1, Math.floor(elapsedMs / 1000));

    if (state.playedCount === 0) {
      if (avgEl) avgEl.textContent = 'rozgrzewka...';
      if (etaEl) etaEl.textContent = `${state.pool.length} kart`;
      return;
    }

    const secPerCard = Math.max(1, Math.round(elapsedSec / state.playedCount));
    if (avgEl) avgEl.textContent = `${secPerCard}s / kartę`;

    if (etaEl) {
      const estSecLeft = secPerCard * state.pool.length;
      if (state.pool.length === 0) {
        etaEl.textContent = '0 min';
      } else if (estSecLeft < 60) {
        etaEl.textContent = '< 1 min';
      } else {
        const mins = Math.round(estSecLeft / 60);
        etaEl.textContent = mins >= 60 ? `~${Math.floor(mins / 60)}h ${mins % 60}m` : `~${mins} min`;
      }
    }
  }

  function startSessionClock() {
    stopSessionClock();
    if (Breaks) Breaks.startSession(state.initialPoolSize);
    const pill = $('sessionTimerPill');
    if (pill) pill.textContent = '⏱ 00:00';
    updateTempoBar();
    state.clockInterval = setInterval(() => {
      if (pill && Breaks) {
        pill.textContent = (Breaks.isPaused() ? '⏸ ' : '⏱ ') + formatElapsed(Breaks.getActiveElapsedMs());
      }
      updateTempoBar();
    }, 1000);
  }

  function stopSessionClock() {
    if (state.clockInterval) {
      clearInterval(state.clockInterval);
      state.clockInterval = null;
    }
  }

  function renderActiveRules() {
    const bar = $('activeRulesBar');
    if (!bar) return;
    if (state.activeRules.length === 0) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    bar.style.display = 'flex';
    bar.innerHTML = state.activeRules.map(r => `
      <div class="active-rule-item">
        <span>📜 ${escapeHtml(r.text)}</span>
        <span class="active-rule-rounds">${r.left} r.</span>
      </div>
    `).join('');
  }

  function isLowestPlayerAssisted(playerName) {
    if (state.settings.assistLowest !== 'on') return false;
    if (state.settings.scoring !== 'on') return false;
    if (state.players.length < 3 || state.selectedDecks.size < 2) return false;
    const vals = state.players.map(p => state.scores[p.name] || 0);
    const minScore = Math.min(...vals);
    const maxScore = Math.max(...vals);
    if (minScore === maxScore) return false;
    return (state.scores[playerName] || 0) === minScore;
  }

  function updateMetaBar(popStreak = false) {
    const played = Math.max(0, state.initialPoolSize - state.pool.length);
    const pct = state.initialPoolSize > 0 ? Math.min(100, (played / state.initialPoolSize) * 100) : 0;
    const fill = $('deckProgressFill');
    if (fill) fill.style.width = pct + '%';

    const streakPill = $('streakPill');
    if (streakPill) {
      streakPill.textContent = `🔥 Seria: ${state.streak}`;
      streakPill.classList.toggle('streak-hot', state.streak >= 3);
      if (popStreak && FX && FX.isFull()) {
        streakPill.classList.add('streak-pop');
        setTimeout(() => streakPill.classList.remove('streak-pop'), 220);
      }
    }

    const stagePill = $('stagePill');
    if (stagePill && Breaks) {
      if (Breaks.getBreakMode() !== 'off') {
        stagePill.style.display = 'inline-flex';
        stagePill.textContent = `☕ Etap ${Breaks.getStageNumber()}`;
        stagePill.title = Breaks.getNextBreakHint(state.pool.length);
      } else {
        stagePill.style.display = 'none';
      }
    }

    const assistPill = $('assistPill');
    if (assistPill) {
      assistPill.style.display = isLowestPlayerAssisted(getActivePlayerName()) ? 'inline-flex' : 'none';
    }

    const leaderPill = $('leaderPill');
    if (leaderPill) {
      if (state.settings.scoring === 'on' && state.players.length > 0) {
        const sorted = [...state.players].sort((a, b) => (state.scores[b.name] || 0) - (state.scores[a.name] || 0));
        const top = sorted[0];
        const topScore = state.scores[top.name] || 0;
        leaderPill.style.display = 'inline-flex';
        leaderPill.innerHTML = topScore > 0
          ? `👑 ${renderPlayerHTML(top, 'inline')} (${topScore})`
          : '👑 Lider: brak';
      } else {
        leaderPill.style.display = 'none';
      }
    }

    updateTempoBar();
  }

  function ensurePlayerStat(name) {
    if (!state.playerStats[name]) {
      state.playerStats[name] = {
        doneW: 0,
        doneP: 0,
        eventsDone: 0,
        skipped: 0,
        penalties: 0,
        courageScore: 0,
        hardDone: 0,
        totalDone: 0
      };
    }
    return state.playerStats[name];
  }

  /* ========================================================================
     EKRAN PRZERWY ETAPOWEJ ORAZ RĘCZNEJ PAUZY
     ======================================================================== */

  function openBreakOrPauseScreen(isManual) {
    if (!Breaks) {
      if (!isManual) nextTurn();
      return;
    }

    if (isManual) {
      // Zapamiętaj aktualny widok i NIE zatrzymuj interwałów karty (zamarzają przez Breaks.isPaused())
      const choiceVisible = $('choicePanel') && $('choicePanel').style.display !== 'none';
      state.pausedFromView = choiceVisible ? 'choice' : 'card';
      state.isManualPause = true;
      Breaks.enterManualPause();
    } else {
      stopCardTimers();
      state.pausedFromView = null;
      state.isManualPause = false;
      Breaks.enterBreak();
    }

    state.isBreakOpen = true;
    updatePauseButtonUI();

    document.body.classList.add('game-scrollable');
    if ($('gameWorkspace')) $('gameWorkspace').classList.add('is-centered-panel');

    if ($('choicePanel')) $('choicePanel').style.display = 'none';
    if ($('cardStage')) $('cardStage').style.display = 'none';
    if ($('emptyDeckPanel')) $('emptyDeckPanel').style.display = 'none';
    if ($('breakPanel')) $('breakPanel').style.display = 'block';

    const sum = Breaks.buildStageSummary({
      isManualPause: isManual,
      totalPlayed: state.playedCount,
      remainingCards: state.pool.length,
      scoringOn: state.settings.scoring === 'on',
      players: state.players,
      scores: state.scores,
      bestStreak: state.bestStreak,
      currentStreak: state.streak
    });

    const badge = $('breakBadge');
    if (badge) {
      badge.classList.toggle('is-manual', isManual);
      badge.textContent = isManual ? '⏸️ Pauza ręczna' : `☕ Etap ${sum.stageNumber} ukończony`;
    }

    if ($('breakHeading')) {
      $('breakHeading').textContent = isManual ? 'Gra wstrzymana' : 'Krótka przerwa w rozgrywce';
    }
    if ($('breakSub')) {
      $('breakSub').textContent = isManual
        ? `Zegar partii i stoper na karcie są zatrzymane • Runda ${state.round} (${sum.progressPct}% puli).`
        : `Zegar zatrzymany — rozegrano ${sum.stageCards} kart w tym etapie (${sum.progressPct}% całej puli).`;
    }
    if ($('btnBreakContinue')) {
      $('btnBreakContinue').textContent = isManual ? 'Wznów grę →' : 'Kontynuuj dalej →';
    }

    if ($('breakTime')) $('breakTime').textContent = formatElapsed(sum.totalDurationMs);
    if ($('breakStageCards')) $('breakStageCards').textContent = `${sum.stageDone}/${sum.stageCards}`;
    if ($('breakPace')) $('breakPace').textContent = sum.avgSecPerCard ? `${sum.avgSecPerCard}s` : '—';
    if ($('breakProgress')) $('breakProgress').textContent = `${sum.progressPct}%`;

    if ($('breakHighlightIcon')) $('breakHighlightIcon').textContent = sum.highlight.icon;
    if ($('breakHighlightTitle')) $('breakHighlightTitle').textContent = sum.highlight.title;
    if ($('breakHighlightText')) $('breakHighlightText').textContent = sum.highlight.text;

    const rankEl = $('breakRanking');
    if (rankEl) {
      rankEl.innerHTML = '';
      if (sum.miniRanking.length > 0) {
        sum.miniRanking.forEach((entry, idx) => {
          const row = document.createElement('div');
          row.className = 'score-row';
          const medal = idx === 0 && entry.score > 0 ? '👑' : `${idx + 1}.`;
          row.innerHTML = `
            <span>${medal} ${renderPlayerHTML(entry.player, 'inline')}</span>
            <span class="score-pts">${entry.score} pkt</span>
          `;
          rankEl.appendChild(row);
        });
      }
    }

    const pill = $('sessionTimerPill');
    if (pill) pill.textContent = '⏸ ' + formatElapsed(sum.totalDurationMs);

    if (FX) {
      FX.cascadeReveal(document.querySelectorAll('#breakPanel .summary-box, #breakPanel .score-row'), 50);
    }
  }

  function resumeFromBreakOrPause() {
    if (!state.isBreakOpen) return;
    if (Audio) Audio.click();

    const wasManual = state.isManualPause;
    state.isBreakOpen = false;
    state.isManualPause = false;
    updatePauseButtonUI();

    document.body.classList.remove('game-scrollable');
    if ($('gameWorkspace')) $('gameWorkspace').classList.remove('is-centered-panel');
    if ($('breakPanel')) $('breakPanel').style.display = 'none';

    if (wasManual) {
      if (Breaks) Breaks.resumeManualPause();
      const snap = state.currentThemeSnapshot;
      setTheme(snap.themeObj, snap.vignette, snap.moodId, false);
      if (state.pausedFromView === 'choice') {
        if ($('choicePanel')) $('choicePanel').style.display = 'flex';
        if ($('cardStage')) $('cardStage').style.display = 'none';
      } else {
        if ($('choicePanel')) $('choicePanel').style.display = 'none';
        if ($('cardStage')) $('cardStage').style.display = 'flex';
      }
      state.pausedFromView = null;
      const pill = $('sessionTimerPill');
      if (pill && Breaks) pill.textContent = '⏱ ' + formatElapsed(Breaks.getActiveElapsedMs());
      updateMetaBar();
    } else {
      if (Breaks) Breaks.resumeNextStage();
      nextTurn();
    }
  }

  function toggleManualPause() {
    if (!document.body.classList.contains('in-game') || state.isSummaryOpen || state.isExitingCard) return;
    if (state.pendingPenalty) return;

    if (state.isBreakOpen) {
      resumeFromBreakOrPause();
    } else {
      openBreakOrPauseScreen(true);
    }
  }

  /* ========================================================================
     PODSUMOWANIE KOŃCOWE PARTII
     ======================================================================== */

  function showSummaryScreen(endedEarly = false) {
    stopCardTimers();
    stopSessionClock();
    if (Breaks) Breaks.pauseClock();

    state.isSummaryOpen = true;
    state.isBreakOpen = false;
    state.isManualPause = false;
    updatePauseButtonUI();

    document.body.classList.add('game-scrollable');
    if ($('gameWorkspace')) $('gameWorkspace').classList.add('is-centered-panel');

    if ($('choicePanel')) $('choicePanel').style.display = 'none';
    if ($('cardStage')) $('cardStage').style.display = 'none';
    if ($('breakPanel')) $('breakPanel').style.display = 'none';
    if ($('emptyDeckPanel')) $('emptyDeckPanel').style.display = 'block';
    if ($('btnHoldEnd')) $('btnHoldEnd').style.display = 'none';
    if ($('btnPause')) $('btnPause').style.display = 'none';

    setTheme(null, '', 'summary');
    if (Audio) Audio.summaryFanfare();
    if (FX) FX.summaryCelebration();

    if ($('summaryHeading')) {
      $('summaryHeading').textContent = endedEarly ? 'Partia zakończona!' : 'Koniec talii — podsumowanie!';
    }
    if ($('summarySub')) {
      $('summarySub').textContent = endedEarly
        ? `Zakończono wcześniej — w talii zostało jeszcze ${state.pool.length} kart.`
        : 'Wszystkie karty z wybranej puli zostały rozegrane!';
    }

    const elapsedMs = Breaks ? Breaks.getActiveElapsedMs() : 0;
    const elapsedSec = Math.max(1, Math.floor(elapsedMs / 1000));
    if ($('sumTime')) $('sumTime').textContent = formatElapsed(elapsedMs);
    if ($('sumPlayed')) $('sumPlayed').textContent = String(state.playedCount);
    if ($('sumPace')) $('sumPace').textContent = state.playedCount > 0 ? `${Math.max(1, Math.round(elapsedSec / state.playedCount))}s` : '—';
    if ($('sumStreak')) $('sumStreak').textContent = String(state.bestStreak);

    const winnerEl = $('summaryWinner');
    const rankingEl = $('summaryRanking');
    const awardsEl = $('awardsGrid');
    if (rankingEl) rankingEl.innerHTML = '';
    if (awardsEl) awardsEl.innerHTML = '';

    if (state.players.length > 0) {
      const sorted = [...state.players].sort((a, b) => (state.scores[b.name] || 0) - (state.scores[a.name] || 0));
      const bestPts = state.scores[sorted[0].name] || 0;

      if (state.settings.scoring === 'on') {
        const winners = sorted.filter(p => (state.scores[p.name] || 0) === bestPts);
        if (winnerEl) {
          winnerEl.style.display = 'block';
          winnerEl.innerHTML = bestPts > 0
            ? `👑 Zwycięzca partii: ${winners.map(w => renderPlayerHTML(w, 'inline')).join(', ')} (${bestPts} pkt)`
            : '👑 Remis — nikt nie zakończył partii na plusie.';
        }

        sorted.forEach((p, idx) => {
          const st = ensurePlayerStat(p.name);
          const row = document.createElement('div');
          row.className = 'score-row';
          const medal = idx === 0 && bestPts > 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : `${idx + 1}.`));
          const penNote = st.penalties > 0 ? ` • ${st.penalties} kar` : '';
          row.innerHTML = `
            <span>${medal} ${renderPlayerHTML(p, 'inline')} <small style="color:var(--text-muted);">(${st.totalDone} zalicz. / ${st.skipped} odrzuc.${penNote})</small></span>
            <span class="score-pts">${state.scores[p.name] || 0} pkt</span>
          `;
          if (rankingEl) rankingEl.appendChild(row);
        });
      } else if (winnerEl) {
        winnerEl.style.display = 'none';
      }

      const awards = [];
      const statsEntries = state.players.map(p => ({ player: p, name: p.name, ...ensurePlayerStat(p.name) }));

      const bravest = [...statsEntries].sort((a, b) => b.courageScore - a.courageScore)[0];
      if (bravest && bravest.courageScore > 0) {
        awards.push({
          icon: '🦁',
          title: 'Najbardziej odważny',
          player: bravest.player,
          reason: bravest.hardDone > 0
            ? `Zaliczył(a) ${bravest.hardDone} trudnych kart (16+/18+) i zdobył(a) najwyższy wskaźnik odwagi.`
            : `Najchętniej podejmował(a) się wyzwań i trudniejszych kart (${bravest.totalDone} zaliczonych).`
        });
      }

      const champW = [...statsEntries].sort((a, b) => b.doneW - a.doneW)[0];
      if (champW && champW.doneW > 0) {
        awards.push({
          icon: '⚡',
          title: 'Mistrz Wyzwań',
          player: champW.player,
          reason: `Wykonał(a) najwięcej wyzwań w tej partii (${champW.doneW}).`
        });
      }

      const champP = [...statsEntries].sort((a, b) => b.doneP - a.doneP)[0];
      if (champP && champP.doneP > 0) {
        awards.push({
          icon: '💬',
          title: 'Szczery do bólu',
          player: champP.player,
          reason: `Odpowiedział(a) na najwięcej pytań (${champP.doneP}).`
        });
      }

      const penaltyKing = [...statsEntries].sort((a, b) => b.penalties - a.penalties)[0];
      if (penaltyKing && penaltyKing.penalties > 0) {
        awards.push({
          icon: '🎲',
          title: 'Kolekcjoner Kar',
          player: penaltyKing.player,
          reason: `Wziął/wzięła na klatę najwięcej kar za odrzucenia (${penaltyKing.penalties}).`
        });
      } else {
        const cautious = [...statsEntries].sort((a, b) => b.skipped - a.skipped)[0];
        if (cautious && cautious.skipped > 0) {
          awards.push({
            icon: '🛡️',
            title: 'Najbardziej ostrożny',
            player: cautious.player,
            reason: `Odrzucił(a) najwięcej kart w trakcie gry (${cautious.skipped}).`
          });
        }
      }

      awards.forEach(a => {
        const card = document.createElement('div');
        card.className = 'award-card';
        card.innerHTML = `
          <div class="award-top"><span>${a.icon}</span><span>${escapeHtml(a.title)}</span></div>
          <div class="award-player">${renderPlayerHTML(a.player, 'inline')}</div>
          <div class="award-reason">${escapeHtml(a.reason)}</div>
        `;
        if (awardsEl) awardsEl.appendChild(card);
      });
    } else if (winnerEl) {
      winnerEl.style.display = 'none';
    }

    if (FX) {
      FX.cascadeReveal(document.querySelectorAll('#emptyDeckPanel .summary-box, #emptyDeckPanel .award-card, #emptyDeckPanel .score-row'), 65);
    }
  }

  /* ========================================================================
     START, WYJŚCIE I PĘTLA TUR ROZGRYWKI
     ======================================================================== */

  function buildPool() {
    const list = [];
    state.selectedDecks.forEach(id => {
      (state.parsedDecks[id] || []).forEach(c => list.push({ ...c }));
    });
    state.pool = shuffle(list);
    state.initialPoolSize = state.pool.length;
    state.eventPool = shuffle(state.parsedEvents.map(e => ({ ...e })));
  }

  function startGame() {
    if (Audio) Audio.gameStart();
    buildPool();
    state.scores = {};
    state.playerStats = {};
    state.pausedPlayers = {};
    state.activeRules = [];
    state.history = [];
    state.playedCount = 0;
    state.lastTurnWasEvent = false;
    state.isExitingCard = false;
    state.isSummaryOpen = false;
    state.isBreakOpen = false;
    state.isManualPause = false;
    state.pausedFromView = null;

    state.players.forEach(p => {
      state.scores[p.name] = 0;
      ensurePlayerStat(p.name);
    });

    state.currentPlayerIndex = 0;
    state.round = 1;
    state.streak = 0;
    state.bestStreak = 0;

    document.body.classList.add('in-game');
    document.body.classList.remove('game-scrollable');
    if ($('gameWorkspace')) $('gameWorkspace').classList.remove('is-centered-panel');
    if ($('screenLobby')) $('screenLobby').classList.remove('active');
    if ($('screenGame')) $('screenGame').classList.add('active');
    if ($('breakPanel')) $('breakPanel').style.display = 'none';
    if ($('emptyDeckPanel')) $('emptyDeckPanel').style.display = 'none';

    if ($('btnPause')) $('btnPause').style.display = 'inline-flex';
    if ($('btnHoldEnd')) $('btnHoldEnd').style.display = 'inline-flex';
    if ($('btnInGameSettings')) $('btnInGameSettings').style.display = 'inline-flex';
    if ($('btnHistory')) $('btnHistory').style.display = 'inline-flex';
    if ($('btnScore')) {
      $('btnScore').style.display = (state.settings.scoring === 'on' && state.players.length > 0) ? 'inline-flex' : 'none';
    }
    updatePauseButtonUI();

    renderActiveRules();
    startSessionClock();
    nextTurn(true);
  }

  function exitToMenu() {
    stopCardTimers();
    stopSessionClock();
    if (state.penaltySpinHandle) {
      state.penaltySpinHandle.cancel();
      state.penaltySpinHandle = null;
    }
    state.pendingPenalty = null;
    state.isSummaryOpen = false;
    state.isBreakOpen = false;
    state.isManualPause = false;
    state.pausedFromView = null;

    closeModal('modalPenaltyReveal');
    setTheme(null, '', 'lobby');

    document.body.classList.remove('in-game', 'game-scrollable');
    if ($('gameWorkspace')) $('gameWorkspace').classList.remove('is-centered-panel');
    if ($('screenGame')) $('screenGame').classList.remove('active');
    if ($('screenLobby')) $('screenLobby').classList.add('active');
    if ($('btnPause')) $('btnPause').style.display = 'none';
    if ($('btnHoldEnd')) $('btnHoldEnd').style.display = 'none';
    if ($('btnInGameSettings')) $('btnInGameSettings').style.display = 'none';
    if ($('btnHistory')) $('btnHistory').style.display = 'none';
    if ($('btnScore')) $('btnScore').style.display = 'none';
    updatePauseButtonUI();
  }

  function stopCardTimers() {
    state.timerIntervals.forEach(id => clearInterval(id));
    state.timerIntervals = [];
  }

  function advancePlayerIndex() {
    if (state.players.length === 0) return;
    if (state.settings.turnMode === 'random') {
      let nextIdx = Math.floor(Math.random() * state.players.length);
      if (state.players.length > 1 && nextIdx === state.currentPlayerIndex) {
        nextIdx = (nextIdx + 1) % state.players.length;
      }
      state.currentPlayerIndex = nextIdx;
    } else {
      state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
    }
  }

  function proceedAfterTurn() {
    if (state.pool.length > 0 && Breaks && Breaks.shouldTriggerBreak(state.pool.length)) {
      openBreakOrPauseScreen(false);
      return;
    }
    nextTurn();
  }

  function nextTurn(isFirst = false) {
    stopCardTimers();
    state.isFlipped = false;
    state.isExitingCard = false;
    state.secretRevealed = false;
    if (FX) FX.resetCardTilt(true);

    if (!isFirst) {
      state.activeRules.forEach(r => r.left--);
      const expired = state.activeRules.filter(r => r.left <= 0);
      state.activeRules = state.activeRules.filter(r => r.left > 0);
      if (expired.length > 0) showToast('📜 Jedna z globalnych zasad właśnie wygasła!');
      renderActiveRules();

      advancePlayerIndex();
      state.round++;

      if (state.players.length > 1) {
        let guard = 0;
        while (guard < state.players.length) {
          const pName = getActivePlayerName();
          if (state.pausedPlayers[pName] > 0) {
            state.pausedPlayers[pName]--;
            showToast(`⏸️ ${pName} pauzuje tę turę!`);
            advancePlayerIndex();
            guard++;
          } else {
            break;
          }
        }
        if (guard >= state.players.length) state.pausedPlayers = {};
      }
    }

    const activePlayerObj = getActivePlayerObj();
    if ($('activePlayerName')) $('activePlayerName').innerHTML = renderPlayerHTML(activePlayerObj, 'turn');
    if ($('roundLabel')) $('roundLabel').textContent = 'Runda ' + state.round;
    if ($('cardsLeftLabel')) $('cardsLeftLabel').textContent = 'Pozostało: ' + state.pool.length;
    updateMetaBar();

    if (state.pool.length === 0) {
      showSummaryScreen(false);
      return;
    }

    if ($('emptyDeckPanel')) $('emptyDeckPanel').style.display = 'none';
    if ($('breakPanel')) $('breakPanel').style.display = 'none';

    const chance = Events ? Events.getChanceForMode(state.settings.eventsMode) : 0;
    if (!isFirst && chance > 0 && !state.lastTurnWasEvent && state.parsedEvents.length > 0 && Math.random() < chance) {
      if (state.eventPool.length === 0) {
        state.eventPool = shuffle(state.parsedEvents.map(e => ({ ...e })));
      }
      state.lastTurnWasEvent = true;
      drawEventCard();
      return;
    }

    state.lastTurnWasEvent = false;

    if (state.settings.cardMode === 'choose') {
      const pCount = state.pool.filter(c => c.type === 'P').length;
      const wCount = state.pool.filter(c => c.type === 'W').length;
      if ($('countP')) $('countP').textContent = 'Dostępnych: ' + pCount;
      if ($('countW')) $('countW').textContent = 'Dostępnych: ' + wCount;
      if ($('btnPickP')) {
        $('btnPickP').disabled = pCount === 0;
        $('btnPickP').style.opacity = pCount === 0 ? 0.35 : 1;
      }
      if ($('btnPickW')) {
        $('btnPickW').disabled = wCount === 0;
        $('btnPickW').style.opacity = wCount === 0 ? 0.35 : 1;
      }

      if ($('choicePanel')) $('choicePanel').style.display = 'flex';
      if ($('cardStage')) $('cardStage').style.display = 'none';
      setTheme(null, '', 'lobby');
    } else {
      drawCard('ANY');
    }
  }

  /* ========================================================================
     RENDEROWANIE KARTY, TAJNYCH KART I PRZYCISKÓW AKCJI (W TYM LOCK -3 PKT)
     ======================================================================== */

  function renderFormattedCardText(card, playerObj, targetObj) {
    const playerHtml = renderPlayerHTML(playerObj, 'card-player');
    const targetHtml = renderPlayerHTML(targetObj, 'card-target');

    const formatted = escapeHtml(card.text)
      .replace(/\{gracz\}/gi, playerHtml)
      .replace(/\{cel\}/gi, targetHtml);

    if ($('frontCardText')) $('frontCardText').innerHTML = formatted;

    const rerollBtn = $('btnRerollTarget');
    if (rerollBtn) {
      const hasCel = /\{cel\}/i.test(card.text);
      const canReroll = hasCel && state.players.filter(p => p.name !== playerObj.name).length > 1;
      rerollBtn.style.display = canReroll ? 'inline-block' : 'none';
    }
  }

  function applySecretState(card, playerObj) {
    const shield = $('secretShield');
    const textEl = $('frontCardText');
    const rerollBtn = $('btnRerollTarget');
    const evWidget = $('eventWidget');
    const timerWrap = $('timerWrap');
    const hideBtn = $('btnHideSecret');

    if (card.secret && !state.secretRevealed) {
      if ($('secretShieldDesc')) {
        $('secretShieldDesc').innerHTML =
          `Nie pokazuj ekranu innym i nie czytaj na głos! Tylko ${renderPlayerHTML(playerObj, 'inline')} patrzy na treść.`;
      }
      if (shield) shield.style.display = 'flex';
      if (textEl) textEl.style.display = 'none';
      if (rerollBtn) rerollBtn.style.display = 'none';
      if (evWidget) evWidget.style.display = 'none';
      if (timerWrap) timerWrap.style.display = 'none';
      if (hideBtn) hideBtn.style.display = 'none';
    } else {
      if (shield) shield.style.display = 'none';
      if (textEl) textEl.style.display = 'block';
      renderFormattedCardText(card, playerObj, state.currentTarget);
      if (card.isEvent && evWidget && evWidget.children.length > 0) evWidget.style.display = 'flex';
      if (card.timer > 0 && card.eventType !== 'BOMB' && timerWrap) timerWrap.style.display = 'flex';
      if (hideBtn) hideBtn.style.display = card.secret ? 'inline-block' : 'none';
    }
  }

  function refreshActionBarButtons() {
    const card = state.currentCard;
    const actionBar = $('actionBar');
    const btnSkip = $('btnSkip');
    const btnDone = $('btnDone');
    if (!card || !actionBar || !btnSkip || !btnDone) return;

    const scoringActive = state.settings.scoring === 'on' && state.players.length > 0;
    const penaltiesActive = Penalties && Penalties.isEnabled();
    const lockCost = (Events && Events.LOCK_PENALTY_POINTS) || 3;

    btnSkip.classList.remove('act-skip-danger');

    if (card.isEvent) {
      if (card.eventType === 'LOCK') {
        // Wyzwanie wysokiego ryzyka — można odrzucić za dużą karę (-3 pkt + mocna kara)
        actionBar.classList.remove('single');
        btnSkip.style.display = 'block';
        btnSkip.classList.add('act-skip-danger');
        if (scoringActive && penaltiesActive) {
          btnSkip.textContent = `Odrzucam (-${lockCost} pkt + kara)`;
        } else if (scoringActive) {
          btnSkip.textContent = `Odrzucam (-${lockCost} pkt)`;
        } else if (penaltiesActive) {
          btnSkip.textContent = 'Odrzucam (Mocna kara)';
        } else {
          btnSkip.textContent = 'Odrzucam';
        }
        btnDone.textContent = scoringActive ? 'Wykonane +1' : 'Wykonane →';
      } else if (card.eventType === 'DOUBLE') {
        if (scoringActive || penaltiesActive) {
          actionBar.classList.remove('single');
          btnSkip.style.display = 'block';
          btnSkip.textContent = scoringActive && penaltiesActive
            ? 'Odrzucam (-1 + kara)'
            : (scoringActive ? 'Odrzucam (-1 pkt)' : 'Odrzucam (Kara)');
          btnDone.textContent = scoringActive ? 'Wykonane (+2 pkt)' : 'Wykonane →';
        } else {
          actionBar.classList.add('single');
          btnSkip.style.display = 'none';
          btnDone.textContent = 'Gotowe — następna karta →';
        }
      } else if (card.eventType === 'RULE') {
        actionBar.classList.add('single');
        btnSkip.style.display = 'none';
        btnDone.textContent = `Aktywuj zasadę (${card.rounds} r.) →`;
      } else if (card.eventType === 'PAUSE') {
        actionBar.classList.add('single');
        btnSkip.style.display = 'none';
        btnDone.textContent = `Pauzuj gracza (${card.rounds} tury) →`;
      } else {
        actionBar.classList.add('single');
        btnSkip.style.display = 'none';
        btnDone.textContent = 'Gotowe — następna karta →';
      }
    } else if (scoringActive || penaltiesActive) {
      actionBar.classList.remove('single');
      btnSkip.style.display = 'block';
      btnSkip.textContent = penaltiesActive ? 'Odrzucam (Kara)' : 'Odrzucam';
      if (scoringActive) {
        btnDone.textContent = card.type === 'W' ? 'Wykonane +1' : 'Odpowiedziane +1';
      } else {
        btnDone.textContent = card.type === 'W' ? 'Wykonane →' : 'Odpowiedziane →';
      }
    } else {
      actionBar.classList.add('single');
      btnSkip.style.display = 'none';
      btnDone.textContent = 'Następna karta →';
    }
  }

  function prepareCardView(card, themeObj, meta) {
    state.currentCard = card;
    const playerObj = getActivePlayerObj();
    const targetObj = getRandomTargetObj(playerObj);
    state.currentTarget = targetObj;

    setTheme(themeObj, meta.vignette, meta.moodId);
    if (Audio) Audio.cardDraw();

    if ($('cardsLeftLabel')) $('cardsLeftLabel').textContent = 'Pozostało: ' + state.pool.length;
    updateMetaBar();

    if ($('choicePanel')) $('choicePanel').style.display = 'none';
    if ($('cardStage')) $('cardStage').style.display = 'flex';

    const scene = $('cardScene');
    if (scene) {
      scene.className = 'card-scene';
      if (FX && FX.isFull()) {
        void scene.offsetWidth;
        scene.classList.add(meta.enterClass);
      }
    }

    if ($('cardInner')) $('cardInner').classList.remove('flipped');
    if ($('actionBar')) $('actionBar').classList.remove('visible');

    if ($('backSecretPill')) $('backSecretPill').style.display = card.secret ? 'inline-block' : 'none';
    if ($('backEmblem')) $('backEmblem').textContent = meta.icon;
    if ($('backDeckName')) $('backDeckName').textContent = meta.backTitle;
    if ($('backTypePill')) $('backTypePill').textContent = meta.typeLabel;
    if ($('backTapHint')) {
      $('backTapHint').textContent = card.secret
        ? `Podaj telefon: ${playerObj.name} — dotknij, aby otworzyć`
        : 'Dotknij kartę, aby odkryć';
    }

    const backAge = $('backAgeTag');
    const frontAge = $('frontAgeTag');
    if (meta.badgeText) {
      if (backAge) {
        backAge.className = `deck-age ${meta.badgeClass} back-age-tag`;
        backAge.textContent = meta.badgeText;
        backAge.style.display = 'inline-block';
      }
      if (frontAge) {
        frontAge.className = `deck-age ${meta.badgeClass}`;
        frontAge.textContent = meta.badgeText;
        frontAge.style.display = 'inline-block';
      }
    } else {
      if (backAge) backAge.style.display = 'none';
      if (frontAge) frontAge.style.display = 'none';
    }

    if ($('frontDeckPill')) $('frontDeckPill').textContent = meta.icon + ' ' + meta.frontDeckLabel;
    const typePill = $('frontTypePill');
    if (typePill) {
      typePill.textContent = meta.typeLabel;
      typePill.className = 'pill pill-type-' + card.type;
    }
    if ($('frontFooterLeft')) $('frontFooterLeft').textContent = meta.footerLeft;
    if ($('frontRoundTag')) $('frontRoundTag').textContent = '#' + state.round;

    renderFormattedCardText(card, playerObj, targetObj);

    const evWidget = $('eventWidget');
    if (card.isEvent && Events && evWidget) {
      Events.renderEventWidget(card, evWidget, {
        players: state.players,
        activePlayer: playerObj,
        targetPlayer: targetObj,
        scores: state.scores,
        scoringOn: state.settings.scoring === 'on',
        playNote: Audio ? Audio.playNote : null,
        showToast,
        escapeHtml,
        sceneEl: scene,
        registerTimer: (id) => state.timerIntervals.push(id),
        onScoresChanged: () => updateMetaBar()
      });
    } else if (evWidget) {
      evWidget.innerHTML = '';
      evWidget.style.display = 'none';
    }

    const timerWrap = $('timerWrap');
    const timerBtn = $('cardTimerBtn');
    const timerBar = $('timerBarFill');
    if (timerBtn) timerBtn.className = 'timer-btn';
    if (timerBar) {
      timerBar.style.width = '100%';
      timerBar.style.background = 'var(--accent)';
    }

    if (card.timer > 0 && card.eventType !== 'BOMB' && timerWrap && timerBtn) {
      timerWrap.style.display = 'flex';
      timerBtn.textContent = `⏱️ ${card.timer}s — Start`;
      timerBtn.dataset.sec = card.timer;
      timerBtn.dataset.running = '0';
    } else if (timerWrap) {
      timerWrap.style.display = 'none';
    }

    refreshActionBarButtons();
    applySecretState(card, playerObj);
  }

  function drawCard(wantedType) {
    let idx = -1;
    const activeName = getActivePlayerName();

    if (isLowestPlayerAssisted(activeName)) {
      let bestLevel = Infinity;
      state.pool.forEach((c, i) => {
        if (wantedType !== 'ANY' && c.type !== wantedType) return;
        const deck = DECKS.find(d => d.id === c.deckId);
        const lvl = deck ? deck.level : 99;
        if (lvl < bestLevel) {
          bestLevel = lvl;
          idx = i;
        }
      });
    }

    if (idx === -1) {
      idx = wantedType === 'ANY' ? 0 : state.pool.findIndex(c => c.type === wantedType);
    }
    if (idx === -1) return;

    const card = state.pool.splice(idx, 1)[0];
    const deck = DECKS.find(d => d.id === card.deckId) || DECKS[0];

    prepareCardView(card, deck, {
      icon: deck.icon,
      backTitle: deck.name,
      frontDeckLabel: deck.name,
      typeLabel: card.type === 'P' ? 'Pytanie' : 'Wyzwanie',
      badgeText: deck.age || '',
      badgeClass: deck.age === '18+' ? 'deck-age-18' : 'deck-age-16',
      enterClass: 'enter-' + deck.id,
      vignette: deck.id === 'hardcore' ? 'fx-hardcore' : (deck.id === 'dorosli' ? 'fx-dorosli' : ''),
      moodId: deck.id,
      footerLeft: `Karcianka • Poziom ${deck.level}`
    });
  }

  function drawEventCard() {
    const card = state.eventPool.shift();
    const evMeta = Events.EVENT_TYPES[card.eventType];
    prepareCardView(card, evMeta, {
      icon: evMeta.icon,
      backTitle: 'Karta Zdarzenia',
      frontDeckLabel: evMeta.name,
      typeLabel: evMeta.badge,
      badgeText: 'SPECJALNA',
      badgeClass: 'deck-age-ev',
      enterClass: 'enter-event',
      vignette: 'fx-event',
      moodId: 'event',
      footerLeft: `Zdarzenie • ${evMeta.name}`
    });
  }

  function flipCurrentCard() {
    if (state.isFlipped || state.isExitingCard || !state.currentCard) return;
    state.isFlipped = true;
    const card = state.currentCard;
    const scene = $('cardScene');

    if (card.isEvent && Events) {
      Events.playEventRevealSound(card.eventType, Audio ? Audio.playNote : null);
      Events.playEventRevealFX(card.eventType, scene);
    } else {
      const deck = DECKS.find(d => d.id === card.deckId);
      if (Audio) Audio.revealDeck(card.deckId);
      if (FX) FX.revealDeck(card.deckId, deck ? deck.color : '#e5e7eb', scene);
    }

    if (FX && FX.isFull() && navigator.vibrate) {
      if (card.deckId === 'dorosli' || card.isEvent) navigator.vibrate([40, 35, 65]);
      else if (card.deckId === 'hardcore') navigator.vibrate([35, 25, 45]);
      else navigator.vibrate(18);
    }

    if ($('cardInner')) $('cardInner').classList.add('flipped');
    if (FX && FX.isFull() && scene) {
      if (card.deckId === 'hardcore') scene.classList.add('reveal-hardcore');
      if (card.deckId === 'dorosli') scene.classList.add('reveal-dorosli');
    }

    if (!card.secret) {
      const delay = FX && FX.isOff() ? 0 : (FX && FX.isReduced() ? 110 : 250);
      setTimeout(() => {
        if ($('actionBar')) $('actionBar').classList.add('visible');
      }, delay);
    }
  }

  function recordHistory(card, playerName, statusLabel) {
    if (!card) return;
    const targetName = state.currentTarget ? state.currentTarget.name : 'ktoś inny';
    const plainText = card.text
      .replace(/\{gracz\}/gi, playerName)
      .replace(/\{cel\}/gi, targetName);
    state.history.unshift({
      round: state.round,
      player: playerName,
      text: plainText,
      status: statusLabel
    });
    if (state.history.length > 12) state.history.pop();
  }

  function handleDone() {
    if (state.isExitingCard || !state.currentCard) return;
    state.isExitingCard = true;

    const card = state.currentCard;
    const pObj = getActivePlayerObj();
    const p = pObj.name;
    const scoringActive = state.settings.scoring === 'on' && state.players.length > 0;
    const pStat = state.players.length > 0 ? ensurePlayerStat(p) : null;
    const scene = $('cardScene');
    let burstColor = '#f3f4f6';
    let gainedPts = 0;

    state.playedCount++;
    state.streak++;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;

    if (card.isEvent) {
      const evMeta = Events && Events.EVENT_TYPES[card.eventType];
      burstColor = evMeta ? evMeta.color : '#fbbf24';
      if (pStat) {
        pStat.eventsDone++;
        pStat.totalDone++;
        pStat.courageScore += (card.eventType === 'DOUBLE' || card.eventType === 'LOCK') ? 5 : 3;
      }

      if (card.eventType === 'RULE') {
        state.activeRules.push({ text: card.text, left: card.rounds });
        renderActiveRules();
        showToast(`📜 Globalna zasada aktywna przez ${card.rounds} rundy!`);
      } else if (card.eventType === 'PAUSE' && state.players.length > 1) {
        state.pausedPlayers[p] = (state.pausedPlayers[p] || 0) + card.rounds;
        showToast(`⏸️ ${p} pauzuje przez ${card.rounds} tury!`);
      } else if (card.eventType === 'DOUBLE' && scoringActive) {
        state.scores[p] = (state.scores[p] || 0) + 2;
        gainedPts = 2;
      } else if (card.eventType === 'LOCK' && scoringActive) {
        state.scores[p] = (state.scores[p] || 0) + 1;
        gainedPts = 1;
      }
      recordHistory(card, p, 'Wykonane');
      if (Audio) Audio.outcome('E', true, state.streak);
    } else {
      const deck = DECKS.find(d => d.id === card.deckId);
      burstColor = deck ? deck.color : '#f3f4f6';
      if (scoringActive) {
        state.scores[p] = (state.scores[p] || 0) + 1;
        gainedPts = 1;
      }
      if (pStat) {
        pStat.totalDone++;
        if (card.type === 'W') pStat.doneW++;
        else pStat.doneP++;
        const lvl = deck ? deck.level : 1;
        pStat.courageScore += lvl + (card.type === 'W' ? 1 : 0);
        if (lvl >= 5) pStat.hardDone++;
      }
      recordHistory(card, p, 'Wykonane');
      if (Audio) Audio.outcome(card.type, true, state.streak);
    }

    if (Breaks) {
      Breaks.recordTurn({ playerName: p, accepted: true, isEvent: card.isEvent, penaltyTaken: false });
    }

    updateMetaBar(true);

    if (FX) {
      FX.cardOutcome(true, burstColor, card.type === 'W' || card.isEvent, scene);
      if (gainedPts > 0) FX.floatText(`+${gainedPts} pkt`, burstColor, $('btnDone'));
      if (state.streak === 3 || state.streak === 5 || (state.streak >= 10 && state.streak % 5 === 0)) {
        FX.showStreakBanner(state.streak);
        if (Audio) Audio.streakMilestone(state.streak);
      }
    }

    if (FX) {
      FX.animateCardExit(scene, true, () => proceedAfterTurn());
    } else {
      proceedAfterTurn();
    }
  }

  function handleSkip() {
    if (state.isExitingCard || !state.currentCard) return;
    state.isExitingCard = true;

    const card = state.currentCard;
    const pObj = getActivePlayerObj();
    const targetObj = state.currentTarget;
    const p = pObj.name;
    const scene = $('cardScene');
    const scoringActive = state.settings.scoring === 'on' && state.players.length > 0;
    const isLock = Boolean(card.isEvent && card.eventType === 'LOCK');
    const lockCost = (Events && Events.LOCK_PENALTY_POINTS) || 3;

    state.playedCount++;
    state.streak = 0;

    if (state.players.length > 0) {
      ensurePlayerStat(p).skipped++;
    }

    let historyStatus = Penalties && Penalties.isEnabled() ? 'Odrzucone (Kara)' : 'Odrzucone';

    if (isLock) {
      if (scoringActive) {
        state.scores[p] = (state.scores[p] || 0) - lockCost;
        if (FX) {
          FX.floatText(`-${lockCost} pkt 🔒`, '#ef4444', $('btnSkip'));
          FX.shake('medium');
        }
        showToast(`🔒 ${p} odrzuca wyzwanie wysokiego ryzyka (-${lockCost} pkt)!`);
        historyStatus = `Odrzucone (-${lockCost} pkt)`;
      } else {
        showToast(`🔒 ${p} odrzuca wyzwanie wysokiego ryzyka!`);
      }
    } else if (card.isEvent && card.eventType === 'DOUBLE' && scoringActive) {
      state.scores[p] = (state.scores[p] || 0) - 1;
      if (FX) FX.floatText('-1 pkt', '#ef4444', $('btnSkip'));
      showToast(`${p} traci 1 punkt za odrzucenie podwójnej stawki!`);
      historyStatus = 'Odrzucone (-1 pkt)';
    }

    recordHistory(card, p, historyStatus);
    updateMetaBar();
    if (Audio) Audio.outcome(isLock ? 'W' : card.type, false, 0);
    if (FX) FX.cardOutcome(false, '#ef4444', isLock, scene);

    const finalizeSkip = () => {
      triggerPenaltyFlow(
        card,
        pObj,
        targetObj,
        (penaltyTaken) => {
          if (penaltyTaken && state.players.length > 0) {
            ensurePlayerStat(p).penalties++;
          }
          if (Breaks) {
            Breaks.recordTurn({ playerName: p, accepted: false, isEvent: card.isEvent, penaltyTaken });
          }
          proceedAfterTurn();
        },
        isLock ? { forceTiered: true, forceTier: 'heavy' } : null
      );
    };

    if (FX) {
      FX.animateCardExit(scene, false, finalizeSkip);
    } else {
      finalizeSkip();
    }
  }

  /* ========================================================================
     EDYTOR PLIKÓW .TXT (PANEL KART)
     ======================================================================== */

  function updatePanelEditorUI() {
    const isEv = state.activePanelDeck === 'zdarzenia';
    const qaType = $('qaType');
    const banner = $('panelInfoBanner');
    const ta = $('panelTextarea');
    if (!qaType || !banner || !ta) return;

    if (isEv) {
      qaType.innerHTML = `
        <option value="ALL">ALL | Dla wszystkich</option>
        <option value="LOCK">LOCK | Wysokie ryzyko (-3 pkt za odrzucenie)</option>
        <option value="ABCD">ABCD | Ankieta (|| A ; B ; C)</option>
        <option value="VOTE">VOTE | Głosowanie</option>
        <option value="RULE">RULE | Zasada ([3r])</option>
        <option value="PAUSE">PAUSE | Pauza ([2r])</option>
        <option value="STEAL">STEAL | Kradzież pkt</option>
        <option value="DOUBLE">DOUBLE | Podwójna stawka</option>
        <option value="BOMB">BOMB | Bomba ([18s])</option>
      `;
      banner.innerHTML = `Format <b>zdarzenia.txt</b>: <b>TYP | Treść</b> (np. <b>RULE | [3r] ...</b> albo <b>ABCD | Pytanie || A ; B ; C ; D</b>). Działają też znaczniki <b>{gracz}</b>, <b>{cel}</b>, <b>[20s]</b> i <b>[tajne]</b>.`;
      ta.value = state.rawEvents || '';
    } else {
      qaType.innerHTML = `
        <option value="P">P | Pytanie</option>
        <option value="W">W | Wyzwanie</option>
      `;
      banner.innerHTML = `Jedna linijka = jedna karta. Zacznij od <b>P |</b> (Pytanie) lub <b>W |</b> (Wyzwanie).<br>Znaczniki: <b>{gracz}</b>, <b>{cel}</b>, <b>[30s]</b> (stoper) oraz <b>[tajne]</b> (ukrywa ekran przed resztą graczy).`;
      ta.value = state.rawDecks[state.activePanelDeck] || '';
    }
  }

  function renderPanelTabs() {
    const tabs = $('panelTabs');
    if (!tabs) return;
    tabs.innerHTML = '';
    const allTabs = [
      ...DECKS.map(d => ({ id: d.id, label: `${d.icon} ${d.name}` })),
      { id: 'zdarzenia', label: '⚡ Zdarzenia' }
    ];
    allTabs.forEach(t => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (state.activePanelDeck === t.id ? ' active' : '');
      btn.textContent = t.label;
      btn.onclick = () => {
        state.activePanelDeck = t.id;
        if (Audio) Audio.click();
        renderPanelTabs();
        updatePanelEditorUI();
      };
      tabs.appendChild(btn);
    });
  }

  global.insertTag = function (tag) {
    const inp = $('qaText');
    if (!inp) return;
    inp.value = (inp.value ? inp.value + ' ' : '') + tag + ' ';
    inp.focus();
  };

  /* ========================================================================
     PODPIĘCIE ZDARZEŃ INTERFEJSU
     ======================================================================== */

  function bindAllEvents() {
    document.querySelectorAll('#ageFilterBar .age-filter-btn').forEach(btn => {
      btn.onclick = () => {
        if (Audio) Audio.click();
        document.querySelectorAll('#ageFilterBar .age-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.ageFilter;
        if (mode === 'all') {
          DECKS.forEach(d => state.selectedDecks.add(d.id));
        } else if (mode === 'no18') {
          DECKS.forEach(d => {
            if (d.age === '18+') state.selectedDecks.delete(d.id);
            else state.selectedDecks.add(d.id);
          });
        } else if (mode === 'safe') {
          DECKS.forEach(d => {
            if (d.age) state.selectedDecks.delete(d.id);
            else state.selectedDecks.add(d.id);
          });
        }
        renderDecksGrid();
      };
    });

    if ($('btnAddPlayer')) $('btnAddPlayer').onclick = addPlayerFromQuickInput;
    if ($('playerInput')) {
      $('playerInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') addPlayerFromQuickInput();
      });
    }
    if ($('btnAdvancedPlayers')) {
      $('btnAdvancedPlayers').onclick = () => {
        if (Audio) Audio.click();
        openAdvancedPlayersModal(null);
      };
    }

    if ($('advPlayerName')) {
      $('advPlayerName').addEventListener('input', e => {
        state.advDraft.name = e.target.value;
        updateAdvPreview();
      });
      $('advPlayerName').addEventListener('keydown', e => {
        if (e.key === 'Enter') saveAdvPlayer();
      });
    }
    if ($('advCustomEmoji')) {
      $('advCustomEmoji').addEventListener('input', e => {
        state.advDraft.emoji = e.target.value.trim();
        updateAdvPreview();
      });
    }
    if ($('advCustomColor')) {
      $('advCustomColor').addEventListener('input', e => {
        state.advDraft.color = e.target.value;
        updateAdvPreview();
      });
    }
    if ($('btnAdvSavePlayer')) $('btnAdvSavePlayer').onclick = saveAdvPlayer;
    if ($('btnAdvCancelEdit')) {
      $('btnAdvCancelEdit').onclick = () => {
        if (Audio) Audio.click();
        resetAdvDraft();
        renderAdvEditorControls();
      };
    }

    document.querySelectorAll('.seg-control').forEach(ctrl => {
      const key = ctrl.dataset.setting;
      if (!key) return;
      ctrl.querySelectorAll('.seg-btn').forEach(btn => {
        btn.onclick = () => {
          const val = btn.dataset.val;
          if (Audio) Audio.click();
          if (key === 'animMode' && FX) {
            FX.setMode(val);
          } else if (key === 'penaltiesEnabled' && Penalties) {
            Penalties.setEnabled(val === 'on');
          } else if (key === 'breakMode' && Breaks) {
            Breaks.setBreakMode(val);
          } else {
            state.settings[key] = val;
            saveSettings();
          }
          syncAllSettingsUI();
        };
      });
    });

    if ($('btnOpenPenaltyConfig')) {
      $('btnOpenPenaltyConfig').onclick = () => { if (Audio) Audio.click(); openPenaltyConfigurator(); };
    }
    if ($('btnOpenPenaltyConfigDrawer')) {
      $('btnOpenPenaltyConfigDrawer').onclick = () => {
        if (Audio) Audio.click();
        closeDrawer('drawerSettings');
        openPenaltyConfigurator();
      };
    }
    document.querySelectorAll('#penaltyTierSeg .seg-btn').forEach(btn => {
      btn.onclick = () => {
        if (Penalties) Penalties.setScaleMode(btn.dataset.val);
        if (Audio) Audio.click();
        renderPenaltyConfigurator();
        syncAllSettingsUI();
      };
    });
    document.querySelectorAll('#penaltyRerollSeg .seg-btn').forEach(btn => {
      btn.onclick = () => {
        if (Penalties) Penalties.setAllowReroll(btn.dataset.val === 'on');
        if (Audio) Audio.click();
        renderPenaltyConfigurator();
      };
    });
    if ($('btnPresetsAll')) {
      $('btnPresetsAll').onclick = () => { Penalties.selectAllPresets(); if (Audio) Audio.click(); renderPenaltyConfigurator(); syncAllSettingsUI(); };
    }
    if ($('btnPresetsDefaults')) {
      $('btnPresetsDefaults').onclick = () => { Penalties.resetToDefaults(); if (Audio) Audio.click(); renderPenaltyConfigurator(); syncAllSettingsUI(); };
    }
    if ($('btnPresetsNone')) {
      $('btnPresetsNone').onclick = () => { Penalties.clearAllPresets(); if (Audio) Audio.click(); renderPenaltyConfigurator(); syncAllSettingsUI(); };
    }
    if ($('btnAddCustomPenalty')) $('btnAddCustomPenalty').onclick = handleAddCustomPenalties;
    if ($('customPenaltyInput')) {
      $('customPenaltyInput').addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleAddCustomPenalties();
        }
      });
    }

    if ($('btnRerollPenalty')) {
      $('btnRerollPenalty').onclick = () => {
        if (Audio) Audio.rerollTarget();
        runPenaltySpinOnce();
      };
    }
    if ($('btnAcceptPenalty')) {
      $('btnAcceptPenalty').onclick = () => {
        if (Audio) Audio.click();
        closeModal('modalPenaltyReveal');
        const cb = state.pendingPenalty && state.pendingPenalty.afterDoneCb;
        state.pendingPenalty = null;
        if (cb) cb(true);
      };
    }

    if ($('btnSound')) {
      $('btnSound').onclick = () => {
        if (Audio) Audio.toggleEnabled();
        updateSoundUI();
      };
    }
    if ($('btnFullscreen')) $('btnFullscreen').onclick = toggleFullscreen;
    if ($('btnPause')) $('btnPause').onclick = toggleManualPause;
    if ($('btnSidebarPause')) $('btnSidebarPause').onclick = toggleManualPause;
    if ($('btnStart')) $('btnStart').onclick = startGame;

    if ($('btnInGameSettings')) {
      $('btnInGameSettings').onclick = () => {
        if (Audio) Audio.click();
        syncAllSettingsUI();
        openDrawer('drawerSettings');
      };
    }

    if ($('btnHistory')) {
      $('btnHistory').onclick = () => {
        if (Audio) Audio.click();
        const list = $('historyList');
        if (list) {
          list.innerHTML = '';
          if (state.history.length === 0) {
            list.innerHTML = '<div style="font-size:0.84rem;color:var(--text-muted);">Brak rozegranych kart w tej partii.</div>';
          } else {
            state.history.forEach(item => {
              const div = document.createElement('div');
              div.className = 'history-item';
              div.innerHTML = `
                <div class="history-top">
                  <span>Runda #${item.round} • ${renderPlayerHTML(item.player, 'inline')}</span>
                  <span>${escapeHtml(item.status)}</span>
                </div>
                <div class="history-text">${escapeHtml(item.text)}</div>
              `;
              list.appendChild(div);
            });
          }
        }
        openModal('modalHistory');
      };
    }

    if ($('btnScore')) {
      $('btnScore').onclick = () => {
        if (Audio) Audio.click();
        const list = $('scoreList');
        if (list) {
          list.innerHTML = '';
          const sorted = [...state.players].sort((a, b) => (state.scores[b.name] || 0) - (state.scores[a.name] || 0));
          sorted.forEach((p, i) => {
            const row = document.createElement('div');
            row.className = 'score-row';
            const medal = i === 0 && (state.scores[p.name] || 0) > 0 ? '👑 ' : `${i + 1}. `;
            const pausedTag = state.pausedPlayers[p.name] > 0
              ? ` <small style="color:var(--text-muted);">(pauza: ${state.pausedPlayers[p.name]}r)</small>`
              : '';
            row.innerHTML = `<span>${medal}${renderPlayerHTML(p, 'inline')}${pausedTag}</span><span class="score-pts">${state.scores[p.name] || 0} pkt</span>`;
            list.appendChild(row);
          });
        }
        openModal('modalScore');
      };
    }

    const holdBtn = $('btnHoldEnd');
    if (holdBtn) {
      let holdTimer = null;
      const startHold = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        holdBtn.classList.add('holding');
        if (Audio) Audio.startHoldEnd(1.2);
        if (FX) FX.setHoldTension(true);
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          holdBtn.classList.remove('holding');
          if (Audio) Audio.stopHoldEnd();
          if (FX) FX.setHoldTension(false);
          if (Audio) Audio.click();
          openModal('modalEndConfirm');
        }, 1200);
      };
      const cancelHold = () => {
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        holdBtn.classList.remove('holding');
        if (Audio) Audio.stopHoldEnd();
        if (FX) FX.setHoldTension(false);
      };
      holdBtn.addEventListener('pointerdown', startHold);
      holdBtn.addEventListener('pointerup', cancelHold);
      holdBtn.addEventListener('pointerleave', cancelHold);
      holdBtn.addEventListener('pointercancel', cancelHold);
    }

    if ($('btnConfirmEndNow')) {
      $('btnConfirmEndNow').onclick = () => {
        closeModal('modalEndConfirm');
        showSummaryScreen(true);
      };
    }

    if ($('btnPickP')) $('btnPickP').onclick = () => { if (Audio) Audio.click(); drawCard('P'); };
    if ($('btnPickW')) $('btnPickW').onclick = () => { if (Audio) Audio.click(); drawCard('W'); };
    if ($('btnPickAny')) $('btnPickAny').onclick = () => { if (Audio) Audio.click(); drawCard('ANY'); };

    if ($('cardScene')) {
      $('cardScene').addEventListener('click', flipCurrentCard);
      if (FX) FX.bindCardInteractive($('cardScene'), $('cardTiltWrap'));
    }

    if ($('btnRevealSecret')) {
      $('btnRevealSecret').addEventListener('click', (e) => {
        e.stopPropagation();
        state.secretRevealed = true;
        if (Audio) Audio.secretUnlock();
        applySecretState(state.currentCard, getActivePlayerObj());
        if (FX) FX.secretUnlockEffect($('frontCardText'));
        if ($('actionBar')) $('actionBar').classList.add('visible');
      });
    }

    if ($('btnHideSecret')) {
      $('btnHideSecret').addEventListener('click', (e) => {
        e.stopPropagation();
        state.secretRevealed = false;
        if (Audio) Audio.secretHide();
        applySecretState(state.currentCard, getActivePlayerObj());
      });
    }

    if ($('btnRerollTarget')) {
      $('btnRerollTarget').addEventListener('click', (e) => {
        e.stopPropagation();
        if (!state.currentCard) return;
        const playerObj = getActivePlayerObj();
        const prevName = state.currentTarget ? state.currentTarget.name : null;
        state.currentTarget = getRandomTargetObj(playerObj, prevName);
        if (Audio) Audio.rerollTarget();
        renderFormattedCardText(state.currentCard, playerObj, state.currentTarget);
      });
    }

    // Stoper karty — automatycznie zamarza podczas ręcznej pauzy
    if ($('cardTimerBtn')) {
      $('cardTimerBtn').addEventListener('click', (e) => {
        e.stopPropagation();
        const btn = e.currentTarget;
        const barFill = $('timerBarFill');
        if (btn.dataset.running === '1') return;
        const total = parseInt(btn.dataset.sec, 10);
        let left = total;
        btn.dataset.running = '1';
        btn.classList.add('running');
        btn.textContent = `⏱️ ${left}s`;
        if (Audio) Audio.click();

        const iv = setInterval(() => {
          if (Breaks && Breaks.isPaused()) return;
          left--;
          if (barFill) barFill.style.width = Math.max(0, (left / total) * 100) + '%';

          if (left > 0) {
            btn.textContent = `⏱️ ${left}s`;
            if (left <= 5) {
              btn.classList.add('urgent');
              if (barFill) barFill.style.background = '#fb923c';
              if (Audio) Audio.timerTick(true);
            }
          } else {
            clearInterval(iv);
            btn.classList.remove('running', 'urgent');
            btn.classList.add('done');
            if (barFill) {
              barFill.style.width = '0%';
              barFill.style.background = '#ef4444';
            }
            btn.textContent = 'Koniec czasu';
            if (Audio) Audio.timerAlarm();
            if (FX && FX.isFull()) FX.shake('light');
            if (FX && !FX.isOff() && navigator.vibrate) navigator.vibrate([120, 60, 120]);
          }
        }, 1000);
        state.timerIntervals.push(iv);
      });
    }

    if ($('btnDone')) $('btnDone').onclick = handleDone;
    if ($('btnSkip')) $('btnSkip').onclick = handleSkip;

    if ($('btnBreakContinue')) $('btnBreakContinue').onclick = resumeFromBreakOrPause;
    if ($('btnBreakEnd')) {
      $('btnBreakEnd').onclick = () => {
        if (Audio) Audio.click();
        openModal('modalEndConfirm');
      };
    }
    if ($('btnReshuffle')) $('btnReshuffle').onclick = startGame;
    if ($('btnSummaryMenu')) $('btnSummaryMenu').onclick = exitToMenu;

    if ($('btnPanel')) {
      $('btnPanel').onclick = () => {
        if (Audio) Audio.click();
        renderPanelTabs();
        updatePanelEditorUI();
        openModal('modalPanel');
      };
    }
    if ($('btnQaAdd')) {
      $('btnQaAdd').onclick = () => {
        const text = $('qaText').value.trim();
        if (!text) return;
        const line = `${$('qaType').value} | ${$('qaTimer').value}${text}`;
        const ta = $('panelTextarea');
        ta.value = (ta.value.trim() ? ta.value.trim() + '\n' : '') + line;
        $('qaText').value = '';
        ta.scrollTop = ta.scrollHeight;
        if (Audio) Audio.click();
        showToast('Dodano na dół listy — kliknij „Zapisz u siebie”.');
      };
    }
    if ($('btnSaveLocal')) {
      $('btnSaveLocal').onclick = () => {
        const id = state.activePanelDeck;
        const content = $('panelTextarea').value;
        if (id === 'zdarzenia') {
          state.rawEvents = content;
          state.parsedEvents = Events ? Events.parseEventsText(content) : [];
          localStorage.setItem('karcianka_deck_zdarzenia', content);
        } else {
          state.rawDecks[id] = content;
          state.parsedDecks[id] = parseDeckText(content, id);
          localStorage.setItem('karcianka_deck_' + id, content);
          renderDecksGrid();
        }
        syncAllSettingsUI();
        if (Audio) Audio.toggle(true);
        showToast('Zapisano — nowe karty działają od razu.');
      };
    }
    if ($('btnCopyTxt')) {
      $('btnCopyTxt').onclick = async () => {
        const content = $('panelTextarea').value;
        const fileName = state.activePanelDeck === 'zdarzenia'
          ? 'zdarzenia.txt'
          : (DECKS.find(d => d.id === state.activePanelDeck)?.file || 'karty.txt');
        try {
          await navigator.clipboard.writeText(content);
        } catch (e) {
          $('panelTextarea').select();
          document.execCommand('copy');
        }
        showToast(`Skopiowano zawartość pliku ${fileName}.`);
      };
    }
    if ($('btnDownloadTxt')) {
      $('btnDownloadTxt').onclick = () => {
        const fileName = state.activePanelDeck === 'zdarzenia'
          ? 'zdarzenia.txt'
          : (DECKS.find(d => d.id === state.activePanelDeck)?.file || 'karty.txt');
        const blob = new Blob([$('panelTextarea').value], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(a.href);
      };
    }
    if ($('btnResetDeck')) {
      $('btnResetDeck').onclick = async () => {
        localStorage.removeItem('karcianka_deck_' + state.activePanelDeck);
        await loadAllDecks(false);
        updatePanelEditorUI();
        showToast('Przywrócono oryginalny plik z serwera.');
      };
    }

    document.querySelectorAll('.modal-backdrop').forEach(bg => {
      bg.addEventListener('click', e => {
        if (e.target === bg && bg.id !== 'modalPenaltyReveal') {
          bg.classList.remove('open');
        }
      });
    });
    document.querySelectorAll('.drawer-backdrop').forEach(bg => {
      bg.addEventListener('click', e => {
        if (e.target === bg) bg.classList.remove('open');
      });
    });

    // Skróty klawiszowe na komputerze: Esc (zamknij modal), Spacja (odkryj kartę), P (pauza)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open, .drawer-backdrop.open').forEach(el => {
          if (el.id !== 'modalPenaltyReveal') el.classList.remove('open');
        });
        return;
      }
      if (hasAnyModalOpen() || e.target.closest('input, textarea, select, button')) return;

      if (e.code === 'Space') {
        const stage = $('cardStage');
        if (stage && stage.style.display !== 'none' && !state.isFlipped && !state.isBreakOpen) {
          e.preventDefault();
          flipCurrentCard();
        }
      } else if ((e.key === 'p' || e.key === 'P') && document.body.classList.contains('in-game') && !state.isSummaryOpen) {
        e.preventDefault();
        toggleManualPause();
      }
    });
  }

  function boot() {
    observeExternalThemes();
    if (FX) FX.init();
    bindAllEvents();
    bindAllSettingDescriptions();
    updateSoundUI();
    updateFullscreenUI();
    updatePauseButtonUI();
    syncAllSettingsUI();
    renderPlayers();
    loadAllDecks();
    global.__KARCIANKA_APP_READY__ = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
