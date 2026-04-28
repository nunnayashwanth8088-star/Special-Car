export type GameState = 'START' | 'PLAYING' | 'GAMEOVER' | 'PAUSED';

export interface GameObject {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

export interface Player extends GameObject {
  lane: number;
  targetX: number;
}

export interface Enemy extends GameObject {
  id: number;
  type: 'CAR' | 'TRUCK' | 'FAST';
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}
