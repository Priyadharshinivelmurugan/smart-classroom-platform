/**
 * Server-side authoritative answer evaluation & scoring.
 * Never trusts scores or correctness submitted by the client.
 */
export const evaluateAnswer = (question, selectedAnswers = [], maxMarks = 10) => {
  const rawSelected = Array.isArray(selectedAnswers)
    ? selectedAnswers.map((a) => String(a ?? '').trim()).filter(Boolean)
    : selectedAnswers !== null && selectedAnswers !== undefined && String(selectedAnswers).trim() !== ''
    ? [String(selectedAnswers).trim()]
    : [];

  if (rawSelected.length === 0) {
    return {
      normalizedSelected: [],
      isUnanswered: true,
      isCorrect: false,
      marksEarned: 0,
    };
  }

  const correct = (question.correctAnswers || []).map((c) => String(c).trim());
  let isCorrect = false;

  if (question.type === 'short_answer') {
    const studentText = rawSelected[0].toLowerCase().replace(/\s+/g, ' ');
    isCorrect = correct.some(
      (ans) => ans.toLowerCase().replace(/\s+/g, ' ') === studentText
    );
  } else if (question.type === 'multi_select') {
    const setA = new Set(rawSelected);
    const setB = new Set(correct);
    isCorrect = setA.size === setB.size && [...setB].every((item) => setA.has(item));
  } else {
    isCorrect = rawSelected.length === 1 && correct.includes(rawSelected[0]);
  }

  return {
    normalizedSelected: rawSelected,
    isUnanswered: false,
    isCorrect,
    marksEarned: isCorrect ? Number(maxMarks) : 0,
  };
};

export const calculateSpeedBonus = (isCorrect, responseTimeMs, timeLimitSec, maxMarks = 10) => {
  if (!isCorrect) return 0;
  const limitMs = Math.max(5, Number(timeLimitSec) || 30) * 1000;
  const clamped = Math.min(Math.max(0, Number(responseTimeMs) || limitMs), limitMs);
  const ratio = 1 - clamped / limitMs;
  // Up to 50% speed bonus so accuracy always outweighs guessing fast
  return Math.round(ratio * maxMarks * 0.5);
};

export const calculateLevel = (xp = 0) => {
  // Clean progressive curve: L1 = 0, L2 = 200, L3 = 500, L4 = 900...
  let level = 1;
  let required = 0;
  while (xp >= required + level * 200) {
    required += level * 200;
    level += 1;
  }
  const nextLevelXp = required + level * 200;
  const currentLevelBase = required;
  return {
    level,
    currentLevelBase,
    nextLevelXp,
    progressPercent: Math.min(
      100,
      Math.round(((xp - currentLevelBase) / Math.max(1, nextLevelXp - currentLevelBase)) * 100)
    ),
  };
};

export const buildTopicBreakdown = (evaluatedAnswers = []) => {
  const map = new Map();
  for (const ans of evaluatedAnswers) {
    const topic = ans.topic || 'General';
    const entry = map.get(topic) || { topic, total: 0, correct: 0, accuracy: 0 };
    entry.total += 1;
    if (ans.isCorrect) entry.correct += 1;
    map.set(topic, entry);
  }
  return [...map.values()].map((e) => ({
    ...e,
    accuracy: e.total > 0 ? Math.round((e.correct / e.total) * 100) : 0,
  }));
};
