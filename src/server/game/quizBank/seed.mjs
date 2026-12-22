import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import db from "../../config/db.js";

const alphabet = ["A", "B", "C", "D"];
const lockName = "cotyphu:question-bank:seed";
const legacyBankHash = "d28a5ba469dc6ee061cca1cd45cb16aff7a2f541d3b9872563ba5feb41fddc64";
const normalize = text => text.normalize("NFC").toLocaleLowerCase("vi")
  .trim().replace(/\s+/gu, " ").replace(/[.!?]+$/u, "");
const hash = text => createHash("sha256").update(text).digest("hex");

async function readAuthoredQuestions(file) {
  const source = await readFile(new URL(file, import.meta.url), "utf8");
  let topic;
  return source.split(/\r?\n/u).flatMap((line, i) => {
    if (!line.trim()) return [];
    if (line.startsWith("# ")) {
      topic = line.slice(2).trim();
      return [];
    }
    const [question, ...choices] = line.split("|").map(chunk => chunk.trim());
    if (!topic || choices.length !== 4) throw new Error(`Dòng ${i + 1} cần chủ đề và 4 lựa chọn`);
    return [{ topic, question, choices }];
  });
}

function appliedMathQuestions() {
  const topic = "Toán ứng dụng";
  const number = value => value.toLocaleString("vi-VN");
  const exercise = (question, ...choices) => ({ topic, question, choices: choices.map(number) });
  return Array.from({ length: 8 }, (_, i) => {
    const capacity = 190 + i * 30;
    const reserved = 22 + i * 3;
    const perTable = 6 + i;
    const attendees = perTable * (4 + i) + 2;
    const start = 65 + i * 5;
    const minutes = 27 + i * 3;
    const distance = 14 + i * 4;
    const costPerKm = 3 + i;
    const baseFee = 12 + i * 2;
    const postage = distance * costPerKm;
    const imageCount = 42 + i * 5;
    const folders = 4 + i;
    const leftover = imageCount % folders;
    const turns = 3 + i;
    const filesPerTurn = 9 + i;
    return [
      exercise(`Hội trường có ${capacity} ghế, giữ riêng ${reserved} ghế và đã bán ${79 + 2 * i} vé. Còn bao nhiêu vé có thể bán?`,
        capacity - reserved - (79 + 2 * i), capacity - (79 + 2 * i), capacity - reserved, capacity - reserved - (79 + 2 * i) - 5),
      exercise(`Buổi thảo luận có ${attendees} người. Mỗi bàn ngồi tối đa ${perTable} người. Cần ít nhất bao nhiêu bàn?`,
        Math.ceil(attendees / perTable), Math.floor(attendees / perTable), Math.ceil(attendees / perTable) + 1, perTable + 2 * i + 2),
      exercise(`Bạn có ${start} phút làm bài, hết ${minutes} phút phần đọc và nghỉ ${5 + i} phút. Còn bao nhiêu phút?`,
        start - minutes - (5 + i), start - minutes, start - minutes - (10 + i), start - (5 + i)),
      exercise(`Phí chuyển một kiện hàng gồm ${baseFee} nghìn phí cố định và ${costPerKm} nghìn mỗi km. Đi ${distance} km hết bao nhiêu nghìn?`,
        baseFee + postage, postage, baseFee + distance * (costPerKm + 1), baseFee + postage - costPerKm),
      exercise(`Chia đều ${imageCount} ảnh vào ${folders} thư mục, các ảnh dư để riêng. Có bao nhiêu ảnh để riêng?`,
        leftover, (leftover + 1) % folders, (leftover + 2) % folders, (leftover + 3) % folders),
      exercise(`Một máy quét xử lý ${filesPerTurn} trang mỗi lượt. Sau ${turns} lượt đã quét xong, cần quét thêm ${7 + i} trang. Tổng số trang là bao nhiêu?`,
        filesPerTurn * turns + 7 + i, filesPerTurn * turns, filesPerTurn * turns + 5 + i, (filesPerTurn + 1) * turns + 7 + i),
    ];
  }).flat();
}

function prepareQuestions(items) {
  const seen = new Set();
  const totals = new Map();
  return items.map(({ topic, question, choices }) => {
    const key = normalize(question);
    if (!key || seen.has(key)) throw new Error(`Câu bị trùng hoặc trống: ${question}`);
    if (question.length > 185 || choices.length !== 4
      || choices.some(option => !option.trim() || option.length > 80)
      || new Set(choices.map(normalize)).size !== 4) {
      throw new Error(`Kiểm tra lại độ dài hoặc lựa chọn bị trùng: ${question}`);
    }
    seen.add(key);
    const index = totals.get(topic) ?? 0;
    totals.set(topic, index + 1);
    const position = [1, 3, 0, 2][index % 4];
    const [answer, ...distractors] = choices;
    distractors.sort((a, b) => hash(question + a).localeCompare(hash(question + b)));
    distractors.splice(position, 0, answer);
    return { topic, key, row: [question, ...distractors, alphabet[position]] };
  });
}

