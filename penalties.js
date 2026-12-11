/* ==========================================================================
   KARCIANKA — Etap 4: System kar za odrzucenie + Przerwy etapowe i zegar sesji
   Plik: penalties.js
   Eksportuje:
   - window.KarciankaPenalties (presety kar, tryb wspólny/poziomowy, własne
     kary z filtrem z players.js, ruletka losowania z audio.js i fx.js)
   - window.KarciankaBreaks (przerwy czasowe i tryb Auto, zegar sesji z pauzą,
     statystyki etapowe i dane mini-podsumowania)
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_PENALTIES_KEY = 'karcianka_penalties_v1';
  const STORAGE_BREAK_KEY = 'karcianka_break_mode_v1';

  /* ------------------------------------------------------------------------
     KONFIGURACJA POZIOMÓW TRUDNOŚCI KAR I GRUP PRESETÓW
     (Podział na grupy służy wyłącznie do wygodnego wyboru w konfiguratorze;
      w samej rozgrywce wyświetla się czysta treść wylosowanej kary)
     ------------------------------------------------------------------------ */

  const TIERS = {
    light: {
      id: 'light',
      label: 'Lekkie',
      icon: '🧊',
      color: '#2dd4bf',
      decks: ['chill', 'impreza'],
      desc: 'Dla kategorii „Na rozgrzewkę” i „Domówka”.'
    },
    medium: {
      id: 'medium',
      label: 'Średnie',
      icon: '⚡',
      color: '#fb923c',
      decks: ['szczere', 'pary'],
      desc: 'Dla kategorii „Szczere rozmowy”, „W parach” i standardowych zdarzeń.'
    },
    heavy: {
      id: 'heavy',
      label: 'Mocne',
      icon: '🔥',
      color: '#fb7185',
      decks: ['hardcore', 'dorosli'],
      desc: 'Dla kategorii „Mocne akcje 16+”, „Tylko dla dorosłych 18+” i ostrych zdarzeń.'
    }
  };

  const PRESET_GROUPS = [
    {
      id: 'universal',
      label: 'Uniwersalne',
      icon: '🌍',
      desc: 'Działają wszędzie — bez żadnych rekwizytów i niezależnie od miejsca.'
    },
    {
      id: 'home',
      label: 'W domu',
      icon: '🏠',
      desc: 'Dopasowane do gry na kanapie, przy stole lub na domówce.'
    },
    {
      id: 'outdoor',
      label: 'Na dworze / w plenerze',
      icon: '🌲',
      desc: 'Na ławeczkę, ognisko, działkę, spacer albo wyjazd.'
    },
    {
      id: 'party',
      label: 'Imprezowe / towarzyskie',
      icon: '🥂',
      desc: 'Z elementami napojów (z alternatywą bezalkoholową), muzyki i ekipy.'
    }
  ];

  // Rozbudowana baza 41 gotowych, uniwersalnych i grywalnych kar
  const PRESETS = [
    // === UNIWERSALNE ===
    { id: 'u_l1', group: 'universal', tier: 'light', text: 'Przez 2 kolejne tury mówisz o sobie wyłącznie w trzeciej osobie.' },
    { id: 'u_l2', group: 'universal', tier: 'light', text: 'Zrób 10 przysiadów albo wytrzymaj 15 sekund w pozycji krzesełka.' },
    { id: 'u_l3', group: 'universal', tier: 'light', text: 'Przez najbliższą minutę mów przesadnie oficjalnym, poważnym tonem jak na rozprawie.' },
    { id: 'u_l4', group: 'universal', tier: 'light', text: 'Powiedz szczery, krótki komplement osobie siedzącej najbliżej Ciebie.' },
    { id: 'u_l5', group: 'universal', tier: 'light', text: 'Przez 2 pełne rundy nie możesz użyć słów „tak” ani „nie”.' },

    { id: 'u_m1', group: 'universal', tier: 'medium', text: 'Przez 2 rundy każde Twoje zdanie musi kończyć się słowem „szefie”.' },
    { id: 'u_m2', group: 'universal', tier: 'medium', text: 'Zrób 15 pompek albo 30 sekund deski (planka).' },
    { id: 'u_m3', group: 'universal', tier: 'medium', text: 'Przez najbliższą rundę nie możesz się uśmiechnąć ani zaśmiać — jeśli pękniesz, robisz kolejne zadanie bez marudzenia.' },
    { id: 'u_m4', group: 'universal', tier: 'medium', text: 'Oddaj {cel} prawo wyboru, jaką kartę (Pytanie czy Wyzwanie) weźmiesz w swojej kolejnej turze.' },
    { id: 'u_m5', group: 'universal', tier: 'medium', text: 'Opowiedz w 20 sekund swoją najbardziej żenującą historię ze szkoły lub z pracy.' },

    { id: 'u_h1', group: 'universal', tier: 'heavy', text: 'Grupa wymyśla dla Ciebie nowe przezwisko — musisz na nie reagować do końca partii.' },
    { id: 'u_h2', group: 'universal', tier: 'heavy', text: 'Wyślij na czat ze znajomymi samo zdanie „Musimy poważnie porozmawiać” i nie tłumacz tego przez 3 minuty.' },
    { id: 'u_h3', group: 'universal', tier: 'heavy', text: 'Przez 3 rundy mówisz wyłącznie szeptem — każda głośna wpadka resetuje licznik.' },
    { id: 'u_h4', group: 'universal', tier: 'heavy', text: 'Pokaż grupie ostatnie 3 zdjęcia z galerii w telefonie (z pominięciem prywatnych dokumentów).' },

    // === W DOMU ===
    { id: 'h_l1', group: 'home', tier: 'light', text: 'Przynieś wszystkim chętnym coś do picia albo uzupełnij puste szklanki.' },
    { id: 'h_l2', group: 'home', tier: 'light', text: 'Przez 2 rundy siedzisz na podłodze zamiast na krześle lub kanapie.' },
    { id: 'h_l3', group: 'home', tier: 'light', text: 'Zrób 15-sekundową reklamę losowego przedmiotu z pokoju w stylu telezakupów.' },

    { id: 'h_m1', group: 'home', tier: 'medium', text: 'Przez 2 rundy utrzymuj na głowie lekki przedmiot (np. podkładkę albo serwetkę) tak, żeby nie spadł.' },
    { id: 'h_m2', group: 'home', tier: 'medium', text: 'Zamień się miejscem z {cel} i na 2 rundy załóż jedną wybraną przez niego/nią rzecz (np. bluzę lub czapkę).' },
    { id: 'h_m3', group: 'home', tier: 'medium', text: 'Pokaż grupie ostatnie 5 wyszukiwań na YouTube albo w przeglądarce.' },

    { id: 'h_h1', group: 'home', tier: 'heavy', text: 'Włącz losowy utwór wybrany przez {cel} i zaśpiewaj cały refren na głos bez wyciszania.' },
    { id: 'h_h2', group: 'home', tier: 'heavy', text: 'Pozwól {cel} ustawić Ci na 10 minut śmieszną tapetę na ekranie blokady telefonu.' },
    { id: 'h_h3', group: 'home', tier: 'heavy', text: 'Zrób 45 sekund deski na środku pokoju, podczas gdy reszta odlicza głośno każdą sekundę.' },

    // === NA DWORZE / W PLENERZE ===
    { id: 'o_l1', group: 'outdoor', tier: 'light', text: 'Podbiegnij do najbliższego drzewa lub słupka, dotknij go i wróć w mniej niż 10 sekund.' },
    { id: 'o_l2', group: 'outdoor', tier: 'light', text: 'Przez najbliższą pełną rundę stoisz zamiast siedzieć.' },
    { id: 'o_l3', group: 'outdoor', tier: 'light', text: 'W 15 sekund wymień 7 rzeczy widocznych wokół Was na jedną literę wybraną przez {cel}.' },

    { id: 'o_m1', group: 'outdoor', tier: 'medium', text: 'Zrób 15 pajacyków w pełnym skupieniu, licząc głośno od tyłu od 15 do 1.' },
    { id: 'o_m2', group: 'outdoor', tier: 'medium', text: 'Przejdź bezpiecznie 15 kroków tyłem (pod okiem grupy) i wróć normalnym krokiem.' },
    { id: 'o_m3', group: 'outdoor', tier: 'medium', text: 'Zaimprowizuj przez 20 sekund poważną prognozę pogody na żywo z miejsca, w którym właśnie jesteście.' },

    { id: 'o_h1', group: 'outdoor', tier: 'heavy', text: 'Krzyknij w powietrze nieszkodliwe hasło wybrane przez grupę (np. „Kocham pierogi!”) z pełnym przekonaniem.' },
    { id: 'o_h2', group: 'outdoor', tier: 'heavy', text: 'Zrób 20 przysiadów z wyskokiem albo wytrzymaj 30 sekund na jednej nodze z zamkniętymi oczami.' },
    { id: 'o_h3', group: 'outdoor', tier: 'heavy', text: 'Nagraj 10-sekundowe dramatyczne podsumowanie tego spotkania głosem lektora filmowego i puść wszystkim.' },

    // === IMPREZOWE / TOWARZYSKIE ===
    { id: 'p_l1', group: 'party', tier: 'light', text: 'Wznieś krótki, poważny toast na cześć osoby siedzącej naprzeciwko (czymkolwiek pijesz).' },
    { id: 'p_l2', group: 'party', tier: 'light', text: 'Weź symbolicznego łyka swojego napoju i oddaj {cel} prawo wyboru następnej piosenki.' },
    { id: 'p_l3', group: 'party', tier: 'light', text: 'Przez 2 rundy trzymasz swój kubek, butelkę lub szklankę wyłącznie słabszą ręką.' },

    { id: 'p_m1', group: 'party', tier: 'medium', text: 'Podwójny łyk napoju (albo 10 przysiadów, jeśli nie pijesz) i szczera odpowiedź na jedno szybkie pytanie od {cel}.' },
    { id: 'p_m2', group: 'party', tier: 'medium', text: 'Przez 2 rundy zanim cokolwiek powiesz, musisz stuknąć się szklanką albo przybić żółwika z osobą obok.' },
    { id: 'p_m3', group: 'party', tier: 'medium', text: 'Zatańcz przez 15 sekund do lecącej muzyki albo do rytmu wyklaskanego przez ekipę.' },

    { id: 'p_h1', group: 'party', tier: 'heavy', text: 'Duża kolejka ze swojego napoju (albo 25 przysiadów dla niepijących) — bez żadnego negocjowania.' },
    { id: 'p_h2', group: 'party', tier: 'heavy', text: 'Pozwól {cel} wybrać piosenkę, do której przez 20 sekund robisz pełny playback z mimiką i gestami.' },
    { id: 'p_h3', group: 'party', tier: 'heavy', text: 'Wypij łyka swojego napoju bez użycia rąk (w bezpieczny sposób ustalony przez ekipę).' }
  ];

  // Domyślny pakiet startowy — wszystkie uniwersalne, żeby po włączeniu od razu działało sensownie wszędzie
  const DEFAULT_PRESET_IDS = PRESETS.filter(p => p.group === 'universal').map(p => p.id);

  let config = {
    enabled: false,
    scaleMode: 'shared', // 'shared' | 'tiered'
    allowReroll: true,
    selectedPresets: [...DEFAULT_PRESET_IDS],
    customPenalties: [] // { id, text, tier: 'all' | 'light' | 'medium' | 'heavy' }
  };

  let recentPenaltyIds = [];

  function escapeHtml(str) {
    if (global.KarciankaPlayers && typeof global.KarciankaPlayers.escapeHtml === 'function') {
      return global.KarciankaPlayers.escapeHtml(str);
    }
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function makeCustomId() {
    return 'cp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function sanitizeTier(tier, allowAll) {
    if (tier === 'light' || tier === 'medium' || tier === 'heavy') return tier;
    if (allowAll && tier === 'all') return 'all';
    return allowAll ? 'all' : 'medium';
  }

  function loadConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_PENALTIES_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return config;

      const validPresetSet = new Set(PRESETS.map(p => p.id));
      const selected = Array.isArray(raw.selectedPresets)
        ? raw.selectedPresets.filter(id => validPresetSet.has(id))
        : [...DEFAULT_PRESET_IDS];

      const custom = Array.isArray(raw.customPenalties)
        ? raw.customPenalties
            .filter(item => item && typeof item.text === 'string' && item.text.trim())
            .map(item => ({
              id: typeof item.id === 'string' && item.id ? item.id : makeCustomId(),
              text: item.text.trim().slice(0, 160),
              tier: sanitizeTier(item.tier, true)
            }))
        : [];

      config = {
        enabled: Boolean(raw.enabled),
        scaleMode: raw.scaleMode === 'tiered' ? 'tiered' : 'shared',
        allowReroll: raw.allowReroll !== false,
        selectedPresets: selected,
        customPenalties: custom
      };
    } catch (e) {
      // Zostaw domyślne ustawienia
    }
    return config;
  }

  function saveConfig() {
    try {
      localStorage.setItem(STORAGE_PENALTIES_KEY, JSON.stringify(config));
    } catch (e) {}
  }

  function getConfig() {
    return config;
  }

  function setEnabled(val) {
    config.enabled = Boolean(val);
    saveConfig();
    return config.enabled;
  }

  function isEnabled() {
    return config.enabled;
  }

  function setScaleMode(mode) {
    config.scaleMode = mode === 'tiered' ? 'tiered' : 'shared';
    saveConfig();
    return config.scaleMode;
  }

  function setAllowReroll(val) {
    config.allowReroll = Boolean(val);
    saveConfig();
    return config.allowReroll;
  }

  function isPresetSelected(presetId) {
    return config.selectedPresets.includes(presetId);
  }

  function togglePreset(presetId) {
    const idx = config.selectedPresets.indexOf(presetId);
    if (idx >= 0) {
      config.selectedPresets.splice(idx, 1);
    } else if (PRESETS.some(p => p.id === presetId)) {
      config.selectedPresets.push(presetId);
    }
    saveConfig();
    return idx === -1;
  }

  function setGroupSelection(groupId, shouldSelect) {
    const ids = PRESETS.filter(p => p.group === groupId).map(p => p.id);
    const current = new Set(config.selectedPresets);
    ids.forEach(id => {
      if (shouldSelect) current.add(id);
      else current.delete(id);
    });
    config.selectedPresets = Array.from(current);
    saveConfig();
  }

  function getGroupStats(groupId) {
    const groupPresets = PRESETS.filter(p => p.group === groupId);
    const selectedSet = new Set(config.selectedPresets);
    const selectedCount = groupPresets.filter(p => selectedSet.has(p.id)).length;
    return {
      total: groupPresets.length,
      selected: selectedCount,
      allSelected: groupPresets.length > 0 && selectedCount === groupPresets.length
    };
  }

  function selectAllPresets() {
    config.selectedPresets = PRESETS.map(p => p.id);
    saveConfig();
  }

  function clearAllPresets() {
    config.selectedPresets = [];
    saveConfig();
  }

  function resetToDefaults() {
    config.selectedPresets = [...DEFAULT_PRESET_IDS];
    config.scaleMode = 'shared';
    config.allowReroll = true;
    saveConfig();
  }

  function validateSinglePenalty(text) {
    if (global.KarciankaPlayers && typeof global.KarciankaPlayers.validatePenaltyText === 'function') {
      return global.KarciankaPlayers.validatePenaltyText(text);
    }
    const trimmed = String(text || '').trim();
    if (!trimmed) return { ok: false, reason: 'Treść kary nie może być pusta.' };
    if (trimmed.length > 160) return { ok: false, reason: 'Kara może mieć maksymalnie 160 znaków.' };
    return { ok: true, reason: '' };
  }

  function addCustomPenalties(rawInput, tier, options) {
    const opts = options || {};
    const splitCommas = opts.splitCommas !== false;
    const targetTier = sanitizeTier(tier, true);
    const source = String(rawInput || '').trim();

    if (!source) {
      return { added: [], rejected: [{ text: '', reason: 'Wpisz treść przynajmniej jednej kary.' }], duplicates: [] };
    }

    // Podział po nowych liniach i średnikach; dodatkowo po przecinkach jeśli włączony
    const splitter = splitCommas ? /[\r\n;,]+/ : /[\r\n;]+/;
    const chunks = source
      .split(splitter)
      .map(s => s.trim())
      .filter(Boolean);

    const existingTexts = new Set([
      ...config.customPenalties.map(c => c.text.toLowerCase()),
      ...PRESETS.map(p => p.text.toLowerCase())
    ]);

    const added = [];
    const rejected = [];
    const duplicates = [];

    chunks.forEach(chunk => {
      const check = validateSinglePenalty(chunk);
      if (!check.ok) {
        rejected.push({ text: chunk, reason: check.reason });
        return;
      }
      const key = chunk.toLowerCase();
      if (existingTexts.has(key)) {
        duplicates.push(chunk);
        return;
      }
      const item = {
        id: makeCustomId(),
        text: chunk,
        tier: targetTier
      };
      config.customPenalties.push(item);
      existingTexts.add(key);
      added.push(item);
    });

    if (added.length > 0) saveConfig();
    return { added, rejected, duplicates };
  }

  function removeCustomPenalty(id) {
    const idx = config.customPenalties.findIndex(c => c.id === id);
    if (idx === -1) return false;
    config.customPenalties.splice(idx, 1);
    saveConfig();
    return true;
  }

  function updateCustomPenaltyTier(id, nextTier) {
    const item = config.customPenalties.find(c => c.id === id);
    if (!item) return false;
    item.tier = sanitizeTier(nextTier, true);
    saveConfig();
    return true;
  }

  function clearCustomPenalties() {
    config.customPenalties = [];
    saveConfig();
  }

  function getAllActiveItems() {
    const selectedSet = new Set(config.selectedPresets);
    const fromPresets = PRESETS
      .filter(p => selectedSet.has(p.id))
      .map(p => ({ id: p.id, text: p.text, tier: p.tier, isCustom: false }));

    const fromCustom = config.customPenalties.map(c => ({
      id: c.id,
      text: c.text,
      tier: c.tier,
      isCustom: true
    }));

    return [...fromPresets, ...fromCustom];
  }

  function getCountsSummary() {
    const all = getAllActiveItems();
    const byTier = { light: 0, medium: 0, heavy: 0 };
    all.forEach(item => {
      if (item.tier === 'all') {
        byTier.light++;
        byTier.medium++;
        byTier.heavy++;
      } else if (byTier[item.tier] !== undefined) {
        byTier[item.tier]++;
      }
    });
    return {
      totalEnabled: all.length,
      presetCount: config.selectedPresets.length,
      customCount: config.customPenalties.length,
      byTier
    };
  }

  function getTierForCard(card, decksList) {
    if (!card) return 'medium';
    if (card.isEvent) {
      if (card.eventType === 'DOUBLE' || card.eventType === 'LOCK' || card.eventType === 'BOMB') {
        return 'heavy';
      }
      return 'medium';
    }
    const deck = Array.isArray(decksList) ? decksList.find(d => d.id === card.deckId) : null;
    const lvl = deck && deck.level ? deck.level : 2;
    if (lvl <= 2) return 'light';
    if (lvl <= 4) return 'medium';
    return 'heavy';
  }

  function getPoolForTier(tier) {
    const all = getAllActiveItems();
    if (all.length === 0) {
      return { items: [], effectiveTier: tier || 'medium', fallbackUsed: false };
    }

    if (config.scaleMode !== 'tiered') {
      return { items: all, effectiveTier: tier || 'medium', fallbackUsed: false };
    }

    const wanted = sanitizeTier(tier, false);
    const direct = all.filter(item => item.tier === wanted || item.tier === 'all');
    if (direct.length > 0) {
      return { items: direct, effectiveTier: wanted, fallbackUsed: false };
    }

    // Inteligentny fallback na najbliższy niepusty poziom, jeśli w danym poziomie nic nie zaznaczono
    const fallbackOrder = wanted === 'light'
      ? ['medium', 'heavy']
      : (wanted === 'heavy' ? ['medium', 'light'] : ['light', 'heavy']);

    for (let i = 0; i < fallbackOrder.length; i++) {
      const alt = fallbackOrder[i];
      const altPool = all.filter(item => item.tier === alt || item.tier === 'all');
      if (altPool.length > 0) {
        return { items: altPool, effectiveTier: alt, fallbackUsed: true };
      }
    }

    return { items: all, effectiveTier: wanted, fallbackUsed: true };
  }

  function drawPenalty(tier, excludeId) {
    const resolved = getPoolForTier(tier);
    const pool = resolved.items;
    if (pool.length === 0) {
      return { ok: false, empty: true, poolSize: 0 };
    }

    let candidates = pool;
    if (pool.length > 1 && excludeId) {
      const noSame = pool.filter(p => p.id !== excludeId);
      if (noSame.length > 0) candidates = noSame;
    }

    // Anty-powtórka z ostatnich losowań
    if (candidates.length > 1 && recentPenaltyIds.length > 0) {
      const fresh = candidates.filter(p => !recentPenaltyIds.includes(p.id));
      if (fresh.length > 0) candidates = fresh;
    }

    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    recentPenaltyIds.push(picked.id);
    const maxMemory = Math.min(8, Math.max(1, Math.floor(pool.length * 0.6)));
    while (recentPenaltyIds.length > maxMemory) recentPenaltyIds.shift();

    const metaTier = TIERS[resolved.effectiveTier] || TIERS.medium;
    return {
      ok: true,
      empty: false,
      id: picked.id,
      text: picked.text,
      isCustom: picked.isCustom,
      tier: resolved.effectiveTier,
      tierMeta: metaTier,
      fallbackUsed: resolved.fallbackUsed,
      poolSize: pool.length,
      canReroll: config.allowReroll && pool.length > 1
    };
  }

  function formatPenaltyHTML(text, activePlayer, targetPlayer) {
    const safe = escapeHtml(text);
    const playerHtml = (global.KarciankaPlayers && typeof global.KarciankaPlayers.renderPlayerHTML === 'function')
      ? global.KarciankaPlayers.renderPlayerHTML(activePlayer, { variant: 'card-player' })
      : `<span class="hl-player">${escapeHtml(activePlayer || 'Gracz')}</span>`;
    const targetHtml = (global.KarciankaPlayers && typeof global.KarciankaPlayers.renderPlayerHTML === 'function')
      ? global.KarciankaPlayers.renderPlayerHTML(targetPlayer, { variant: 'card-target' })
      : `<span class="hl-target">${escapeHtml(targetPlayer || 'ktoś z grupy')}</span>`;

    return safe
      .replace(/\{gracz\}/gi, playerHtml)
      .replace(/\{cel\}/gi, targetHtml);
  }

  // Ruletka losowania kary zsynchronizowana z KarciankaAudio i KarciankaFX
  function runRevealSpin(tier, excludeId, hooks) {
    const cb = hooks || {};
    const onTick = typeof cb.onTick === 'function' ? cb.onTick : () => {};
    const onComplete = typeof cb.onComplete === 'function' ? cb.onComplete : () => {};

    const finalPick = drawPenalty(tier, excludeId);
    if (!finalPick.ok) {
      onComplete(finalPick);
      return { cancel: () => {} };
    }

    const pool = getPoolForTier(tier).items;
    const fx = global.KarciankaFX;
    const audio = global.KarciankaAudio;
    const animMode = fx && typeof fx.getMode === 'function' ? fx.getMode() : 'full';

    if (animMode === 'off' || pool.length <= 1) {
      if (audio && audio.penaltyReveal) audio.penaltyReveal(finalPick.tier);
      if (fx && fx.penaltyReveal) fx.penaltyReveal(finalPick.tier, finalPick.tierMeta.color);
      onComplete(finalPick);
      return { cancel: () => {} };
    }

    const steps = animMode === 'reduced' ? 4 : 9;
    let step = 0;
    let timerId = null;
    let cancelled = false;

    function tick() {
      if (cancelled) return;
      step++;
      const ratio = step / steps;

      if (step < steps) {
        const sample = pool[Math.floor(Math.random() * pool.length)];
        onTick(sample.text, ratio);
        if (audio && audio.penaltySpinTick) audio.penaltySpinTick(ratio);
        // Zwalniający rytm ruletki (od 55 ms do 170 ms)
        const nextDelay = Math.round(52 + Math.pow(ratio, 2) * 125);
        timerId = setTimeout(tick, nextDelay);
      } else {
        if (audio && audio.penaltyReveal) audio.penaltyReveal(finalPick.tier);
        if (fx && fx.penaltyReveal) fx.penaltyReveal(finalPick.tier, finalPick.tierMeta.color);
        onComplete(finalPick);
      }
    }

    timerId = setTimeout(tick, 35);

    return {
      cancel: () => {
        cancelled = true;
        if (timerId) clearTimeout(timerId);
      }
    };
  }

  /* ========================================================================
     PRZERWY ETAPOWE I ZEGAR SESJI Z PAUZĄ (KarciankaBreaks)
     ======================================================================== */

  const BREAK_MODES = [
    { id: 'off', label: 'Wył.', desc: 'Gra toczy się bez przerw aż do końca talii lub ręcznego zakończenia.' },
    { id: 'auto', label: 'Auto', desc: 'Automatycznie dzieli partię na równe etapy dopasowane do wielkości wybranej puli i czasu.' },
    { id: '10', label: 'Co 10 min', desc: 'Krótka przerwa z mini-podsumowaniem co 10 minut aktywnej gry (zawsze między turami).' },
    { id: '15', label: 'Co 15 min', desc: 'Krótka przerwa z mini-podsumowaniem co 15 minut aktywnej gry (zawsze między turami).' },
    { id: '20', label: 'Co 20 min', desc: 'Krótka przerwa z mini-podsumowaniem co 20 minut aktywnej gry (zawsze między turami).' }
  ];

  function loadBreakMode() {
    const saved = localStorage.getItem(STORAGE_BREAK_KEY);
    return BREAK_MODES.some(m => m.id === saved) ? saved : 'auto';
  }

  let breakMode = loadBreakMode();

  const session = {
    startedAt: 0,
    pausedAt: 0,
    totalPausedMs: 0,
    initialPoolSize: 0,
    stageNumber: 1,
    stageStartedActiveMs: 0,
    stageCards: 0,
    stageDone: 0,
    stageSkipped: 0,
    stageEvents: 0,
    stagePenalties: 0,
    stagePlayerDone: {},
    stagePlayerSkip: {},
    stageBestStreak: 0,
    stageCurrentStreak: 0,
    breaksTaken: 0
  };

  function getBreakMode() {
    return breakMode;
  }

  function setBreakMode(mode) {
    if (!BREAK_MODES.some(m => m.id === mode)) return breakMode;
    breakMode = mode;
    try {
      localStorage.setItem(STORAGE_BREAK_KEY, breakMode);
    } catch (e) {}
    return breakMode;
  }

  function getAutoThreshold(poolSize) {
    const size = Math.max(0, Number(poolSize) || 0);
    if (size <= 14) return { cards: 8, minutes: 8 };
    if (size <= 30) return { cards: 12, minutes: 10 };
    if (size <= 60) return { cards: 16, minutes: 12 };
    return { cards: 20, minutes: 15 };
  }

  function startSession(initialPoolSize) {
    session.startedAt = Date.now();
    session.pausedAt = 0;
    session.totalPausedMs = 0;
    session.initialPoolSize = Math.max(0, Number(initialPoolSize) || 0);
    session.stageNumber = 1;
    session.stageStartedActiveMs = 0;
    session.breaksTaken = 0;
    resetStageCounters();
  }

  function resetStageCounters() {
    session.stageStartedActiveMs = getActiveElapsedMs();
    session.stageCards = 0;
    session.stageDone = 0;
    session.stageSkipped = 0;
    session.stageEvents = 0;
    session.stagePenalties = 0;
    session.stagePlayerDone = {};
    session.stagePlayerSkip = {};
    session.stageBestStreak = 0;
    session.stageCurrentStreak = 0;
  }

  function isPaused() {
    return session.pausedAt > 0;
  }

  function pauseClock() {
    if (!session.startedAt || session.pausedAt > 0) return;
    session.pausedAt = Date.now();
  }

  function resumeClock() {
    if (!session.pausedAt) return;
    session.totalPausedMs += Math.max(0, Date.now() - session.pausedAt);
    session.pausedAt = 0;
  }

  function getActiveElapsedMs() {
    if (!session.startedAt) return 0;
    const now = session.pausedAt > 0 ? session.pausedAt : Date.now();
    return Math.max(0, now - session.startedAt - session.totalPausedMs);
  }

  function getStageElapsedMs() {
    return Math.max(0, getActiveElapsedMs() - session.stageStartedActiveMs);
  }

  function recordTurn(info) {
    const d = info || {};
    const name = d.playerName || 'Gracz';
    session.stageCards++;
    if (d.isEvent) session.stageEvents++;

    if (d.accepted) {
      session.stageDone++;
      session.stagePlayerDone[name] = (session.stagePlayerDone[name] || 0) + 1;
      session.stageCurrentStreak++;
      if (session.stageCurrentStreak > session.stageBestStreak) {
        session.stageBestStreak = session.stageCurrentStreak;
      }
    } else {
      session.stageSkipped++;
      session.stagePlayerSkip[name] = (session.stagePlayerSkip[name] || 0) + 1;
      session.stageCurrentStreak = 0;
    }

    if (d.penaltyTaken) {
      session.stagePenalties++;
    }
  }

  function shouldTriggerBreak(remainingPoolCount) {
    if (breakMode === 'off') return false;
    // Nie robimy przerwy, gdy została 1–2 karty do pełnego końca partii
    if (remainingPoolCount < 3) return false;

    const stageMs = getStageElapsedMs();

    if (breakMode === 'auto') {
      const th = getAutoThreshold(session.initialPoolSize);
      if (session.stageCards < 4) return false;
      const hitCards = session.stageCards >= th.cards;
      const hitTime = stageMs >= th.minutes * 60 * 1000;
      return hitCards || hitTime;
    }

    const targetMin = parseInt(breakMode, 10);
    if (!targetMin || targetMin <= 0) return false;
    if (session.stageCards < 2) return false;
    return stageMs >= targetMin * 60 * 1000;
  }

  function getNextBreakHint(remainingPoolCount) {
    if (breakMode === 'off' || remainingPoolCount < 3) return '';
    if (breakMode === 'auto') {
      const th = getAutoThreshold(session.initialPoolSize);
      const cardsLeft = Math.max(1, th.cards - session.stageCards);
      const minsLeft = Math.max(1, Math.ceil((th.minutes * 60000 - getStageElapsedMs()) / 60000));
      return `Etap ${session.stageNumber} • przerwa za ~${Math.min(cardsLeft, remainingPoolCount)} kart lub ${minsLeft} min`;
    }
    const targetMin = parseInt(breakMode, 10) || 15;
    const minsLeft = Math.max(1, Math.ceil((targetMin * 60000 - getStageElapsedMs()) / 60000));
    return `Etap ${session.stageNumber} • przerwa za ~${minsLeft} min`;
  }

  function buildStageHighlight() {
    const doneEntries = Object.entries(session.stagePlayerDone).sort((a, b) => b[1] - a[1]);
    if (session.stageSkipped === 0 && session.stageCards >= 4) {
      return {
        icon: '🔥',
        title: 'Bezbłędny etap!',
        text: `Cała ekipa zaliczyła wszystkie ${session.stageDone} kart bez ani jednego odrzucenia.`
      };
    }
    if (session.stagePenalties >= 3) {
      return {
        icon: '🎲',
        title: 'Gorący etap kar',
        text: `W tym etapie padło aż ${session.stagePenalties} kar za odrzucone zadania.`
      };
    }
    if (doneEntries.length > 0 && doneEntries[0][1] >= 2) {
      return {
        icon: '⚡',
        title: 'MVP etapu',
        text: `${doneEntries[0][0]} zaliczył(a) najwięcej kart w tym etapie (${doneEntries[0][1]}).`
      };
    }
    if (session.stageEvents >= 2) {
      return {
        icon: '✨',
        title: 'Zwrot akcji',
        text: `W tym etapie trafiło się ${session.stageEvents} kart zdarzeń specjalnych.`
      };
    }
    return {
      icon: '☕',
      title: 'Chwila oddechu',
      text: 'Zegar partii jest zatrzymany — uzupełnijcie napoje i kliknijcie „Kontynuuj”, gdy będziecie gotowi.'
    };
  }

  function buildStageSummary(context) {
    const ctx = context || {};
    const totalMs = getActiveElapsedMs();
    const stageMs = getStageElapsedMs();
    const totalPlayed = Number(ctx.totalPlayed) || session.stageCards;
    const remaining = Number(ctx.remainingCards) || 0;
    const totalPool = Math.max(1, totalPlayed + remaining);
    const progressPct = Math.min(100, Math.round((totalPlayed / totalPool) * 100));
    const avgSec = totalPlayed > 0 ? Math.max(1, Math.round((totalMs / 1000) / totalPlayed)) : 0;

    let miniRanking = [];
    if (ctx.scoringOn && Array.isArray(ctx.players) && ctx.players.length > 0 && ctx.scores) {
      miniRanking = [...ctx.players]
        .map(p => {
          const name = typeof p === 'string' ? p : p.name;
          return { player: p, name, score: ctx.scores[name] || 0 };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    }

    return {
      stageNumber: session.stageNumber,
      stageDurationMs: stageMs,
      totalDurationMs: totalMs,
      stageCards: session.stageCards,
      stageDone: session.stageDone,
      stageSkipped: session.stageSkipped,
      stageEvents: session.stageEvents,
      stagePenalties: session.stagePenalties,
      stageBestStreak: session.stageBestStreak,
      totalPlayed,
      remainingCards: remaining,
      progressPct,
      avgSecPerCard: avgSec,
      bestStreak: Number(ctx.bestStreak) || session.stageBestStreak,
      currentStreak: Number(ctx.currentStreak) || 0,
      highlight: buildStageHighlight(),
      miniRanking
    };
  }

  function enterBreak() {
    pauseClock();
    session.breaksTaken++;
    if (global.KarciankaAudio && global.KarciankaAudio.breakChime) {
      global.KarciankaAudio.breakChime();
    }
    if (global.KarciankaFX && global.KarciankaFX.breakTransition) {
      global.KarciankaFX.breakTransition();
    }
  }

  function resumeNextStage() {
    resumeClock();
    session.stageNumber++;
    resetStageCounters();
  }

  // Inicjalizacja zapisanych ustawień
  loadConfig();

  const BreaksAPI = {
    BREAK_MODES,
    getBreakMode,
    setBreakMode,
    getAutoThreshold,
    startSession,
    pauseClock,
    resumeClock,
    isPaused,
    getActiveElapsedMs,
    getStageElapsedMs,
    recordTurn,
    shouldTriggerBreak,
    getNextBreakHint,
    buildStageSummary,
    enterBreak,
    resumeNextStage,
    getStageNumber: () => session.stageNumber
  };

  global.KarciankaBreaks = BreaksAPI;

  global.KarciankaPenalties = {
    TIERS,
    PRESET_GROUPS,
    PRESETS,
    loadConfig,
    saveConfig,
    getConfig,
    isEnabled,
    setEnabled,
    setScaleMode,
    setAllowReroll,
    isPresetSelected,
    togglePreset,
    setGroupSelection,
    getGroupStats,
    selectAllPresets,
    clearAllPresets,
    resetToDefaults,
    addCustomPenalties,
    removeCustomPenalty,
    updateCustomPenaltyTier,
    clearCustomPenalties,
    getCountsSummary,
    getTierForCard,
    getPoolForTier,
    drawPenalty,
    formatPenaltyHTML,
    runRevealSpin,
    Breaks: BreaksAPI
  };
})(window);
