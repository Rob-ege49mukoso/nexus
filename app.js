(function () {
  'use strict';

  const STORAGE_KEY = 'nexus.state.v1';
  const $ = (id) => document.getElementById(id);

  const messagesEl = $('messages');
  const inputEl = $('input');
  const composerEl = $('composer');
  const sendButton = document.querySelector('.send-button');
  const panelEl = $('brainPanel');
  const overlayEl = $('panelOverlay');

  const bot = new NexusBot({ autonomousLearning: true, learningInterval: 30000 });

  let lastFallbackInput = '';

  /* ---------------- SVG helpers ---------------- */

  const icons = {
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 21V10l4.5-7a2 2 0 0 1 2 2.5L12.7 9H18a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 16.8 20H7"/><path d="M3 21h4V10H3z"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v11l4.5 7a2 2 0 0 0 2-2.5L12.7 15H18a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 16.8 4H7"/><path d="M3 3h4v11H3z"/></svg>',
  };

  /* ---------------- Rendering ---------------- */

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  function addMessage(role, text, options) {
    const opts = options || {};
    const wrap = document.createElement('div');
    wrap.className = 'msg ' + (role === 'system' ? 'system-line' : role);

    if (role === 'system') {
      wrap.textContent = text;
      messagesEl.appendChild(wrap);
      scrollToBottom();
      return wrap;
    }

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (role === 'bot' && opts.lead) {
      const lead = document.createElement('span');
      lead.className = 'lead';
      lead.textContent = 'Nexus';
      bubble.appendChild(lead);
    }
    bubble.appendChild(document.createTextNode(text));
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    scrollToBottom();
    return wrap;
  }

  function addBotReply(result) {
    const wrap = addMessage('bot', result.text, { lead: true });

    if (result.entryId) {
      wrap.appendChild(buildFeedback(result.entryId));
    }

    if (result.sourceUrl) {
      const link = document.createElement('a');
      link.className = 'source-link';
      link.href = result.sourceUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = (result.online ? 'Lu en ligne' : 'Souvenir en ligne') + ' : ' + (result.sourceTitle || 'Wikipédia');
      wrap.appendChild(link);
    }

    if (result.needsLearning) {
      lastFallbackInput = result.input;
      const card = buildLearnCard(result.input);
      wrap.appendChild(card);
      setTimeout(() => {
        const field = card.querySelector('input');
        if (field) field.focus({ preventScroll: true });
      }, 260);
    }
    scrollToBottom();
  }

  function buildFeedback(entryId) {
    const row = document.createElement('div');
    row.className = 'feedback';

    const up = document.createElement('button');
    up.type = 'button';
    up.setAttribute('aria-label', 'Réponse utile');
    up.innerHTML = icons.up;

    const down = document.createElement('button');
    down.type = 'button';
    down.setAttribute('aria-label', 'Réponse pas utile');
    down.innerHTML = icons.down;

    const note = document.createElement('span');
    note.className = 'fb-note';

    function commit(positive) {
      bot.giveFeedback(entryId, positive);
      up.classList.toggle('chosen', positive);
      down.classList.toggle('chosen', !positive);
      up.disabled = true;
      down.disabled = true;
      up.style.cursor = 'default';
      down.style.cursor = 'default';
      note.textContent = positive ? 'Nexus retient cette réponse.' : 'Nexus en tiendra compte.';
      save();
      renderPanel();
    }

    up.addEventListener('click', () => commit(true));
    down.addEventListener('click', () => commit(false));

    row.appendChild(up);
    row.appendChild(down);
    row.appendChild(note);
    return row;
  }

  function buildLearnCard(question) {
    const card = document.createElement('div');
    card.className = 'learn-card';

    const title = document.createElement('h4');
    title.textContent = 'Apprends-moi';

    const hint = document.createElement('p');
    hint.textContent = 'Écrivez la réponse correcte à « ' + truncate(question, 90) + ' ».';

    const row = document.createElement('div');
    row.className = 'learn-row';

    const field = document.createElement('input');
    field.type = 'text';
    field.placeholder = 'Votre réponse';
    field.setAttribute('aria-label', 'Réponse à apprendre');
    field.maxLength = 500;

    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Enregistrer';

    function submit() {
      const answer = field.value.trim();
      if (!answer) {
        field.focus();
        return;
      }
      bot.learnFromUser(question, answer);
      card.remove();

      addMessage('system', 'Nexus a mémorisé : « ' + truncate(answer, 70) + ' »');
      addBotReply(bot.respond(question));
      save();
      renderPanel();
    }

    button.addEventListener('click', submit);
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submit();
      }
    });

    row.appendChild(field);
    row.appendChild(button);
    card.appendChild(title);
    card.appendChild(hint);
    card.appendChild(row);
    return card;
  }

  function truncate(text, max) {
    const s = String(text);
    return s.length > max ? s.slice(0, max - 1).trim() + '…' : s;
  }

  /* ---------------- Exchange ---------------- */

  async function send(text) {
    const value = String(text || '').trim();
    if (!value) return;
    addMessage('user', value);
    inputEl.value = '';
    autoGrow();

    let result = null;
    if (bot._canGoOnline()) {
      // Réponse locale immédiate si elle existe ; sinon recherche en ligne.
      const local = bot.respond(value);
      if (local.fallback) {
        const notice = addMessage('system', 'Je ne sais pas encore. Je cherche en ligne…');
        result = await bot.respondAsync(value);
        notice.remove();
      } else {
        result = local;
      }
    } else {
      result = bot.respond(value);
    }

    setTimeout(() => addBotReply(result), 180);
    save();
    renderPanel();
  }

  composerEl.addEventListener('submit', (e) => {
    e.preventDefault();
    send(inputEl.value);
  });

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(inputEl.value);
    }
  });

  function autoGrow() {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + 'px';
  }

  inputEl.addEventListener('input', autoGrow);

  /* ---------------- Panel ---------------- */

  function openPanel() {
    panelEl.classList.add('open');
    panelEl.setAttribute('aria-hidden', 'false');
    overlayEl.hidden = false;
    requestAnimationFrame(() => overlayEl.classList.add('visible'));
    renderPanel();
  }

  function closePanel() {
    panelEl.classList.remove('open');
    panelEl.setAttribute('aria-hidden', 'true');
    overlayEl.classList.remove('visible');
    setTimeout(() => {
      overlayEl.hidden = true;
    }, 300);
  }

  $('brainButton').addEventListener('click', openPanel);
  $('closePanel').addEventListener('click', closePanel);
  overlayEl.addEventListener('click', closePanel);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panelEl.classList.contains('open')) closePanel();
  });

  function formatAge(ms) {
    const minutes = Math.floor(ms / 60000);
    if (minutes < 1) return 'à l\'instant';
    if (minutes < 60) return minutes + ' min';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + ' h';
    return Math.floor(hours / 24) + ' j';
  }

  function timeLabel(ts) {
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function renderPanel() {
    const s = bot.stats();
    $('metricEntries').textContent = String(s.entries);
    $('metricInteractions').textContent = String(s.interactions);
    $('metricConfidence').textContent = Math.round(s.avgConfidence * 100) + '%';
    $('metricAge').textContent = formatAge(s.age);
    $('moodNote').textContent = 'Humeur : ' + s.mood + ' · version ' + s.version.toFixed(1);
    $('panelSub').textContent = s.interactions + ' interactions · ' + s.entries + ' entrées';

    const skillsList = $('skillsList');
    skillsList.textContent = '';
    for (const skill of s.skills) {
      const row = document.createElement('div');
      row.className = 'skill';

      const top = document.createElement('div');
      top.className = 'skill-top';
      const name = document.createElement('span');
      name.className = 'skill-name';
      name.textContent = skill.name;
      const level = document.createElement('span');
      level.className = 'skill-level';
      level.textContent = 'Niv. ' + skill.level;
      top.appendChild(name);
      top.appendChild(level);

      const bar = document.createElement('div');
      bar.className = 'skill-bar';
      const fill = document.createElement('span');
      const pct = Math.max(2, Math.min(100, Math.round((skill.xp / skill.threshold) * 100)));
      fill.style.width = pct + '%';
      bar.appendChild(fill);

      row.appendChild(top);
      row.appendChild(bar);
      skillsList.appendChild(row);
    }

    const logList = $('logList');
    logList.textContent = '';
    const lines = bot.evolutionLog.slice(-12).reverse();
    for (const line of lines) {
      const li = document.createElement('li');
      const time = document.createElement('span');
      time.className = 'log-time';
      time.textContent = timeLabel(line.time);
      const message = document.createElement('span');
      message.className = 'log-message';
      message.textContent = line.message;
      li.appendChild(time);
      li.appendChild(message);
      logList.appendChild(li);
    }

    const toggle = $('toggleLearning');
    const enabled = bot.autonomousLearning.enabled;
    toggle.classList.toggle('active', enabled);
    $('toggleLearningLabel').textContent = enabled ? 'Apprentissage actif' : 'Apprentissage en pause';
    $('learningState').classList.toggle('off', !enabled);
    $('learningLabel').textContent = enabled ? 'Apprentissage' : 'En pause';
    $('versionLabel').textContent = 'v' + s.version.toFixed(1);

    const connected = bot.isConnected();
    const onlineOn = bot.online.enabled;
    let status = 'Hors ligne · savoir local disponible';
    if (connected && onlineOn) status = 'Connecté · recherche et veille en ligne actives';
    else if (connected) status = 'Connecté · recherche en ligne en pause';
    $('onlineStatus').textContent = status;
    $('webNote').textContent =
      bot.webCache.size +
      (bot.webCache.size > 1 ? ' fiches gardées' : ' fiche gardée') +
      ' · ' +
      bot.veille.learned +
      ' apprises cette session';
    $('toggleOnline').classList.toggle('active', onlineOn);
    $('toggleOnlineLabel').textContent = onlineOn ? 'Recherche en ligne active' : 'Recherche en ligne en pause';

    if (typeof renderSearch === 'function') renderSearch();
  }

  /* ---------------- Recherche dans la mémoire ---------------- */

  const searchInput = $('knowledgeSearch');
  const searchResults = $('searchResults');
  const searchCount = $('searchCount');
  const searchClear = $('searchClear');
  let searchTimer = null;

  function renderSearch() {
    const query = searchInput.value.trim();
    searchClear.hidden = query.length === 0;
    searchResults.textContent = '';

    if (!query) {
      searchCount.textContent = bot.knowledge.size + ' connaissances. Tapez un mot pour voir la question et la réponse.';
      return;
    }

    const found = bot.searchKnowledge(query, 60);
    const total = bot.countKnowledge(query);
    if (total === 0) {
      searchCount.textContent = 'Aucun résultat pour « ' + query + ' ».';
      return;
    }
    searchCount.textContent =
      total + (total > 1 ? ' résultats' : ' résultat') + (total > found.length ? ' · ' + found.length + ' affichés' : '');

    const frag = document.createDocumentFragment();
    for (const item of found) {
      const li = document.createElement('li');
      li.className = 'search-item';

      const q = document.createElement('p');
      q.className = 'search-question';
      q.textContent = item.question;

      const a = document.createElement('p');
      a.className = 'search-answer';
      a.textContent = item.answer;

      const meta = document.createElement('div');
      meta.className = 'search-meta';
      const cat = document.createElement('span');
      cat.className = 'search-tag';
      cat.textContent = item.category;
      meta.appendChild(cat);

      li.appendChild(q);
      li.appendChild(a);
      li.appendChild(meta);
      frag.appendChild(li);
    }
    searchResults.appendChild(frag);
  }

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderSearch, 90);
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    renderSearch();
  });

  $('toggleLearning').addEventListener('click', () => {
    if (bot.autonomousLearning.enabled) bot._stopAutonomousLearning();
    else bot._startAutonomousLearning();
    save();
    renderPanel();
  });

  $('toggleOnline').addEventListener('click', () => {
    bot.online.enabled = !bot.online.enabled;
    if (bot.online.enabled) bot.online.learning = true;
    save();
    renderPanel();
    addMessage(
      'system',
      bot.online.enabled
        ? 'Recherche en ligne activée. Nexus lit Wikipédia et garde une fiche hors ligne.'
        : 'Recherche en ligne en pause. Nexus continue avec son savoir local.'
    );
    if (bot.online.enabled) bot._veilleTick().catch(() => {});
  });

  window.addEventListener('online', () => {
    addMessage('system', 'Connexion retrouvée. Nexus peut apprendre en ligne.');
    bot._veilleTick().catch(() => {});
    renderPanel();
  });

  window.addEventListener('offline', () => {
    addMessage('system', 'Connexion perdue. Nexus passe sur son savoir local et ses fiches gardées.');
    renderPanel();
  });

  $('evolveButton').addEventListener('click', () => {
    const v = bot.evolve();
    save();
    renderPanel();
    addMessage('system', 'Évolution : Nexus est passé en version ' + v.toFixed(1) + '.');
  });

  /* ---------------- Persistence ---------------- */

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, bot.export());
    } catch (err) {
      console.warn('Sauvegarde impossible', err);
    }
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      bot.import(raw);
      return true;
    } catch (err) {
      console.warn('Restauration impossible', err);
      return false;
    }
  }

  $('exportButton').addEventListener('click', () => {
    const blob = new Blob([bot.export()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexus-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });

  $('importButton').addEventListener('click', () => $('importFile').click());

  $('importFile').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        bot.autonomousLearning.enabled = false;
        bot.import(String(reader.result));
        bot._startAutonomousLearning();
        bot.applyTrainingPack();
        save();
        renderPanel();
        resetConversation(
          'État importé : ' + bot.knowledge.size + ' connaissances et ' + bot.webCache.size + ' fiches en ligne.'
        );
      } catch (err) {
        addMessage('system', 'Import impossible : le fichier n\'est pas un état Nexus valide.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  function resetConversation(notice) {
    messagesEl.textContent = '';
    addMessage('system', 'Nexus · v' + bot.version.toFixed(1) + ' · apprentissage local');
    if (notice) addMessage('system', notice);
    addBotReply({
      text: 'Bonjour. Je suis Nexus. Je connais beaucoup de domaines hors ligne. Si internet est là, je cherche et j\'apprends en ligne, puis je garde tout. Posez-moi une question, ou dites-moi « aide ».',
      entryId: null,
      needsLearning: false,
      input: '',
    });
  }

  /* ---------------- Boot ---------------- */

  const restored = loadSaved();
  const trained = bot.applyTrainingPack();
  if (trained > 0) save();
  const savedHistory = bot.conversationHistory.filter((h) => h.role === 'user' || h.role === 'bot');

  if (restored && savedHistory.length > 0) {
    addMessage('system', 'Nexus · v' + bot.version.toFixed(1) + ' · mémoire restaurée');
    const tail = savedHistory.slice(-14);
    for (const turn of tail) {
      if (turn.role === 'user') addMessage('user', turn.text);
      else if (turn.role === 'bot') {
        const wrap = addMessage('bot', turn.text, { lead: true });
        if (turn.entryId) wrap.appendChild(buildFeedback(turn.entryId));
      }
    }
    addMessage('system', 'Reprise de la conversation');
  } else {
    resetConversation(null);
  }

  if (trained > 0) {
    addMessage('system', 'Entraînement : ' + trained + ' connaissances ajoutées.');
  }

  renderPanel();
  setInterval(() => {
    if (bot.autonomousLearning.enabled) {
      renderPanel();
      save();
    }
  }, 20000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });

  window.addEventListener('pagehide', save);
})();
