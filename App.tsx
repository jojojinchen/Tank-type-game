
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, YearLevel, BrickData, LevelConfig, UpgradeOption } from './types';
import { generateGameContent } from './services/geminiService';
import Tank from './components/Tank';
import Brick from './components/Brick';
import Boss from './components/Boss';
import { Trophy, ChevronLeft, Zap, Heart, Rocket, Loader2, Target, Timer, ShieldAlert, Swords, HeartPulse, ShieldCheck, ZapIcon, Star, Lock, Play, Volume2, VolumeX } from 'lucide-react';

const TOTAL_LEVEL_BRICKS = 20;
const UPGRADE_TIME_LIMIT = 8;
const INITIAL_PLAYER_MAX_LIVES = 5;
const BOSS_ATTACK_INTERVAL = 6000; 
const DEATH_LINE_Y = 82; 

// Physics Constants
const TANK_ACCEL = 0.08;
const TANK_FRICTION = 0.92;
const TANK_MAX_SPEED = 1.5;

interface Bullet {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number; // 0 to 1
}

class GameAudioManager {
  private ctx: AudioContext | null = null;
  private currentTrack: 'playing' | 'boss' | null = null;
  private nodes: AudioNode[] = [];
  private isRunning = false;
  private sequencerInterval: any = null;
  public muted = false;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stop();
  }

  public stop() {
    this.isRunning = false;
    if (this.sequencerInterval) clearInterval(this.sequencerInterval);
    this.nodes.forEach(n => {
      try { (n as any).stop?.(); } catch(e) {}
      n.disconnect();
    });
    this.nodes = [];
    this.currentTrack = null;
  }

  public play(track: 'playing' | 'boss') {
    if (this.muted) return;
    if (this.currentTrack === track) return;
    this.init();
    this.stop();
    this.isRunning = true;
    this.currentTrack = track;

    if (track === 'playing') {
      this.startFCPlayingLoop();
    } else {
      this.startFCBossLoop();
    }
  }

  private playNote(freq: number, type: OscillatorType, volume: number, duration: number, decay: number = 0.9) {
    if (!this.ctx || !this.isRunning || freq <= 0) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    g.gain.setValueAtTime(volume, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration * decay);
    osc.connect(g).connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private startFCPlayingLoop() {
    if (!this.ctx) return;
    let step = 0;
    const bassProgression = [130.81, 130.81, 130.81, 130.81, 196.00, 196.00, 196.00, 196.00, 220.00, 220.00, 220.00, 220.00, 174.61, 174.61, 174.61, 174.61];
    const melodyProgression = [523.25, 0, 659.25, 783.99, 1046.50, 0, 783.99, 0, 392.00, 493.88, 587.33, 783.99, 0, 587.33, 0, 0, 440.00, 523.25, 659.25, 880.00, 0, 659.25, 0, 523.25, 349.23, 440.00, 523.25, 698.46, 783.99, 698.46, 523.25, 440.00];
    this.sequencerInterval = setInterval(() => {
      if (!this.ctx || !this.isRunning) return;
      const bassNote = bassProgression[Math.floor(step / 2) % bassProgression.length];
      this.playNote(bassNote, 'triangle', 0.05, 0.25);
      const melNote = melodyProgression[step % melodyProgression.length];
      if (melNote > 0) this.playNote(melNote, 'square', 0.02, 0.15);
      if (step % 4 === 0) this.playNote(step % 8 === 0 ? 60 : 120, 'sawtooth', 0.03, 0.05, 0.2); 
      step++;
    }, 125); 
  }

  private startFCBossLoop() {
    if (!this.ctx) return;
    let step = 0;
    const bassline = [82.41, 82.41, 87.31, 82.41, 77.78, 77.78, 82.41, 87.31]; 
    this.sequencerInterval = setInterval(() => {
      if (!this.ctx || !this.isRunning) return;
      this.playNote(bassline[step % bassline.length], 'sawtooth', 0.06, 0.18);
      if (step % 4 === 0) this.playNote(1174.66, 'square', 0.02, 0.1);
      step++;
    }, 180);
  }
}

const audioManager = new GameAudioManager();

