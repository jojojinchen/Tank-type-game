
export enum GameState {
  MENU = 'MENU',
  LOADING = 'LOADING',
  LEVEL_SELECT = 'LEVEL_SELECT',
  PLAYING = 'PLAYING',
  BOSS_FIGHT = 'BOSS_FIGHT',
  UPGRADE = 'UPGRADE',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum YearLevel {
  YEAR_1 = 1,
  YEAR_2 = 2,
  YEAR_3 = 3,
  YEAR_4 = 4
}

export interface BrickData {
  id: string;
  word: string;
  maxHits: number;
  hitsRemaining: number;
  x: number;
  y: number;
  speed: number;
}

export interface UpgradeOption {
  word: string;
  type: 'CANNON' | 'HEALTH';
  description: string;
}

export interface LevelConfig {
  year: YearLevel;
  level: number;
  targetBricks: number;
  bossHealth: number;
  bossSentence: string;
  bossSentenceRepeat: number;
}
