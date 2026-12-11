/* ==========================================================================
   KARCIANKA — Etap 1: Moduł graczy, personalizacji i filtra zakazanych słów
   Plik: players.js
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'karcianka_players';
  const MAX_NAME_LEN = 20;

  const EMOJI_PALETTE = [
    '', '🔥', '⚡', '👑', '🐻', '🦊', '🐺', '🐱',
    '💀', '👻', '👽', '🤖', '😈', '🤡', '😎', '🥳',
    '🎲', '🃏', '🎯', '🏆', '💎', '🚀', '🎸', '🍕'
  ];

  const COLOR_PALETTE = [
    '#f3f4f6', '#2dd4bf', '#38bdf8', '#60a5fa',
    '#818cf8', '#c084fc', '#f472b6', '#fb7185',
    '#fb923c', '#fbbf24', '#a3e635', '#34d399'
  ];

  const FONT_STYLES = [
    {
      id: 'default',
      label: 'Domyślna',
      family: 'inherit',
      weight: '600',
      style: 'normal',
      transform: 'none',
      spacing: 'normal'
    },
    {
      id: 'display',
      label: 'Mocna',
      family: "'Inter', system-ui, sans-serif",
      weight: '800',
      style: 'normal',
      transform: 'uppercase',
      spacing: '0.06em'
    },
    {
      id: 'mono',
      label: 'Techniczna',
      family: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      weight: '600',
      style: 'normal',
      transform: 'none',
      spacing: '0.02em'
    },
    {
      id: 'serif',
      label: 'Klasyczna',
      family: "Georgia, 'Times New Roman', serif",
      weight: '700',
      style: 'normal',
      transform: 'none',
      spacing: '0.01em'
    },
    {
      id: 'italic',
      label: 'Kursywa',
      family: "Georgia, 'Times New Roman', serif",
      weight: '600',
      style: 'italic',
      transform: 'none',
      spacing: '0.01em'
    }
  ];

  /* ------------------------------------------------------------------------
     FILTR ZAKAZANYCH SŁÓW (wspólny dla nicków i własnych kar)
     - Blokuje wulgaryzmy, wyzwiska, treści rasistowskie i nazistowskie (PL/EN)
     - NIE blokuje słów związanych z alkoholem i imprezą (piwo, shot, drink itp.)
     ------------------------------------------------------------------------ */

  const PL_MAP = {
    'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
    'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z'
  };

  const LEET_MAP = {
    '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's',
    '7': 't', '@': 'a', '$': 's', '!': 'i', '+': 't'
  };

  // Rdzenie jednoznacznie obraźliwe / zakazane (sprawdzane w słowach oraz w zlepionych literach)
  const BANNED_STEMS = [
    // Wulgaryzmy PL
    'kurw', 'skurw', 'pierdol', 'spierdal', 'wypierdal', 'opierdal', 'napierdal',
    'jebac', 'jeban', 'jebie', 'jebni', 'zjeb', 'pojeb', 'wyjeb', 'najeb', 'zajeb',
    'chuj', 'hujow', 'chujow', 'pizd', 'kutas', 'fiut', 'dziwk', 'szmatlaw',
    'ruchan', 'ruchac', 'wkurw', 'cwel', 'sperm', 'jebak', 'kurwis',
    // Wulgaryzmy i wyzwiska EN
    'fuck', 'fck', 'fuk', 'motherf', 'bitch', 'cunt', 'whore', 'slut', 'dickhead',
    'asshole', 'bastard', 'wanker', 'blowjob', 'handjob', 'cocksuck',
    // Rasizm, ksenofobia, mowa nienawiści (PL/EN)
    'nigger', 'nigga', 'nigg', 'czarnuch', 'ciapat', 'asfaltuch', 'brudas',
    'bamboo', 'chink', 'kike', 'spic', 'wetback', 'gook', 'faggot', 'tranny',
    'pedalst', 'pedalsk', 'zydek', 'zydk', 'parch', 'podludzi', 'podczlowiek',
    'whitepower', 'kuklux', 'kluxklan',
    // Nazizm, faszyzm, ekstremizm
    'hitler', 'adolf', 'nazist', 'nazizm', 'naziol', 'gestapo', 'waffenss',
    'auschwitz', 'birkenau', 'holokaust', 'holocaust', 'swastyk', 'swastik',
    'siegheil', 'heilhitl', 'meinkampf', 'fuhrer', 'fuehrer', 'himmler',
    'goebbels', 'mengele', 'faszyst', 'faszyzm', 'neonazi', 'reich'
  ];

  // Krótsze wyrazy sprawdzane wyłącznie jako całe słowa (żeby nie blokować normalnych wyrazów)
  const BANNED_EXACT_WORDS = [
    'huj', 'huja', 'huju', 'hujem', 'huje',
    'cipa', 'cipy', 'cipe', 'cipka', 'cipki', 'cipko', 'cipo',
    'suka', 'suki', 'suko', 'suke', 'sukom',
    'szmata', 'szmato', 'szmaty', 'szmate',
    'pedal', 'pedala', 'pedalem', 'pedaly', 'pedale', 'pedalow',
    'debil', 'debila', 'debile', 'debilu', 'debilka',
    'idiota', 'idioto', 'idiote', 'idioci', 'idiotka',
    'kretyn', 'kretyna', 'kretynie', 'kretynka',
    'down', 'downie', 'daun', 'daunie', 'mongol',
    'niger', 'nigers', 'niga', 'nigas', 'negro', 'negros',
    'nazi', 'nazis', 'kkk', 'ssman', 'heil', 'sieg',
    'dick', 'cock', 'pussy', 'twat', 'prick', 'retard', 'retards', 'fag', 'fags',
    'shit', 'shits', 'crap', 'rape', 'rapist', 'gwalc', 'gwalt'
  ];

  // Kody liczbowe i zwroty skrajne
  const BANNED_REGEXES = [
    /\b1488\b/,
    /\b14\s*[/\-_.]?\s*88\b/,
    /\b(hh|ss)\s*88\b/,
    /\b88\s*(hh|ss)\b/,
    /\bh\s*e\s*i\s*l\b/,
    /\bs\s*i\s*e\s*g\b/,
    /\bk\s*k\s*k\b/
  ];

  function stripPolish(str) {
    return String(str || '').toLowerCase().replace(/[ąćęłńóśźż]/g, ch => PL_MAP[ch] || ch);
  }

  function applyLeet(str) {
    return str.replace(/[013457@$!+]/g, ch => LEET_MAP[ch] || ch);
  }

  function collapseRepeats(str) {
    return str.replace(/(.)\1+/g, '$1');
  }

  function collapseSpacedLetters(str) {
    // Łączy zapis typu "k u r w a" albo "h.i.t.l.e.r" w jedno słowo, nie sklejając zwykłych wyrazów
    return str.replace(/(?:^|[^a-z])([a-z](?:[\s._\-*]+[a-z]){2,})(?=$|[^a-z])/g, (full, seq) => {
      const prefix = full[0] && !/[a-z]/.test(full[0]) ? full[0] : '';
      return prefix + seq.replace(/[\s._\-*]+/g, '');
    });
  }

  function checkForbiddenContent(rawText, options) {
    const opts = options || {};
    const isNick = Boolean(opts.isNickname);
    const cleanedBase = stripPolish(rawText);

    // 1. Sprawdzenie wzorców liczbowych / kodów przed podmianą cyfr na litery
    for (let i = 0; i < BANNED_REGEXES.length; i++) {
      if (BANNED_REGEXES[i].test(cleanedBase)) {
        return { ok: false, reason: 'Tekst zawiera niedozwolone określenia lub symbole.' };
      }
    }

    // 2. Normalizacja leetspeaku i rozstrzelonych liter
    const deLeet = collapseSpacedLetters(applyLeet(cleanedBase));
    const words = deLeet.split(/[^a-z]+/).filter(Boolean);
    const wordsDedup = words.map(collapseRepeats);

    // 3. Sprawdzenie całych wyrazów (bez fałszywych alarmów w dłuższych słowach)
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const wd = wordsDedup[i];
      if (BANNED_EXACT_WORDS.includes(w) || BANNED_EXACT_WORDS.includes(wd)) {
        return { ok: false, reason: 'Tekst zawiera wulgarne lub obraźliwe słownictwo.' };
      }
      for (let j = 0; j < BANNED_STEMS.length; j++) {
        const stem = BANNED_STEMS[j];
        const stemDedup = collapseRepeats(stem);
        if (w.includes(stem) || (stemDedup.length >= 4 && wd.includes(stemDedup))) {
          return { ok: false, reason: 'Tekst zawiera wulgarne, rasistowskie lub obraźliwe treści.' };
        }
      }
    }

    // 4. Dla nicków: dodatkowe sprawdzenie całego ciągu bez separatorów (np. "ku_rwa", "ad0lf.h")
    if (isNick) {
      const squashed = deLeet.replace(/[^a-z]/g, '');
      const squashedDedup = collapseRepeats(squashed);
      for (let j = 0; j < BANNED_STEMS.length; j++) {
        const stem = BANNED_STEMS[j];
        const stemDedup = collapseRepeats(stem);
        if (squashed.includes(stem) || (stemDedup.length >= 4 && squashedDedup.includes(stemDedup))) {
          return { ok: false, reason: 'Ten nick zawiera niedozwolone lub obraźliwe słowa.' };
        }
      }
      if (BANNED_EXACT_WORDS.includes(squashed) || BANNED_EXACT_WORDS.includes(squashedDedup)) {
        return { ok: false, reason: 'Ten nick jest niedozwolony.' };
      }
    }

    return { ok: true, reason: '' };
  }

  function validateNickname(name) {
    const trimmed = String(name || '').trim();
    if (!trimmed) {
      return { ok: false, reason: 'Wpisz imię lub nick gracza.' };
    }
    if (trimmed.length > MAX_NAME_LEN) {
      return { ok: false, reason: `Nick może mieć maksymalnie ${MAX_NAME_LEN} znaków.` };
    }
    return checkForbiddenContent(trimmed, { isNickname: true });
  }

  function validatePenaltyText(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) {
      return { ok: false, reason: 'Treść kary nie może być pusta.' };
    }
    if (trimmed.length > 160) {
      return { ok: false, reason: 'Kara może mieć maksymalnie 160 znaków.' };
    }
    return checkForbiddenContent(trimmed, { isNickname: false });
  }

  /* ------------------------------------------------------------------------
     ZARZĄDZANIE PROFILAMI GRACZY + MIGRACJA ZE STAREJ WERSJI
     ------------------------------------------------------------------------ */

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function makeId() {
    return 'pl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function sanitizeColor(color) {
    const c = String(color || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(c) ? c : COLOR_PALETTE[0];
  }

  function sanitizeFont(fontId) {
    const found = FONT_STYLES.find(f => f.id === fontId);
    return found ? found.id : 'default';
  }

  function sanitizeEmoji(emoji) {
    const cleaned = String(emoji || '').replace(/[<>&"'`]/g, '').trim();
    if (!cleaned) return '';
    // Maksymalnie 2 znaki graficzne / złożone emoji
    const chars = Array.from(cleaned).slice(0, 4).join('');
    return chars;
  }

  function normalizePlayerObject(raw, fallbackIdx) {
    if (typeof raw === 'string') {
      const name = raw.trim().slice(0, MAX_NAME_LEN);
      if (!name) return null;
      return {
        id: makeId() + '_' + (fallbackIdx || 0),
        name,
        emoji: '',
        color: COLOR_PALETTE[0],
        font: 'default'
      };
    }
    if (raw && typeof raw === 'object' && typeof raw.name === 'string') {
      const name = raw.name.trim().slice(0, MAX_NAME_LEN);
      if (!name) return null;
      return {
        id: typeof raw.id === 'string' && raw.id ? raw.id : makeId(),
        name,
        emoji: sanitizeEmoji(raw.emoji),
        color: sanitizeColor(raw.color),
        font: sanitizeFont(raw.font)
      };
    }
    return null;
  }

  function loadPlayers() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      let needsSave = false;
      const seenNames = new Set();
      const result = [];

      raw.forEach((item, idx) => {
        if (typeof item === 'string') needsSave = true;
        const p = normalizePlayerObject(item, idx);
        if (!p) return;
        const key = p.name.toLowerCase();
        if (seenNames.has(key)) return;
        seenNames.add(key);
        result.push(p);
      });

      if (needsSave) savePlayers(result);
      return result;
    } catch (e) {
      return [];
    }
  }

  function savePlayers(players) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(players || []));
    } catch (e) {
      // Ignoruj błąd przepełnienia localStorage
    }
  }

  function createPlayer(data, existingPlayers) {
    const list = Array.isArray(existingPlayers) ? existingPlayers : [];
    const name = String((data && data.name) || '').trim();
    const check = validateNickname(name);
    if (!check.ok) return { ok: false, error: check.reason };

    const dup = list.some(p => p.name.toLowerCase() === name.toLowerCase());
    if (dup) return { ok: false, error: 'Taki gracz już jest na liście.' };

    const player = {
      id: makeId(),
      name,
      emoji: sanitizeEmoji(data && data.emoji),
      color: sanitizeColor(data && data.color),
      font: sanitizeFont(data && data.font)
    };

    return { ok: true, player };
  }

  function updatePlayer(players, id, patch) {
    const list = Array.isArray(players) ? players : [];
    const target = list.find(p => p.id === id);
    if (!target) return { ok: false, error: 'Nie znaleziono gracza.' };

    const nextName = patch && patch.name !== undefined ? String(patch.name).trim() : target.name;
    const check = validateNickname(nextName);
    if (!check.ok) return { ok: false, error: check.reason };

    const dup = list.some(p => p.id !== id && p.name.toLowerCase() === nextName.toLowerCase());
    if (dup) return { ok: false, error: 'Inny gracz ma już taki nick.' };

    target.name = nextName;
    if (patch && patch.emoji !== undefined) target.emoji = sanitizeEmoji(patch.emoji);
    if (patch && patch.color !== undefined) target.color = sanitizeColor(patch.color);
    if (patch && patch.font !== undefined) target.font = sanitizeFont(patch.font);

    savePlayers(list);
    return { ok: true, player: target };
  }

  function removePlayer(players, id) {
    const list = Array.isArray(players) ? players : [];
    const idx = list.findIndex(p => p.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    savePlayers(list);
    return true;
  }

  function findPlayer(players, nameOrId) {
    if (!Array.isArray(players) || !nameOrId) return null;
    if (typeof nameOrId === 'object' && nameOrId.name) return nameOrId;
    return players.find(p => p.id === nameOrId || p.name === nameOrId) || null;
  }

  function getFontMeta(fontId) {
    return FONT_STYLES.find(f => f.id === fontId) || FONT_STYLES[0];
  }

  function buildInlineStyle(player, includeColor) {
    const font = getFontMeta(player.font);
    const parts = [
      `font-family:${font.family}`,
      `font-weight:${font.weight}`,
      `font-style:${font.style}`,
      `text-transform:${font.transform}`,
      `letter-spacing:${font.spacing}`
    ];
    if (includeColor && player.color) {
      parts.push(`color:${sanitizeColor(player.color)}`);
    }
    return parts.join(';');
  }

  function renderPlainName(playerOrName) {
    if (!playerOrName) return 'Gracz';
    if (typeof playerOrName === 'string') return playerOrName;
    return playerOrName.emoji ? `${playerOrName.emoji} ${playerOrName.name}` : playerOrName.name;
  }

  function renderPlayerHTML(playerOrName, options) {
    const opts = options || {};
    const variant = opts.variant || 'inline'; // 'inline' | 'turn' | 'card-player' | 'card-target' | 'chip'
    const p = (playerOrName && typeof playerOrName === 'object')
      ? playerOrName
      : { name: String(playerOrName || 'Gracz'), emoji: '', color: COLOR_PALETTE[0], font: 'default' };

    const emojiHtml = p.emoji ? `<span class="pl-emoji">${escapeHtml(p.emoji)}</span> ` : '';
    const customColor = p.color && p.color !== COLOR_PALETTE[0];
    const styleAttr = buildInlineStyle(p, customColor || variant !== 'card-target');

    if (variant === 'card-player') {
      const borderStyle = customColor ? `border-color:${sanitizeColor(p.color)}66;background:${sanitizeColor(p.color)}1a;` : '';
      return `<span class="hl-player" style="${borderStyle}${styleAttr}">${emojiHtml}${escapeHtml(p.name)}</span>`;
    }

    if (variant === 'card-target') {
      const targetStyle = customColor
        ? `border-color:${sanitizeColor(p.color)}66;background:${sanitizeColor(p.color)}1a;${buildInlineStyle(p, true)}`
        : buildInlineStyle(p, false);
      return `<span class="hl-target" style="${targetStyle}">${emojiHtml}${escapeHtml(p.name)}</span>`;
    }

    return `<span class="pl-styled pl-${variant}" style="${styleAttr}">${emojiHtml}${escapeHtml(p.name)}</span>`;
  }

  global.KarciankaPlayers = {
    MAX_NAME_LEN,
    EMOJI_PALETTE,
    COLOR_PALETTE,
    FONT_STYLES,
    loadPlayers,
    savePlayers,
    createPlayer,
    updatePlayer,
    removePlayer,
    findPlayer,
    validateNickname,
    validatePenaltyText,
    checkForbiddenContent,
    renderPlayerHTML,
    renderPlainName,
    escapeHtml
  };
})(window);