const playSound = (type: 'shoot' | 'hit' | 'explosion' | 'upgrade' | 'bossHit' | 'victory' | 'failed' | 'warning') => {
  if (audioManager.muted) return;
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  switch (type) {
    case 'shoot':
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start(); osc.stop(ctx.currentTime + 0.1);
      break;
    case 'warning':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(440, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      osc.start(); osc.stop(ctx.currentTime + 0.2);
      break;
    case 'hit':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start(); osc.stop(ctx.currentTime + 0.2);
      break;
    case 'bossHit':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.start(); osc.stop(ctx.currentTime + 0.15);
      break;
    case 'explosion':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start(); osc.stop(ctx.currentTime + 0.5);
      break;
    case 'upgrade':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(); osc.stop(ctx.currentTime + 0.3);
      break;
    case 'victory':
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'sine'; o.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
        g.gain.setValueAtTime(0.1, ctx.currentTime + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.5);
        o.start(ctx.currentTime + i * 0.1); o.stop(ctx.currentTime + i * 0.1 + 0.5);
      });
      break;
    case 'failed':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 1);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
      osc.start(); osc.stop(ctx.currentTime + 1);
      break;
  }
};

const speakWord = (word: string) => {
  if (audioManager.muted) return;
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.rate = 1.0; utterance.pitch = 1.1;
  window.speechSynthesis.speak(utterance);
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [currentYear, setCurrentYear] = useState<YearLevel>(YearLevel.YEAR_1);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [userInput, setUserInput] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  
  const [wordList, setWordList] = useState<string[]>([]);
  const [bossPhrases, setBossPhrases] = useState<string[]>([]);
  const [currentBossPhraseIdx, setCurrentBossPhraseIdx] = useState(0);
  const [bricks, setBricks] = useState<BrickData[]>([]);
  const [bricksDestroyed, setBricksDestroyed] = useState(0);
  
  const [playerLives, setPlayerLives] = useState(INITIAL_PLAYER_MAX_LIVES);
  const [playerMaxLives, setPlayerMaxLives] = useState(INITIAL_PLAYER_MAX_LIVES);
  const [cannonUpgrade, setCannonUpgrade] = useState(0);
  const [healthUpgrade, setHealthUpgrade] = useState(0);
  
  // Physics State
  const [tankX, setTankX] = useState(50);
  const [tankVX, setTankVX] = useState(0);
  const keysPressed = useRef<Set<string>>(new Set());

  const [isFiring, setIsFiring] = useState(false);
  const [isTankHit, setIsTankHit] = useState(false);
  const [bullets, setBullets] = useState<Bullet[]>([]);
  const [bossHealth, setBossHealth] = useState(0);
  const [bossMaxHealth, setBossMaxHealth] = useState(0);
  const [isBossFiring, setIsBossFiring] = useState(false);
  const [attackTimer, setAttackTimer] = useState(0);
  const [bossAttackX, setBossAttackX] = useState<number | null>(null);

  const [upgradeOptions, setUpgradeOptions] = useState<UpgradeOption[]>([]);
  const [upgradeTimer, setUpgradeTimer] = useState(0);
  const [hasUpgradedThisLevel, setHasUpgradedThisLevel] = useState(false);

  const [unlockedLevels, setUnlockedLevels] = useState<{ [key: number]: number }>(() => {
    const saved = localStorage.getItem('tank_typer_unlocked');
    return saved ? JSON.parse(saved) : { 1: 1, 2: 1, 3: 1, 4: 1 };
  });

  const gameLoopRef = useRef<number>(null);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    if (gameState === GameState.PLAYING) audioManager.play('playing');
    else if (gameState === GameState.BOSS_FIGHT) audioManager.play('boss');
    else if (![GameState.LOADING, GameState.UPGRADE].includes(gameState)) audioManager.stop();
  }, [gameState]);

  const toggleMute = () => {
    audioManager.toggleMute();
    setIsMuted(audioManager.muted);
  };

  const selectYear = (year: YearLevel) => {
    setCurrentYear(year);
    setPlayerLives(INITIAL_PLAYER_MAX_LIVES);
    setPlayerMaxLives(INITIAL_PLAYER_MAX_LIVES);
    setCannonUpgrade(0);
    setHealthUpgrade(0);
    setTankX(50);
    setTankVX(0);
    setGameState(GameState.LEVEL_SELECT);
  };

  const startLevel = (level: number) => {
    if (level > (unlockedLevels[currentYear] || 1)) return;
    setCurrentLevel(level);
    initLevel(currentYear, level);
  };

  const initLevel = async (year: YearLevel, level: number) => {
    setGameState(GameState.LOADING); 
    setUserInput(''); 
    setBricksDestroyed(0);
    setHasUpgradedThisLevel(false);
    setAttackTimer(0);
    setBullets([]);
    setBossAttackX(null);
    
    try {
      const content = await generateGameContent(year, level);
      setWordList(content.words);
      setBossPhrases(content.bossPhrases);
      setCurrentBossPhraseIdx(0);
      
      const absoluteLevel = (year - 1) * 10 + level;
      const hp = absoluteLevel * 10;
      setBossHealth(hp);
      setBossMaxHealth(hp);
      
      const baseSpeed = 0.015 + (level * 0.003) + ((year - 1) * 0.01);
      const moveCount = year === YearLevel.YEAR_1 ? 1 : year === YearLevel.YEAR_2 ? 2 : year === YearLevel.YEAR_3 ? 4 : 6;
      const brickMaxHits = year >= YearLevel.YEAR_3 ? 3 : 2;

      const initialBricks: BrickData[] = content.words.slice(0, 6).map((word: string, i: number) => ({
        id: Math.random().toString(36).substr(2, 9),
        word,
        maxHits: brickMaxHits, 
        hitsRemaining: brickMaxHits,
        x: 15 + i * 14,
        y: i < moveCount ? -10 : (20 + (i % 3) * 15),
        speed: i < moveCount ? baseSpeed : 0,
      }));
      setBricks(initialBricks);

      setUpgradeOptions([
        { type: 'CANNON', word: content.cannonUpgrade, description: 'Double Fire Power' },
        { type: 'HEALTH', word: content.healthUpgrade, description: 'Heavy Armor Repair' }
      ]);

      setGameState(GameState.PLAYING);
    } catch (error) {
      console.error("Error starting level", error);
      setGameState(GameState.MENU);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current.add(e.key);
      if ([GameState.MENU, GameState.LOADING, GameState.LEVEL_SELECT].includes(gameState)) return;
      if (e.key === 'Backspace') { setUserInput(prev => prev.slice(0, -1)); return; }
      if (e.key === ' ') { e.preventDefault(); const nextInput = userInput + ' '; setUserInput(nextInput); checkTyping(nextInput); return; }
      if (e.key.length === 1) { 
        const nextInput = userInput + e.key; 
        setUserInput(nextInput); 
        checkTyping(nextInput); 
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.key);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [userInput, gameState, bricks, upgradeOptions, bossPhrases, currentBossPhraseIdx, cannonUpgrade, wordList, bricksDestroyed, playerLives, bossHealth, playerMaxLives, currentYear]);

  const triggerBullet = (targetX: number, targetY: number) => {
    const newBullet: Bullet = {
      id: Date.now() + Math.random(), 
      startX: tankX, startY: 90, targetX, targetY, progress: 0
    };
    setBullets(prev => [...prev, newBullet]);
  };

  const checkTyping = (input: string) => {
    const lowerInput = input.toLowerCase();

    if (lowerInput === "i am the boss") {
      speakWord("Cheat activated");
      setUserInput('');
      const currentBricksOnScreen = [...bricks];
      const countToDestroy = currentBricksOnScreen.length;
      currentBricksOnScreen.forEach((brick, i) => {
        setTimeout(() => {
          triggerBullet(brick.x, brick.y);
          playSound('shoot');
          setTimeout(() => playSound('explosion'), 150);
        }, i * 80);
      });
      setTimeout(() => {
        const newDestroyedCount = bricksDestroyed + countToDestroy;
        setBricksDestroyed(newDestroyedCount);
        if (newDestroyedCount >= TOTAL_LEVEL_BRICKS) {
          setBricks([]); setGameState(GameState.BOSS_FIGHT); setAttackTimer(0);
        } else {
          const moveCount = currentYear === YearLevel.YEAR_1 ? 1 : currentYear === YearLevel.YEAR_2 ? 2 : currentYear === YearLevel.YEAR_3 ? 4 : 6;
          const baseSpeed = 0.015 + (currentLevel * 0.003) + ((currentYear - 1) * 0.01);
          const freshBatch: BrickData[] = [];
          const numToSpawn = Math.min(6, TOTAL_LEVEL_BRICKS - newDestroyedCount);
          for (let i = 0; i < numToSpawn; i++) {
            freshBatch.push({
              id: Math.random().toString(36).substr(2, 9),
              word: wordList[(newDestroyedCount + i) % wordList.length] || "RELOAD",
              maxHits: currentYear >= YearLevel.YEAR_3 ? 3 : 2,
              hitsRemaining: currentYear >= YearLevel.YEAR_3 ? 3 : 2,
              x: 15 + i * 14, 
              y: i < moveCount ? -10 : (20 + (i % 3) * 15), 
              speed: i < moveCount ? baseSpeed : 0,
            });
          }
          setBricks(freshBatch);
          if (newDestroyedCount >= 10 && !hasUpgradedThisLevel) { setGameState(GameState.UPGRADE); setUpgradeTimer(UPGRADE_TIME_LIMIT); }
        }
      }, countToDestroy * 80 + 200);
      return;
    }

    if (gameState === GameState.UPGRADE) {
      const match = upgradeOptions.find(o => o.word.toLowerCase() === lowerInput);
      if (match) {
        speakWord(match.word); playSound('upgrade');
        if (match.type === 'CANNON') setCannonUpgrade(prev => prev + 1);
        if (match.type === 'HEALTH') {
            setHealthUpgrade(prev => prev + 1);
            const newMax = playerMaxLives + 2; setPlayerMaxLives(newMax); setPlayerLives(newMax);
        }
        setHasUpgradedThisLevel(true); setUserInput(''); setGameState(GameState.PLAYING);
      }
      return;
    }

    if (gameState === GameState.BOSS_FIGHT) {
      const targetPhrase = bossPhrases[currentBossPhraseIdx % bossPhrases.length];
      if (lowerInput === targetPhrase.toLowerCase()) {
        speakWord(targetPhrase); playSound('bossHit');
        triggerBullet(50, 20); 
        
        setAttackTimer(prev => Math.max(0, prev - 3500));
        
        // UPGRADE IMPACT: Boss damage scales with cannon level
        const damage = 1 + cannonUpgrade;
        const newHealth = Math.max(0, bossHealth - damage);
        setBossHealth(newHealth);
        setCurrentBossPhraseIdx(prev => prev + 1);
        setUserInput('');
        setIsFiring(true);
        setTimeout(() => setIsFiring(false), 200);
        
        if (newHealth <= 0) {
          playSound('victory'); setGameState(GameState.VICTORY);
          const nextL = currentLevel + 1;
          if (nextL <= 11 && nextL > (unlockedLevels[currentYear] || 1)) {
            const updated = { ...unlockedLevels, [currentYear]: nextL };
            setUnlockedLevels(updated);
            localStorage.setItem('tank_typer_unlocked', JSON.stringify(updated));
          }
        }
        return;
      }
    }

    if (gameState === GameState.PLAYING) {
      const targetIdx = bricks.findIndex(b => b.word.toLowerCase() === lowerInput);
      if (targetIdx !== -1) {
        const target = bricks[targetIdx];
        speakWord(target.word); playSound('shoot');
        triggerBullet(target.x, target.y);
        setIsFiring(true); setTimeout(() => setIsFiring(false), 150);
        
        // UPGRADE EXCEPTION: Bricks always take 1 damage per hit regardless of power level
        const damage = 1; 
        const newHits = target.hitsRemaining - damage;
        
        if (newHits <= 0) {
          playSound('explosion');
          const newDestroyed = bricksDestroyed + 1; 
          setBricksDestroyed(newDestroyed);
          
          const remainingBricks = bricks.filter((_, i) => i !== targetIdx);
          const totalSpawnedSoFar = newDestroyed + remainingBricks.length;
          
          if (totalSpawnedSoFar < TOTAL_LEVEL_BRICKS) {
              const moveCount = currentYear === YearLevel.YEAR_1 ? 1 : currentYear === YearLevel.YEAR_2 ? 2 : currentYear === YearLevel.YEAR_3 ? 4 : 6;
              const baseSpeed = 0.015 + (currentLevel * 0.003) + ((currentYear - 1) * 0.01);
              const currentMoving = remainingBricks.filter(b => b.speed > 0).length;
              const shouldMove = currentMoving < moveCount;
              
              const nextBrickMaxHits = currentYear >= YearLevel.YEAR_3 ? 3 : 2;
              const nextBrick: BrickData = {
                  id: Math.random().toString(36).substr(2, 9),
                  word: wordList[totalSpawnedSoFar] || "BOOM",
                  maxHits: nextBrickMaxHits, hitsRemaining: nextBrickMaxHits,
                  x: shouldMove ? (10 + Math.random() * 80) : target.x, 
                  y: shouldMove ? -10 : target.y, 
                  speed: shouldMove ? baseSpeed : 0,
              };
              setBricks([...remainingBricks, nextBrick]);
          } else { setBricks(remainingBricks); }
          
          if (newDestroyed >= TOTAL_LEVEL_BRICKS) { setGameState(GameState.BOSS_FIGHT); setAttackTimer(0); }
          if (newDestroyed === 10 && !hasUpgradedThisLevel) {
            setGameState(GameState.UPGRADE); setUpgradeTimer(UPGRADE_TIME_LIMIT); setUserInput('');
          }
        } else {
          const randomOffset = Math.floor(Math.random() * 5);
          const nextWordIdx = (bricksDestroyed + bricks.length + randomOffset) % (wordList.length || 1);
          setBricks(prev => prev.map((b, i) => i === targetIdx ? { ...b, word: wordList[nextWordIdx] || b.word, hitsRemaining: newHits } : b));
        }
        setUserInput('');
      }
    }
  };

  useEffect(() => {
    const loop = (time: number) => {
      const dt = lastTimeRef.current ? time - lastTimeRef.current : 0;
      lastTimeRef.current = time;

      if (gameState === GameState.PLAYING || gameState === GameState.BOSS_FIGHT || gameState === GameState.UPGRADE) {
        let ax = 0;
        if (keysPressed.current.has('ArrowLeft') || keysPressed.current.has('a')) ax -= TANK_ACCEL;
        if (keysPressed.current.has('ArrowRight') || keysPressed.current.has('d')) ax += TANK_ACCEL;

        setTankVX(v => {
          let nextV = (v + ax) * TANK_FRICTION;
          if (Math.abs(nextV) > TANK_MAX_SPEED) nextV = Math.sign(nextV) * TANK_MAX_SPEED;
          return nextV;
        });

        setTankX(x => {
          let nextX = x + tankVX;
          if (nextX < 10) { nextX = 10; setTankVX(0); }
          if (nextX > 90) { nextX = 90; setTankVX(0); }
          return nextX;
        });

        setBullets(prev => prev.map(b => ({ ...b, progress: Math.min(1, b.progress + 0.1) })).filter(b => b.progress < 1));
      }

      if (gameState === GameState.PLAYING) {
        setBricks(prevBricks => {
          const bricksHittingWall = prevBricks.filter(b => b.speed > 0 && b.y > DEATH_LINE_Y);
          if (bricksHittingWall.length > 0) {
            playSound('hit'); setIsTankHit(true); setTimeout(() => setIsTankHit(false), 500);
            const newLives = Math.max(0, playerLives - bricksHittingWall.length);
            setPlayerLives(newLives);
            if (newLives <= 0) { playSound('failed'); setGameState(GameState.GAME_OVER); }
            const remainingPool = prevBricks.filter(b => b.y <= DEATH_LINE_Y);
            const newBricks = [...remainingPool];
            bricksHittingWall.forEach(() => {
              const currentOnScreen = newBricks.length;
              const totalPoolIdx = bricksDestroyed + currentOnScreen;
              if (totalPoolIdx < TOTAL_LEVEL_BRICKS) {
                const baseSpeed = 0.015 + (currentLevel * 0.003) + ((currentYear - 1) * 0.01);
                const nextBrickMaxHits = currentYear >= YearLevel.YEAR_3 ? 3 : 2;
                newBricks.push({
                  id: Math.random().toString(36).substr(2, 9),
                  word: wordList[totalPoolIdx] || "RELOAD",
                  maxHits: nextBrickMaxHits, hitsRemaining: nextBrickMaxHits,
                  x: 10 + Math.random() * 80, y: -10, speed: baseSpeed,
                });
              }
            });
            return newBricks;
          }
          return prevBricks.map(b => b.speed === 0 ? b : { ...b, y: b.y + b.speed });
        });
      }

      if (gameState === GameState.BOSS_FIGHT) {
        setAttackTimer(prev => {
          const next = prev + dt;
          if (next > BOSS_ATTACK_INTERVAL * 0.7 && bossAttackX === null) {
            setBossAttackX(tankX);
            playSound('warning');
          }

          if (next >= BOSS_ATTACK_INTERVAL) {
            setIsBossFiring(true);
            if (bossAttackX !== null && Math.abs(tankX - bossAttackX) < 12) {
              playSound('hit'); setIsTankHit(true);
              setTimeout(() => setIsTankHit(false), 500);
              setPlayerLives(lives => {
                const nextL = lives - 1;
                if (nextL <= 0) { playSound('failed'); setGameState(GameState.GAME_OVER); }
                return nextL;
              });
            } else {
              playSound('shoot'); 
            }
            setTimeout(() => {
              setIsBossFiring(false);
              setBossAttackX(null);
            }, 800);
            return 0;
          }
          return next;
        });
      }
      gameLoopRef.current = requestAnimationFrame(loop);
    };
    gameLoopRef.current = requestAnimationFrame(loop);
    return () => { if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current); };
  }, [gameState, tankVX, tankX, playerLives, bricksDestroyed, wordList, currentLevel, bossAttackX]);

  const handleRetry = () => {
    setPlayerLives(playerMaxLives);
    setTankX(50);
    setTankVX(0);
    startLevel(currentLevel);
  };

  return (
    <div className="min-h-screen bg-slate-900 font-sans select-none overflow-hidden relative text-white">
      {gameState === GameState.BOSS_FIGHT && bossAttackX !== null && (
        <div 
          className="absolute bottom-0 w-32 h-full pointer-events-none z-10 overflow-hidden"
          style={{ left: `${bossAttackX}%`, transform: 'translateX(-50%)' }}
        >
          <div className="absolute inset-0 bg-red-600/10 animate-pulse border-x-2 border-red-500/30"></div>
          <div className="absolute bottom-0 w-full h-24 bg-gradient-to-t from-red-600/40 to-transparent"></div>
        </div>
      )}

      {bullets.map(b => (
        <div key={b.id} className="absolute w-5 h-5 bg-yellow-400 rounded-full shadow-[0_0_20px_#facc15] z-40 transition-none"
          style={{ left: `${b.startX + (b.targetX - b.startX) * b.progress}%`, top: `${b.startY + (b.targetY - b.startY) * b.progress}%`, transform: 'translate(-50%, -50%)' }}
        />
      ))}

      {![GameState.MENU, GameState.LOADING, GameState.LEVEL_SELECT].includes(gameState) && (
        <div className="fixed top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-slate-900/50 backdrop-blur-md border-b border-slate-700 px-8">
          <div className="flex items-center gap-6">
            <button onClick={() => { setUserInput(''); setGameState(GameState.MENU); }} className="p-2 hover:bg-slate-700 rounded-full transition-colors">
              <ChevronLeft size={28} />
            </button>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-slate-400">Year {currentYear} • Level {currentLevel}</span>
              <span className="text-lg font-black text-purple-400 uppercase leading-none italic tracking-tighter">Tank Typer</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button onClick={toggleMute} className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors">
              {isMuted ? <VolumeX size={20} className="text-red-400" /> : <Volume2 size={20} className="text-emerald-400" />}
            </button>
            <div className="flex items-center gap-2 bg-emerald-600/10 px-3 py-1 rounded-lg border border-emerald-500/20">
              <Target size={18} className="text-emerald-400" />
              <span className="font-black text-lg tabular-nums">{Math.max(0, TOTAL_LEVEL_BRICKS - bricksDestroyed)}</span>
            </div>
          </div>
        </div>
      )}

      <main className="h-screen w-full flex flex-col items-center justify-center pt-20 pb-12 px-8">
        {gameState === GameState.LOADING && (
          <div className="text-center">
            <Loader2 size={80} className="mx-auto text-purple-500 animate-spin mb-6" />
            <h2 className="text-4xl font-black text-white italic tracking-widest uppercase">Targeting...</h2>
          </div>
        )}

        {gameState === GameState.MENU && (
          <div className="text-center animate-in fade-in zoom-in duration-500">
            <Rocket size={100} className="mx-auto text-purple-400 mb-6 animate-bounce" />
            <h1 className="text-7xl font-black text-white mb-4 tracking-tighter italic uppercase">TANK <span className="text-purple-500">TYPER</span></h1>
            <p className="text-xl text-slate-400 mb-10 max-w-lg mx-auto font-medium italic font-mono">Educational Combat Simulator</p>
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
              {[1, 2, 3, 4].map((year) => (
                <button key={year} onClick={() => selectYear(year as YearLevel)} className="p-6 bg-slate-800 hover:bg-purple-600 border-2 border-slate-700 rounded-3xl transition-all group active:scale-95 shadow-xl">
                  <span className="block text-4xl font-black text-white italic">YEAR {year}</span>
                </button>
              ))}
            </div>
            <button onClick={() => audioManager.play('playing')} className="mt-8 flex items-center gap-2 mx-auto bg-slate-800 px-6 py-3 rounded-full border border-slate-700 hover:bg-slate-700 transition-colors">
              <Play size={20} /> <span className="font-bold uppercase tracking-widest">Enable Sound</span>
            </button>
          </div>
        )}

        {gameState === GameState.LEVEL_SELECT && (
          <div className="w-full max-w-4xl animate-in slide-in-from-bottom-8">
            <h2 className="text-4xl font-black text-white mb-10 text-center italic uppercase">Year {currentYear}: Mission Select</h2>
            <div className="grid grid-cols-5 gap-6">
              {Array.from({ length: 10 }).map((_, i) => {
                const isLocked = (i + 1) > (unlockedLevels[currentYear] || 1);
                const isFinished = (i + 1) < (unlockedLevels[currentYear] || 1);
                
                return (
                  <button key={i} onClick={() => startLevel(i + 1)} disabled={isLocked}
                    className={`aspect-square flex flex-col items-center justify-center border-4 rounded-[2rem] transition-all active:scale-90 relative ${isLocked ? 'bg-slate-900 border-slate-800 opacity-40 cursor-not-allowed' : 'bg-slate-800 border-slate-700 hover:border-purple-500 hover:bg-slate-700 shadow-xl'}`}>
                    {isLocked ? (
                      <Lock size={32} className="text-slate-600" />
                    ) : (
                      <>
                        <span className="text-4xl font-black text-white">{i + 1}</span>
                        {isFinished && (
                          <div className="absolute top-3 right-3 animate-in zoom-in duration-300">
                             <Star size={24} className="text-yellow-400 fill-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]" />
                          </div>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
            <button onClick={() => setGameState(GameState.MENU)} className="mt-12 block mx-auto text-slate-500 hover:text-white font-black uppercase tracking-widest">Back</button>
          </div>
        )}

        {gameState === GameState.UPGRADE && (
          <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-2xl flex items-center justify-center p-8">
            <div className="bg-slate-800 border-4 border-amber-500 rounded-[3rem] p-10 max-w-3xl w-full text-center shadow-2xl relative animate-in zoom-in duration-300">
              <div className="absolute top-8 right-8 flex items-center gap-2 bg-slate-900 px-6 py-3 rounded-2xl border-2 border-red-500/30">
                 <Timer className="text-red-500 w-6 h-6" /> <span className="text-3xl font-black tabular-nums">{upgradeTimer}s</span>
              </div>
              <h2 className="text-5xl font-black text-white mb-10 italic uppercase tracking-tighter">BATTLE UPGRADE!</h2>
              <div className="grid grid-cols-2 gap-6">
                {upgradeOptions.map(opt => (
                  <div key={opt.type} className={`bg-slate-900 p-8 rounded-[2rem] border-4 ${opt.type === 'CANNON' ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 'border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.2)]'} flex flex-col items-center gap-4 transition-transform hover:scale-105`}>
                    <div className={`w-20 h-20 ${opt.type === 'CANNON' ? 'bg-amber-500' : 'bg-cyan-500'} rounded-full flex items-center justify-center text-slate-900`}>
                      {opt.type === 'CANNON' ? <Swords size={40} /> : <HeartPulse size={40} />}
                    </div>
                    <p className="text-2xl font-black text-white uppercase tracking-tight leading-none">{opt.description}</p>
                    <div className="bg-slate-800 w-full py-5 rounded-2xl border border-white/10 shadow-inner mt-2">
                      <p className="text-2xl font-black text-white tracking-[0.2em] uppercase">{opt.word}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-8 flex gap-3 justify-center min-h-[64px]">
                {userInput.split('').map((char, i) => (
                  <div key={i} className="w-12 h-16 bg-amber-500 text-slate-900 text-3xl font-black flex items-center justify-center rounded-xl shadow-lg animate-in slide-in-from-bottom-2 uppercase">{char}</div>
                ))}
              </div>
            </div>
          </div>
        )}

        {gameState === GameState.PLAYING && (
          <div className="relative w-full h-full max-w-6xl mx-auto">
            <div className="absolute left-0 right-0 h-16 z-10 flex flex-col" style={{ top: `${DEATH_LINE_Y}%` }}>
                <div className="w-full h-4 flex justify-between px-2">
                   {Array.from({length: 20}).map((_, i) => (
                     <div key={i} className="w-6 h-full bg-slate-800 border-x border-t border-slate-600 rounded-t-sm shadow-inner"></div>
                   ))}
                </div>
                <div className="w-full h-full bg-slate-700 relative overflow-hidden flex flex-col items-center justify-center border-y-2 border-slate-900">
                    <div className="relative z-10 bg-slate-900/70 px-6 py-1 rounded-full text-[10px] font-black tracking-[0.4em] uppercase text-slate-400 border border-slate-600 shadow-xl flex items-center gap-2">
                        <ShieldCheck size={14} className="text-cyan-400" /> Command Perimeter A-01
                    </div>
                </div>
            </div>
            {bricks.map(brick => ( brick && <Brick key={brick.id} brick={brick} isTargeted={userInput.length > 0 && brick.word.toLowerCase().startsWith(userInput.toLowerCase())} /> ))}
          </div>
        )}

        {gameState === GameState.BOSS_FIGHT && (
          <div className="w-full max-w-4xl flex flex-col items-center animate-in fade-in zoom-in duration-500">
            <Boss 
              health={bossHealth} 
              maxHealth={bossMaxHealth} 
              currentPhrase={bossPhrases[currentBossPhraseIdx % bossPhrases.length] || "TARGETING"} 
              isFiring={isBossFiring} 
              repeatLeft={Math.ceil(bossHealth / (1 + cannonUpgrade))} 
              attackTimerPercent={(attackTimer / BOSS_ATTACK_INTERVAL) * 100} 
              targetX={bossAttackX}
            />
          </div>
        )}

        {gameState === GameState.GAME_OVER && (
          <div className="text-center bg-slate-800 p-16 rounded-[4rem] border-4 border-red-600 shadow-2xl animate-in zoom-in">
            <ShieldAlert size={80} className="mx-auto text-red-600 mb-6 animate-pulse" />
            <h2 className="text-7xl font-black text-white mb-10 uppercase italic tracking-tighter">Mission Failed</h2>
            <button onClick={handleRetry} className="px-16 py-8 bg-red-600 rounded-[2rem] font-black text-3xl uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl">Regroup & Retry</button>
          </div>
        )}

        {gameState === GameState.VICTORY && (
          <div className="text-center bg-slate-800 p-20 rounded-[5rem] border-8 border-emerald-500 shadow-2xl relative overflow-hidden group">
            <Trophy size={120} className="mx-auto text-amber-400 mb-8 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]" />
            <h2 className="text-9xl font-black text-white mb-4 uppercase italic tracking-tighter">VICTORY!</h2>
            <p className="text-emerald-400 font-bold text-2xl mb-10 uppercase tracking-widest">Base is Secure • Level Accomplished</p>
            <div className="flex gap-8 justify-center mt-10 relative z-10">
              <button onClick={() => setGameState(GameState.MENU)} className="px-12 py-6 bg-slate-700 hover:bg-slate-600 rounded-3xl font-black text-2xl uppercase">Back to Base</button>
              <button onClick={() => startLevel(currentLevel + 1)} className="px-24 py-6 bg-emerald-600 hover:bg-emerald-500 rounded-[3rem] font-black text-4xl uppercase tracking-widest shadow-xl animate-pulse">NEXT LEVEL</button>
            </div>
          </div>
        )}

        {(gameState === GameState.PLAYING || gameState === GameState.BOSS_FIGHT || gameState === GameState.UPGRADE) && (
          <div className="fixed bottom-6 w-full flex flex-col items-center gap-2 z-50 pointer-events-none">
            <div 
              className="relative transition-transform duration-75 ease-out"
              style={{ 
                left: `${tankX - 50}%`, 
                transform: `rotate(${tankVX * 10}deg)` 
              }}
            >
               <div className="flex items-center gap-6 pointer-events-auto">
                 <Tank isFiring={isFiring} isHit={isTankHit} cannonLevel={cannonUpgrade} healthLevel={healthUpgrade} velocity={tankVX} />
                 {userInput && (
                    <div className="bg-purple-600 px-6 py-3 rounded-[1.5rem] font-mono text-3xl font-black text-white shadow-2xl border-4 border-purple-300 animate-in slide-in-from-left-4 uppercase tracking-widest italic whitespace-nowrap">
                       {userInput}<span className="animate-pulse">_</span>
                    </div>
                 )}
               </div>
            </div>
            
            <div className="flex flex-col items-center gap-2 pointer-events-auto">
              <div className="flex gap-1 bg-black/40 px-4 py-2 rounded-2xl border border-white/5 backdrop-blur-sm shadow-xl transition-all duration-500">
                {Array.from({ length: playerMaxLives }).map((_, i) => (
                  <div key={i} className={`transition-all duration-300 ${i < playerLives ? 'text-red-500 scale-110' : 'text-slate-800 opacity-20 scale-90'}`}>
                    <Heart size={26} fill={i < playerLives ? "currentColor" : "none"} />
                  </div>
                ))}
              </div>
              
              {/* UPGRADE DISPLAY AREA - BELOW HEALTH */}
              <div className="flex gap-3 min-h-[30px]">
                {cannonUpgrade > 0 && (
                  <div className="flex items-center gap-1.5 bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/30 text-amber-400 text-[10px] font-black uppercase tracking-widest animate-in slide-in-from-bottom-2 shadow-lg backdrop-blur-sm">
                    <Swords size={12} /> BOSS POWER LVL {cannonUpgrade}
                  </div>
                )}
                {healthUpgrade > 0 && (
                  <div className="flex items-center gap-1.5 bg-cyan-500/20 px-3 py-1 rounded-full border border-cyan-500/30 text-cyan-400 text-[10px] font-black uppercase tracking-widest animate-in slide-in-from-bottom-2 shadow-lg backdrop-blur-sm">
                    <ShieldCheck size={12} /> ARMOR LVL {healthUpgrade}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      {(isFiring || isBossFiring) && <div className={`fixed inset-0 pointer-events-none z-[60] transition-opacity duration-300 ${isBossFiring ? 'bg-red-600/15' : 'bg-white/5'}`}></div>}
    </div>
  );
};

export default App;
