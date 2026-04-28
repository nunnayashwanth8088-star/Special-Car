import { useEffect, useRef, useState, useCallback } from 'react';
import { 
  CANVAS_HEIGHT, 
  CANVAS_WIDTH, 
  CAR_HEIGHT, 
  CAR_WIDTH, 
  LANE_COUNT, 
  LANE_WIDTH,
  INITIAL_SPEED,
  SPEED_INCREMENT,
  ENEMY_SPAWN_RATE,
  COLORS
} from '../constants';
import { GameState, Player, Enemy, Particle } from '../types';

export function useGameLoop(gameState: GameState, onGameOver: (score: number) => void) {
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  
  const playerRef = useRef<Player>({
    x: LANE_WIDTH * 1 + (LANE_WIDTH - CAR_WIDTH) / 2,
    y: CANVAS_HEIGHT - CAR_HEIGHT - 40,
    width: CAR_WIDTH,
    height: CAR_HEIGHT,
    speed: 0,
    lane: 1,
    targetX: LANE_WIDTH * 1 + (LANE_WIDTH - CAR_WIDTH) / 2
  });

  const enemiesRef = useRef<Enemy[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const frameCountRef = useRef(0);
  const requestRef = useRef<number>(null);

  const spawnEnemy = useCallback(() => {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const enemy: Enemy = {
      id: Date.now() + Math.random(),
      x: lane * LANE_WIDTH + (LANE_WIDTH - CAR_WIDTH) / 2,
      y: -CAR_HEIGHT,
      width: CAR_WIDTH,
      height: CAR_HEIGHT,
      speed: speed * (0.8 + Math.random() * 0.4),
      type: 'CAR',
      color: [COLORS.ENEMY_RED, COLORS.ENEMY_PURPLE, COLORS.ENEMY_YELLOW][Math.floor(Math.random() * 3)]
    };
    enemiesRef.current.push(enemy);
  }, [speed]);

  const update = useCallback(() => {
    if (gameState !== 'PLAYING') return;

    frameCountRef.current++;
    setSpeed(s => Math.min(s + SPEED_INCREMENT, 20));
    setScore(s => s + Math.floor(speed / 2));

    // Player smooth movement
    const p = playerRef.current;
    p.x += (p.targetX - p.x) * 0.2;

    // Spawn enemies
    if (frameCountRef.current % Math.max(10, Math.floor(ENEMY_SPAWN_RATE - speed * 2)) === 0) {
      spawnEnemy();
    }

    // Update enemies
    enemiesRef.current = enemiesRef.current.filter(e => {
      e.y += e.speed;

      // Collision detection
      if (
        p.x < e.x + e.width &&
        p.x + p.width > e.x &&
        p.y < e.y + e.height &&
        p.y + p.height > e.y
      ) {
        onGameOver(score);
        return false;
      }

      return e.y < CANVAS_HEIGHT + 100;
    });

    // Particles
    if (Math.random() > 0.5) {
      particlesRef.current.push({
        x: p.x + p.width / 2 + (Math.random() - 0.5) * 20,
        y: p.y + p.height,
        vx: (Math.random() - 0.5) * 2,
        vy: 2 + Math.random() * 2,
        life: 1,
        color: COLORS.PLAYER,
        size: 2 + Math.random() * 3
      });
    }

    particlesRef.current = particlesRef.current.filter(part => {
      part.x += part.vx;
      part.y += part.vy;
      part.life -= 0.02;
      return part.life > 0;
    });

  }, [gameState, speed, spawnEnemy, onGameOver, score]);

  const moveLeft = () => {
    playerRef.current.lane = Math.max(0, playerRef.current.lane - 1);
    playerRef.current.targetX = playerRef.current.lane * LANE_WIDTH + (LANE_WIDTH - CAR_WIDTH) / 2;
  };

  const moveRight = () => {
    playerRef.current.lane = Math.min(LANE_COUNT - 1, playerRef.current.lane + 1);
    playerRef.current.targetX = playerRef.current.lane * LANE_WIDTH + (LANE_WIDTH - CAR_WIDTH) / 2;
  };

  const reset = () => {
    setScore(0);
    setSpeed(INITIAL_SPEED);
    enemiesRef.current = [];
    particlesRef.current = [];
    frameCountRef.current = 0;
    playerRef.current.lane = 1;
    playerRef.current.targetX = LANE_WIDTH * 1 + (LANE_WIDTH - CAR_WIDTH) / 2;
    playerRef.current.x = playerRef.current.targetX;
  };

  return {
    player: playerRef.current,
    enemies: enemiesRef.current,
    particles: particlesRef.current,
    score,
    speed,
    update,
    moveLeft,
    moveRight,
    reset
  };
}
