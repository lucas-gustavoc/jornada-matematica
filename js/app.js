import {
  LEVELS,
  calculateStars,
  generateBoardValues,
  getLevelConfig
} from './levels.js';
import {
  OP_SYMBOLS,
  computeBinaryOp,
  findValidMovesThreeDice,
  findValidMovesTwoDice,
  findValidSecondSteps,
  formatWrongAttemptMessage
} from './math-engine.js';
import {
  getMainTotalStars,
  isLevelUnlocked,
  loadProgress,
  recordLevelWin,
  resetProgress,
  saveProgress
} from './storage.js';
import { soundEngine } from './audio.js';
import { launchConfetti } from './confetti.js';

// Posições dos pontinhos (grade 3x3: índices 0..8) para faces de dado 1..6
const PIP_PATTERNS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

const els = {
  confettiCanvas: document.getElementById('confetti-canvas'),
  viewMap: document.getElementById('view-map'),
  viewGame: document.getElementById('view-game'),
  mapStarsCount: document.getElementById('map-stars-count'),
  freeModeBanner: document.getElementById('free-mode-banner'),
  levelList: document.getElementById('level-list'),
  btnPlayPrimary: document.getElementById('btn-play-primary'),
  btnOpenSettings: document.getElementById('btn-open-settings'),

  btnBackMap: document.getElementById('btn-back-map'),
  gameLevelName: document.getElementById('game-level-name'),
  gameRollsPill: document.getElementById('game-rolls-pill'),
  gameLiveStars: document.getElementById('game-live-stars'),
  btnRestart: document.getElementById('btn-restart'),
  btnMute: document.getElementById('btn-mute'),
  variantBar: document.getElementById('variant-bar'),
  boardGrid: document.getElementById('board-grid'),
  feedbackBar: document.getElementById('feedback-bar'),
  magicBanner: document.getElementById('magic-banner'),
  diceTray: document.getElementById('dice-tray'),
  btnUndoStep: document.getElementById('btn-undo-step'),
  opsRow: document.getElementById('ops-row'),
  btnHint: document.getElementById('btn-hint'),
  btnRoll: document.getElementById('btn-roll'),

  modalVictory: document.getElementById('modal-victory'),
  victoryStars: document.getElementById('victory-stars'),
  victoryTitle: document.getElementById('victory-title'),
  victorySubtitle: document.getElementById('victory-subtitle'),
  victoryRolls: document.getElementById('victory-rolls'),
  victoryBest: document.getElementById('victory-best'),
  victoryBadges: document.getElementById('victory-badges'),
  btnNextLevel: document.getElementById('btn-next-level'),
  btnReplayLevel: document.getElementById('btn-replay-level'),
  btnVictoryMap: document.getElementById('btn-victory-map'),

  modalSettings: document.getElementById('modal-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  toggleSound: document.getElementById('toggle-sound'),
  toggleFreeMode: document.getElementById('toggle-free-mode'),
  btnResetProgress: document.getElementById('btn-reset-progress'),
  resetConfirmBox: document.getElementById('reset-confirm-box'),
  btnResetCancel: document.getElementById('btn-reset-cancel'),
  btnResetConfirm: document.getElementById('btn-reset-confirm')
};

let progress = loadProgress();
soundEngine.setEnabled(progress.settings.soundEnabled);

let game = null;
let rollTimeoutId = null;

function createStarsHTML(count, total = 3) {
  let html = '';
  for (let i = 1; i <= total; i += 1) {
    html += `<span class="${i <= count ? 'star-filled' : 'star-empty'}">★</span>`;
  }
  return html;
}

function getNextRecommendedLevelNumber() {
  for (const lvl of LEVELS) {
    if (isLevelUnlocked(lvl.number, progress) && !progress.records[lvl.recordKey]) {
      return lvl.number;
    }
  }
  return Math.min(4, progress.unlockedMaxLevel);
}

/* ==================== TELA 1: MAPA DA JORNADA ==================== */
function renderMap() {
  const totalStars = getMainTotalStars(progress);
  els.mapStarsCount.textContent = `${totalStars} / 12`;
  els.freeModeBanner.classList.toggle('hidden', !progress.settings.parentFreeMode);

  const recommended = getNextRecommendedLevelNumber();
  els.levelList.innerHTML = '';

  LEVELS.forEach((lvl) => {
    const unlocked = isLevelUnlocked(lvl.number, progress);
    const rec = progress.records[lvl.recordKey];
    const recD9 = lvl.supportsD9Variant ? progress.records.level3_d9 : null;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `level-card theme-${lvl.themeColor}${unlocked ? '' : ' locked'}${
      unlocked && lvl.number === recommended ? ' current-focus' : ''
    }`;
    btn.disabled = !unlocked;
    btn.setAttribute('role', 'listitem');
    btn.dataset.level = String(lvl.number);

    let metaHTML = '';
    if (!unlocked) {
      metaHTML = `<span>Vença a Fase ${lvl.number - 1} para liberar</span>`;
    } else if (rec) {
      metaHTML = `
        <span class="level-stars-row">${createStarsHTML(rec.bestStars)}</span>
        <span>Recorde: ${rec.bestRolls} roladas</span>
      `;
    } else {
      metaHTML = `
        <span class="level-stars-row">${createStarsHTML(0)}</span>
        <span>Pronta para jogar!</span>
      `;
    }

    if (unlocked && recD9) {
      metaHTML += `<span class="level-d9-pill">1–9: ${'★'.repeat(recD9.bestStars)} (${recD9.bestRolls})</span>`;
    }

    btn.innerHTML = `
      <div class="level-medallion">${unlocked ? lvl.number : '🔒'}</div>
      <div class="level-info">
        <div class="level-top-line">
          <span class="level-name">${lvl.number}. ${lvl.name}</span>
          <span class="level-badge">${lvl.badge}</span>
        </div>
        <p class="level-desc">${lvl.subtitle}</p>
        <div class="level-meta">${metaHTML}</div>
      </div>
      <span class="level-arrow" aria-hidden="true">›</span>
    `;

    if (unlocked) {
      btn.addEventListener('click', () => {
        soundEngine.playTap();
        startLevel(lvl.number, 'default');
      });
    }

    els.levelList.appendChild(btn);
  });

  const recLvl = getLevelConfig(recommended);
  els.btnPlayPrimary.textContent = `Jogar Fase ${recLvl.number} · ${recLvl.name}`;
  els.btnPlayPrimary.onclick = () => {
    soundEngine.playTap();
    startLevel(recLvl.number, 'default');
  };
}

function showView(viewName) {
  const isMap = viewName === 'map';
  els.viewMap.classList.toggle('active', isMap);
  els.viewGame.classList.toggle('active', !isMap);
  if (isMap) {
    clearPendingRoll();
    renderMap();
  }
}

/* ==================== LÓGICA DA PARTIDA ==================== */
function clearPendingRoll() {
  if (rollTimeoutId !== null) {
    clearTimeout(rollTimeoutId);
    rollTimeoutId = null;
  }
}

function startLevel(levelNumber, variant = 'default') {
  clearPendingRoll();
  const config = getLevelConfig(levelNumber, variant);
  const values = generateBoardValues(config);

  game = {
    config,
    tiles: values.map((value, idx) => ({ id: idx, value, cleared: false })),
    dice: null,
    isRolling: false,
    validRolls: 0,
    hasPlayableRoll: false,
    deadEnd: false,
    lockedDieIndex: null,
    selectedOp: null,
    // Estado específico da Fase 4 (3 dados em 2 etapas)
    selectedDiceIndices: [],
    step1: null, // { pairIndices, remainingIndex, op, calc }
    hintOps: [],
    hintDiceIndices: [],
    won: false
  };

  els.modalVictory.classList.add('hidden');
  showView('game');
  renderGameHeader();
  renderVariantBar();
  renderBoard();
  setFeedback('Toque em <strong>Rolar Dados</strong> para começar!', 'neutral');
  renderControls();
}

function getRemainingValues() {
  return game.tiles.filter((t) => !t.cleared).map((t) => t.value);
}

function getRemainingCount() {
  return game.tiles.reduce((acc, t) => acc + (t.cleared ? 0 : 1), 0);
}

function isMagicDieAvailable() {
  return Boolean(game && !game.won && game.dice && getRemainingCount() <= 2);
}

function renderGameHeader() {
  const { config, validRolls } = game;
  const suffix = config.variant === 'd9' ? ' (1–9)' : '';
  els.gameLevelName.textContent = `Fase ${config.number} · ${config.name}${suffix}`;
  els.gameRollsPill.textContent = `Roladas: ${validRolls}`;
  const currentStars = calculateStars(Math.max(1, validRolls), config.starThresholds);
  els.gameLiveStars.innerHTML = createStarsHTML(currentStars);
  els.btnMute.textContent = progress.settings.soundEnabled ? '🔊' : '🔇';
}

function renderVariantBar() {
  const show = Boolean(game.config.supportsD9Variant);
  els.variantBar.classList.toggle('hidden', !show);
  if (!show) return;

  els.variantBar.querySelectorAll('.variant-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.variant === game.config.variant);
  });
}

