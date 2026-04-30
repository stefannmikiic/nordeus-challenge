// src/index.ts
import cors from 'cors';
import express from 'express';
import { MONSTERS, MOVES } from './config.js';
import { type ActiveEffect, type ActionOutcome, type Character, type Move, type ResolveTurnRequest, type ResolveTurnResponse, type Stats } from './types.js';

const app = express();
app.use(cors());
app.use(express.json());

const MIN_STAT = 1;

const sanitizeStats = (stats: Stats): Stats => ({
  hp: Math.max(0, Number(stats.hp) || 0),
  maxHp: Math.max(MIN_STAT, Number(stats.maxHp) || MIN_STAT),
  attack: Math.max(MIN_STAT, Number(stats.attack) || MIN_STAT),
  defense: Math.max(MIN_STAT, Number(stats.defense) || MIN_STAT),
  magic: Math.max(MIN_STAT, Number(stats.magic) || MIN_STAT)
});

const sanitizeEffects = (effects: ActiveEffect[] | undefined): ActiveEffect[] => {
  if (!Array.isArray(effects)) return [];

  return effects
    .map(effect => ({
      ...effect,
      amount: Number(effect.amount) || 0,
      turnsLeft: Math.max(0, Number(effect.turnsLeft) || 0)
    }))
    .filter(effect => effect.turnsLeft > 0);
};

const tickEffects = (effects: ActiveEffect[]): ActiveEffect[] => {
  return effects
    .map(effect => ({ ...effect, turnsLeft: effect.turnsLeft - 1 }))
    .filter(effect => effect.turnsLeft > 0);
};

const effectBonus = (effects: ActiveEffect[], stat: 'attack' | 'defense' | 'magic') => {
  return effects.reduce((acc, effect) => {
    return effect.stat === stat ? acc + effect.amount : acc;
  }, 0);
};

const getEffectiveStats = (base: Stats, effects: ActiveEffect[]): Stats => {
  return {
    ...base,
    attack: Math.max(MIN_STAT, base.attack + effectBonus(effects, 'attack')),
    defense: Math.max(MIN_STAT, base.defense + effectBonus(effects, 'defense')),
    magic: Math.max(MIN_STAT, base.magic + effectBonus(effects, 'magic'))
  };
};

const calculateDamage = (move: Move, attacker: Stats, defender: Stats) => {
  if (move.type === 'PHYSICAL') {
    return Math.max(1, move.baseValue + attacker.attack - defender.defense);
  }

  if (move.type === 'MAGIC') {
    return Math.max(1, move.baseValue + attacker.magic);
  }

  return 0;
};

