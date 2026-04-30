// src/api/gameApi.ts
import axios from 'axios';
import { type EnemyMoveResponse, type ResolveTurnRequest, type ResolveTurnResponse, type RunConfig, type Stats } from '../types';

const API_URL = 'http://localhost:3001';

// Definišemo šta šaljemo serveru za potez
interface BattleStateRequest {
  monsterId: string;
  heroStats: Stats;
  monsterStats: Stats;
}

interface EnemyMoveQueryParams {
  monsterId: string;
  heroHp: number;
  heroMaxHp: number;
  heroAttack: number;
  heroDefense: number;
  heroMagic: number;
  monsterHp: number;
  monsterMaxHp: number;
  monsterAttack: number;
  monsterDefense: number;
  monsterMagic: number;
}

export const gameApi = {
  // Povlači konfiguraciju i garantuje da je tip RunConfig
  getRunConfig: async (): Promise<RunConfig> => {
    const response = await axios.get<RunConfig>(`${API_URL}/run-config`);
    return response.data;
  },

  // Šalje state i garantuje da dobija EnemyMoveResponse
  getEnemyMove: async (battleState: BattleStateRequest): Promise<EnemyMoveResponse> => {
    const params: EnemyMoveQueryParams = {
      monsterId: battleState.monsterId,
      heroHp: battleState.heroStats.hp,
      heroMaxHp: battleState.heroStats.maxHp,
      heroAttack: battleState.heroStats.attack,
      heroDefense: battleState.heroStats.defense,
      heroMagic: battleState.heroStats.magic,
      monsterHp: battleState.monsterStats.hp,
      monsterMaxHp: battleState.monsterStats.maxHp,
      monsterAttack: battleState.monsterStats.attack,
      monsterDefense: battleState.monsterStats.defense,
      monsterMagic: battleState.monsterStats.magic
    };

    const response = await axios.get<EnemyMoveResponse>(`${API_URL}/enemy-move`, { params });
    return response.data;
  },

  resolveTurn: async (payload: ResolveTurnRequest): Promise<ResolveTurnResponse> => {
    const response = await axios.post<ResolveTurnResponse>(`${API_URL}/resolve-turn`, payload);
    return response.data;
  }
};