import User from '../models/User.js';
import Hunter from '../models/Hunter.js';
import Progress from '../models/Progress.js';
import { GHOST_BY_CODE } from '../services/ghosts.js';

// 관리자 대시보드: 회원 수, 오늘 가입, 최근 가입 회원, 순위표 기록 수, 많이 잡힌 원귀
export async function getStats(_req, res) {
  const startOfToday = new Date(Date.now() + 9 * 3600_000); // 한국 시간 기준 오늘
  startOfToday.setUTCHours(0, 0, 0, 0);
  startOfToday.setTime(startOfToday.getTime() - 9 * 3600_000);
  const [userCount, todayUsers, recentUsers, hunterCount, progressCount, totals, top] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: startOfToday } }),
    User.find().sort({ createdAt: -1 }).limit(5),
    Hunter.countDocuments(),
    Progress.countDocuments(),
    Hunter.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]),
    Hunter.aggregate([
      { $project: { c: { $objectToArray: '$catches' } } },
      { $unwind: '$c' },
      { $group: { _id: '$c.k', n: { $sum: '$c.v' } } },
      { $sort: { n: -1 } },
      { $limit: 5 },
    ]),
  ]);
  res.json({
    userCount,
    todayUsers,
    recentUsers,
    hunterCount,
    progressCount,
    totalCatches: totals[0]?.total || 0,
    topGhosts: top.map((t) => ({ code: t._id, name: GHOST_BY_CODE.get(t._id)?.name || t._id, count: t.n })),
  });
}
