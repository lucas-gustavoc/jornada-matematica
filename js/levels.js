import { getReachableValuesForTwoDice } from './math-engine.js';

export const LEVELS = [
  {
    id: 'level1',
    number: 1,
    name: 'Aquecimento',
    subtitle: 'Soma e subtração rápidas (1 a 9)',
    badge: '3×3',
    rows: 3,
    cols: 3,
    diceCount: 2,
    diceMin: 1,
    diceMax: 6,
    ops: ['+', '-'],
    starThresholds: { three: 12, two: 16 },
    recordKey: 'level1',
    themeColor: 'green',
    supportsD9Variant: false
  },
  {
    id: 'level2',
    number: 2,
    name: 'Explorador',
    subtitle: 'Fluência de 1 a 12 com repetições',
    badge: '4×4',
    rows: 4,
    cols: 4,
    diceCount: 2,
    diceMin: 1,
    diceMax: 6,
    ops: ['+', '-'],
    starThresholds: { three: 22, two: 28 },
    recordKey: 'level2',
    themeColor: 'blue',
    supportsD9Variant: false
  },
  {
    id: 'level3',
    number: 3,
    name: 'Estrategista',
    subtitle: 'As 4 operações e tabuada do 2 ao 6',
    badge: '4×5',
    rows: 4,
    cols: 5,
    diceCount: 2,
    diceMin: 1,
    diceMax: 6,
    ops: ['+', '-', '*', '/'],
    starThresholds: { three: 26, two: 34 },
    recordKey: 'level3',
    themeColor: 'purple',
    supportsD9Variant: true,
    d9Variant: {
      subtitle: 'Tabuada do 7, 8 e 9 (Dados 1–9)',
      diceMin: 1,
      diceMax: 9,
      starThresholds: { three: 28, two: 36 },
      recordKey: 'level3_d9'
    }
  },
  {
    id: 'level4',
    number: 4,
    name: 'Mestre',
    subtitle: '3 dados combinando 2 operações',
    badge: '5×5',
    rows: 5,
    cols: 5,
    diceCount: 3,
    diceMin: 1,
    diceMax: 6,
    ops: ['+', '-', '*', '/'],
    starThresholds: { three: 30, two: 38 },
    recordKey: 'level4',
    themeColor: 'amber',
    supportsD9Variant: false
  }
];

export function shuffleArray(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getLevelConfig(levelNumber, variant = 'default') {
  const base = LEVELS.find((lvl) => lvl.number === levelNumber) ?? LEVELS[0];
  if (base.supportsD9Variant && variant === 'd9' && base.d9Variant) {
    return {
      ...base,
      ...base.d9Variant,
      variant: 'd9'
    };
  }
  return {
    ...base,
    variant: 'default'
  };
}

/**
 * Gera os números do tabuleiro respeitando estritamente a matemática de cada fase.
 */
export function generateBoardValues(levelConfig, rng = Math.random) {
  if (levelConfig.number === 1) {
    // Fase 1: 3x3 (9 casas) — números 1 a 9 embaralhados
    return shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
  }

  if (levelConfig.number === 2) {
    // Fase 2: 4x4 (16 casas) — 1 a 12 com repetição dos mais frequentes (4, 5, 6 e 7)
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 4, 5, 6, 7];
    return shuffleArray(values, rng);
  }

  if (levelConfig.number === 3) {
    const reachable = getReachableValuesForTwoDice(
      levelConfig.diceMin,
      levelConfig.diceMax,
      levelConfig.ops
    );

    if (levelConfig.diceMax === 6) {
      // Com 2 dados 1–6 e (+, −, ×, ÷ exata), existem exatamente 20 inteiros positivos alcançáveis!
      return shuffleArray(reachable, rng);
    }

    // Modo Dados 1–9: 20 valores distintos alcançáveis com foco na tabuada do 7, 8 e 9
    const reachableSet = new Set(reachable);
    const focus789Pool = [
      14, 21, 27, 28, 32, 35, 40, 42, 45, 48, 49, 54, 56, 63, 64, 72, 81
    ].filter((val) => reachableSet.has(val));

    const pickedFocus = shuffleArray(focus789Pool, rng).slice(0, 11);
    const pickedSet = new Set(pickedFocus);

    const supportPool = reachable.filter((val) => !pickedSet.has(val) && val <= 36);
    const pickedSupport = shuffleArray(supportPool, rng).slice(0, 9);
    const combined = [...pickedFocus, ...pickedSupport];

    // Fallback de segurança caso faltasse algum elemento
    if (combined.length < 20) {
      const remaining = reachable.filter((val) => !combined.includes(val));
      combined.push(...shuffleArray(remaining, rng).slice(0, 20 - combined.length));
    }

    return shuffleArray(combined.slice(0, 20), rng);
  }

  // Fase 4: 5x5 (25 casas) — 25 valores distintos equilibrados entre 1 e 36
  const low = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], rng).slice(0, 8);
  const mid = shuffleArray(
    [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
    rng
  ).slice(0, 11);
  const high = shuffleArray([27, 28, 29, 30, 31, 32, 33, 34, 35, 36], rng).slice(0, 6);

  return shuffleArray([...low, ...mid, ...high], rng);
}

/**
 * Calcula a pontuação de 1 a 3 estrelas com base no total de roladas válidas.
 */
export function calculateStars(validRolls, thresholds) {
  if (validRolls <= thresholds.three) return 3;
  if (validRolls <= thresholds.two) return 2;
  return 1;
}
