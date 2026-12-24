export const OP_SYMBOLS = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷'
};

export const OP_NAMES = {
  '+': 'Somar',
  '-': 'Subtrair',
  '*': 'Multiplicar',
  '/': 'Dividir'
};

/**
 * Calcula uma operação binária com ordenação automática para subtração (maior - menor)
 * e divisão exata (maior ÷ menor, sem resto e sem divisão por zero).
 */
export function computeBinaryOp(a, b, op) {
  const symbol = OP_SYMBOLS[op] ?? op;

  if (op === '+') {
    const result = a + b;
    return {
      valid: true,
      result,
      left: a,
      right: b,
      op,
      symbol,
      expr: `${a} + ${b}`
    };
  }

  if (op === '-') {
    const left = Math.max(a, b);
    const right = Math.min(a, b);
    const result = left - right;
    return {
      valid: true,
      result,
      left,
      right,
      op,
      symbol,
      expr: `${left} − ${right}`
    };
  }

  if (op === '*') {
    const result = a * b;
    return {
      valid: true,
      result,
      left: a,
      right: b,
      op,
      symbol,
      expr: `${a} × ${b}`
    };
  }

  if (op === '/') {
    const left = Math.max(a, b);
    const right = Math.min(a, b);
    if (right === 0) {
      return {
        valid: false,
        result: null,
        left,
        right,
        op,
        symbol,
        expr: `${left} ÷ ${right}`,
        reason: 'div-by-zero'
      };
    }
    if (left % right !== 0) {
      return {
        valid: false,
        result: null,
        left,
        right,
        op,
        symbol,
        expr: `${left} ÷ ${right}`,
        reason: 'not-exact'
      };
    }
    return {
      valid: true,
      result: left / right,
      left,
      right,
      op,
      symbol,
      expr: `${left} ÷ ${right}`
    };
  }

  return {
    valid: false,
    result: null,
    left: a,
    right: b,
    op,
    symbol,
    expr: `${a} ${symbol} ${b}`,
    reason: 'unknown-op'
  };
}

/**
 * Retorna todos os valores inteiros positivos alcançáveis com 2 dados no intervalo [min, max].
 */
export function getReachableValuesForTwoDice(min, max, ops) {
  const values = new Set();
  for (let a = min; a <= max; a += 1) {
    for (let b = a; b <= max; b += 1) {
      for (const op of ops) {
        const calc = computeBinaryOp(a, b, op);
        if (calc.valid && calc.result > 0) {
          values.add(calc.result);
        }
      }
    }
  }
  return Array.from(values).sort((x, y) => x - y);
}

/**
 * Retorna todos os valores inteiros positivos alcançáveis com 3 dados e 2 operações em etapas.
 */
export function getReachableValuesForThreeDice(min, max, ops) {
  const values = new Set();
  const pairs = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 2, 0]
  ];

  for (let a = min; a <= max; a += 1) {
    for (let b = a; b <= max; b += 1) {
      for (let c = b; c <= max; c += 1) {
        const dice = [a, b, c];
        for (const [i, j, k] of pairs) {
          for (const op1 of ops) {
            const step1 = computeBinaryOp(dice[i], dice[j], op1);
            if (!step1.valid) continue;
            for (const op2 of ops) {
              const step2 = computeBinaryOp(step1.result, dice[k], op2);
              if (step2.valid && step2.result > 0) {
                values.add(step2.result);
              }
            }
          }
        }
      }
    }
  }

  return Array.from(values).sort((x, y) => x - y);
}

/**
 * Encontra todas as operações válidas para 2 dados que atingem alguma casa livre no tabuleiro.
 */
export function findValidMovesTwoDice(dice, ops, remainingValues) {
  if (!Array.isArray(dice) || dice.length !== 2) return [];
  const targetSet = new Set(remainingValues);
  const moves = [];

  for (const op of ops) {
    const calc = computeBinaryOp(dice[0], dice[1], op);
    if (calc.valid && targetSet.has(calc.result)) {
      moves.push(calc);
    }
  }

  return moves;
}

/**
 * Encontra todas as combinações de 2 etapas para 3 dados que atingem alguma casa livre no tabuleiro.
 */
export function findValidMovesThreeDice(dice, ops, remainingValues) {
  if (!Array.isArray(dice) || dice.length !== 3) return [];
  const targetSet = new Set(remainingValues);
  const moves = [];
  const pairings = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 2, 0]
  ];

  for (const [i, j, k] of pairings) {
    for (const op1 of ops) {
      const step1 = computeBinaryOp(dice[i], dice[j], op1);
      if (!step1.valid) continue;
      for (const op2 of ops) {
        const step2 = computeBinaryOp(step1.result, dice[k], op2);
        if (step2.valid && targetSet.has(step2.result)) {
          moves.push({
            pairIndices: [i, j],
            remainingIndex: k,
            op1,
            step1,
            op2,
            step2,
            result: step2.result
          });
        }
      }
    }
  }

  return moves;
}

/**
 * Dado um resultado parcial (Etapa 1 concluída) e o 3º dado, retorna quais 2ªs operações fecham uma casa livre.
 */
export function findValidSecondSteps(partialValue, thirdDieValue, ops, remainingValues) {
  return findValidMovesTwoDice([partialValue, thirdDieValue], ops, remainingValues);
}

/**
 * Formata a mensagem educativa de erro leve ao tocar em um número diferente do resultado.
 */
export function formatWrongAttemptMessage(expr, targetValue) {
  return `${expr} não dá ${targetValue} — tente outro número!`;
}
