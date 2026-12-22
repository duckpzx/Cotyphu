export function recordMatchMoment(state, moment) {
  const moments = state.match_moments ??= [];
  moments.unshift({ ...moment, turn: state.turn_number });
  moments.length = Math.min(moments.length, 8);
}

export function getMatchMoments(state) {
  const moments = state.match_moments || [];
  return [...moments].sort((a, b) => (
    Number(b.type === "debt_paid") - Number(a.type === "debt_paid") || b.turn - a.turn
  )).slice(0, 2);
}
