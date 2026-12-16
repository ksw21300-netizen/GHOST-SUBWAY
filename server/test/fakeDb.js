// MongoDB 없이 API 를 시험하려고, 이 서버가 쓰는 모델 함수만 메모리로 바꿔 끼워요.
// (실제 DB 확인은 로컬 MongoDB 나 Atlas 를 연결해 서버를 켠 뒤 화면에서 해 보세요)
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Progress from '../models/Progress.js';
import Hunter from '../models/Hunter.js';
import Record from '../models/Record.js';

const rows = new Map(); // 모델 이름 → 문서 배열
const all = (M) => rows.get(M.modelName) || rows.set(M.modelName, []).get(M.modelName);
const get = (doc, k) => { const v = doc.get(k); return v instanceof mongoose.Types.ObjectId ? String(v) : v; };
const same = (a, b) => String(a) === String(b);
const matches = (doc, q = {}) => Object.entries(q).every(([k, v]) => {
  if (v && typeof v === 'object' && '$gte' in v) return get(doc, k) >= v.$gte;
  if (v && typeof v === 'object' && '$gt' in v) return get(doc, k) > v.$gt;
  return same(k === '_id' ? doc._id : get(doc, k), v);
});
const query = (value) => {
  const q = { select: () => q, sort: () => q, limit: () => q, lean: () => q, then: (ok, bad) => Promise.resolve(typeof value === 'function' ? value() : value).then(ok, bad) };
  return q;
};
function applyUpdate(doc, u, inserting) {
  for (const [k, v] of Object.entries(u.$set || {})) doc.set(k, v);
  if (inserting) for (const [k, v] of Object.entries(u.$setOnInsert || {})) doc.set(k, v);
  for (const [k, v] of Object.entries(u.$inc || {})) doc.set(k, (doc.get(k) || 0) + v);
}

export function installFakeDb() {
  for (const M of [User, Progress, Hunter, Record]) {
    M.prototype.save = async function save() {
      await this.validate();
      if (M === User && this.isModified('password')) this.password = await bcrypt.hash(this.password, 4);
      const list = all(M);
      const i = list.findIndex((d) => same(d._id, this._id));
      if (M === User && list.some((d) => d.email === this.email && !same(d._id, this._id))) throw Object.assign(new Error('dup'), { code: 11000, keyValue: { email: this.email } });
      if (i >= 0) list[i] = this; else list.push(this);
      if (!this.createdAt) this.set('createdAt', new Date());
      this.set('updatedAt', new Date());
      return this;
    };
    M.create = async (data) => new M(data).save();
    M.exists = (q) => query(() => (all(M).find((d) => matches(d, q)) ? { _id: 1 } : null));
    M.findOne = (q) => query(() => all(M).find((d) => matches(d, q)) || null);
    M.findById = (id) => query(() => all(M).find((d) => same(d._id, id)) || null);
    M.find = (q = {}) => query(() => all(M).filter((d) => matches(d, q)));
    M.countDocuments = (q = {}) => query(() => all(M).filter((d) => matches(d, q)).length);
    M.updateOne = async (q, u) => { const d = all(M).find((x) => matches(x, q)); if (d) applyUpdate(d, u, false); return { matchedCount: d ? 1 : 0 }; };
    M.findOneAndUpdate = async (q, u, opts = {}) => {
      let d = all(M).find((x) => matches(x, q));
      if (!d && !opts.upsert) return null;
      const inserting = !d;
      if (inserting) { d = new M(q); }
      applyUpdate(d, u, inserting);
      if (inserting) all(M).push(d);
      d.set('updatedAt', new Date());
      return d;
    };
    M.aggregate = async () => [];
  }
  return { reset: () => rows.clear(), rows: (M) => all(M) };
}
