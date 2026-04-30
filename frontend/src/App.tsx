import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { ArrowLeft, BookOpenText, Check, Crown, DoorOpen, Play, Plus, RotateCcw, Shield, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { gameApi } from './api/gameApi';
import { Sprite } from './components/Sprite.tsx';
import { type BattleDefeatPayload, type BattleVictoryPayload, type RunConfig, type Stats } from './types';
import BattleScreen from './screens/BattleScreen.tsx';

type GameState = 'MENU' | 'MAP' | 'BATTLE' | 'VICTORY';

type HeroRunState = {
  level: number;
  xp: number;
  xpToNext: number;
  stats: Stats;
  learnedMoves: string[];
  equippedMoves: string[];
};

type TilePos = {
  x: number;
  y: number;
};

type SavedRunSnapshot = {
  runData: RunConfig;
  hero: HeroRunState;
  heroPos: TilePos;
  monsterPositions: Record<string, TilePos>;
  defeatedCount: number;
  selectedMonsterIndex: number;
  lastReward: { moveId: string; xpEarned: number; levelUps: number } | null;
};

const DEFAULT_HERO_MOVES = ['slash', 'shield_up', 'battle_cry', 'second_wind'];
const BASE_HERO_STATS: Stats = {
  hp: 100,
  maxHp: 100,
  attack: 15,
  defense: 10,
  magic: 10
};

const xpThreshold = (level: number) => 65 + (level - 1) * 30;
const RUN_SAVE_KEY = 'nordeus-rpg-save-v1';
const MAP_SIZE = 10;
const HERO_START: TilePos = { x: 1, y: 1 };
const MAP_WALLS = new Set([
  '3,1', '3,2', '3,3',
  '5,5', '6,5', '5,6',
  '7,2', '7,3'
]);
const MONSTER_STARTS: TilePos[] = [
  { x: 8, y: 1 },
  { x: 8, y: 3 },
  { x: 8, y: 5 },
  { x: 8, y: 7 },
  { x: 8, y: 8 }
];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const tileKey = (x: number, y: number) => `${x},${y}`;
const isWall = (x: number, y: number) => MAP_WALLS.has(tileKey(x, y));
const isSameTile = (a: TilePos, b: TilePos) => a.x === b.x && a.y === b.y;
const isAdjacentTile = (a: TilePos, b: TilePos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

const createMonsterPositions = (monsters: RunConfig['monsters']) => {
  return Object.fromEntries(
    monsters.map((monster, index) => [monster.id, MONSTER_STARTS[index] ?? { x: 8, y: clamp(index, 0, MAP_SIZE - 1) }])
  ) as Record<string, TilePos>;
};

const randomDirection = () => {
  const options: TilePos[] = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 }
  ];

  return options[Math.floor(Math.random() * options.length)]!;
};

const createHeroState = (startingMoves: string[] = DEFAULT_HERO_MOVES): HeroRunState => ({
  level: 1,
  xp: 0,
  xpToNext: xpThreshold(1),
  stats: { ...BASE_HERO_STATS },
  learnedMoves: [...startingMoves],
  equippedMoves: [...startingMoves]
});

const levelUpHero = (hero: HeroRunState, xpGain: number) => {
  let level = hero.level;
  let xp = hero.xp + xpGain;
  let nextThreshold = xpThreshold(level);
  let stats = { ...hero.stats };

  while (xp >= nextThreshold) {
    xp -= nextThreshold;
    level += 1;
    stats = {
      hp: stats.maxHp + 18,
      maxHp: stats.maxHp + 18,
      attack: stats.attack + 4,
      defense: stats.defense + 3,
      magic: stats.magic + 3
    };
    nextThreshold = xpThreshold(level);
  }

  return {
    level,
    xp,
    xpToNext: nextThreshold,
    stats
  };
};

