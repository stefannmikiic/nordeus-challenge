// src/types.ts

export type MoveType = 'PHYSICAL' | 'MAGIC' | 'SUPPORT';
export type EffectType = 'DAMAGE' | 'HEAL' | 'BUFF' | 'DEBUFF';
export type StatType = 'hp' | 'attack' | 'defense' | 'magic';

export interface Stats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  magic: number;
}

export interface Move {
  id: string;
  name: string;
  type: MoveType;
  effect: EffectType;
  statTarget: StatType;
  baseValue: number;
  duration?: number; // Koliko turn-ova traje buff/debuff
  description: string;
}

export interface Character {
  id: string;
  name: string;
  stats: Stats;
  moves: string[]; // Niz ID-eva poteza koje poseduje
}

export interface ActiveEffect {
  id: string;
  sourceMoveId: string;
  stat: Exclude<StatType, 'hp'>;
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