function setFeedback(html, tone = 'neutral') {
  els.feedbackBar.className = `feedback-bar ${tone}`;
  els.feedbackBar.innerHTML = html;
}

function renderBoard() {
  const { config, tiles } = game;
  els.boardGrid.className = `board-grid cols-${config.cols}`;
  els.boardGrid.innerHTML = '';

  const readyToPickTile = Boolean(getActiveCalculation());

  tiles.forEach((tile) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tile${tile.cleared ? ' cleared' : ''}${
      readyToPickTile && !tile.cleared ? ' ready-target' : ''
    }`;
    btn.dataset.tileId = String(tile.id);
    btn.disabled = tile.cleared || game.won || game.isRolling;
    btn.innerHTML = `<span class="tile-num">${tile.value}</span>`;
    btn.setAttribute('aria-label', tile.cleared ? `Casa ${tile.value} eliminada` : `Número ${tile.value}`);

    btn.addEventListener('click', () => handleTileClick(tile.id, btn));
    els.boardGrid.appendChild(btn);
  });
}

function updateBoardReadyHighlight() {
  const ready = Boolean(getActiveCalculation());
  els.boardGrid.querySelectorAll('.tile').forEach((tileEl) => {
    const isCleared = tileEl.classList.contains('cleared');
    tileEl.classList.toggle('ready-target', ready && !isCleared);
  });
}

function getActiveCalculation() {
  if (!game || !game.dice || !game.hasPlayableRoll || game.isRolling) return null;

  if (game.config.diceCount === 2) {
    if (!game.selectedOp) return null;
    const calc = computeBinaryOp(game.dice[0], game.dice[1], game.selectedOp);
    return calc.valid ? calc : null;
  }

  // Fase 4: cálculo final pronto quando Etapa 1 foi fundida e 2ª operação selecionada
  if (game.step1 && game.selectedOp) {
    const thirdVal = game.dice[game.step1.remainingIndex];
    const calc = computeBinaryOp(game.step1.calc.result, thirdVal, game.selectedOp);
    return calc.valid ? calc : null;
  }

  return null;
}

function renderDieFace(value, maxVal) {
  if (maxVal <= 6 && PIP_PATTERNS[value]) {
    const active = new Set(PIP_PATTERNS[value]);
    let cells = '';
    for (let i = 0; i < 9; i += 1) {
      cells += active.has(i) ? '<span class="pip"></span>' : '<span></span>';
    }
    return `<div class="pips-grid" aria-hidden="true">${cells}</div>`;
  }
  return `<span class="die-num-face">${value}</span>`;
}

function renderControls() {
  const magicAvailable = isMagicDieAvailable();
  els.magicBanner.classList.toggle('hidden', !magicAvailable);

  renderDiceTray(magicAvailable);
  renderOpsRow();
  renderActionButtons(magicAvailable);
}

function renderDiceTray(magicAvailable) {
  const { config, dice, isRolling, lockedDieIndex, selectedDiceIndices, step1, hintDiceIndices } =
    game;

  els.diceTray.innerHTML = '';
  els.btnUndoStep.classList.toggle('hidden', !(config.diceCount === 3 && step1));

  // Se ainda não rolou nenhum dado
  if (!dice) {
    for (let i = 0; i < config.diceCount; i += 1) {
      const slot = document.createElement('div');
      slot.className = 'die-slot';
      slot.innerHTML = `<div class="die-btn empty" aria-hidden="true">?</div>`;
      els.diceTray.appendChild(slot);
    }
    return;
  }

  // Fase 4 com Etapa 1 já concluída: exibe Cartão Parcial + 3º dado
  if (config.diceCount === 3 && step1) {
    const partialEl = document.createElement('div');
    partialEl.className = 'partial-card';
    partialEl.innerHTML = `
      <span class="partial-expr">${step1.calc.expr}</span>
      <strong class="partial-val">${step1.calc.result}</strong>
    `;
    els.diceTray.appendChild(partialEl);

    const remIdx = step1.remainingIndex;
    const remVal = dice[remIdx];
    const slot = document.createElement('div');
    slot.className = 'die-slot';

    const dieBtn = document.createElement('button');
    dieBtn.type = 'button';
    dieBtn.className = 'die-btn selected';
    dieBtn.disabled = true;
    dieBtn.setAttribute('aria-label', `Terceiro dado: ${remVal}`);
    dieBtn.innerHTML = renderDieFace(remVal, config.diceMax);
    slot.appendChild(dieBtn);
    els.diceTray.appendChild(slot);
    return;
  }

  // Exibição normal dos 2 ou 3 dados
  dice.forEach((val, idx) => {
    const slot = document.createElement('div');
    slot.className = 'die-slot';

    const isLocked = lockedDieIndex === idx;
    const isSelected = selectedDiceIndices.includes(idx);
    const isHinted = hintDiceIndices.includes(idx);

    const isDieRolling = isRolling && !isLocked;
    const dieBtn = document.createElement('button');
    dieBtn.type = 'button';
    dieBtn.className = `die-btn${isDieRolling ? ' rolling' : ''}${
      isSelected ? ' selected' : ''
    }${isLocked ? ' locked' : ''}${isHinted ? ' hint-glow' : ''}`;
    dieBtn.setAttribute(
      'aria-label',
      isDieRolling || val === null ? `Dado ${idx + 1}: rolando` : `Dado ${idx + 1}: valor ${val}`
    );
    dieBtn.innerHTML = `${isDieRolling || val === null ? '' : renderDieFace(val, config.diceMax)}${
      isLocked ? '<span class="die-lock-badge" aria-hidden="true">🔒</span>' : ''
    }`;

    if (config.diceCount === 3) {
      // Na Fase 4, tocar no dado seleciona para a Etapa 1
      dieBtn.disabled = isRolling || !game.hasPlayableRoll;
      dieBtn.addEventListener('click', () => handlePhase4DieSelect(idx));
    } else if (magicAvailable) {
      // Nas Fases 1-3 com Dado Mágico, tocar no próprio dado trava/destrava
      dieBtn.disabled = isRolling;
      dieBtn.addEventListener('click', () => toggleMagicLock(idx));
    } else {
      dieBtn.disabled = true;
    }

    slot.appendChild(dieBtn);

    // Botão explícito de trava do Dado Mágico (evita conflito com seleção na Fase 4 e deixa claro em todas as fases)
    if (magicAvailable) {
      const lockBtn = document.createElement('button');
      lockBtn.type = 'button';
      lockBtn.className = `magic-lock-pill${isLocked ? ' active' : ''}`;
      lockBtn.disabled = isRolling;
      lockBtn.textContent = isLocked ? '🔒 Travado' : '🔓 Travar';
      lockBtn.addEventListener('click', () => toggleMagicLock(idx));
      slot.appendChild(lockBtn);
    }

    els.diceTray.appendChild(slot);
  });
}

function getCurrentOperandsForOps() {
  if (!game || !game.dice || !game.hasPlayableRoll || game.isRolling) return null;

  if (game.config.diceCount === 2) {
    return [game.dice[0], game.dice[1]];
  }

  if (game.step1) {
    return [game.step1.calc.result, game.dice[game.step1.remainingIndex]];
  }

  if (game.selectedDiceIndices.length === 2) {
    return [
      game.dice[game.selectedDiceIndices[0]],
      game.dice[game.selectedDiceIndices[1]]
    ];
  }

  return null;
}

function renderOpsRow() {
  const { config, selectedOp, hintOps } = game;
  const operands = getCurrentOperandsForOps();

  els.opsRow.innerHTML = '';

  config.ops.forEach((op) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'op-btn';
    btn.dataset.op = op;
    btn.textContent = OP_SYMBOLS[op];
    btn.setAttribute('aria-label', `Operação ${OP_SYMBOLS[op]}`);

    let isSoftDisabled = false;
    if (!operands) {
      btn.disabled = true;
    } else {
      const testCalc = computeBinaryOp(operands[0], operands[1], op);
      if (!testCalc.valid) {
        isSoftDisabled = true;
        btn.classList.add('soft-disabled');
      }
    }

    if (selectedOp === op) {
      btn.classList.add('selected');
    }

    if (hintOps.includes(op)) {
      btn.classList.add('hint-glow');
    }

    btn.addEventListener('click', () => handleOperatorClick(op, isSoftDisabled));
    els.opsRow.appendChild(btn);
  });
}

function renderActionButtons(magicAvailable) {
  const canRoll =
    !game.isRolling &&
    !game.won &&
    (!game.hasPlayableRoll || (magicAvailable && game.lockedDieIndex !== null));

  els.btnRoll.disabled = !canRoll;
  els.btnRoll.classList.toggle('pulse-cta', canRoll && (!game.dice || game.deadEnd));

  if (magicAvailable && game.lockedDieIndex !== null) {
    els.btnRoll.textContent =
      game.config.diceCount === 3 ? '✨ Rolar outros 2' : '✨ Rolar outro dado';
  } else {
    els.btnRoll.textContent = '🎲 Rolar Dados';
  }

  els.btnHint.disabled = !game.hasPlayableRoll || game.isRolling || game.won;
}

/* ==================== INTERAÇÕES DE JOGO ==================== */
function rollSingleDie(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function handleRollDice() {
  if (!game || game.isRolling || game.won) return;

  const { config, dice, lockedDieIndex } = game;
  const keepLocked = isMagicDieAvailable() && lockedDieIndex !== null && dice;

  soundEngine.playRoll();
  game.isRolling = true;
  game.selectedOp = null;
  game.selectedDiceIndices = [];
  game.step1 = null;
  game.hintOps = [];
  game.hintDiceIndices = [];
  game.deadEnd = false;

  // Mantém apenas o dado travado visível durante a animação; os demais giram sem números provisórios
  const rollingDice = [];
  for (let i = 0; i < config.diceCount; i += 1) {
    rollingDice.push(keepLocked && i === lockedDieIndex ? dice[i] : null);
  }
  game.dice = rollingDice;
  setFeedback('Rolando os dados...', 'neutral');
  renderControls();

  rollTimeoutId = setTimeout(() => {
    rollTimeoutId = null;
    if (!game) return;

    const finalDice = [];
    for (let i = 0; i < config.diceCount; i += 1) {
      finalDice.push(
        keepLocked && i === lockedDieIndex
          ? dice[i]
          : rollSingleDie(config.diceMin, config.diceMax)
      );
    }

    game.dice = finalDice;
    game.isRolling = false;

    const remaining = getRemainingValues();
    const validMoves =
      config.diceCount === 2
        ? findValidMovesTwoDice(finalDice, config.ops, remaining)
        : findValidMovesThreeDice(finalDice, config.ops, remaining);

    if (validMoves.length === 0) {
      game.hasPlayableRoll = false;
      game.deadEnd = true;
      setFeedback(
        'Sem jogadas possíveis — role de novo! <small>(não conta rolada)</small>',
        'info'
      );
    } else {
      game.validRolls += 1;
      game.hasPlayableRoll = true;
      game.deadEnd = false;
      if (config.diceCount === 2) {
        setFeedback('Escolha uma operação abaixo e toque no resultado!', 'neutral');
      } else {
        setFeedback('Etapa 1: toque em <strong>2 dados</strong> e escolha a 1ª operação.', 'neutral');
      }
    }

    renderGameHeader();
    renderBoard();
    renderControls();
  }, 340);
}

function toggleMagicLock(idx) {
  if (!isMagicDieAvailable() || game.isRolling) return;
  soundEngine.playMagicLock();
  game.lockedDieIndex = game.lockedDieIndex === idx ? null : idx;
  game.hintOps = [];
  game.hintDiceIndices = [];

  if (game.lockedDieIndex !== null) {
    setFeedback(
      `Dado <strong>${game.dice[idx]}</strong> travado! Toque em <strong>Rolar</strong> para girar o(s) outro(s).`,
      'info'
    );
  } else if (game.deadEnd) {
    setFeedback('Sem jogadas possíveis — role de novo!', 'info');
  } else {
    setFeedback('Trava removida. Escolha uma operação ou trave outro dado.', 'neutral');
  }

  renderControls();
}

function handlePhase4DieSelect(idx) {
  if (!game || game.config.diceCount !== 3 || !game.hasPlayableRoll || game.step1 || game.isRolling) {
    return;
  }

  soundEngine.playTap();
  game.hintOps = [];
  game.hintDiceIndices = [];

  const pos = game.selectedDiceIndices.indexOf(idx);
  if (pos >= 0) {
    game.selectedDiceIndices.splice(pos, 1);
  } else if (game.selectedDiceIndices.length < 2) {
    game.selectedDiceIndices.push(idx);
  } else {
    // Substitui o primeiro selecionado para manter fluido
    game.selectedDiceIndices = [game.selectedDiceIndices[1], idx];
  }

  if (game.selectedDiceIndices.length === 2) {
    const a = game.dice[game.selectedDiceIndices[0]];
    const b = game.dice[game.selectedDiceIndices[1]];
    setFeedback(`Dados <strong>${a}</strong> e <strong>${b}</strong> prontos — escolha a 1ª operação!`, 'neutral');
  } else if (game.selectedDiceIndices.length === 1) {
    setFeedback('Toque em mais <strong>1 dado</strong> para combinar.', 'neutral');
  } else {
    setFeedback('Etapa 1: toque em <strong>2 dados</strong> e escolha a 1ª operação.', 'neutral');
  }

  renderControls();
}

function handleOperatorClick(op, isSoftDisabled) {
  if (!game || !game.hasPlayableRoll || game.isRolling) return;

  const operands = getCurrentOperandsForOps();
  if (!operands) return;

  const calc = computeBinaryOp(operands[0], operands[1], op);
  if (isSoftDisabled || !calc.valid) {
    soundEngine.playError();
    if (calc.reason === 'div-by-zero') {
      setFeedback('Não é possível dividir por 0 — tente outra operação.', 'error');
    } else {
      setFeedback(`${calc.expr} não dá conta exata — escolha outra operação.`, 'error');
    }
    return;
  }

  game.hintOps = [];
  game.hintDiceIndices = [];

  // Fases 1 a 3 (2 dados)
  if (game.config.diceCount === 2) {
    soundEngine.playTap();
    game.selectedOp = op;
    setFeedback(`${calc.expr} = ?`, 'expr');
    renderControls();
    updateBoardReadyHighlight();
    return;
  }

  // Fase 4 — Etapa 1: fundir os 2 dados escolhidos no resultado parcial
  if (!game.step1) {
    soundEngine.playMerge();
    const [i, j] = game.selectedDiceIndices;
    const remainingIndex = [0, 1, 2].find((x) => x !== i && x !== j);
    game.step1 = {
      pairIndices: [i, j],
      remainingIndex,
      op,
      calc
    };
    game.selectedDiceIndices = [];
    game.selectedOp = null;

    const thirdVal = game.dice[remainingIndex];
    setFeedback(
      `<strong>${calc.expr} = ${calc.result}</strong>! Agora escolha a 2ª operação com o dado <strong>${thirdVal}</strong>.`,
      'neutral'
    );
    renderControls();
    updateBoardReadyHighlight();
    return;
  }

  // Fase 4 — Etapa 2: selecionar a 2ª operação
  soundEngine.playTap();
  game.selectedOp = op;
  setFeedback(`${calc.expr} = ?`, 'expr');
  renderControls();
  updateBoardReadyHighlight();
}

function handleUndoStep1() {
  if (!game || !game.step1 || game.isRolling) return;
  soundEngine.playTap();
  game.step1 = null;
  game.selectedOp = null;
  game.selectedDiceIndices = [];
  game.hintOps = [];
  game.hintDiceIndices = [];
  setFeedback('Etapa 1 desfeita! Toque em <strong>2 dados</strong> e escolha a 1ª operação.', 'neutral');
  renderControls();
  updateBoardReadyHighlight();
}

function handleTileClick(tileId, tileEl) {
  if (!game || game.won || game.isRolling) return;

  if (!game.dice || !game.hasPlayableRoll) {
    setFeedback('Role os dados primeiro para jogar!', 'info');
    return;
  }

  const calc = getActiveCalculation();
  if (!calc) {
    soundEngine.playTap();
    if (game.config.diceCount === 3 && !game.step1) {
      setFeedback('Primeiro escolha <strong>2 dados</strong> e a <strong>1ª operação</strong> abaixo!', 'info');
    } else {
      setFeedback('Primeiro escolha uma <strong>operação</strong> abaixo!', 'info');
      els.opsRow.classList.remove('nudge');
      void els.opsRow.offsetWidth;
      els.opsRow.classList.add('nudge');
    }
    return;
  }

  const tile = game.tiles[tileId];
  if (!tile || tile.cleared) return;

  if (tile.value === calc.result) {
    // ACERTO!
    tile.cleared = true;
    soundEngine.playSuccess();
    tileEl.classList.add('cleared', 'pop-success');
    tileEl.disabled = true;

    game.hasPlayableRoll = false;
    game.selectedOp = null;
    game.selectedDiceIndices = [];
    game.step1 = null;
    game.lockedDieIndex = null;
    game.hintOps = [];
    game.hintDiceIndices = [];

    const remaining = getRemainingCount();
    if (remaining === 0) {
      handleVictory();
      return;
    }

    setFeedback(`Muito bem! <strong>${calc.expr} = ${tile.value}</strong>! Role os dados novamente.`, 'success');
    renderControls();
    updateBoardReadyHighlight();
  } else {
    // ERRO LEVE E EDUCATIVO
    soundEngine.playError();
    tileEl.classList.remove('shake-error');
    void tileEl.offsetWidth;
    tileEl.classList.add('shake-error');
    setTimeout(() => tileEl.classList.remove('shake-error'), 420);
    setFeedback(formatWrongAttemptMessage(calc.expr, tile.value), 'error');
  }
}

function handleHint() {
  if (!game || !game.hasPlayableRoll || game.isRolling || game.won) return;

  const remaining = getRemainingValues();
  soundEngine.playHint();

  if (game.config.diceCount === 2) {
    const validMoves = findValidMovesTwoDice(game.dice, game.config.ops, remaining);
    game.hintOps = Array.from(new Set(validMoves.map((m) => m.op)));
    game.hintDiceIndices = [];

    const symbols = game.hintOps.map((op) => `<strong>${OP_SYMBOLS[op]}</strong>`).join(' ou ');
    setFeedback(`💡 Dica: tente usar ${symbols} e calcule de cabeça!`, 'info');
    renderControls();
    return;
  }

  // Fase 4: Dica contextual (Etapa 1 ou Etapa 2)
  if (!game.step1) {
    const validMoves = findValidMovesThreeDice(game.dice, game.config.ops, remaining);
    if (validMoves.length > 0) {
      const sample = validMoves[0];
      game.selectedDiceIndices = [...sample.pairIndices];
      game.hintDiceIndices = [...sample.pairIndices];
      game.hintOps = [sample.op1];
      const a = game.dice[sample.pairIndices[0]];
      const b = game.dice[sample.pairIndices[1]];
      setFeedback(
        `💡 Dica: experimente combinar <strong>${a}</strong> e <strong>${b}</strong> usando <strong>${OP_SYMBOLS[sample.op1]}</strong>!`,
        'info'
      );
      renderControls();
    }
    return;
  }

  // Já concluiu Etapa 1 na Fase 4
  const thirdVal = game.dice[game.step1.remainingIndex];
  const secondMoves = findValidSecondSteps(
    game.step1.calc.result,
    thirdVal,
    game.config.ops,
    remaining
  );

  if (secondMoves.length > 0) {
    game.hintOps = Array.from(new Set(secondMoves.map((m) => m.op)));
    const symbols = game.hintOps.map((op) => `<strong>${OP_SYMBOLS[op]}</strong>`).join(' ou ');
    setFeedback(`💡 Dica: agora tente ${symbols} com o dado <strong>${thirdVal}</strong>!`, 'info');
  } else {
    game.hintOps = [];
    setFeedback(
      '💡 Essa combinação parcial não fecha nenhuma casa — toque em <strong>↩ Desfazer</strong> para tentar outro par!',
      'info'
    );
  }
  renderControls();
}

function handleVictory() {
  game.won = true;
  const { config, validRolls } = game;
  const stars = calculateStars(validRolls, config.starThresholds);

  const outcome = recordLevelWin(progress, {
    recordKey: config.recordKey,
    levelNumber: config.number,
    rolls: validRolls,
    stars
  });
  progress = outcome.state;

  soundEngine.playVictory();
  launchConfetti(els.confettiCanvas);
  renderGameHeader();
  renderControls();

  els.victoryStars.innerHTML = createStarsHTML(stars);
  els.victoryTitle.textContent =
    stars === 3 ? 'Incrível!' : stars === 2 ? 'Muito bem!' : 'Fase concluída!';
  els.victorySubtitle.textContent = `Você completou a Fase ${config.number} (${config.name})!`;
  els.victoryRolls.textContent = String(validRolls);
  els.victoryBest.textContent = String(outcome.record.bestRolls);

  els.victoryBadges.innerHTML = '';
  if (outcome.newlyUnlockedLevel) {
    const nextCfg = getLevelConfig(outcome.newlyUnlockedLevel);
    const badge = document.createElement('span');
    badge.className = 'v-badge unlock';
    badge.textContent = `🔓 Fase ${nextCfg.number} (${nextCfg.name}) desbloqueada!`;
    els.victoryBadges.appendChild(badge);
  }
  if (outcome.isNewBestRolls && outcome.record.completions > 1) {
    const badge = document.createElement('span');
    badge.className = 'v-badge record';
    badge.textContent = '🏆 Novo recorde de roladas!';
    els.victoryBadges.appendChild(badge);
  }

  const hasNextLevel = config.number < 4;
  els.btnNextLevel.classList.toggle('hidden', !hasNextLevel);
  if (hasNextLevel) {
    const nextCfg = getLevelConfig(config.number + 1);
    els.btnNextLevel.textContent = `Ir para Fase ${nextCfg.number} · ${nextCfg.name} →`;
  }

  els.modalVictory.classList.remove('hidden');
}

/* ==================== CONFIGURAÇÕES (PAIS) ==================== */
function openSettings() {
  els.toggleSound.checked = progress.settings.soundEnabled;
  els.toggleFreeMode.checked = progress.settings.parentFreeMode;
  els.resetConfirmBox.classList.add('hidden');
  els.modalSettings.classList.remove('hidden');
}

function closeSettings() {
  els.modalSettings.classList.add('hidden');
}

/* ==================== EVENTOS GLOBAIS ==================== */
function bindEvents() {
  els.btnOpenSettings.addEventListener('click', () => {
    soundEngine.playTap();
    openSettings();
  });

  els.btnCloseSettings.addEventListener('click', closeSettings);
  els.modalSettings.addEventListener('click', (e) => {
    if (e.target === els.modalSettings) closeSettings();
  });

  els.toggleSound.addEventListener('change', () => {
    progress.settings.soundEnabled = els.toggleSound.checked;
    soundEngine.setEnabled(progress.settings.soundEnabled);
    saveProgress(progress);
    if (progress.settings.soundEnabled) soundEngine.playTap();
    if (game) renderGameHeader();
  });

  els.toggleFreeMode.addEventListener('change', () => {
    progress.settings.parentFreeMode = els.toggleFreeMode.checked;
    saveProgress(progress);
    soundEngine.playTap();
    renderMap();
  });

  els.btnResetProgress.addEventListener('click', () => {
    soundEngine.playTap();
    els.resetConfirmBox.classList.remove('hidden');
  });

  els.btnResetCancel.addEventListener('click', () => {
    els.resetConfirmBox.classList.add('hidden');
  });

  els.btnResetConfirm.addEventListener('click', () => {
    progress = resetProgress();
    soundEngine.setEnabled(progress.settings.soundEnabled);
    els.toggleSound.checked = progress.settings.soundEnabled;
    els.toggleFreeMode.checked = progress.settings.parentFreeMode;
    els.resetConfirmBox.classList.add('hidden');
    closeSettings();
    showView('map');
  });

  els.btnBackMap.addEventListener('click', () => {
    soundEngine.playTap();
    showView('map');
  });

  els.btnRestart.addEventListener('click', () => {
    soundEngine.playTap();
    if (game) startLevel(game.config.number, game.config.variant);
  });

  els.btnMute.addEventListener('click', () => {
    progress.settings.soundEnabled = !progress.settings.soundEnabled;
    soundEngine.setEnabled(progress.settings.soundEnabled);
    saveProgress(progress);
    if (progress.settings.soundEnabled) soundEngine.playTap();
    renderGameHeader();
  });

  els.variantBar.querySelectorAll('.variant-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!game || chip.dataset.variant === game.config.variant) return;
      soundEngine.playTap();
      startLevel(3, chip.dataset.variant);
    });
  });

  els.btnRoll.addEventListener('click', handleRollDice);
  els.btnHint.addEventListener('click', handleHint);
  els.btnUndoStep.addEventListener('click', handleUndoStep1);

  els.btnNextLevel.addEventListener('click', () => {
    soundEngine.playTap();
    if (game && game.config.number < 4) {
      startLevel(game.config.number + 1, 'default');
    }
  });

  els.btnReplayLevel.addEventListener('click', () => {
    soundEngine.playTap();
    if (game) startLevel(game.config.number, game.config.variant);
  });

  els.btnVictoryMap.addEventListener('click', () => {
    soundEngine.playTap();
    els.modalVictory.classList.add('hidden');
    showView('map');
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

bindEvents();
renderMap();
registerServiceWorker();
