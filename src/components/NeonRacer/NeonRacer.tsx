import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { 
  CANVAS_HEIGHT, 
  CANVAS_WIDTH, 
  COLORS, 
  LANE_COUNT, 
  LANE_WIDTH 
} from './constants';
import { useGameLoop } from './hooks/useGameLoop';
import { GameState } from './types';

export default function NeonRacer() {
  const [gameState, setGameState] = useState<GameState>('START');
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('neon_racer_highscore') || '0');
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const handleGameOver = useCallback((score: number) => {
    setGameState('GAMEOVER');
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('neon_racer_highscore', score.toString());
    }
  }, [highScore]);

  const {
    player,
    enemies,
    particles,
    score,
    speed,
    update,
    moveLeft,
    moveRight,
    reset
  } = useGameLoop(gameState, handleGameOver);

  const requestRef = useRef<number>(null);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    // Background
    ctx.fillStyle = COLORS.ROAD;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Grid lines (moving)
    ctx.strokeStyle = COLORS.GRID;
    ctx.lineWidth = 2;
    const scrollOffset = (Date.now() / 20 * speed) % 100;
    
    // Vertical lines
    for (let i = 0; i <= LANE_COUNT; i++) {
      ctx.beginPath();
      ctx.moveTo(i * LANE_WIDTH, 0);
      ctx.lineTo(i * LANE_WIDTH, CANVAS_HEIGHT);
      ctx.stroke();
    }

    // Horizontal lines
    for (let i = -1; i < CANVAS_HEIGHT / 50 + 1; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 50 + scrollOffset);
      ctx.lineTo(CANVAS_WIDTH, i * 50 + scrollOffset);
      ctx.stroke();
    }

    // Particles
    particles.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Drawing Car Helper
    const drawCar = (x: number, y: number, w: number, h: number, color: string, isPlayer = false) => {
      ctx.save();
      ctx.shadowBlur = 15;
      ctx.shadowColor = color;
      
      // Body
      ctx.fillStyle = '#000';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      
      const r = 8;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.stroke();
      ctx.fill();

      // Windshield
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(x + 5, y + 15, w - 10, h / 4);

      // Headlights/Taillights
      if (isPlayer) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 5, y, 10, 5);
        ctx.fillRect(x + w - 15, y, 10, 5);
      } else {
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(x + 5, y + h - 5, 10, 5);
        ctx.fillRect(x + w - 15, y + h - 5, 10, 5);
      }

      ctx.restore();
    };

    // Enemies
    enemies.forEach(e => drawCar(e.x, e.y, e.width, e.height, e.color));

    // Player
    drawCar(player.x, player.y, player.width, player.height, COLORS.PLAYER, true);

  }, [enemies, player, speed, particles]);

  const loop = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        update();
        draw(ctx);
      }
    }
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loop]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a') moveLeft();
      if (e.key === 'ArrowRight' || e.key === 'd') moveRight();
      if (e.key === 'Escape') setGameState('PAUSED');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, moveLeft, moveRight]);

  const startGame = () => {
    reset();
    setGameState('PLAYING');
  };

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-[#050505] font-sans selection:bg-cyan-500/30 overflow-hidden">
      {/* Game Header */}
      <div className="absolute top-8 left-0 right-0 z-20 flex justify-between px-8 max-w-md mx-auto w-full pointer-events-none">
        <div className="flex flex-col">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400 opacity-70">Current Score</span>
          <span className="text-3xl font-bold text-white tabular-nums">{score}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-500 opacity-70">Velocity</span>
          <span className="text-xl font-bold text-white tabular-nums">{(speed * 10).toFixed(0)} KM/H</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-pink-400 opacity-70">High Score</span>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-pink-400" />
            <span className="text-2xl font-bold text-white tabular-nums">{highScore}</span>
          </div>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative shadow-[0_0_50px_rgba(0,204,255,0.1)] rounded-xl overflow-hidden border border-white/5">
        <canvas 
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="bg-black block"
        />

        {/* UI Overlays */}
        <AnimatePresence mode="wait">
          {gameState === 'START' && (
            <motion.div 
              key="start"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center"
            >
              <motion.h1 
                initial={{ y: -20 }}
                animate={{ y: 0 }}
                className="text-6xl font-black text-white italic uppercase tracking-tighter mb-4"
              >
                Neon<br/><span className="text-cyan-400">Racer</span>
              </motion.h1>
              <p className="text-white/50 mb-12 max-w-[250px] leading-relaxed">
                Use <b>Arrow Keys</b> or <b>A/D</b> to dodge traffic and survive the digital highway.
              </p>
              <button 
                onClick={startGame}
                id="btn-start"
                className="group relative px-8 py-4 bg-cyan-500 text-black font-bold uppercase tracking-widest rounded-full hover:bg-white transition-all duration-300 hover:scale-105"
              >
                <div className="absolute inset-0 bg-cyan-400 blur-xl opacity-50 group-hover:opacity-100 transition-opacity" />
                <span className="relative flex items-center gap-2">
                  <Play className="w-5 h-5 fill-current" />
                  Start Engine
                </span>
              </button>
            </motion.div>
          )}

          {gameState === 'GAMEOVER' && (
            <motion.div 
              key="gameover"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-lg flex flex-col items-center justify-center p-8 text-center"
            >
              <h2 className="text-5xl font-black text-pink-500 uppercase italic mb-2 tracking-tighter">System Crash</h2>
              <p className="text-white/40 mb-8 uppercase tracking-[0.2em] font-mono text-xs">Mission Terminated</p>
              
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 w-full mb-12">
                <div className="text-sm text-white/40 uppercase tracking-widest mb-1">Final Score</div>
                <div className="text-4xl font-bold text-white mb-4">{score}</div>
                {score >= highScore && score > 0 && (
                  <div className="text-cyan-400 text-xs font-mono animate-pulse">NEW PERSONAL RECORD DETECTED</div>
                )}
              </div>

              <button 
                onClick={startGame}
                id="btn-retry"
                className="group w-full py-4 bg-white text-black font-bold uppercase tracking-widest rounded-xl hover:bg-cyan-400 transition-all duration-300"
              >
                <span className="flex items-center justify-center gap-2">
                  <RotateCcw className="w-5 h-5" />
                  Attempt Respawn
                </span>
              </button>
            </motion.div>
          )}

          {gameState === 'PAUSED' && (
            <motion.div 
              key="paused"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center"
            >
              <h2 className="text-4xl font-bold text-white uppercase italic mb-8">Paused</h2>
              <button 
                onClick={() => setGameState('PLAYING')}
                id="btn-resume"
                className="w-48 py-4 bg-white text-black font-bold uppercase tracking-widest rounded-full hover:bg-cyan-400 transition-all"
              >
                Resume
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Controls */}
        <div className="absolute bottom-8 left-8 right-8 z-20 flex justify-between gap-4 md:hidden">
          <button 
            onTouchStart={moveLeft}
            id="btn-left"
            className="w-16 h-16 bg-white/10 backdrop-blur-lg border border-white/20 rounded-full flex items-center justify-center active:bg-cyan-400 active:text-black transition-colors"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button 
            onTouchStart={moveRight}
            id="btn-right"
            className="w-16 h-16 bg-white/10 backdrop-blur-lg border border-white/20 rounded-full flex items-center justify-center active:bg-cyan-400 active:text-black transition-colors"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>
      </div>

      {/* Footer Info */}
      <div className="mt-12 flex flex-col items-center gap-4 opacity-30 group hover:opacity-100 transition-opacity duration-700">
        <div className="flex gap-4">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.3em] text-white">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            System Online
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.3em] text-white">
            <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
            Protocol 01
          </div>
        </div>
      </div>
    </div>
  );
}