async function replaceLegacy(connection, bank, apply) {
  if (bank.length !== 120) throw new Error("Tệp thay thế cần đủ 120 câu");
  const [legacy] = await connection.query(`
    SELECT id, question, option_a, option_b, option_c, option_d, correct_answer
    FROM questions WHERE id BETWEEN 1 AND 120 ORDER BY id FOR UPDATE
  `);
  const current = hash(JSON.stringify(legacy.map(row => Object.values(row))));
  const expected = hash(JSON.stringify(bank.map(({ row }, i) => [i + 1, ...row])));
  if (current === expected) return 0;
  if (current !== legacyBankHash) throw new Error("Bộ 120 câu hiện tại khác dữ liệu gốc, đã dừng cập nhật");

  const [otherQuestions] = await connection.query("SELECT question FROM questions WHERE id NOT BETWEEN 1 AND 120");
  const existing = new Set(otherQuestions.map(({ question }) => normalize(question)));
  const duplicate = bank.find(item => existing.has(item.key));
  if (duplicate) throw new Error(`Câu thay thế đã có trong bộ hiện tại: ${duplicate.row[0]}`);
  if (!apply) return legacy.length;

  for (const [i, { row }] of bank.entries()) {
    const [result] = await connection.query(
      "UPDATE questions SET question = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_answer = ? WHERE id = ?",
      [...row, legacy[i].id],
    );
    if (result.affectedRows !== 1) throw new Error(`Không cập nhật được câu ${legacy[i].id}`);
  }
  return legacy.length;
}

async function seed(bank, apply, replace) {
  const connection = await db.getConnection();
  let locked = false;
  try {
    const [[result]] = await connection.query("SELECT GET_LOCK(?, 10) AS acquired", [lockName]);
    if (Number(result.acquired) !== 1) throw new Error("Đang có quá trình nhập câu hỏi khác");
    locked = true;
    await connection.beginTransaction();
    if (replace) {
      const count = await replaceLegacy(connection, bank, apply);
      await connection.commit();
      return { replaced: apply ? count : 0, pending: apply ? 0 : count };
    }
    const [stored] = await connection.query("SELECT question FROM questions");
    const existing = new Set(stored.map(row => normalize(row.question)));
    const pending = bank.filter(item => !existing.has(item.key));
    if (apply && pending.length) {
      const batchSize = 80;
      for (let i = 0; i < pending.length; i += batchSize) {
        const rows = pending.slice(i, i + batchSize).map(item => item.row);
        const [result] = await connection.query(`
          INSERT INTO questions (question, option_a, option_b, option_c, option_d, correct_answer)
          VALUES ?
        `, [rows]);
        if (result.affectedRows !== rows.length) throw new Error("Số câu nhập không khớp");
      }
    }
    await connection.commit();
    return { before: stored.length, added: apply ? pending.length : 0,
      pending: apply ? 0 : pending.length, after: stored.length + (apply ? pending.length : 0) };
  } catch (error) {
    await connection.rollback().catch(() => {});
    throw error;
  } finally {
    try {
      if (locked) await connection.query("SELECT RELEASE_LOCK(?)", [lockName]);
    } finally {
      connection.release();
    }
  }
}

try {
  const args = process.argv.slice(2);
  if (args.some(arg => !["--apply", "--replace-legacy"].includes(arg))) {
    throw new Error("Dùng --apply để ghi MySQL hoặc --replace-legacy để chọn bộ 120 câu thay thế");
  }
  const replace = args.includes("--replace-legacy");
  const authored = await readAuthoredQuestions(replace ? "./replacements-vi.txt" : "./questions-vi.txt");
  const applied = replace ? [] : appliedMathQuestions();
  const bank = prepareQuestions([...authored, ...applied]);
  const topics = Object.create(null);
  const answers = Object.fromEntries(alphabet.map(letter => [letter, 0]));
  for (const { topic, row } of bank) {
    topics[topic] = (topics[topic] ?? 0) + 1;
    answers[row[5]] += 1;
  }
  console.log(JSON.stringify({ authored: authored.length, calculated: applied.length, topics, answers,
    ...(await seed(bank, args.includes("--apply"), replace)) }, null, 2));
} finally {
  await db.end();
}