function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [runData, setRunData] = useState<RunConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedMonsterIndex, setSelectedMonsterIndex] = useState<number>(0);
  const [defeatedCount, setDefeatedCount] = useState<number>(0);
  const [showLoadout, setShowLoadout] = useState(false);
  const [selectedLoadoutSlot, setSelectedLoadoutSlot] = useState<number | null>(null);
  const [lastReward, setLastReward] = useState<{ moveId: string; xpEarned: number; levelUps: number } | null>(null);
  const [hero, setHero] = useState<HeroRunState>(createHeroState());

  const [savedRun, setSavedRun] = useState<SavedRunSnapshot | null>(() => {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedRunSnapshot;
      if (parsed?.runData?.monsters?.length && parsed?.hero) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });

  const [heroPos, setHeroPos] = useState<TilePos>(HERO_START);
  const [monsterPositions, setMonsterPositions] = useState<Record<string, TilePos>>({});

  const persistRunSnapshot = (snapshot: SavedRunSnapshot) => {
    localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(snapshot));
    setSavedRun(snapshot);
  };

  const clearSavedRun = () => {
    localStorage.removeItem(RUN_SAVE_KEY);
    setSavedRun(null);
  };

  const startNewRun = async () => {
    setLoading(true);
    try {
      const data = await gameApi.getRunConfig();
      clearSavedRun();
      setRunData(data);
      setDefeatedCount(0);
      setSelectedMonsterIndex(0);
      setHero(createHeroState(data.heroStartingMoves.length ? data.heroStartingMoves : DEFAULT_HERO_MOVES));
      setHeroPos(HERO_START);
      setMonsterPositions(createMonsterPositions(data.monsters));
      setLastReward(null);
      setShowLoadout(false);
      setSelectedLoadoutSlot(null);
      setGameState('MAP');
    } catch {
      alert('Greška pri povezivanju sa serverom.');
    } finally {
      setLoading(false);
    }
  };

  const continueSavedRun = () => {
    if (!savedRun) return;

    setRunData(savedRun.runData);
    setHero(savedRun.hero);
    setHeroPos(savedRun.heroPos ?? HERO_START);
    setMonsterPositions(savedRun.monsterPositions ?? createMonsterPositions(savedRun.runData.monsters));
    setDefeatedCount(savedRun.defeatedCount);
    setSelectedMonsterIndex(
      Math.min(savedRun.selectedMonsterIndex, savedRun.runData.monsters.length - 1)
    );
    setLastReward(savedRun.lastReward);
    setShowLoadout(false);
    setSelectedLoadoutSlot(null);
    setGameState('MAP');
  };

  const saveProgressAndReturnToMenu = () => {
    if (runData) {
      const snapshot: SavedRunSnapshot = {
        runData,
        hero,
        heroPos,
        monsterPositions,
        defeatedCount,
        selectedMonsterIndex,
        lastReward
      };
      persistRunSnapshot(snapshot);
    }

    setGameState('MENU');
    setShowLoadout(false);
    setSelectedLoadoutSlot(null);
  };

  const handleVictory = (payload: BattleVictoryPayload) => {
    if (!runData) return;

    const wasProgressFight = selectedMonsterIndex === defeatedCount;
    const isFinalProgressFight = wasProgressFight && defeatedCount >= runData.monsters.length - 1;

    const hasMoveAlready = hero.learnedMoves.includes(payload.learnedMoveId);
    const heroBeforeBattle = {
      ...hero,
      stats: {
        ...hero.stats,
        hp: payload.remainingHp
      }
    };
    const leveled = levelUpHero(heroBeforeBattle, payload.xpEarned);
    const learnedMoves = hasMoveAlready ? hero.learnedMoves : [...hero.learnedMoves, payload.learnedMoveId];

    setHero({
      ...leveled,
      learnedMoves,
      equippedMoves: [...hero.equippedMoves]
    });

    setLastReward({
      moveId: payload.learnedMoveId,
      xpEarned: payload.xpEarned,
      levelUps: leveled.level - hero.level
    });

    if (isFinalProgressFight) {
      clearSavedRun();
      setGameState('VICTORY');
      return;
    }

    if (wasProgressFight) {
      setDefeatedCount(prev => prev + 1);
      setSelectedMonsterIndex(prev => Math.min(prev + 1, runData.monsters.length - 1));
      setShowLoadout(true);
    }

    setGameState('MAP');
  };

  const handleDefeat = (payload: BattleDefeatPayload) => {
    setHero(current => ({
      ...current,
      stats: {
        ...current.stats,
        hp: payload.restoredHp
      }
    }));
    setGameState('MAP');
  };

  const openBattle = (index: number) => {
    setSelectedMonsterIndex(index);
    setGameState('BATTLE');
    setShowLoadout(false);
    setSelectedLoadoutSlot(null);
  };

  const equipMove = (moveId: string) => {
    setHero(current => {
      const nextEquipped = [...current.equippedMoves];
      const targetSlot = selectedLoadoutSlot ?? nextEquipped.findIndex(slot => !slot);
      nextEquipped[targetSlot === -1 ? 0 : targetSlot] = moveId;
      return {
        ...current,
        equippedMoves: nextEquipped
      };
    });

    setSelectedLoadoutSlot(null);
  };

  const availableLearnedMoves = runData
    ? hero.learnedMoves
        .map(moveId => runData.allMoves[moveId])
        .filter(Boolean)
    : [];

  const benchMoves = runData
    ? availableLearnedMoves.filter(move => !hero.equippedMoves.includes(move.id))
    : [];

  const saveAndCloseLoadout = () => {
    setShowLoadout(false);
    setSelectedLoadoutSlot(null);
  };

  const resetToMenu = () => {
    setGameState('MENU');
    setRunData(null);
    setShowLoadout(false);
    setSelectedLoadoutSlot(null);
    setLastReward(null);
    setHero(createHeroState());
    setDefeatedCount(0);
    setSelectedMonsterIndex(0);
    setHeroPos(HERO_START);
    setMonsterPositions({});
    clearSavedRun();
  };

  const activeMonsterIndex = useMemo(() => {
    if (!runData) return 0;
    return Math.min(defeatedCount, runData.monsters.length - 1);
  }, [defeatedCount, runData]);

  const activeMonster = useMemo(() => runData?.monsters[activeMonsterIndex] ?? null, [runData, activeMonsterIndex]);

  const activeMonsterPos = useMemo(() => {
    if (!activeMonster) return null;
    return monsterPositions[activeMonster.id] ?? null;
  }, [activeMonster, monsterPositions]);

  const moveHero = (dx: number, dy: number) => {
    setHeroPos(current => {
      const next = {
        x: clamp(current.x + dx, 0, MAP_SIZE - 1),
        y: clamp(current.y + dy, 0, MAP_SIZE - 1)
      };

      if (isWall(next.x, next.y)) {
        return current;
      }

      return next;
    });
  };

  const triggerMapBattle = useCallback((index: number) => {
  if (!runData) return;
  setSelectedMonsterIndex(index);
  setGameState('BATTLE');
  setShowLoadout(false);
  setSelectedLoadoutSlot(null);
}, [runData]);
  const hasTriggeredBattle = useRef(false);

  useEffect(() => {
  if (gameState !== 'MAP' || !runData || showLoadout || !activeMonsterPos) return;

  const shouldAutoFight = isSameTile(heroPos, activeMonsterPos);

  if (shouldAutoFight && !hasTriggeredBattle.current) {
    hasTriggeredBattle.current = true;
    triggerMapBattle(activeMonsterIndex);
  }

  if (!shouldAutoFight) {
    hasTriggeredBattle.current = false;
  }
}, [
  activeMonsterIndex,
  activeMonsterPos,
  gameState,
  heroPos,
  runData,
  showLoadout,
  triggerMapBattle // ✅ više nema warning-a
]);

  useEffect(() => {
    if (gameState !== 'MAP' || !runData || showLoadout || !activeMonster) return;

    const intervalId = window.setInterval(() => {
      setMonsterPositions(currentPositions => {
        const currentPosition = currentPositions[activeMonster.id];
        if (!currentPosition) return currentPositions;

        const directions = [randomDirection(), randomDirection(), randomDirection(), randomDirection()];

        for (const direction of directions) {
          const candidate = {
            x: clamp(currentPosition.x + direction.x, 0, MAP_SIZE - 1),
            y: clamp(currentPosition.y + direction.y, 0, MAP_SIZE - 1)
          };

          if (isWall(candidate.x, candidate.y)) continue;

          return {
            ...currentPositions,
            [activeMonster.id]: candidate
          };
        }

        return currentPositions;
      });
    }, 1500);

    return () => window.clearInterval(intervalId);
  }, [activeMonster, gameState, runData, showLoadout]);

  useEffect(() => {
    if (gameState !== 'MAP' || !runData) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const blockedKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', ' '];
      if (!blockedKeys.includes(event.key)) return;

      if (showLoadout) return;

      event.preventDefault();

      if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
        moveHero(0, -1);
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
        moveHero(0, 1);
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        moveHero(-1, 0);
        return;
      }

      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        moveHero(1, 0);
        return;
      }

      if (event.key === ' ') {
        if (activeMonsterPos && (isSameTile(heroPos, activeMonsterPos) || isAdjacentTile(heroPos, activeMonsterPos))) {
          triggerMapBattle(activeMonsterIndex);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMonsterIndex, activeMonsterPos, gameState, heroPos, runData, showLoadout, triggerMapBattle]);

  return (
    <div className="min-h-screen text-white flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,rgba(255,168,78,0.08),transparent_36%),radial-gradient(circle_at_20%_30%,rgba(70,138,255,0.12),transparent_28%),radial-gradient(circle_at_80%_10%,rgba(34,197,94,0.08),transparent_28%)]" />

      {gameState === 'MENU' && (
        <div className="relative z-10 w-full max-w-6xl grid gap-8 lg:grid-cols-[1.2fr_0.8fr] items-center">
          <div className="space-y-6 md:space-y-8 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-white/5 text-[11px] uppercase tracking-[0.45em] text-white/65 animate-rise-in">
              <Crown className="w-4 h-4 text-amber-300" />
              Full stack gauntlet
            </div>

            <div className="space-y-4">
              <h1 className="text-6xl md:text-7xl xl:text-8xl font-black italic tracking-tight leading-none">
                NORDEUS <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400">RPG</span>
              </h1>
              <p className="max-w-2xl text-white/72 text-base md:text-lg leading-relaxed mx-auto lg:mx-0">
                Lead a knight through a five-fight gauntlet, swap learned skills between battles, and level up by surviving the run.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <button
                onClick={startNewRun}
                disabled={loading}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-white text-black font-black text-lg hover:bg-amber-300 transition-all disabled:opacity-60"
              >
                <Play className="w-5 h-5" />
                {loading ? 'Loading run...' : 'Start new run'}
              </button>
              {savedRun && (
                <button
                  onClick={continueSavedRun}
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-emerald-300 text-black font-black text-lg hover:bg-emerald-200 transition-all"
                >
                  <RotateCcw className="w-5 h-5" />
                  Continue
                </button>
              )}
              <button
                onClick={resetToMenu}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full border border-white/10 bg-white/5 text-white font-black text-lg hover:bg-white/10 transition-all"
              >
                <DoorOpen className="w-5 h-5" />
                Exit game
              </button>
            </div>
          </div>

          <div className="relative z-10 rounded-[34px] p-5 md:p-7 border border-white/10 bg-black/25 backdrop-blur-xl animate-rise-in">
            <div className="absolute inset-0 rounded-[34px] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.1),transparent_40%)] pointer-events-none" />
            <div className="relative space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Run overview</p>
                  <h2 className="text-2xl font-black italic">What this build has</h2>
                </div>
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>

              <div className="grid gap-3">
                {[
                  ['5 encounters', 'Linear gauntlet with locked progression'],
                  ['Move management', 'Swap learned moves before each fight'],
                  ['Turn combat', 'Hero and monster act back and forth'],
                  ['Leveling', 'XP, stat growth, and new loadout options']
                ].map(([title, desc]) => (
                  <div key={title} className="rounded-3xl p-4 bg-white/5 border border-white/10">
                    <div className="font-black uppercase tracking-[0.3em] text-sm mb-1">{title}</div>
                    <div className="text-white/70 text-sm leading-relaxed">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {gameState === 'MAP' && runData && (
        <div className="relative z-10 w-full max-w-7xl grid gap-6 xl:grid-cols-[0.85fr_1.15fr] items-start">
          <section className="rounded-[34px] p-5 md:p-7 border border-white/10 bg-black/25 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Run progress</p>
                <h2 className="text-3xl md:text-4xl font-black italic">The Gauntlet</h2>
              </div>
              <button
                onClick={() => setShowLoadout(true)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white text-black font-black text-sm hover:bg-amber-300 transition-colors"
              >
                <BookOpenText className="w-4 h-4" />
                Manage moves
              </button>
            </div>

            <div className="grid gap-4">
              <div className="rounded-[28px] p-5 bg-white/5 border border-white/10">
                <div className="flex items-center justify-between text-sm uppercase tracking-[0.35em] text-white/55 mb-3">
                  <span>Hero status</span>
                  <span>Lv. {hero.level}</span>
                </div>
                <div className="h-3 rounded-full bg-black/50 overflow-hidden border border-white/10 mb-3">
                  <div className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-300 transition-all duration-500" style={{ width: `${(hero.xp / hero.xpToNext) * 100}%` }} />
                </div>
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.35em] text-white/50">
                  <span>{hero.xp} / {hero.xpToNext} XP</span>
                  <span>HP {hero.stats.hp} / {hero.stats.maxHp}</span>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4 text-sm">
                  <div className="rounded-2xl bg-black/25 border border-white/10 p-3 text-center">
                    <div className="text-white/45 text-[11px] uppercase tracking-[0.3em] mb-1">Attack</div>
                    <div className="font-black text-amber-200">{hero.stats.attack}</div>
                  </div>
                  <div className="rounded-2xl bg-black/25 border border-white/10 p-3 text-center">
                    <div className="text-white/45 text-[11px] uppercase tracking-[0.3em] mb-1">Defense</div>
                    <div className="font-black text-sky-200">{hero.stats.defense}</div>
                  </div>
                  <div className="rounded-2xl bg-black/25 border border-white/10 p-3 text-center">
                    <div className="text-white/45 text-[11px] uppercase tracking-[0.3em] mb-1">Magic</div>
                    <div className="font-black text-cyan-200">{hero.stats.magic}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-[28px] p-5 bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.45em] text-white/45">Equipped moves</div>
                    <div className="font-black text-lg">Current loadout</div>
                  </div>
                  <Swords className="w-5 h-5 text-amber-300" />
                </div>
                <div className="grid gap-3">
                  {hero.equippedMoves.map(moveId => {
                    const move = runData.allMoves[moveId];
                    return (
                      <div key={moveId} className="rounded-2xl p-3 border border-white/10 bg-black/25 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-black">{move?.name || moveId}</div>
                          <div className="text-xs text-white/55 uppercase tracking-[0.35em]">{move?.effect || 'UNKNOWN'}</div>
                        </div>
                        <button
                          onClick={() => { setShowLoadout(true); setSelectedLoadoutSlot(hero.equippedMoves.indexOf(moveId)); }}
                          className="text-xs font-black uppercase tracking-[0.3em] px-3 py-2 rounded-full bg-white text-black"
                        >
                          Swap
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {lastReward && (
                <div className="rounded-[28px] p-5 bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-rose-500/20 border border-amber-300/20 animate-rise-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] uppercase tracking-[0.45em] text-amber-100/70">Battle reward</div>
                      <div className="text-xl font-black">New move learned</div>
                    </div>
                    <Sparkles className="w-6 h-6 text-amber-300" />
                  </div>
                  <div className="mt-4 rounded-2xl p-4 bg-black/25 border border-white/10">
                    <div className="text-lg font-black">{runData.allMoves[lastReward.moveId]?.name || lastReward.moveId}</div>
                    <div className="text-sm text-white/70 mt-1">+{lastReward.xpEarned} XP awarded this fight.</div>
                  </div>
                </div>
              )}

              <button
                onClick={() => setShowLoadout(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-black px-5 py-4 hover:bg-amber-300 transition-colors"
              >
                <BookOpenText className="w-5 h-5" />
                Open move management
              </button>
            </div>
          </section>

          <section className="rounded-[34px] p-5 md:p-7 border border-white/10 bg-black/20 backdrop-blur-xl space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Encounter map</p>
                <h2 className="text-3xl md:text-4xl font-black italic">Move, avoid walls, strike on space</h2>
              </div>
              <button
                onClick={saveProgressAndReturnToMenu}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white/5 border border-white/10 text-white font-black text-sm hover:bg-white/10 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Main Menu
              </button>
            </div>

            <div className="rounded-[30px] border border-white/10 bg-[#0b1020]/90 p-4 md:p-5 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="text-sm uppercase tracking-[0.35em] text-white/45">10 x 10 grid</div>
                <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] uppercase tracking-[0.3em] text-white/55">
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">WASD / Arrows</span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">Space to battle</span>
                </div>
              </div>

              <div className="relative aspect-square w-full overflow-hidden rounded-[26px] border border-white/10 bg-[linear-gradient(135deg,rgba(15,23,42,0.95),rgba(2,6,23,0.95))]">
                <div className="absolute inset-0 grid grid-cols-10 grid-rows-10">
                  {Array.from({ length: MAP_SIZE * MAP_SIZE }).map((_, index) => {
                    const x = index % MAP_SIZE;
                    const y = Math.floor(index / MAP_SIZE);
                    const wall = isWall(x, y);
                    return (
                      <div
                        key={`${x}-${y}`}
                        className={`border border-white/5 ${wall ? 'bg-slate-950/95' : index % 2 === 0 ? 'bg-white/[0.035]' : 'bg-white/[0.02]'}`}
                      />
                    );
                  })}
                </div>

                {Array.from(MAP_WALLS).map(cell => {
                  const [x, y] = cell.split(',').map(Number);
                  return (
                    <div
                      key={cell}
                      className="absolute bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 rounded-xl border border-slate-700/60 shadow-[0_12px_30px_rgba(0,0,0,0.5)]"
                      style={{ left: `${x * 10}%`, top: `${y * 10}%`, width: '10%', height: '10%' }}
                    />
                  );
                })}

                {runData.monsters.map((monster, index) => {
                  const monsterPosition = monsterPositions[monster.id] ?? MONSTER_STARTS[index] ?? { x: 0, y: 0 };
                  const isDefeated = index < defeatedCount;
                  const isActive = index === activeMonsterIndex;
                  const isLocked = index > defeatedCount;
                  const spriteByMonster: Record<string, { col: number; row: number }> = {
                    goblin_warrior: { col: 2, row: 0 },
                    giant_spider: { col: 1, row: 0 },
                    witch: { col: 3, row: 0 },
                    goblin_mage: { col: 4, row: 0 },
                    dragon: { col: 5, row: 0 }
                  };
                  const sprite = spriteByMonster[monster.id] ?? { col: 0, row: 0 };

                  return (
                    <button
                      key={monster.id}
                      onClick={() => openBattle(index)}
                      className={`map-entity absolute p-0 border-0 bg-transparent ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      style={{ left: `${monsterPosition.x * 10}%`, top: `${monsterPosition.y * 10}%`, width: '10%', height: '10%' }}
                      disabled={isLocked}
                      title={`${monster.name}${isActive ? ' - active' : ''}`}
                    >
                      <div className={`map-entity relative flex h-full w-full items-center justify-center rounded-2xl ${isActive ? 'map-entity-active' : isDefeated ? 'opacity-45 grayscale' : 'opacity-60 grayscale'}`}>
                        <Sprite col={sprite.col} row={sprite.row} sheet="monsters" className={`h-full w-full sprite-map ${isActive ? 'animate-floaty' : ''}`} />
                        <div className="absolute inset-x-0 bottom-1 text-[10px] font-black uppercase tracking-[0.3em] text-center text-white/70 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                          {index + 1}
                        </div>
                        {isActive && <div className="absolute inset-2 rounded-2xl border border-amber-300/70 shadow-[0_0_0_3px_rgba(251,191,36,0.18)]" />}
                      </div>
                    </button>
                  );
                })}

                <div className="map-entity absolute z-20 p-0" style={{ left: `${heroPos.x * 10}%`, top: `${heroPos.y * 10}%`, width: '10%', height: '10%' }}>
                  <div className="map-entity relative flex h-full w-full items-center justify-center rounded-2xl">
                    <Sprite col={0} row={1} sheet="rogues" className="h-full w-full sprite-map animate-floaty" />
                    <div className="absolute inset-x-0 bottom-1 text-[10px] font-black uppercase tracking-[0.3em] text-center text-cyan-100 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                      You
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3 text-sm">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] uppercase tracking-[0.35em] text-white/45 mb-1">Hero position</div>
                  <div className="font-black text-cyan-100">X {heroPos.x} / Y {heroPos.y}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] uppercase tracking-[0.35em] text-white/45 mb-1">Active monster</div>
                  <div className="font-black text-amber-100">{activeMonster?.name || 'None'}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] uppercase tracking-[0.35em] text-white/45 mb-1">Fight rule</div>
                  <div className="font-black text-white/80">Same tile auto-fights</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.45em] text-white/45">Encounter path</div>
                  <div className="font-black text-xl">Replay any cleared fight</div>
                </div>
                <div className="text-xs uppercase tracking-[0.35em] text-white/45">Active = the next monster on the path</div>
              </div>

              <div className="space-y-3 max-h-[420px] overflow-auto pr-1">
                {runData.monsters.map((monster, index) => {
                  const isLocked = index > defeatedCount;
                  const isDefeated = index < defeatedCount;
                  const isCurrent = index === defeatedCount;
                  const canReplay = isDefeated;

                  return (
                    <button
                      key={monster.id}
                      disabled={isLocked}
                      onClick={() => openBattle(index)}
                      className={`w-full rounded-[28px] p-4 md:p-5 border text-left transition-all flex items-center justify-between gap-4 ${isDefeated ? 'bg-white/5 border-emerald-400/20 opacity-90 hover:border-emerald-300/60 hover:-translate-y-0.5' : isLocked ? 'bg-black/20 border-white/5 opacity-30 cursor-not-allowed' : 'bg-white/5 border-white/10 hover:border-amber-300/50 hover:-translate-y-0.5'}`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg ${isDefeated ? 'bg-emerald-500/20 text-emerald-200' : isLocked ? 'bg-white/5 text-white/35' : 'bg-gradient-to-br from-amber-500/30 to-orange-500/20 text-amber-100 animate-pulse'}`}>
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-lg truncate">{monster.name}</div>
                          <div className="text-xs uppercase tracking-[0.35em] text-white/45">
                            {isCurrent ? 'Available now' : canReplay ? 'Replay available' : 'Locked'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {isDefeated && <Check className="w-5 h-5 text-emerald-300" />}
                        {isCurrent && <Play className="w-5 h-5 text-amber-300" />}
                        {isLocked && <Shield className="w-5 h-5 text-white/35" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {gameState === 'BATTLE' && runData && (
        <BattleScreen
          monster={activeMonster || runData.monsters[selectedMonsterIndex]}
          allMoves={runData.allMoves}
          heroStats={hero.stats}
          equippedMoveIds={hero.equippedMoves}
          onBackToMenu={saveProgressAndReturnToMenu}
          onVictory={handleVictory}
          onDefeat={handleDefeat}
        />
      )}

      {gameState === 'VICTORY' && runData && (
        <div className="relative z-10 w-full max-w-5xl rounded-[34px] p-6 md:p-10 border border-amber-300/20 bg-black/30 backdrop-blur-xl text-center space-y-6 animate-rise-in">
          <Trophy className="w-16 h-16 text-amber-300 mx-auto" />
          <div>
            <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Run complete</p>
            <h2 className="text-4xl md:text-6xl font-black italic">You cleared the gauntlet.</h2>
          </div>

          <div className="grid gap-3 md:grid-cols-3 text-left">
            <div className="rounded-3xl p-4 bg-white/5 border border-white/10">
              <div className="text-white/45 text-[11px] uppercase tracking-[0.35em] mb-1">Final level</div>
              <div className="font-black text-2xl">Lv. {hero.level}</div>
            </div>
            <div className="rounded-3xl p-4 bg-white/5 border border-white/10">
              <div className="text-white/45 text-[11px] uppercase tracking-[0.35em] mb-1">HP left</div>
              <div className="font-black text-2xl">{hero.stats.hp}</div>
            </div>
            <div className="rounded-3xl p-4 bg-white/5 border border-white/10">
              <div className="text-white/45 text-[11px] uppercase tracking-[0.35em] mb-1">Moves learned</div>
              <div className="font-black text-2xl">{hero.learnedMoves.length}</div>
            </div>
          </div>

          <button
            onClick={resetToMenu}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-white text-black font-black text-lg hover:bg-amber-300 transition-all"
          >
            <RotateCcw className="w-5 h-5" />
            Back to menu
          </button>
        </div>
      )}

      {showLoadout && runData && (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="w-full max-w-6xl rounded-[34px] p-5 md:p-8 border border-white/10 bg-neutral-950/95 shadow-[0_40px_120px_rgba(0,0,0,0.65)] animate-rise-in max-h-[90vh] overflow-auto">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.45em] text-white/45">Move management</p>
                <h2 className="text-3xl md:text-4xl font-black italic">Swap your loadout</h2>
                <p className="text-white/65 mt-2 max-w-2xl">Click a slot first, then click a learned move to equip it. Your current battle deck stays 4 moves wide.</p>
              </div>
              <button onClick={saveAndCloseLoadout} className="rounded-full p-3 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
              <section className="rounded-[28px] p-5 bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.45em] text-white/45">Equipped</div>
                    <div className="font-black text-xl">Active battle deck</div>
                  </div>
                  <Shield className="w-5 h-5 text-sky-300" />
                </div>

                <div className="space-y-3">
                  {hero.equippedMoves.map((moveId, index) => {
                    const move = runData.allMoves[moveId];
                    const isSelected = selectedLoadoutSlot === index;

                    return (
                      <button
                        key={`${moveId}-${index}`}
                        onClick={() => setSelectedLoadoutSlot(index)}
                        className={`w-full text-left rounded-3xl p-4 border transition-all ${isSelected ? 'bg-amber-300/10 border-amber-300/40' : 'bg-black/25 border-white/10 hover:border-white/25'}`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="text-[11px] uppercase tracking-[0.35em] text-white/45 mb-1">Slot {index + 1}</div>
                            <div className="font-black text-lg">{move?.name || moveId}</div>
                            <div className="text-sm text-white/65 mt-1">{move?.description || 'Empty slot'}</div>
                          </div>
                          <div className="w-11 h-11 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white/70 font-black">
                            {index + 1}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-[28px] p-5 bg-white/5 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.45em] text-white/45">Learned moves</div>
                    <div className="font-black text-xl">Available bench</div>
                  </div>
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {benchMoves.length > 0 ? benchMoves.map(move => (
                    <button
                      key={move.id}
                      onClick={() => equipMove(move.id)}
                      className="text-left rounded-3xl p-4 border border-white/10 bg-black/25 hover:border-amber-300/40 hover:-translate-y-0.5 transition-all"
                    >
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="font-black text-lg leading-tight">{move.name}</div>
                        <Plus className="w-5 h-5 text-amber-300" />
                      </div>
                      <div className="text-[11px] uppercase tracking-[0.35em] text-white/45 mb-2">{move.type} • {move.effect}</div>
                      <p className="text-sm text-white/65 leading-relaxed">{move.description}</p>
                    </button>
                  )) : (
                    <div className="rounded-3xl p-6 border border-dashed border-white/10 bg-black/20 text-white/65 text-sm leading-relaxed md:col-span-2 xl:col-span-3">
                      No extra moves learned yet. Win another fight to expand the deck.
                    </div>
                  )}
                </div>

                <div className="mt-5 rounded-3xl p-4 bg-black/25 border border-white/10 text-sm text-white/70">
                  Tip: if you do not pick a slot, the selected move replaces the first slot by default.
                </div>
              </section>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 pt-5 border-t border-white/10">
              <div className="text-sm text-white/60">
                Learned {hero.learnedMoves.length} moves and equipped {hero.equippedMoves.length}.
              </div>
              <button onClick={saveAndCloseLoadout} className="inline-flex items-center gap-2 rounded-full bg-white text-black font-black px-6 py-4 hover:bg-amber-300 transition-colors">
                <Check className="w-5 h-5" />
                Save and return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;