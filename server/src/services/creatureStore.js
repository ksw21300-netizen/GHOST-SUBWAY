import { readFile } from 'node:fs/promises';
import Creature from '../models/Creature.js';

const DATA_URL = new URL('../data/creatures.json', import.meta.url);

let cache = null;

export async function loadSeedData() {
  return JSON.parse(await readFile(DATA_URL, 'utf8'));
}

/** DB가 비어 있으면 creatures.json 으로 채웁니다. reset=true 면 지우고 다시 넣습니다. */
export async function seedCreatures({ reset = false } = {}) {
  const data = await loadSeedData();
  if (reset) await Creature.deleteMany({});
  const count = await Creature.countDocuments();
  if (count === 0) {
    await Creature.insertMany(data);
    console.log(`[seed] 카드 ${data.length}장을 넣었습니다.`);
  } else {
    // 이미 있으면 내용만 최신으로 맞춥니다 (code 기준)
    await Creature.bulkWrite(
      data.map((c) => ({ updateOne: { filter: { code: c.code }, update: { $set: c }, upsert: true } }))
    );
    console.log(`[seed] 카드 ${data.length}장을 최신 내용으로 맞췄습니다.`);
  }
  cache = null;
}

/** 카드 목록은 거의 바뀌지 않으므로 메모리에 담아 둡니다. */
export async function getCreatures() {
  if (!cache) {
    cache = await Creature.find({}, { _id: 0, __v: 0, createdAt: 0, updatedAt: 0 }).sort({ code: 1 }).lean();
  }
  return cache;
}

export async function getCreatureMap() {
  const list = await getCreatures();
  return new Map(list.map((c) => [c.code, c]));
}
