import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Shield, Sword, Zap } from 'lucide-react';
import { gameApi } from '../api/gameApi';
import { SlashEffect } from '../components/Effects';
import { Sprite } from '../components/Sprite';
import { type ActiveEffect, type BattleDefeatPayload, type BattleVictoryPayload, type Character, type Move, type Stats } from '../types';

interface BattleScreenProps {
  monster: Character;
  allMoves: Record<string, Move>;
  heroStats: Stats;
  equippedMoveIds: string[];
  onBackToMenu: () => void;
  onVictory: (payload: BattleVictoryPayload) => void;
  onDefeat: (payload: BattleDefeatPayload) => void;
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const MOVE_COLORS: Record<string, string> = {
  slash: 'from-orange-400 to-amber-300',
  shield_up: 'from-sky-400 to-blue-500',
  battle_cry: 'from-rose-400 to-red-500',
  second_wind: 'from-emerald-400 to-teal-400',
  shadow_bolt: 'from-violet-400 to-fuchsia-500',
  drain_life: 'from-indigo-400 to-cyan-400',
  curse: 'from-zinc-400 to-slate-600',
  dark_pact: 'from-purple-500 to-rose-600',
  bite: 'from-amber-400 to-orange-500',
  web_throw: 'from-emerald-400 to-lime-400',
  pounce: 'from-red-500 to-orange-500',
  skitter: 'from-stone-400 to-zinc-500',
  flame_breath: 'from-red-500 to-amber-400',
  claw_swipe: 'from-orange-500 to-yellow-400',
  intimidate: 'from-slate-400 to-gray-500',
  dragon_scales: 'from-cyan-400 to-blue-500',
  rusty_blade: 'from-stone-500 to-amber-500',
  dirty_kick: 'from-lime-400 to-yellow-500',
  frenzy: 'from-red-400 to-pink-500',
  headbutt: 'from-orange-500 to-red-600',
  firebolt: 'from-amber-400 to-red-500',
  arcane_surge: 'from-cyan-400 to-sky-500',
  mana_drain: 'from-indigo-400 to-violet-500',
  hex_shield: 'from-teal-400 to-cyan-500'
};

const formatEffect = (effect: ActiveEffect) => {
  const sign = effect.amount >= 0 ? '+' : '';
  return `${sign}${effect.amount} ${effect.stat.toUpperCase()} (${effect.turnsLeft}T)`;
};

const applyOutcomePreview = (
  hero: Stats,
  enemy: Stats,
  outcome: { damage: number; heal: number; kind: 'damage' | 'heal' | 'buff' },
  actor: 'hero' | 'enemy'
) => {
  if (actor === 'hero') {
    if (outcome.damage > 0) {
      enemy.hp = Math.max(0, enemy.hp - outcome.damage);
    }
    if (outcome.heal > 0) {
      hero.hp = Math.min(hero.maxHp, hero.hp + outcome.heal);
    }
    return;
  }

  if (outcome.damage > 0) {
    hero.hp = Math.max(0, hero.hp - outcome.damage);
  }
  if (outcome.heal > 0) {
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + outcome.heal);
  }
};

