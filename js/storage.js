export const STORAGE_KEY = 'jornada_matematica_v1';

export function createDefaultState() {
  return {
    unlockedMaxLevel: 1,
    records: {},
    settings: {
      soundEnabled: true,
      parentFreeMode: false
    }
  };
}

function getSafeLocalStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadProgress(storage = getSafeLocalStorage()) {
  const fallback = createDefaultState();
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);

    const unlockedMaxLevel = Number.isInteger(parsed.unlockedMaxLevel)
      ? Math.max(1, Math.min(4, parsed.unlockedMaxLevel))
      : 1;

    const records =
      parsed.records && typeof parsed.records === 'object' ? parsed.records : {};

    const settings = {
      soundEnabled:
        typeof parsed.settings?.soundEnabled === 'boolean'
          ? parsed.settings.soundEnabled
          : true,
      parentFreeMode:
        typeof parsed.settings?.parentFreeMode === 'boolean'
          ? parsed.settings.parentFreeMode
          : false
    };

    return { unlockedMaxLevel, records, settings };
  } catch {
    return fallback;
  }
}

export function saveProgress(state, storage = getSafeLocalStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Verifica se a fase está acessível.
 * Na primeira execução, apenas a Fase 1 é aberta até vencer as anteriores em sequência,
 * salvo se o Modo Livre (Pais) estiver ativado nas Configurações.
 */
export function isLevelUnlocked(levelNumber, state) {
  if (levelNumber <= 1) return true;
  if (state?.settings?.parentFreeMode) return true;
  return levelNumber <= (state?.unlockedMaxLevel ?? 1);
}

/**
 * Registra a conclusão de uma fase, atualiza recordes e libera a próxima fase (mesmo com 1 estrela).
 */
export function recordLevelWin(
  state,
  { recordKey, levelNumber, rolls, stars },
  storage = getSafeLocalStorage()
) {
  const prev = state.records[recordKey] ?? null;
  const isNewBestRolls = !prev || rolls < prev.bestRolls;
  const isNewBestStars = !prev || stars > prev.bestStars;

  const updatedRecord = {
    bestRolls: prev ? Math.min(prev.bestRolls, rolls) : rolls,
    bestStars: prev ? Math.max(prev.bestStars, stars) : stars,
    completions: (prev?.completions ?? 0) + 1
  };

  let newlyUnlockedLevel = null;
  let nextUnlockedMax = state.unlockedMaxLevel;
  if (levelNumber < 4 && levelNumber + 1 > state.unlockedMaxLevel) {
    nextUnlockedMax = levelNumber + 1;
    newlyUnlockedLevel = levelNumber + 1;
  }

  const nextState = {
    ...state,
    unlockedMaxLevel: nextUnlockedMax,
    records: {
      ...state.records,
      [recordKey]: updatedRecord
    }
  };

  saveProgress(nextState, storage);

  return {
    state: nextState,
    record: updatedRecord,
    isNewBestRolls,
    isNewBestStars,
    newlyUnlockedLevel
  };
}

export function getMainTotalStars(state) {
  const mainKeys = ['level1', 'level2', 'level3', 'level4'];
  return mainKeys.reduce((sum, key) => {
    const rec = state.records[key];
    return sum + (rec?.bestStars ?? 0);
  }, 0);
}

export function resetProgress(storage = getSafeLocalStorage()) {
  const fresh = createDefaultState();
  saveProgress(fresh, storage);
  return fresh;
}
