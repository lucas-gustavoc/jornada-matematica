import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeBinaryOp,
  findValidMovesThreeDice,
  findValidMovesTwoDice,
  findValidSecondSteps,
  formatWrongAttemptMessage,
  getReachableValuesForThreeDice,
  getReachableValuesForTwoDice
} from '../js/math-engine.js';

import {
  calculateStars,
  generateBoardValues,
  getLevelConfig
} from '../js/levels.js';

import {
  createDefaultState,
  getMainTotalStars,
  isLevelUnlocked,
  loadProgress,
  recordLevelWin,
  resetProgress
} from '../js/storage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

test('computeBinaryOp ordena subtração e exige divisão exata sem divisão por zero', () => {
  const add = computeBinaryOp(3, 5, '+');
  assert.equal(add.valid, true);
  assert.equal(add.result, 8);
  assert.equal(add.expr, '3 + 5');

  const sub = computeBinaryOp(2, 6, '-');
  assert.equal(sub.valid, true);
  assert.equal(sub.result, 4);
  assert.equal(sub.expr, '6 − 2');

  const mul = computeBinaryOp(4, 6, '*');
  assert.equal(mul.valid, true);
  assert.equal(mul.result, 24);
  assert.equal(mul.expr, '4 × 6');

  const divOk = computeBinaryOp(2, 6, '/');
  assert.equal(divOk.valid, true);
  assert.equal(divOk.result, 3);
  assert.equal(divOk.expr, '6 ÷ 2');

  const divBad = computeBinaryOp(2, 5, '/');
  assert.equal(divBad.valid, false);
  assert.equal(divBad.reason, 'not-exact');

  const divZero = computeBinaryOp(0, 5, '/');
  assert.equal(divZero.valid, false);
  assert.equal(divZero.reason, 'div-by-zero');
});

