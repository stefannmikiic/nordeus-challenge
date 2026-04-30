// src/types.ts

export interface Move {
  id: string;
  name: string;
  type: 'PHYSICAL' | 'MAGIC' | 'SUPPORT';
  effect: 'DAMAGE' | 'HEAL' | 'BUFF' | 'DEBUFF';
  statTarget: 'hp' | 'attack' | 'defense' | 'magic';
  baseValue: number;
  duration?: number;
  description: string;
}

export interface Stats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  magic: number;
}

export interface Character {
  id: string;
  name: string;
  stats: Stats;
  moves: string[];
}

export interface RunConfig {
  monsters: Character[];
  allMoves: Record<string, Move>;
  heroStartingMoves: string[];
}

export interface EnemyMoveResponse {
  move: Move;
  damage: number;
  message: string;
}

export interface ActiveEffect {
  id: string;
  sourceMoveId: string;
  stat: 'attack' | 'defense' | 'magic';
  amount: number;
  turnsLeft: number;
}

export interface ResolveTurnRequest {
  monsterId: string;
  heroMoveId: string;
  heroStats: Stats;
  monsterStats: Stats;
  heroEffects: ActiveEffect[];
  monsterEffects: ActiveEffect[];
}

export interface ActionOutcome {
  moveId: string;
  moveName: string;
  damage: number;
  heal: number;
  kind: 'damage' | 'heal' | 'buff';
  message: string;
}

export interface ResolveTurnResponse {
  heroStats: Stats;
  monsterStats: Stats;
  heroEffects: ActiveEffect[];
  monsterEffects: ActiveEffect[];
  heroAction: ActionOutcome;
  enemyAction: ActionOutcome | null;
  enemyMove: Move | null;
  battleLog: string[];
  winner: 'hero' | 'monster' | null;
}

export interface BattleVictoryPayload {
  remainingHp: number;
  learnedMoveId: string;
  xpEarned: number;
}

export interface BattleDefeatPayload {
  restoredHp: number;
}