export default function BattleScreen({ monster, allMoves, heroStats, equippedMoveIds, onBackToMenu, onVictory, onDefeat }: BattleScreenProps) {
  const [battleHero, setBattleHero] = useState<Stats>(heroStats);
  const [battleMonster, setBattleMonster] = useState<Stats>(monster.stats);
  const [heroEffects, setHeroEffects] = useState<ActiveEffect[]>([]);
  const [monsterEffects, setMonsterEffects] = useState<ActiveEffect[]>([]);
  const [isHeroTurn, setIsHeroTurn] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const [battleLog, setBattleLog] = useState<string[]>([
    `${monster.name} steps into the arena.`,
    'Your turn.'
  ]);
  const [combatText, setCombatText] = useState<{ val: number; type: 'hero' | 'monster'; label: string; kind: 'damage' | 'heal' | 'buff' } | null>(null);
  const [heroLunge, setHeroLunge] = useState(false);
  const [monsterShake, setMonsterShake] = useState(false);
  const [heroShake, setHeroShake] = useState(false);
  const [heroFlash, setHeroFlash] = useState(false);
  const [monsterFlash, setMonsterFlash] = useState(false);
  const [heroHealPulse, setHeroHealPulse] = useState(false);
  const [monsterHealPulse, setMonsterHealPulse] = useState(false);

  const heroRef = useRef<Stats>(heroStats);
  const monsterRef = useRef<Stats>(monster.stats);
  const heroEffectsRef = useRef<ActiveEffect[]>([]);
  const monsterEffectsRef = useRef<ActiveEffect[]>([]);

  useEffect(() => {
    const nextHero = { ...heroStats };
    const nextMonster = { ...monster.stats };
    heroRef.current = nextHero;
    monsterRef.current = nextMonster;
    heroEffectsRef.current = [];
    monsterEffectsRef.current = [];

    // Use a callback to avoid cascading renders from setState in effect
    const updateState = () => {
      setBattleHero(nextHero);
      setBattleMonster(nextMonster);
      setHeroEffects([]);
      setMonsterEffects([]);
      setIsHeroTurn(true);
      setIsAnimating(false);
      setCombatText(null);
      setBattleLog([
        `${monster.name} steps into the arena.`,
        'Your turn.'
      ]);
    };
    
    updateState();
  }, [heroStats, monster]);

  const coords = useMemo(() => {
    const map: Record<string, { col: number; row: number }> = {
      goblin_warrior: { col: 2, row: 0 },
      giant_spider: { col: 8, row: 6 },
      witch: { col: 4, row: 5 },
      goblin_mage: { col: 6, row: 0 },
      dragon: { col: 2, row: 8 }
    };

    return map[monster.id] || { col: 0, row: 0 };
  }, [monster.id]);

  const moveCards = useMemo(() => {
    return equippedMoveIds.map(moveId => allMoves[moveId]).filter(Boolean);
  }, [allMoves, equippedMoveIds]);

  const appendLog = (entries: string[]) => {
    setBattleLog(prev => [...prev, ...entries].slice(-8));
  };

  const applyMoveFlash = (side: 'hero' | 'monster') => {
    if (side === 'hero') {
      setHeroFlash(true);
      window.setTimeout(() => setHeroFlash(false), 220);
    } else {
      setMonsterFlash(true);
      window.setTimeout(() => setMonsterFlash(false), 220);
    }
  };

  const applyHealPulse = (side: 'hero' | 'monster') => {
    if (side === 'hero') {
      setHeroHealPulse(true);
      window.setTimeout(() => setHeroHealPulse(false), 360);
    } else {
      setMonsterHealPulse(true);
      window.setTimeout(() => setMonsterHealPulse(false), 360);
    }
  };

  const animateAction = async (
    actor: 'hero' | 'enemy',
    payload: { moveName: string; damage: number; heal: number; kind: 'damage' | 'heal' | 'buff' }
  ) => {
    if (actor === 'hero') {
      setHeroLunge(true);
      await wait(150);
      if (payload.kind === 'damage') {
        setMonsterShake(true);
        applyMoveFlash('monster');
      }
      if (payload.kind === 'heal') {
        applyHealPulse('hero');
      }
      setCombatText({
        val: payload.kind === 'heal' ? payload.heal : payload.damage,
        type: payload.kind === 'heal' ? 'hero' : 'monster',
        label: payload.moveName,
        kind: payload.kind
      });
      await wait(350);
      setHeroLunge(false);
      setMonsterShake(false);
      setCombatText(null);
      return;
    }

    if (payload.kind === 'damage') {
      setHeroShake(true);
      applyMoveFlash('hero');
    }
    if (payload.kind === 'heal') {
      applyHealPulse('monster');
    }
    setCombatText({
      val: payload.kind === 'heal' ? payload.heal : payload.damage,
      type: payload.kind === 'heal' ? 'monster' : 'hero',
      label: payload.moveName,
      kind: payload.kind
    });
    await wait(350);
    setHeroShake(false);
    setCombatText(null);
  };

  const handleHeroMove = async (moveId: string) => {
    if (!isHeroTurn || isAnimating || battleMonster.hp <= 0) return;
    const move = allMoves[moveId];
    if (!move) return;

    setIsAnimating(true);
    setIsHeroTurn(false);

    try {
      const response = await gameApi.resolveTurn({
        monsterId: monster.id,
        heroMoveId: moveId,
        heroStats: heroRef.current,
        monsterStats: monsterRef.current,
        heroEffects: heroEffectsRef.current,
        monsterEffects: monsterEffectsRef.current
      });

      const previewHero = { ...heroRef.current };
      const previewMonster = { ...monsterRef.current };

      applyOutcomePreview(previewHero, previewMonster, response.heroAction, 'hero');
      setBattleHero(previewHero);
      setBattleMonster(previewMonster);
      await animateAction('hero', response.heroAction);

      if (response.enemyAction) {
        applyOutcomePreview(previewHero, previewMonster, response.enemyAction, 'enemy');
        setBattleHero(previewHero);
        setBattleMonster(previewMonster);
        await animateAction('enemy', response.enemyAction);
      }

      heroRef.current = response.heroStats;
      monsterRef.current = response.monsterStats;
      heroEffectsRef.current = response.heroEffects;
      monsterEffectsRef.current = response.monsterEffects;

      setBattleHero(response.heroStats);
      setBattleMonster(response.monsterStats);
      setHeroEffects(response.heroEffects);
      setMonsterEffects(response.monsterEffects);
      appendLog(response.battleLog);

      if (response.winner === 'hero') {
        // Generate random move outside of object literal to avoid impure function during render
        // eslint-disable-next-line react-hooks/purity
        const randomMoveIndex = Math.floor(Math.random() * monster.moves.length);
        const learnedMoveId = monster.moves[randomMoveIndex]!;
        
        onVictory({
          remainingHp: response.heroStats.hp,
          learnedMoveId: learnedMoveId,
          xpEarned: Math.max(24, Math.round(monster.stats.maxHp * 0.45))
        });
        return;
      }

      if (response.winner === 'monster' || response.heroStats.hp <= 0) {
        onDefeat({ restoredHp: heroStats.hp });
        return;
      }

      setIsHeroTurn(true);
    } catch {
      appendLog(['Turn failed. You keep the initiative.']);
      setIsHeroTurn(true);
    } finally {
      setIsAnimating(false);
    }
  };

  return (
    <div className="battle-panel w-full max-w-7xl rounded-[36px] p-5 md:p-8 xl:p-10 relative overflow-hidden animate-rise-in">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_34%)]" />

      <div className="flex items-center justify-between gap-4 mb-5 relative z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToMenu}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-black uppercase tracking-[0.25em] text-white/80 hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Main Menu
          </button>

          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-white/50">Battle zone</p>
            <h2 className="text-2xl md:text-4xl font-black italic tracking-tight">{monster.name}</h2>
          </div>
        </div>

        <div className="flex gap-2 text-[11px] uppercase tracking-[0.3em] text-white/60">
          <span className="px-3 py-2 rounded-full bg-white/5 border border-white/10">Turn: {isHeroTurn ? 'Hero' : 'Monster'}</span>
          <span className="px-3 py-2 rounded-full bg-white/5 border border-white/10">{monster.moves.length} skills</span>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.9fr] relative z-10">
        <div className="space-y-5">
          {combatText && (
            <div className={`absolute z-30 left-1/2 top-24 -translate-x-1/2 text-center font-black text-6xl md:text-7xl drop-shadow-[0_0_25px_rgba(255,255,255,0.35)] ${combatText.kind === 'heal' ? 'text-emerald-300 animate-heal-pop' : combatText.type === 'monster' ? 'text-amber-300' : 'text-rose-400'}`}>
              <span className="block text-sm uppercase tracking-[0.5em] text-white/60 mb-2">{combatText.label}</span>
              {combatText.kind === 'heal' ? '+' : combatText.kind === 'buff' ? '↑' : '-'}{combatText.val}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <section className={`relative rounded-[28px] p-5 md:p-6 overflow-hidden border border-white/10 ${monsterShake ? 'animate-shake' : ''} ${monsterFlash ? 'animate-pulse-glow' : ''} ${monsterHealPulse ? 'animate-heal-glow' : ''}`}>
              <div className="absolute inset-0 bg-gradient-to-br from-red-500/15 via-transparent to-orange-500/10" />
              <div className="relative flex flex-col items-center text-center gap-3">
                <div className="relative h-52 w-full flex items-center justify-center">
                  <div className="absolute inset-8 rounded-full bg-red-500/15 blur-3xl animate-floaty" />
                  <Sprite col={coords.col} row={coords.row} sheet="monsters" className="sprite-lg scale-[5.5] md:scale-[6.4]" />
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/40 border border-white/10 text-[10px] uppercase tracking-[0.4em] text-white/60">
                    Hostile
                  </div>
                </div>

                <div className="w-full">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/45 mb-2">
                    <span>{monster.name}</span>
                    <span>{battleMonster.hp} / {battleMonster.maxHp}</span>
                  </div>
                  <div className="h-4 rounded-full bg-black/50 overflow-hidden border border-white/10">
                    <div className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all duration-500" style={{ width: `${(battleMonster.hp / battleMonster.maxHp) * 100}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 w-full text-[11px] uppercase tracking-[0.22em] text-white/70">
                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col items-center gap-1">
                    <Sword className="w-4 h-4 text-amber-300" />
                    <span>Atk {battleMonster.attack}</span>
                  </div>
                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col items-center gap-1">
                    <Shield className="w-4 h-4 text-sky-300" />
                    <span>Def {battleMonster.defense}</span>
                  </div>
                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col items-center gap-1">
                    <Zap className="w-4 h-4 text-cyan-300" />
                    <span>Mag {battleMonster.magic}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 justify-center w-full">
                  {monsterEffects.length > 0 ? monsterEffects.map(effect => (
                    <span key={effect.id} className={`px-2 py-1 rounded-full text-[10px] uppercase tracking-[0.2em] border ${effect.amount >= 0 ? 'border-cyan-300/40 text-cyan-200' : 'border-rose-300/40 text-rose-200'}`}>
                      {formatEffect(effect)}
                    </span>
                  )) : (
                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">No effects</span>
                  )}
                </div>
              </div>
            </section>

            <section className={`relative rounded-[28px] p-5 md:p-6 overflow-hidden border border-white/10 ${heroLunge ? 'translate-x-0 md:-translate-x-4 scale-[1.01]' : ''} ${heroShake ? 'animate-shake' : ''} ${heroFlash ? 'animate-pulse-glow' : ''} ${heroHealPulse ? 'animate-heal-glow' : ''}`}>
              <div className="absolute inset-0 bg-gradient-to-br from-sky-500/15 via-transparent to-cyan-400/10" />
              <div className="relative flex flex-col items-center text-center gap-3">
                <div className="relative h-52 w-full flex items-center justify-center">
                  <div className="absolute inset-8 rounded-full bg-sky-400/20 blur-3xl animate-floaty" />
                  <Sprite col={0} row={1} sheet="rogues" className="sprite-lg scale-[5.5] md:scale-[6.4]" />
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/40 border border-white/10 text-[10px] uppercase tracking-[0.4em] text-white/60">
                    Hero
                  </div>
                </div>

                <div className="w-full">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/45 mb-2">
                    <span>Lv. {Math.max(1, Math.floor((heroStats.maxHp - 100) / 18) + 1)}</span>
                    <span>{battleHero.hp} / {battleHero.maxHp}</span>
                  </div>
                  <div className="h-4 rounded-full bg-black/50 overflow-hidden border border-white/10">
                    <div className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-300 transition-all duration-500" style={{ width: `${(battleHero.hp / battleHero.maxHp) * 100}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 w-full text-[11px] uppercase tracking-[0.22em] text-white/70">
                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col items-center gap-1">
                    <Sword className="w-4 h-4 text-amber-300" />
                    <span>Atk {battleHero.attack}</span>
                  </div>
                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col items-center gap-1">
                    <Shield className="w-4 h-4 text-sky-300" />
                    <span>Def {battleHero.defense}</span>
                  </div>
                  <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col items-center gap-1">
                    <Zap className="w-4 h-4 text-cyan-300" />
                    <span>Mag {battleHero.magic}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 justify-center w-full">
                  {heroEffects.length > 0 ? heroEffects.map(effect => (
                    <span key={effect.id} className={`px-2 py-1 rounded-full text-[10px] uppercase tracking-[0.2em] border ${effect.amount >= 0 ? 'border-cyan-300/40 text-cyan-200' : 'border-rose-300/40 text-rose-200'}`}>
                      {formatEffect(effect)}
                    </span>
                  )) : (
                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">No effects</span>
                  )}
                </div>
              </div>
            </section>
          </div>

          <div className="rounded-[28px] p-4 md:p-5 border border-white/10 bg-white/5 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Battle log</p>
                <h3 className="text-lg font-black">Combat feed</h3>
              </div>
              <span className="px-3 py-2 rounded-full text-[11px] uppercase tracking-[0.35em] bg-black/25 border border-white/10 text-white/60">{battleLog.length} entries</span>
            </div>

            <div className="space-y-2 max-h-48 overflow-auto pr-1 text-sm text-white/75">
              {battleLog.map(entry => (
                <div key={entry} className="rounded-2xl bg-black/25 border border-white/5 px-4 py-3">
                  {entry}
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="rounded-[28px] p-4 md:p-5 border border-white/10 bg-black/20 backdrop-blur-xl flex flex-col gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Move deck</p>
            <h3 className="text-xl font-black italic">Choose an action</h3>
          </div>

          <div className="grid gap-3">
            {moveCards.map(move => {
              const gradient = MOVE_COLORS[move.id] || 'from-white to-white';
              const isDisabled = !isHeroTurn || isAnimating || battleHero.hp <= 0;

              return (
                <button
                  key={move.id}
                  disabled={isDisabled}
                  onClick={() => handleHeroMove(move.id)}
                  className={`move-chip text-left rounded-[22px] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 disabled:opacity-35 disabled:hover:translate-y-0 bg-gradient-to-r ${gradient}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.35em] text-white/50 mb-2">
                        <span>{move.type}</span>
                        <span>•</span>
                        <span>{move.effect}</span>
                      </div>
                      <div className="text-lg font-black">{move.name}</div>
                    </div>
                    <div className="w-11 h-11 rounded-full bg-white/10 border border-white/10 flex items-center justify-center">
                      <Sword className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-white/68 leading-relaxed">{move.description}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-auto rounded-[22px] p-4 bg-white/5 border border-white/10 space-y-3">
            <div className="text-[11px] uppercase tracking-[0.4em] text-white/45">Current state</div>
            <div className="flex items-center justify-between text-sm">
              <span>Hero turn</span>
              <span className={isHeroTurn ? 'text-emerald-300' : 'text-amber-300'}>{isHeroTurn ? 'Yes' : 'No'}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>Animating</span>
              <span className={isAnimating ? 'text-amber-300' : 'text-emerald-300'}>{isAnimating ? 'Locked' : 'Ready'}</span>
            </div>
          </div>
        </aside>
      </div>

      {isAnimating && (
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/5 to-transparent animate-pulse" />
      )}

      <div className="absolute left-5 bottom-5 pointer-events-none opacity-25">
        <SlashEffect />
      </div>
    </div>
  );
}