const pushEffect = (
  list: ActiveEffect[],
  move: Move,
  stat: 'attack' | 'defense' | 'magic',
  amount: number,
  duration: number
) => {
  list.push({
    id: `${move.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sourceMoveId: move.id,
    stat,
    amount,
    turnsLeft: Math.max(1, duration)
  });
};

const chooseEnemyMove = (
  monster: Character,
  heroStats: Stats,
  monsterStats: Stats,
  heroEffects: ActiveEffect[],
  monsterEffects: ActiveEffect[]
): Move => {
  const movePool = monster.moves.map(moveId => MOVES[moveId]!).filter(Boolean);
  const effectiveHero = getEffectiveStats(heroStats, heroEffects);
  const effectiveMonster = getEffectiveStats(monsterStats, monsterEffects);

  const heroHpRatio = effectiveHero.hp / Math.max(1, effectiveHero.maxHp);
  const monsterHpRatio = effectiveMonster.hp / Math.max(1, effectiveMonster.maxHp);

  const healMoves = movePool.filter(move => move.effect === 'HEAL' || move.id === 'drain_life');
  const supportMoves = movePool.filter(move => move.effect === 'BUFF' || move.effect === 'DEBUFF');
  const damageMoves = movePool.filter(move => move.effect === 'DAMAGE' || move.effect === 'DEBUFF');

  if (monsterHpRatio < 0.35 && healMoves.length > 0) {
    return healMoves[Math.floor(Math.random() * healMoves.length)]!;
  }

  if (monsterHpRatio < 0.45 && supportMoves.length > 0) {
    return supportMoves[Math.floor(Math.random() * supportMoves.length)]!;
  }

  if (heroHpRatio < 0.4 && damageMoves.length > 0) {
    return damageMoves[Math.floor(Math.random() * damageMoves.length)]!;
  }

  return movePool[Math.floor(Math.random() * movePool.length)]!;
};

const resolveMove = (
  move: Move,
  actorName: string,
  targetName: string,
  actorBase: Stats,
  targetBase: Stats,
  actorEffects: ActiveEffect[],
  targetEffects: ActiveEffect[]
): ActionOutcome => {
  const actorEffective = getEffectiveStats(actorBase, actorEffects);
  const targetEffective = getEffectiveStats(targetBase, targetEffects);

  let damage = 0;
  let heal = 0;
  const duration = move.duration ?? 2;

  const hasDirectDamage = move.effect === 'DAMAGE' || (move.effect === 'DEBUFF' && move.type !== 'SUPPORT');
  if (hasDirectDamage) {
    damage = calculateDamage(move, actorEffective, targetEffective);
    targetBase.hp = Math.max(0, targetBase.hp - damage);
  }

  if (move.effect === 'HEAL') {
    heal = Math.max(1, move.baseValue + actorEffective.magic);
    actorBase.hp = Math.min(actorBase.maxHp, actorBase.hp + heal);
  }

  switch (move.id) {
    case 'drain_life': {
      const drain = Math.max(1, damage);
      heal += drain;
      actorBase.hp = Math.min(actorBase.maxHp, actorBase.hp + drain);
      break;
    }
    case 'dark_pact': {
      pushEffect(actorEffects, move, 'magic', move.baseValue, duration);
      actorBase.hp = Math.max(1, actorBase.hp - 8);
      break;
    }
    default:
      break;
  }

  if (move.effect === 'BUFF' && move.statTarget !== 'hp') {
    pushEffect(actorEffects, move, move.statTarget, move.baseValue, duration);
  }

  if (move.effect === 'DEBUFF' && move.statTarget !== 'hp') {
    pushEffect(targetEffects, move, move.statTarget, -Math.abs(move.baseValue), duration);
  }

  actorBase.hp = Math.min(actorBase.hp, actorBase.maxHp);
  targetBase.hp = Math.min(targetBase.hp, targetBase.maxHp);

  const kind: ActionOutcome['kind'] = heal > 0 ? 'heal' : damage > 0 ? 'damage' : 'buff';
  let detail = 'changes the momentum.';

  if (heal > 0) {
    detail = `restores ${heal} HP.`;
  } else if (damage > 0) {
    detail = `deals ${damage} damage.`;
  } else if (move.effect === 'BUFF') {
    detail = `buffs ${move.statTarget} for ${duration} turns.`;
  } else if (move.effect === 'DEBUFF') {
    detail = `debuffs ${targetName}'s ${move.statTarget} for ${duration} turns.`;
  }

  return {
    moveId: move.id,
    moveName: move.name,
    damage,
    heal,
    kind,
    message: `${actorName} uses ${move.name} and ${detail}`
  };
};

app.get('/run-config', (_req, res) => {
  res.json({
    monsters: MONSTERS.slice(0, 5),
    allMoves: MOVES,
    heroStartingMoves: ['slash', 'shield_up', 'battle_cry', 'second_wind']
  });
});

app.get('/enemy-move', (req, res) => {
  const monsterId = String(req.query.monsterId ?? '');
  const monster = MONSTERS.find(m => m.id === monsterId);
  if (!monster) return res.status(404).json({ error: 'Monster not found' });

  const heroStats = sanitizeStats({
    hp: Number(req.query.heroHp),
    maxHp: Number(req.query.heroMaxHp),
    attack: Number(req.query.heroAttack),
    defense: Number(req.query.heroDefense),
    magic: Number(req.query.heroMagic)
  });

  const monsterStats = sanitizeStats({
    hp: Number(req.query.monsterHp),
    maxHp: Number(req.query.monsterMaxHp),
    attack: Number(req.query.monsterAttack),
    defense: Number(req.query.monsterDefense),
    magic: Number(req.query.monsterMagic)
  });

  const move = chooseEnemyMove(monster, heroStats, monsterStats, [], []);
  const damage = calculateDamage(move, monsterStats, heroStats);

  return res.json({
    move,
    damage,
    message: `${monster.name} uses ${move.name}!`
  });
});

app.post('/resolve-turn', (req, res) => {
  const body = req.body as ResolveTurnRequest;
  const monster = MONSTERS.find(m => m.id === body.monsterId);
  if (!monster) return res.status(404).json({ error: 'Monster not found' });

  const heroMove = MOVES[body.heroMoveId];
  if (!heroMove) return res.status(400).json({ error: 'Invalid hero move.' });

  const heroStats = sanitizeStats(body.heroStats);
  const monsterStats = sanitizeStats(body.monsterStats);
  const heroEffects = tickEffects(sanitizeEffects(body.heroEffects));
  const monsterEffects = tickEffects(sanitizeEffects(body.monsterEffects));

  const battleLog: string[] = [];

  const heroAction = resolveMove(
    heroMove,
    'Hero',
    monster.name,
    heroStats,
    monsterStats,
    heroEffects,
    monsterEffects
  );
  battleLog.push(heroAction.message);

  if (monsterStats.hp <= 0) {
    const response: ResolveTurnResponse = {
      heroStats,
      monsterStats,
      heroEffects,
      monsterEffects,
      heroAction,
      enemyAction: null,
      enemyMove: null,
      battleLog,
      winner: 'hero'
    };

    return res.json(response);
  }

  const enemyMove = chooseEnemyMove(monster, heroStats, monsterStats, heroEffects, monsterEffects);
  const enemyAction = resolveMove(
    enemyMove,
    monster.name,
    'Hero',
    monsterStats,
    heroStats,
    monsterEffects,
    heroEffects
  );
  battleLog.push(enemyAction.message);

  const winner: ResolveTurnResponse['winner'] = heroStats.hp <= 0 ? 'monster' : null;

  const response: ResolveTurnResponse = {
    heroStats,
    monsterStats,
    heroEffects,
    monsterEffects,
    heroAction,
    enemyAction,
    enemyMove,
    battleLog,
    winner
  };

  return res.json(response);
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
