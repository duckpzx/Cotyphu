export function teacherQuestion(player, question) {
  const { id, question: text, A, B, C, D, correct } = question;
  const result = { id, question: text, A, B, C, D };
  if (player.lab_quiz && ["A", "B", "C", "D"].includes(correct)) {
    const wrong = ["A", "B", "C", "D"].filter(key => key !== correct);
    wrong.splice(Math.floor(Math.random() * wrong.length), 1);
    result.eliminated = wrong;
    player.lab_quiz = false;
  }
  return result;
}

export function applyRentBuff(player, rent) {
  if (!player?.lab_rent || rent <= 0) return rent;
  player.lab_rent = false;
  return Math.floor(rent * 0.8);
}