test('Fase 1 gera 9 casas com números 1 a 9', () => {
  const cfg = getLevelConfig(1);
  const values = generateBoardValues(cfg);
  assert.equal(values.length, 9);
  assert.deepEqual([...values].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('Fase 2 gera 16 casas de 1 a 12 repetindo 4, 5, 6 e 7', () => {
  const cfg = getLevelConfig(2);
  const values = generateBoardValues(cfg);
  assert.equal(values.length, 16);
  const expected = [1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9, 10, 11, 12];
  assert.deepEqual([...values].sort((a, b) => a - b), expected);
});

test('Fase 3 (Dados 1–6) gera exatamente os 20 valores alcançáveis sem impossíveis', () => {
  const cfg = getLevelConfig(3, 'default');
  const expectedReachable = [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 18, 20, 24, 25, 30, 36
  ];
  const impossible = [13, 14, 17, 19, 21, 22, 23, 26, 27, 28, 29, 31, 32, 33, 34, 35];

  for (let run = 0; run < 10; run += 1) {
    const values = generateBoardValues(cfg);
    assert.equal(values.length, 20);
    assert.deepEqual([...values].sort((a, b) => a - b), expectedReachable);
    for (const bad of impossible) {
      assert.equal(values.includes(bad), false, `Número impossível encontrado: ${bad}`);
    }
  }
});

test('Fase 3 (Dados 1–9) gera 20 valores distintos alcançáveis com presença da tabuada 7–9', () => {
  const cfg = getLevelConfig(3, 'd9');
  const reachable = new Set(getReachableValuesForTwoDice(1, 9, cfg.ops));
  const focus789 = new Set([14, 21, 27, 28, 32, 35, 40, 42, 45, 48, 49, 54, 56, 63, 64, 72, 81]);

  for (let run = 0; run < 15; run += 1) {
    const values = generateBoardValues(cfg);
    assert.equal(values.length, 20);
    assert.equal(new Set(values).size, 20);
    for (const val of values) {
      assert.equal(reachable.has(val), true, `Valor não alcançável com 2d9: ${val}`);
    }
    const focusCount = values.filter((v) => focus789.has(v)).length;
    assert.ok(focusCount >= 10, `Esperado >= 10 valores da tabuada 7-9, obtido ${focusCount}`);
  }
});

test('Fase 4 gera 25 valores distintos entre 1 e 36 e todos 1..36 são alcançáveis com 3d6', () => {
  const cfg = getLevelConfig(4);
  const reachable3d6 = new Set(getReachableValuesForThreeDice(1, 6, cfg.ops));
  for (let n = 1; n <= 36; n += 1) {
    assert.equal(reachable3d6.has(n), true, `Número ${n} deveria ser alcançável na Fase 4`);
  }

  for (let run = 0; run < 10; run += 1) {
    const values = generateBoardValues(cfg);
    assert.equal(values.length, 25);
    assert.equal(new Set(values).size, 25);
    for (const val of values) {
      assert.ok(val >= 1 && val <= 36, `Fora do intervalo 1..36: ${val}`);
    }
  }
});

test('Detecção de jogadas válidas e dead-end para 2 dados e 3 dados', () => {
  // 2 dados: [2, 5] com + e - gera 7 e 3
  const moves2 = findValidMovesTwoDice([2, 5], ['+', '-'], [3, 9]);
  assert.equal(moves2.length, 1);
  assert.equal(moves2[0].op, '-');
  assert.equal(moves2[0].result, 3);

  // Dead-end 2 dados: [1, 1] só gera 2 (+) ou 0 (-)
  const dead2 = findValidMovesTwoDice([1, 1], ['+', '-'], [8, 9]);
  assert.equal(dead2.length, 0);

  // 3 dados: [2, 5, 6] atingindo 28 via (6 * 5) - 2 = 28
  const moves3 = findValidMovesThreeDice([2, 5, 6], ['+', '-', '*', '/'], [28]);
  assert.ok(moves3.length >= 1);
  assert.ok(moves3.some((m) => m.result === 28));

  // Segunda etapa quando parcial = 30 e 3º dado = 2 -> 30 - 2 = 28
  const step2 = findValidSecondSteps(30, 2, ['+', '-', '*', '/'], [28]);
  assert.equal(step2.length, 1);
  assert.equal(step2[0].op, '-');

  // Dead-end 3 dados: [1, 1, 1] não atinge 36
  const dead3 = findValidMovesThreeDice([1, 1, 1], ['+', '-', '*', '/'], [36]);
  assert.equal(dead3.length, 0);
});

test('Mensagem de erro educativo formata corretamente', () => {
  assert.equal(
    formatWrongAttemptMessage('3 + 5', 9),
    '3 + 5 não dá 9 — tente outro número!'
  );
});

test('Cálculo de estrelas respeita limiares da Fase 1 e fases seguintes', () => {
  const f1 = getLevelConfig(1).starThresholds;
  assert.equal(calculateStars(9, f1), 3);
  assert.equal(calculateStars(12, f1), 3);
  assert.equal(calculateStars(13, f1), 2);
  assert.equal(calculateStars(16, f1), 2);
  assert.equal(calculateStars(17, f1), 1);
  assert.equal(calculateStars(25, f1), 1);
});

test('Desbloqueio sequencial rigoroso: primeira execução só abre Fase 1 e vencer com 1 estrela libera próxima', () => {
  const mem = createMemoryStorage();
  let state = loadProgress(mem);

  assert.equal(state.unlockedMaxLevel, 1);
  assert.equal(isLevelUnlocked(1, state), true);
  assert.equal(isLevelUnlocked(2, state), false);
  assert.equal(isLevelUnlocked(3, state), false);
  assert.equal(isLevelUnlocked(4, state), false);

  // Vencer Fase 1 com apenas 1 estrela libera Fase 2
  const win1 = recordLevelWin(
    state,
    { recordKey: 'level1', levelNumber: 1, rolls: 20, stars: 1 },
    mem
  );
  state = win1.state;
  assert.equal(win1.newlyUnlockedLevel, 2);
  assert.equal(isLevelUnlocked(2, state), true);
  assert.equal(isLevelUnlocked(3, state), false);

  // Vencer Fase 2 com 1 estrela libera Fase 3
  const win2 = recordLevelWin(
    state,
    { recordKey: 'level2', levelNumber: 2, rolls: 35, stars: 1 },
    mem
  );
  state = win2.state;
  assert.equal(win2.newlyUnlockedLevel, 3);
  assert.equal(isLevelUnlocked(3, state), true);
  assert.equal(isLevelUnlocked(4, state), false);

  // Vencer Fase 3 no modo 1-9 com 1 estrela libera Fase 4
  const win3 = recordLevelWin(
    state,
    { recordKey: 'level3_d9', levelNumber: 3, rolls: 40, stars: 1 },
    mem
  );
  state = win3.state;
  assert.equal(win3.newlyUnlockedLevel, 4);
  assert.equal(isLevelUnlocked(4, state), true);

  // Persistência sobrevive a reload
  const reloaded = loadProgress(mem);
  assert.equal(reloaded.unlockedMaxLevel, 4);
  assert.equal(getMainTotalStars(reloaded), 2); // level1 (1) + level2 (1)

  // Reset volta para apenas Fase 1 liberada
  const cleared = resetProgress(mem);
  assert.deepEqual(cleared, createDefaultState());
  assert.equal(isLevelUnlocked(2, cleared), false);

  // Modo Livre (Pais) libera todas sem alterar unlockedMaxLevel
  const withFree = {
    ...cleared,
    settings: { ...cleared.settings, parentFreeMode: true }
  };
  assert.equal(isLevelUnlocked(4, withFree), true);
  assert.equal(withFree.unlockedMaxLevel, 1);
});
