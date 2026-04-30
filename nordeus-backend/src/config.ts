// src/config.ts
import { type Move, type Character } from './types.js';

export const MOVES: Record<string, Move> = {
  // Knight (Default)
  slash: { id: 'slash', name: 'Slash', type: 'PHYSICAL', effect: 'DAMAGE', statTarget: 'hp', baseValue: 15, description: 'Moderate physical damage.' },
  shield_up: { id: 'shield_up', name: 'Shield Up', type: 'SUPPORT', effect: 'BUFF', statTarget: 'defense', baseValue: 5, duration: 2, description: 'Raises Defense for 2 turns.' },
  battle_cry: { id: 'battle_cry', name: 'Battle Cry', type: 'SUPPORT', effect: 'BUFF', statTarget: 'attack', baseValue: 4, duration: 2, description: 'Raises Attack for 2 turns.' },
  second_wind: { id: 'second_wind', name: 'Second Wind', type: 'MAGIC', effect: 'HEAL', statTarget: 'hp', baseValue: 20, description: 'Heals based on Magic stat.' },

  // Witch
  shadow_bolt: { id: 'shadow_bolt', name: 'Shadow Bolt', type: 'MAGIC', effect: 'DAMAGE', statTarget: 'hp', baseValue: 25, description: 'Heavy magic damage.' },
  drain_life: { id: 'drain_life', name: 'Drain Life', type: 'MAGIC', effect: 'DAMAGE', statTarget: 'hp', baseValue: 15, description: 'Deals damage and heals the user.' },
  curse: { id: 'curse', name: 'Curse', type: 'MAGIC', effect: 'DEBUFF', statTarget: 'attack', baseValue: 4, duration: 2, description: 'Lowers enemy Attack.' },
  dark_pact: { id: 'dark_pact', name: 'Dark Pact', type: 'MAGIC', effect: 'BUFF', statTarget: 'magic', baseValue: 6, duration: 2, description: 'Raises Magic at the cost of HP.' },

  // Spider
  bite: { id: 'bite', name: 'Bite', type: 'PHYSICAL', effect: 'DAMAGE', statTarget: 'hp', baseValue: 12, description: 'Standard physical sting.' },
  web_throw: { id: 'web_throw', name: 'Web Throw', type: 'PHYSICAL', effect: 'DEBUFF', statTarget: 'defense', baseValue: 4, duration: 2, description: 'Reduces enemy Defense while dealing light damage.' },
  pounce: { id: 'pounce', name: 'Pounce', type: 'PHYSICAL', effect: 'DAMAGE', statTarget: 'hp', baseValue: 18, description: 'Heavy physical damage.' },
  skitter: { id: 'skitter', name: 'Skitter', type: 'SUPPORT', effect: 'BUFF', statTarget: 'defense', baseValue: 4, duration: 2, description: 'Raises Defense for 2 turns.' },

  // Dragon
  flame_breath: { id: 'flame_breath', name: 'Flame Breath', type: 'MAGIC', effect: 'DAMAGE', statTarget: 'hp', baseValue: 35, description: 'Massive magic damage.' },
  claw_swipe: { id: 'claw_swipe', name: 'Claw Swipe', type: 'PHYSICAL', effect: 'DAMAGE', statTarget: 'hp', baseValue: 18, description: 'Moderate physical damage.' },
  intimidate: { id: 'intimidate', name: 'Intimidate', type: 'SUPPORT', effect: 'DEBUFF', statTarget: 'attack', baseValue: 4, duration: 2, description: 'Lowers the target Attack.' },
  dragon_scales: { id: 'dragon_scales', name: 'Dragon Scales', type: 'SUPPORT', effect: 'BUFF', statTarget: 'defense', baseValue: 10, duration: 3, description: 'Massively increases Defense.' },
  
  // Goblin Warrior
  rusty_blade: { id: 'rusty_blade', name: 'Rusty Blade', type: 'PHYSICAL', effect: 'DAMAGE', statTarget: 'hp', baseValue: 12, description: 'Reliable physical damage.' },
  dirty_kick: { id: 'dirty_kick', name: 'Dirty Kick', type: 'PHYSICAL', effect: 'DEBUFF', statTarget: 'defense', baseValue: 3, duration: 2, description: 'Lowers target defense and chips away HP.' },
  frenzy: { id: 'frenzy', name: 'Frenzy', type: 'SUPPORT', effect: 'BUFF', statTarget: 'attack', baseValue: 5, duration: 2, description: 'Raises Attack for 2 turns.' },
  headbutt: { id: 'headbutt', name: 'Headbutt', type: 'PHYSICAL', effect: 'DAMAGE', statTarget: 'hp', baseValue: 18, description: 'Heavy physical damage.' },

  // Goblin Mage
  firebolt: { id: 'firebolt', name: 'Firebolt', type: 'MAGIC', effect: 'DAMAGE', statTarget: 'hp', baseValue: 18, description: 'Moderate magic damage.' },
  arcane_surge: { id: 'arcane_surge', name: 'Arcane Surge', type: 'SUPPORT', effect: 'BUFF', statTarget: 'magic', baseValue: 5, duration: 2, description: 'Raises Magic for 2 turns.' },
  mana_drain: { id: 'mana_drain', name: 'Mana Drain', type: 'MAGIC', effect: 'DEBUFF', statTarget: 'magic', baseValue: 3, duration: 2, description: 'Deals light damage and lowers Magic.' },
  hex_shield: { id: 'hex_shield', name: 'Hex Shield', type: 'SUPPORT', effect: 'BUFF', statTarget: 'defense', baseValue: 5, duration: 2, description: 'Raises Defense for 2 turns.' }
};

export const MONSTERS: Character[] = [
  {
    id: 'goblin_warrior',
    name: 'Goblin Warrior',
    stats: { hp: 55, maxHp: 55, attack: 11, defense: 6, magic: 2 },
    moves: ['rusty_blade', 'dirty_kick', 'frenzy', 'headbutt']
  },
  {
    id: 'giant_spider',
    name: 'Giant Spider',
    stats: { hp: 80, maxHp: 80, attack: 14, defense: 8, magic: 4 },
    moves: ['bite', 'web_throw', 'pounce', 'skitter']
  },
  {
    id: 'witch',
    name: 'Witch',
    stats: { hp: 85, maxHp: 85, attack: 7, defense: 6, magic: 18 },
    moves: ['shadow_bolt', 'drain_life', 'curse', 'dark_pact']
  },
  {
    id: 'goblin_mage',
    name: 'Goblin Mage',
    stats: { hp: 65, maxHp: 65, attack: 7, defense: 5, magic: 16 },
    moves: ['firebolt', 'arcane_surge', 'mana_drain', 'hex_shield']
  },
  {
    id: 'dragon',
    name: 'Dragon',
    stats: { hp: 160, maxHp: 160, attack: 24, defense: 20, magic: 24 },
    moves: ['flame_breath', 'claw_swipe', 'intimidate', 'dragon_scales']
  }
];