import { access } from "node:fs/promises";
import db from "../config/db.js";
import { SHOP_ONLY_CHARACTER_NAMES } from "../../shared/characterCatalog.js";

const inventory = {
  Bloody_Alchemist: {
    description: "Luyện kim sư đeo kính hồng ngọc, luôn mang theo những lọ thuốc tự chế.",
    price: 170000,
    skins: [0, 115000, 130000],
  },
  Seer: {
    description: "Nhà tiên kiến từ sa mạc, nhận ra dấu hiệu của vận mệnh qua những vì sao.",
    price: 165000,
    skins: [0, 112000, 128000],
  },
  Valkyrie: {
    description: "Nữ vệ binh mang giáp và khiên, sẵn sàng dẫn đầu đoàn hộ tống qua vùng đất hiểm trở.",
    price: 185000,
    skins: [0, 125000, 142000],
  },
};

async function verifyAssets() {
  for (const name of SHOP_ONLY_CHARACTER_NAMES) {
    for (const [index] of inventory[name].skins.entries()) {
      const skin = `${name}_${index + 1}`;
      await Promise.all([
        access(new URL(`../../../assets/atlases/characters/${skin}.json`, import.meta.url)),
        access(new URL(`../../../assets/atlases/characters/${skin}.webp`, import.meta.url)),
        access(new URL(`../../../assets/characters/${name}/${skin}/PNG/PNG Sequences/Idle/0_${name}_Idle_000.png`, import.meta.url)),
      ]);
    }
  }
}

async function installCharacters() {
  await verifyAssets();
  const connection = await db.getConnection();
  const lock = "cotyphu:craftpix-characters";
  let locked = false;
  try {
    const [[result]] = await connection.query("SELECT GET_LOCK(?, 10) AS acquired", [lock]);
    if (Number(result.acquired) !== 1) throw new Error("Character catalog is being updated");
    locked = true;
    await connection.beginTransaction();
    const installed = [];
    for (const name of SHOP_ONLY_CHARACTER_NAMES) {
      const item = inventory[name];
      const [found] = await connection.query("SELECT id FROM characters WHERE name = ? FOR UPDATE", [name]);
      if (found.length > 1) throw new Error(`Duplicate character name: ${name}`);
      let id = found[0]?.id;
      if (!id) {
        const [inserted] = await connection.query(
          "INSERT INTO characters (name, description, price) VALUES (?, ?, ?)",
          [name, item.description, item.price],
        );
        id = inserted.insertId;
      }
      const [skins] = await connection.query(
        "SELECT id, skin_number, image, is_default FROM character_skins WHERE character_id = ? FOR UPDATE", [id],
      );
      for (const [index, price] of item.skins.entries()) {
        const number = index + 1;
        const image = `${name}_${number}`;
        const current = skins.filter(skin => Number(skin.skin_number) === number);
        if (current.length) {
          if (current.length !== 1 || current[0].image !== image || Number(current[0].is_default) !== Number(number === 1)) {
            throw new Error(`Incompatible existing skin: ${image}`);
          }
          continue;
        }
        await connection.query(`
          INSERT INTO character_skins (character_id, skin_number, image, price, currency, is_default)
          VALUES (?, ?, ?, ?, 'ecoin', ?)
        `, [id, number, image, price, Number(number === 1)]);
      }
      installed.push({ id, name });
    }
    await connection.commit();
    return installed;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    try {
      if (locked) await connection.query("SELECT RELEASE_LOCK(?)", [lock]);
    } finally {
      connection.release();
    }
  }
}

try {
  console.log(JSON.stringify(await installCharacters(), null, 2));
} finally {
  await db.end();
}
