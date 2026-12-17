// 퇴마 도구: 놀이 마당에서 번 엽전으로 사서, 원귀를 잡을 때(AR 포획) 써요. 쓰면 하나씩 없어져요.
// 우리 민속에서 귀신을 쫓는다고 믿어 온 물건(금줄·팥·소금·복숭아나무 가지·방울·명두·신칼·쑥)에
// 서양의 십자가·성수를 더했어요. 가장 비싼 '악마의 부적'은 귀신을 꼼짝 못 하게 얼려요.
// fx: sway·speed 는 곱(작을수록 덜 흔들리고 느려요), radius 는 곱(클수록 잘 맞아요),
//     throws 는 더 던질 수 있는 부적(부적은 줄지 않아요), preset 은 미리 쳐 두는 결계, reveal 은 귀신을 바로 찾아요
export const TOOLS = {
  bell: { name: '놋쇠 방울', cost: 30, desc: '무당 방울 소리에 귀신이 얼어붙어요. 흔들림이 절반으로 줄어요.', fx: { sway: 0.5 } },
  salt: { name: '굵은 소금', cost: 25, desc: '소금을 흩뿌리면 귀신이 움츠러들어 부적이 맞는 범위가 1.4배가 돼요.', fx: { radius: 1.4 } },
  beans: { name: '붉은 팥', cost: 20, desc: '귀신이 싫어하는 붉은 팥을 뿌려 부적을 2장 더 던져요. 내 부적은 줄지 않아요.', fx: { throws: 2 } },
  cross: { name: '은 십자가', cost: 50, desc: '십자가의 빛이 결계 한 겹을 먼저 쳐 둬요.', fx: { preset: 1 } },
  geumjul: { name: '금줄', cost: 60, desc: '고추·숯·한지를 꿴 새끼줄로 귀신을 묶어요. 빠르기가 절반, 흔들림 0.8배, 부적 1장 더.', fx: { speed: 0.5, sway: 0.8, throws: 1 } },
  peach: { name: '동도지', cost: 35, desc: '동쪽으로 뻗은 복숭아나무 가지. 귀신이 두려워 느려지고(0.6배) 범위가 1.15배가 돼요.', fx: { speed: 0.6, radius: 1.15 } },
  mirror: { name: '명두', cost: 30, desc: '무당의 청동 거울에 비친 귀신을 바로 찾아내요. 범위도 1.15배.', fx: { reveal: true, radius: 1.15 } },
  holy: { name: '성수', cost: 40, desc: '성수를 뿌리면 범위가 1.25배, 부적이 1장 더 생겨요.', fx: { radius: 1.25, throws: 1 } },
  mugwort: { name: '쑥향', cost: 25, desc: '쑥 연기에 귀신이 흐느적거려요. 흔들림·빠르기 0.75배.', fx: { sway: 0.75, speed: 0.75 } },
  sinkal: { name: '신칼', cost: 90, desc: '무당의 신칼로 결계 두 겹을 먼저 쳐요.', fx: { preset: 2 } },
  // 최고의 부적: 어떤 원귀든(최종 보스도) 그 자리에 얼어붙어 꼼짝 못 해요. 쓰는 순간 오로라가 피어오르고 음악이 흘러요
  devil: { name: '악마의 부적', cost: 1000, best: true, desc: '금지된 힘이 깃든 최고의 부적. 쓰는 순간 오로라가 피어오르며 어떤 귀신이든 그 자리에 얼어붙어요(흔들림·빠르기 0, 피하지 못함). 바로 눈앞에 나타나고 부적이 맞는 범위는 1.6배.', fx: { freeze: true, reveal: true, sway: 0, speed: 0, radius: 1.6 } },
};
export const TOOL_KEYS = Object.keys(TOOLS);

// 신비의 물약: 보스 결투에서 줄어든 기력을 다시 채워요. 도구 3개 칸과 따로, 결투 중 몇 번이든 마실 수 있어요(마시면 하나씩 없어져요)
export const POTIONS = {
  potion_s: { name: '신비의 물약 (작은 병)', short: '작은 물약', cost: 300, heal: 25, desc: '비취빛 비약 한 모금. 보스 결투에서 마시면 기력이 25 차올라요.' },
  potion_l: { name: '신비의 물약 (큰 병)', short: '큰 물약', cost: 800, heal: 50, desc: '금빛이 소용돌이치는 귀한 비약. 보스 결투에서 마시면 기력이 절반(50)이나 차올라요.' },
};
export const POTION_KEYS = Object.keys(POTIONS);
export const MAX_TOOLS_PER_HUNT = 3;

/** 고른 도구들의 효과를 합쳐요 */
export function combineTools(keys = []) {
  const out = { sway: 1, speed: 1, radius: 1, throws: 0, preset: 0, reveal: false, freeze: false };
  for (const k of keys.slice(0, MAX_TOOLS_PER_HUNT)) {
    const f = TOOLS[k]?.fx; if (!f) continue;
    if ('sway' in f) out.sway *= f.sway; if ('speed' in f) out.speed *= f.speed; if (f.radius) out.radius *= f.radius;
    out.throws += f.throws || 0; out.preset += f.preset || 0; out.reveal = out.reveal || !!f.reveal; out.freeze = out.freeze || !!f.freeze;
  }
  return out;
}

/** 포획에 도구 효과를 얹어요. 결계는 적어도 한 번은 맞혀야 닫혀요 */
export function boostEncounter(enc, keys = []) {
  const fx = combineTools(keys);
  const preset = Math.min(enc.hits - 1, (enc.preset || 0) + fx.preset);
  return { ...enc, preset: Math.max(enc.preset || 0, preset), throws: enc.throws + fx.throws, free: fx.throws, tools: keys.slice(0, MAX_TOOLS_PER_HUNT), fx };
}
