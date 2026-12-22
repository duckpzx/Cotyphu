import db from "../config/db.js";

const questionsRepo = {
  /**
   * Lấy một câu hỏi ngẫu nhiên từ database.
   * @returns {Promise<Object|null>} Câu hỏi nếu có, null nếu không tìm thấy.
   */
  async getRandomQuestion() {
    const [question] = await this.getRandomQuestions(1);
    return question ?? null;
  },

  async getRandomQuestions(limit, reader = db) {
    const [rows] = await reader.query(`
      SELECT id, question, option_a, option_b, option_c, option_d, correct_answer
      FROM questions
      ORDER BY RAND()
      LIMIT ?
    `, [limit]);
    return rows.map(q => ({
      id: q.id,
      question: q.question,
      A: q.option_a,
      B: q.option_b,
      C: q.option_c,
      D: q.option_d,
      correct: q.correct_answer
    }));
  }
};

export default questionsRepo;
