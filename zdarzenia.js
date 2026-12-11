/* ==========================================================================
   KARCIANKA — Etap 5: Silnik Kart Zdarzeń Specjalnych
   Plik: zdarzenia.js
   Eksportuje: window.KarciankaEvents
   Zgodność:
   - Obsługuje dotychczasowy format zdarzenia.txt bez żadnych zmian w .txt
   - Wspiera 4-stopniową częstotliwość: off / low / medium / high
   - Automatycznie korzysta z KarciankaAudio, KarciankaFX i KarciankaPlayers
     (z pełnym fallbackiem dla obecnego index.html przed Etapem 7)
   ========================================================================== */
(function (global) {
  'use strict';

  const EVENT_FREQUENCIES = {
    off:    { id: 'off',    label: 'Wył.',    chance: 0,    desc: 'Same zwykłe pytania i wyzwania (0% zdarzeń specjalnych).' },
    low:    { id: 'low',    label: 'Mało',    chance: 0.15, desc: 'Sporadyczne urozmaicenie — ok. 15% szansy na turę.' },
    medium: { id: 'medium', label: 'Średnio', chance: 0.28, desc: 'Zbalansowany miks zwykłych kart i akcji specjalnych — ok. 28% szansy.' },
    high:   { id: 'high',   label: 'Dużo',    chance: 0.45, desc: 'Częste zwroty akcji — ok. 45% szansy (nigdy dwa zdarzenia pod rząd).' }
  };

  function getChanceForMode(mode) {
    if (mode === 'normal') return EVENT_FREQUENCIES.medium.chance;
    if (mode === 'often') return EVENT_FREQUENCIES.high.chance;
    return EVENT_FREQUENCIES[mode] ? EVENT_FREQUENCIES[mode].chance : EVENT_FREQUENCIES.medium.chance;
  }

  const EVENT_TYPES = {
    ALL: {
      id: 'ALL',
      name: 'Dla wszystkich',
      badge: 'Wszyscy',
      icon: '🌍',
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.34)',
      soft: 'rgba(56, 189, 248, 0.14)',
      desc: 'Wspólne pytanie lub akcja obejmująca całą grupę naraz.'
    },
    LOCK: {
      id: 'LOCK',
      name: 'Bez odrzucenia',
      badge: 'Obowiązkowe',
      icon: '🔒',
      color: '#ef4444',
      glow: 'rgba(239, 68, 68, 0.38)',
      soft: 'rgba(239, 68, 68, 0.15)',
      desc: 'Tego zadania nie można odrzucić — przycisk pominięcia znika.'
    },
    ABCD: {
      id: 'ABCD',
      name: 'Ankieta A–D',
      badge: 'Ankieta',
      icon: '📊',
      color: '#a855f7',
      glow: 'rgba(168, 85, 247, 0.34)',
      soft: 'rgba(168, 85, 247, 0.14)',
      desc: 'Interaktywny wybór opcji A, B, C lub D.'
    },
    VOTE: {
      id: 'VOTE',
      name: 'Głosowanie grupy',
      badge: 'Głosowanie',
      icon: '🗳️',
      color: '#2dd4bf',
      glow: 'rgba(45, 212, 191, 0.34)',
      soft: 'rgba(45, 212, 191, 0.14)',
      desc: 'Ekipa wskazuje jedną osobę z listy graczy.'
    },
    RULE: {
      id: 'RULE',
      name: 'Zasada globalna',
      badge: 'Zasada',
      icon: '📜',
      color: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.36)',
      soft: 'rgba(251, 191, 36, 0.15)',
      desc: 'Przypinana nad kartą reguła obowiązująca przez określoną liczbę rund.'
    },
    PAUSE: {
      id: 'PAUSE',
      name: 'Pauza',
      badge: 'Pauza',
      icon: '⏸️',
      color: '#94a3b8',
      glow: 'rgba(148, 163, 184, 0.32)',
      soft: 'rgba(148, 163, 184, 0.14)',
      desc: 'Wskazany gracz opuszcza określoną liczbę swoich kolejnych tur.'
    },
    STEAL: {
      id: 'STEAL',
      name: 'Kradzież punktu',
      badge: 'Kradzież',
      icon: '🦊',
      color: '#f472b6',
      glow: 'rgba(244, 114, 182, 0.36)',
      soft: 'rgba(244, 114, 182, 0.14)',
      desc: 'Pozwala odebrać 1 punkt innemu graczowi i dopisać go sobie.'
    },
    DOUBLE: {
      id: 'DOUBLE',
      name: 'Podwójna stawka',
      badge: '2× Punkty',
      icon: '💎',
      color: '#f59e0b',
      glow: 'rgba(245, 158, 11, 0.4)',
      soft: 'rgba(245, 158, 11, 0.16)',
      desc: 'Wykonane zadanie daje +2 pkt, ale odrzucenie zabiera -1 pkt.'
    },
    BOMB: {
      id: 'BOMB',
      name: 'Tykanie bomby',
      badge: 'Bomba',
      icon: '💣',
      color: '#fb923c',
      glow: 'rgba(251, 146, 60, 0.42)',
      soft: 'rgba(251, 146, 60, 0.16)',
      desc: 'Gorący ziemniak z ukrytym, przyspieszającym odliczaniem i wybuchem.'
    }
  };

  const FALLBACK_EVENTS = [
    'ALL | Wszyscy gracze: na trzy wskazujecie palcem osobę, która najczęściej się spóźnia.',
    'LOCK | {gracz}, nie ma odwrotu! Powiedz szczerze, jakie było Twoje pierwsze wrażenie o {cel}.',
    'ABCD | Gdybyś musiał zrezygnować na rok z jednej rzeczy, co wybierasz? || Telefon bez internetu ; Słodycze i fast food ; Słuchanie muzyki ; Spotkania na żywo',
    'VOTE | Głosowanie: kto z tej ekipy najlepiej poradziłby sobie na bezludnej wyspie?',
    'RULE | [3r] Zakaz używania słów „tak” i „nie” — każdy, kto się pomyli, robi 5 przysiadów.',
    'PAUSE | [2r] {gracz} łapie oddech i pauzuje przez 2 swoje najbliższe tury!',
    'STEAL | {gracz}, masz okazję! Zabierz 1 punkt od {cel} i dopisz go do swojego wyniku.',
    'DOUBLE | {gracz}, podwójna stawka! Wymień w 15 sekund 6 rzeczy, których nigdy nie zrobiłbyś nawet za duże pieniądze. [15s]',
    'BOMB | [18s] Gorący ziemniak! Wymieniajcie na zmianę polskie miasta i podawajcie telefon dalej, zanim bomba wybuchnie!'
  ].join('\n');

  /* ------------------------------------------------------------------------
     PARSER zdarzenia.txt
     ------------------------------------------------------------------------ */

  function parseEventsText(text) {
    const lines = String(text || '').split(/\r?\n/);
    const events = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;

      const match = line.match(/^([A-Za-z]+)\s*\|\s*(.+)$/);
      if (!match) continue;

      const evType = match[1].toUpperCase();
      if (!EVENT_TYPES[evType]) continue;

      let rest = match[2].trim();
      let options = [];

      if (evType === 'ABCD' && rest.includes('||')) {
        const parts = rest.split('||');
        rest = parts[0].trim();
        options = parts
          .slice(1)
          .join('||')
          .split(';')
          .map(o => o.trim())
          .filter(Boolean)
          .slice(0, 6);
      }

      let secret = false;
      if (/\[tajne\]/i.test(rest)) {
        secret = true;
        rest = rest.replace(/\[tajne\]/gi, '').trim();
      }

      let timer = 0;
      const tMatch = rest.match(/\[(\d+)s\]/i);
      if (tMatch) {
        timer = parseInt(tMatch[1], 10);
        rest = rest.replace(tMatch[0], '').trim();
      }

      let rounds = evType === 'PAUSE' ? 2 : (evType === 'RULE' ? 3 : 0);
      const rMatch = rest.match(/\[(\d+)r\]/i);
      if (rMatch) {
        rounds = Math.max(1, parseInt(rMatch[1], 10));
        rest = rest.replace(rMatch[0], '').trim();
      }

      if (evType === 'BOMB' && timer <= 0) {
        timer = 18;
      }

      if (rest) {
        events.push({
          deckId: 'zdarzenia',
          type: 'E',
          isEvent: true,
          eventType: evType,
          text: rest,
          timer,
          rounds,
          secret,
          options
        });
      }
    }

    return events;
  }

  /* ------------------------------------------------------------------------
     HELPERY KOMPATYBILNOŚCI (obsługa zarówno stringów, jak i obiektów graczy)
     ------------------------------------------------------------------------ */

  function getPlayerName(p) {
    if (!p) return '';
    return typeof p === 'string' ? p : (p.name || '');
  }

  function renderPlayerLabel(p, escapeFn) {
    if (global.KarciankaPlayers && typeof global.KarciankaPlayers.renderPlayerHTML === 'function') {
      return global.KarciankaPlayers.renderPlayerHTML(p, { variant: 'inline' });
    }
    return escapeFn(getPlayerName(p));
  }

  function safeEscape(str, ctx) {
    if (ctx && typeof ctx.escapeHtml === 'function') return ctx.escapeHtml(str);
    if (global.KarciankaPlayers && typeof global.KarciankaPlayers.escapeHtml === 'function') {
      return global.KarciankaPlayers.escapeHtml(str);
    }
    return String(str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function playEventRevealSound(eventType, fallbackPlayNote) {
    if (global.KarciankaAudio && typeof global.KarciankaAudio.eventReveal === 'function') {
      global.KarciankaAudio.eventReveal(eventType);
      return;
    }
    if (typeof fallbackPlayNote !== 'function') return;

    if (eventType === 'BOMB') {
      fallbackPlayNote(140, 0, 0.25, 'sawtooth', 0.08, 70, 500);
      fallbackPlayNote(820, 0.12, 0.07, 'square', 0.05);
    } else if (eventType === 'LOCK') {
      fallbackPlayNote(180, 0, 0.22, 'sawtooth', 0.08, 110, 620);
      fallbackPlayNote(120, 0.14, 0.24, 'square', 0.06, 80, 420);
    } else if (eventType === 'DOUBLE') {
      fallbackPlayNote(587.33, 0, 0.12, 'triangle', 0.07);
      fallbackPlayNote(880, 0.09, 0.16, 'triangle', 0.075);
      fallbackPlayNote(1174.66, 0.18, 0.28, 'sine', 0.08);
    } else {
      fallbackPlayNote(440, 0, 0.12, 'triangle', 0.07);
      fallbackPlayNote(659.25, 0.09, 0.16, 'triangle', 0.07);
      fallbackPlayNote(880, 0.18, 0.24, 'sine', 0.065);
    }
  }

  function playEventRevealFX(eventType, originEl) {
    const meta = EVENT_TYPES[eventType];
    if (global.KarciankaFX && typeof global.KarciankaFX.revealEvent === 'function') {
      global.KarciankaFX.revealEvent(eventType, meta ? meta.color : '#fbbf24', originEl);
    }
  }

  /* ------------------------------------------------------------------------
     RENDERER INTERAKTYWNYCH WIDŻETÓW ZDARZEŃ
     ------------------------------------------------------------------------ */

  function renderEventWidget(card, container, ctx) {
    if (!container) return;
    container.innerHTML = '';
    container.style.display = 'none';

    if (!card || !card.isEvent) return;

    const c = ctx || {};
    const esc = (s) => safeEscape(s, c);
    const audio = global.KarciankaAudio || null;
    const fx = global.KarciankaFX || null;
    const toast = typeof c.showToast === 'function' ? c.showToast : () => {};
    const regTimer = typeof c.registerTimer === 'function' ? c.registerTimer : () => {};
    const onScoresChanged = typeof c.onScoresChanged === 'function' ? c.onScoresChanged : () => {};
    const sceneEl = c.sceneEl || document.getElementById('cardScene');

    const rawPlayers = Array.isArray(c.players) ? c.players : [];
    const activeName = getPlayerName(c.activePlayer) || 'Gracz';
    const targetName = getPlayerName(c.targetPlayer);

    function playPickSfx() {
      if (audio && audio.votePick) audio.votePick();
      else if (typeof c.playNote === 'function') c.playNote(580, 0, 0.07, 'sine', 0.055);
    }

    // === 1. ANKIETA A–D ===
    if (card.eventType === 'ABCD' && Array.isArray(card.options) && card.options.length > 0) {
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
      const grid = document.createElement('div');
      grid.className = 'ev-options-grid';

      const statusChip = document.createElement('div');
      statusChip.className = 'ev-info-chip';
      statusChip.textContent = 'Dotknij wybraną odpowiedź, aby ją zaznaczyć';

      card.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ev-opt-btn';
        btn.innerHTML = `
          <span class="ev-opt-letter">${letters[idx] || (idx + 1)}</span>
          <span class="ev-opt-text">${esc(optText)}</span>
        `;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          grid.querySelectorAll('.ev-opt-btn').forEach(b => b.classList.remove('picked'));
          btn.classList.add('picked');
          statusChip.textContent = `Wybrano opcję ${letters[idx]}: ${optText}`;
          playPickSfx();
          if (fx && fx.burst) {
            const r = btn.getBoundingClientRect();
            fx.burst(EVENT_TYPES.ABCD.color, 10, {
              x: r.left + r.width * 0.5,
              y: r.top + r.height * 0.5,
              speedMin: 60,
              speedMax: 160,
              sizeMin: 1.8,
              sizeMax: 3.4
            });
          }
        });
        grid.appendChild(btn);
      });

      container.appendChild(grid);
      container.appendChild(statusChip);
      container.style.display = 'flex';
      return;
    }

    // === 2. GŁOSOWANIE GRUPY ===
    if (card.eventType === 'VOTE') {
      if (rawPlayers.length === 0) {
        const chip = document.createElement('div');
        chip.className = 'ev-info-chip';
        chip.textContent = '🗳️ Na trzy wszyscy wskazują wybraną osobę palcem!';
        container.appendChild(chip);
        container.style.display = 'flex';
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'ev-vote-grid';

      const resultChip = document.createElement('div');
      resultChip.className = 'ev-info-chip ev-vote-result';
      resultChip.textContent = 'Wybierz osobę, która zebrała najwięcej głosów';

      rawPlayers.forEach(playerObj => {
        const pName = getPlayerName(playerObj);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ev-vote-btn';
        btn.innerHTML = renderPlayerLabel(playerObj, esc);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          grid.querySelectorAll('.ev-vote-btn').forEach(b => b.classList.remove('picked'));
          btn.classList.add('picked');
          resultChip.innerHTML = `🏆 Wskazano: ${renderPlayerLabel(playerObj, esc)}`;
          playPickSfx();
          if (fx && fx.burst) {
            const r = btn.getBoundingClientRect();
            fx.burst(EVENT_TYPES.VOTE.color, 12, {
              x: r.left + r.width * 0.5,
              y: r.top + r.height * 0.5,
              shape: 'diamond',
              speedMin: 70,
              speedMax: 190
            });
          }
          toast(`🗳️ Grupa wskazała: ${pName}`);
        });
        grid.appendChild(btn);
      });

      container.appendChild(grid);
      container.appendChild(resultChip);
      container.style.display = 'flex';
      return;
    }

    // === 3. KRADZIEŻ PUNKTU ===
    if (card.eventType === 'STEAL') {
      if (!c.scoringOn || rawPlayers.length < 2 || !c.scores) {
        const chip = document.createElement('div');
        chip.className = 'ev-info-chip';
        chip.textContent = '🦊 Punktacja wyłączona lub za mało graczy — potraktujcie kartę jako wyzwanie honorowe!';
        container.appendChild(chip);
        container.style.display = 'flex';
        return;
      }

      let stolen = false;
      const others = rawPlayers.filter(p => getPlayerName(p) !== activeName);
      const richOthers = others.filter(p => (c.scores[getPlayerName(p)] || 0) > 0);

      // Jeśli wylosowany cel ma 0 pkt, ale ktoś inny ma punkty — pozwól wybrać ofiarę z punktami
      let victimName = targetName;
      if ((c.scores[victimName] || 0) <= 0 && richOthers.length > 0) {
        victimName = getPlayerName(richOthers[0]);
      }

      if (richOthers.length === 0) {
        const chip = document.createElement('div');
        chip.className = 'ev-info-chip';
        chip.textContent = '🦊 Nikt z pozostałych nie ma jeszcze punktów do zabrania — runda bez kradzieży.';
        container.appendChild(chip);
        container.style.display = 'flex';
        return;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ev-action-btn';

      function refreshStealBtn() {
        const pts = c.scores[victimName] || 0;
        btn.textContent = `🦊 Zabierz 1 pkt od ${victimName} (${pts} pkt)`;
      }
      refreshStealBtn();

      // Gdy więcej niż 1 gracz ma punkty, dodaj szybki przełącznik ofiary
      if (richOthers.length > 1) {
        const pickRow = document.createElement('div');
        pickRow.className = 'ev-vote-grid ev-steal-targets';

        richOthers.forEach(pObj => {
          const pName = getPlayerName(pObj);
          const chipBtn = document.createElement('button');
          chipBtn.type = 'button';
          chipBtn.className = 'ev-vote-btn' + (pName === victimName ? ' picked' : '');
          chipBtn.innerHTML = `${renderPlayerLabel(pObj, esc)} <small>(${c.scores[pName] || 0})</small>`;
          chipBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (stolen) return;
            victimName = pName;
            pickRow.querySelectorAll('.ev-vote-btn').forEach(b => b.classList.remove('picked'));
            chipBtn.classList.add('picked');
            refreshStealBtn();
            playPickSfx();
          });
          pickRow.appendChild(chipBtn);
        });
        container.appendChild(pickRow);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (stolen) return;
        const currentTargetPts = c.scores[victimName] || 0;
        if (currentTargetPts <= 0) {
          toast(`${victimName} nie ma już punktów do zabrania.`);
          return;
        }

        stolen = true;
        c.scores[victimName] = Math.max(0, currentTargetPts - 1);
        c.scores[activeName] = (c.scores[activeName] || 0) + 1;

        btn.disabled = true;
        btn.classList.add('done');
        btn.textContent = `✓ Zabrano 1 pkt od ${victimName} → ${activeName}`;

        if (audio && audio.stealGrab) audio.stealGrab();
        else if (typeof c.playNote === 'function') {
          c.playNote(520, 0, 0.1, 'triangle', 0.07);
          c.playNote(880, 0.09, 0.18, 'sine', 0.075);
        }

        if (fx) {
          if (fx.stealEffect) fx.stealEffect(EVENT_TYPES.STEAL.color);
          if (fx.floatText) fx.floatText('+1 pkt 🦊', EVENT_TYPES.STEAL.color, btn);
        }

        onScoresChanged();
        toast(`🦊 ${activeName} zabiera 1 pkt od ${victimName}!`);
      });

      container.appendChild(btn);
      container.style.display = 'flex';
      return;
    }

    // === 4. TYKAJĄCA BOMBA (GORĄCY ZIEMNIAK) ===
    if (card.eventType === 'BOMB') {
      const wrap = document.createElement('div');
      wrap.className = 'ev-bomb-wrap';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'center';
      wrap.style.gap = '7px';
      wrap.style.width = '100%';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ev-action-btn';
      btn.textContent = '💣 Odpal lont i podawaj dalej!';

      const statusChip = document.createElement('div');
      statusChip.className = 'ev-info-chip ev-bomb-status';
      statusChip.textContent = 'Czas wybuchu jest ukryty i losowy — podawajcie telefon szybko!';

      let running = false;
      let exploded = false;

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (running || exploded) return;
        running = true;

        const baseSec = Math.max(8, Number(card.timer) || 18);
        // Losowy ukryty lont: 65% – 120% czasu bazowego, żeby nikt nie policzył sekund w głowie
        const fuseMs = Math.round(baseSec * (0.65 + Math.random() * 0.55) * 1000);
        const startAt = Date.now();
        let nextTickAt = startAt;

        btn.classList.add('ticking');
        btn.textContent = '💣 TYKA... PODAWAJ DALEJ!';
        statusChip.className = 'ev-info-chip ev-info-danger ev-bomb-status';
        statusChip.textContent = '🔥 Lont płonie — nie zatrzymuj telefonu!';

        // Pojedynczy interwał 40 ms (100% pewne czyszczenie przez clearInterval w każdym index.html)
        const iv = setInterval(() => {
          const now = Date.now();
          const elapsed = now - startAt;
          const progress = Math.min(1, elapsed / fuseMs);

          if (elapsed >= fuseMs) {
            clearInterval(iv);
            running = false;
            exploded = true;

            btn.classList.remove('ticking');
            btn.classList.add('exploded');
            btn.disabled = true;
            btn.textContent = '💥 BUM! BOMBA WYBUCHŁA!';
            statusChip.textContent = '💥 Osoba trzymająca teraz telefon przegrywa rundę!';

            if (audio && audio.bombExplode) {
              audio.bombExplode();
            } else if (typeof c.playNote === 'function') {
              c.playNote(110, 0, 0.5, 'sawtooth', 0.14, 35, 380);
            }

            if (fx && fx.bombExplode) {
              fx.bombExplode(sceneEl);
            }

            const animOff = fx && fx.isOff && fx.isOff();
            if (!animOff && navigator.vibrate) {
              navigator.vibrate([180, 50, 220, 60, 300]);
            }
            return;
          }

          if (now >= nextTickAt) {
            // Przyspieszające tykanie od ~720 ms na starcie do ~120 ms tuż przed wybuchem
            const intervalMs = Math.round(720 - Math.pow(progress, 1.45) * 600);
            nextTickAt = now + Math.max(115, intervalMs);

            if (audio && audio.bombTick) {
              audio.bombTick(progress);
            } else if (typeof c.playNote === 'function') {
              c.playNote(680 + progress * 460, 0, 0.05, 'triangle', 0.065);
            }

            if (fx && fx.bombPulse) {
              fx.bombPulse(progress);
            }

            if (progress > 0.72) {
              btn.textContent = '🔥 ZARAZ WYBUCHNIE!';
              const animFull = !fx || (fx.isFull && fx.isFull());
              if (animFull && navigator.vibrate) navigator.vibrate(25);
            }
          }
        }, 40);

        regTimer(iv);
      });

      wrap.appendChild(btn);
      wrap.appendChild(statusChip);
      container.appendChild(wrap);
      container.style.display = 'flex';
      return;
    }

    // === 5. OBOWIĄZKOWE (LOCK) ===
    if (card.eventType === 'LOCK') {
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip ev-info-danger';
      chip.textContent = '🔒 Blokada pominięcia — zadanie trzeba wykonać!';
      container.appendChild(chip);
      container.style.display = 'flex';
      return;
    }

    // === 6. PODWÓJNA STAWKA (DOUBLE) ===
    if (card.eventType === 'DOUBLE') {
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip ev-info-gold';
      chip.textContent = c.scoringOn
        ? '💎 Podwójna stawka: +2 pkt za wykonanie, -1 pkt za odrzucenie'
        : '💎 Karta specjalna wysokiej stawki — daj z siebie 200%!';
      container.appendChild(chip);
      container.style.display = 'flex';
      return;
    }

    // === 7. ZASADA GLOBALNA (RULE) ===
    if (card.eventType === 'RULE') {
      const rCount = Math.max(1, Number(card.rounds) || 3);
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip ev-info-gold';
      chip.textContent = `📜 Zasada przypnie się nad kartą na ${rCount} ${rCount === 1 ? 'rundę' : (rCount < 5 ? 'rundy' : 'rund')}`;
      container.appendChild(chip);
      container.style.display = 'flex';
      return;
    }

    // === 8. PAUZA (PAUSE) ===
    if (card.eventType === 'PAUSE') {
      const rCount = Math.max(1, Number(card.rounds) || 2);
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip';
      chip.textContent = `⏸️ ${activeName} ominie ${rCount} ${rCount === 1 ? 'swoją następną turę' : 'swoje najbliższe tury'}`;
      container.appendChild(chip);
      container.style.display = 'flex';
      return;
    }

    // === 9. DLA WSZYSTKICH (ALL) ===
    if (card.eventType === 'ALL') {
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip';
      chip.textContent = '🌍 Akcja dla całej grupy — nikt nie siedzi z boku!';
      container.appendChild(chip);
      container.style.display = 'flex';
    }
  }

  global.KarciankaEvents = {
    EVENT_FREQUENCIES,
    EVENT_TYPES,
    FALLBACK_EVENTS,
    getChanceForMode,
    parseEventsText,
    playEventRevealSound,
    playEventRevealFX,
    renderEventWidget
  };
})(window);
