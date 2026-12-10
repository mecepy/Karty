/* =========================================================
   KARCIANKA — SILNIK KART ZDARZEŃ SPECJALNYCH (zdarzenia.js)
   Obsługuje plik zdarzenia.txt oraz interaktywne akcje w grze
   ========================================================= */

(function () {
  const EVENT_TYPES = {
    ALL: {
      name: 'Dla wszystkich',
      icon: '🌍',
      color: '#34d399',
      glow: 'rgba(52, 211, 153, 0.3)',
      soft: 'rgba(52, 211, 153, 0.12)',
      badge: 'WSZYSCY'
    },
    LOCK: {
      name: 'Bez odrzucenia',
      icon: '🔒',
      color: '#ef4444',
      glow: 'rgba(239, 68, 68, 0.34)',
      soft: 'rgba(239, 68, 68, 0.14)',
      badge: 'OBOWIĄZKOWE'
    },
    ABCD: {
      name: 'Ankieta A/B/C/D',
      icon: '📊',
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.3)',
      soft: 'rgba(56, 189, 248, 0.12)',
      badge: 'WYBÓR'
    },
    VOTE: {
      name: 'Głosowanie grupy',
      icon: '🗳️',
      color: '#a78bfa',
      glow: 'rgba(167, 139, 250, 0.3)',
      soft: 'rgba(167, 139, 250, 0.12)',
      badge: 'GŁOSOWANIE'
    },
    RULE: {
      name: 'Globalna zasada',
      icon: '📜',
      color: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.32)',
      soft: 'rgba(251, 191, 36, 0.12)',
      badge: 'ZASADA'
    },
    PAUSE: {
      name: 'Pauza gracza',
      icon: '⏸️',
      color: '#94a3b8',
      glow: 'rgba(148, 163, 184, 0.28)',
      soft: 'rgba(148, 163, 184, 0.12)',
      badge: 'PAUZA'
    },
    STEAL: {
      name: 'Kradzież punktu',
      icon: '🏴‍☠️',
      color: '#f43f5e',
      glow: 'rgba(244, 63, 94, 0.32)',
      soft: 'rgba(244, 63, 94, 0.14)',
      badge: 'KRADZIEŻ'
    },
    DOUBLE: {
      name: 'Podwójna stawka',
      icon: '💎',
      color: '#f59e0b',
      glow: 'rgba(245, 158, 11, 0.34)',
      soft: 'rgba(245, 158, 11, 0.14)',
      badge: '2× PUNKTY'
    },
    BOMB: {
      name: 'Gorący ziemniak',
      icon: '💣',
      color: '#fb923c',
      glow: 'rgba(251, 146, 60, 0.35)',
      soft: 'rgba(251, 146, 60, 0.14)',
      badge: 'BOMBA'
    }
  };

  const FALLBACK_EVENTS = `ALL | Wszyscy muszą w 5 sekund dotknąć czegoś niebieskiego. Kto ostatni, robi 5 przysiadów!
LOCK | {gracz}, zamień się skarpetką albo butem z {cel} na najbliższe 2 rundy.
ABCD | {gracz}, z czego najłatwiej zrezygnowałbyś na cały miesiąc? || Telefon ; Słodycze ; Muzyka ; Kawa i napoje gazowane
VOTE | Głosowanie: kto przy tym stole najszybciej zgubiłby się w obcym mieście?
RULE | [3r] Zakaz mówienia słowa „nie” oraz „tak”. Kto się pomyli, oddaje 1 punkt lub robi 3 przysiady.
PAUSE | [2r] {gracz} dostaje przymusowy urlop i odpada z gry na 2 swoje tury.
STEAL | {gracz}, możesz bezkarnie ukraść 1 punkt od {cel}, jeśli powiesz mu jeden szczery komplement.
DOUBLE | [20s] {gracz}, wymień 10 stolic europejskich. Wygrasz +2 pkt, ale jak odrzucisz, tracisz 1 pkt!
BOMB | [18s] Przekazujcie telefon dalej! Każdy musi podać markę samochodu. U kogo wybuchnie, przegrywa turę.`;

  function parseEventsText(text) {
    const lines = text.split(/\r?\n/);
    const cards = [];

    for (let raw of lines) {
      raw = raw.trim();
      if (!raw || raw.startsWith('#')) continue;

      const match = raw.match(/^([A-Z]+)\s*\|\s*(.+)$/i);
      if (!match) continue;

      const eventType = match[1].toUpperCase();
      if (!EVENT_TYPES[eventType]) continue;

      let content = match[2].trim();
      let secret = false;
      let timer = 0;
      let rounds = 0;
      let options = [];

      if (/\[tajne\]/i.test(content)) {
        secret = true;
        content = content.replace(/\[tajne\]/gi, '').trim();
      }

      const tMatch = content.match(/\[(\d+)s\]/i);
      if (tMatch) {
        timer = parseInt(tMatch[1], 10);
        content = content.replace(tMatch[0], '').trim();
      }

      const rMatch = content.match(/\[(\d+)r\]/i);
      if (rMatch) {
        rounds = parseInt(rMatch[1], 10);
        content = content.replace(rMatch[0], '').trim();
      }

      if (eventType === 'ABCD' && content.includes('||')) {
        const parts = content.split('||');
        content = parts[0].trim();
        options = parts[1].split(';').map(o => o.trim()).filter(Boolean).slice(0, 4);
      }

      if (eventType === 'RULE' && !rounds) rounds = 3;
      if (eventType === 'PAUSE' && !rounds) rounds = 2;
      if (eventType === 'BOMB' && !timer) timer = 18;

      if (content) {
        cards.push({
          isEvent: true,
          eventType,
          deckId: 'zdarzenia',
          type: 'E',
          text: content,
          timer,
          rounds,
          options,
          secret
        });
      }
    }

    return cards;
  }

  function playEventRevealSound(eventType, playNote) {
    if (typeof playNote !== 'function') return;
    switch (eventType) {
      case 'LOCK':
      case 'BOMB':
        playNote(180, 0, 0.14, 'sawtooth', 0.08, 140, 700);
        playNote(240, 0.12, 0.14, 'sawtooth', 0.08, 190, 800);
        playNote(320, 0.24, 0.24, 'square', 0.06, null, 950);
        break;
      case 'STEAL':
      case 'PAUSE':
        playNote(392, 0, 0.12, 'triangle', 0.07, 330);
        playNote(311.13, 0.11, 0.16, 'triangle', 0.07, 261.63);
        playNote(220, 0.24, 0.24, 'sine', 0.065);
        break;
      case 'DOUBLE':
      case 'RULE':
        playNote(523.25, 0, 0.09, 'triangle', 0.07);
        playNote(659.25, 0.07, 0.09, 'triangle', 0.075);
        playNote(783.99, 0.14, 0.11, 'triangle', 0.08);
        playNote(1046.5, 0.22, 0.26, 'sine', 0.08);
        break;
      default:
        playNote(440, 0, 0.1, 'sine', 0.07);
        playNote(587.33, 0.08, 0.12, 'triangle', 0.07);
        playNote(880, 0.16, 0.22, 'sine', 0.065);
    }
  }

  function renderEventWidget(card, container, ctx) {
    container.innerHTML = '';
    container.style.display = 'none';
    if (!card || !card.isEvent) return;

    const { players, activePlayer, targetPlayer, scores, scoringOn, playNote, showToast, escapeHtml, registerTimer } = ctx;

    // 1. ANKIETA A / B / C / D
    if (card.eventType === 'ABCD' && card.options && card.options.length > 0) {
      container.style.display = 'flex';
      const letters = ['A', 'B', 'C', 'D'];
      const wrap = document.createElement('div');
      wrap.className = 'ev-options-grid';

      card.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ev-opt-btn';
        btn.innerHTML = `<span class="ev-opt-letter">${letters[idx]}</span><span>${escapeHtml(opt)}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          wrap.querySelectorAll('.ev-opt-btn').forEach(b => b.classList.remove('picked'));
          btn.classList.add('picked');
          playNote(520 + idx * 70, 0, 0.1, 'triangle', 0.065);
          showToast(`Wybrano opcję ${letters[idx]}: ${opt}`);
        });
        wrap.appendChild(btn);
      });
      container.appendChild(wrap);
      return;
    }

    // 2. GŁOSOWANIE GRUPY
    if (card.eventType === 'VOTE') {
      container.style.display = 'flex';
      if (players.length > 0) {
        const wrap = document.createElement('div');
        wrap.className = 'ev-vote-grid';
        players.forEach((name) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ev-vote-btn';
          btn.textContent = name;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            wrap.querySelectorAll('.ev-vote-btn').forEach(b => b.classList.remove('picked'));
            btn.classList.add('picked');
            playNote(620, 0, 0.12, 'sine', 0.07);
            showToast(`Głosowanie wygrał(a): ${name}!`);
          });
          wrap.appendChild(btn);
        });
        container.appendChild(wrap);
      } else {
        const note = document.createElement('div');
        note.className = 'ev-info-chip';
        note.textContent = 'Na 3, 2, 1 wszyscy wskazują palcem jedną osobę!';
        container.appendChild(note);
      }
      return;
    }

    // 3. KRADZIEŻ PUNKTU
    if (card.eventType === 'STEAL') {
      container.style.display = 'flex';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ev-action-btn';

      if (scoringOn && players.length >= 2) {
        btn.textContent = `🏴‍☠️ Zabierz 1 pkt od ${targetPlayer}`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (btn.disabled) return;
          btn.disabled = true;
          scores[targetPlayer] = Math.max(0, (scores[targetPlayer] || 0) - 1);
          scores[activePlayer] = (scores[activePlayer] || 0) + 1;
          btn.textContent = `✓ Zabrano 1 pkt (${activePlayer} +1)`;
          btn.classList.add('done');
          playNote(330, 0, 0.09, 'sawtooth', 0.06, 550, 1200);
          playNote(660, 0.08, 0.16, 'triangle', 0.07);
          showToast(`${activePlayer} zabiera 1 pkt od ${targetPlayer}!`);
          if (ctx.onScoresChanged) ctx.onScoresChanged();
        });
      } else {
        btn.textContent = '🏴‍☠️ Kradzież (włącz punktację i min. 2 graczy)';
        btn.disabled = true;
      }
      container.appendChild(btn);
      return;
    }

    // 4. BOMBA / GORĄCY ZIEMNIAK
    if (card.eventType === 'BOMB') {
      container.style.display = 'flex';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ev-action-btn ev-bomb-btn';
      const hiddenTime = Math.max(8, card.timer + Math.floor((Math.random() - 0.5) * 6));
      btn.textContent = '💣 Odpal bombę (losowy czas)';

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (btn.dataset.running === '1') return;
        btn.dataset.running = '1';
        btn.classList.add('ticking');
        let left = hiddenTime;
        btn.textContent = '💣 TYKA... PRZEKAZUJ TELEFON!';
        playNote(720, 0, 0.05, 'square', 0.05);

        const iv = setInterval(() => {
          left--;
          if (left > 0) {
            const pitch = left <= 4 ? 920 : 660;
            playNote(pitch, 0, 0.05, 'square', left <= 4 ? 0.065 : 0.045);
          } else {
            clearInterval(iv);
            btn.classList.remove('ticking');
            btn.classList.add('exploded');
            btn.textContent = '💥 BOOM! KONIEC CZASU!';
            playNote(110, 0, 0.45, 'sawtooth', 0.12, 40, 380);
            playNote(75, 0.05, 0.5, 'square', 0.09, 32, 260);
            if (navigator.vibrate) navigator.vibrate([220, 80, 260]);
          }
        }, 1000);
        registerTimer(iv);
      });

      container.appendChild(btn);
      return;
    }

    // 5. INFO DLA ZASADY / PAUZY / LOCK / DOUBLE
    if (card.eventType === 'RULE') {
      container.style.display = 'flex';
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip';
      chip.textContent = `📜 Zasada aktywna przez ${card.rounds} rundy po kliknięciu „Aktywuj”`;
      container.appendChild(chip);
    } else if (card.eventType === 'PAUSE') {
      container.style.display = 'flex';
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip';
      chip.textContent = `⏸️ ${activePlayer} zostanie pominięty w kolejnych ${card.rounds} turach`;
      container.appendChild(chip);
    } else if (card.eventType === 'LOCK') {
      container.style.display = 'flex';
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip ev-info-danger';
      chip.textContent = '🔒 Brak możliwości odrzucenia tej karty!';
      container.appendChild(chip);
    } else if (card.eventType === 'DOUBLE') {
      container.style.display = 'flex';
      const chip = document.createElement('div');
      chip.className = 'ev-info-chip ev-info-gold';
      chip.textContent = '💎 Wykonanie: +2 pkt • Odrzucenie: -1 pkt';
      container.appendChild(chip);
    }
  }

  window.KarciankaEvents = {
    EVENT_TYPES,
    FALLBACK_EVENTS,
    parseEventsText,
    playEventRevealSound,
    renderEventWidget
  };
})();
