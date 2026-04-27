/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Trophy, RefreshCw, Play, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Constants
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2;
const MIN_SPEED = 60;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('UP');
  const [nextDirection, setNextDirection] = useState<Direction>('UP');
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [speed, setSpeed] = useState(INITIAL_SPEED);

  // Audio Context for sound effects
  const playEatSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      oscillator.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.1);

      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
      console.error('Audio error:', e);
    }
  }, [soundEnabled]);

  const getRandomPoint = useCallback((): Point => {
    return {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  }, []);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
    setFood(getRandomPoint());
    setDirection('UP');
    setNextDirection('UP');
    setGameOver(false);
    setScore(0);
    setIsPaused(false);
    setSpeed(INITIAL_SPEED);
  };

  const moveSnake = useCallback(() => {
    if (gameOver || isPaused) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = { ...head };
      const currentDir = nextDirection;
      setDirection(currentDir);

      switch (currentDir) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check collision with walls
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE
      ) {
        setGameOver(true);
        return prevSnake;
      }

      // Check collision with self
      if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check if food eaten
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => {
          const newScore = s + 10;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(getRandomPoint());
        setSpeed((prev) => Math.max(MIN_SPEED, prev - SPEED_INCREMENT));
        playEatSound();
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, gameOver, isPaused, nextDirection, getRandomPoint, highScore, playEatSound]);

  // Game Loop
  useEffect(() => {
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [moveSnake, speed]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction !== 'DOWN') setNextDirection('UP');
          break;
        case 'ArrowDown':
          if (direction !== 'UP') setNextDirection('DOWN');
          break;
        case 'ArrowLeft':
          if (direction !== 'RIGHT') setNextDirection('LEFT');
          break;
        case 'ArrowRight':
          if (direction !== 'LEFT') setNextDirection('RIGHT');
          break;
        case ' ': // Space to pause/resume
          if (!gameOver) setIsPaused((p) => !p);
          else resetGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameOver]);

  // Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = canvas.width / GRID_SIZE;

    // Clear canvas
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (optional for visual aid)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * scale, 0);
      ctx.lineTo(i * scale, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * scale);
      ctx.lineTo(canvas.width, i * scale);
      ctx.stroke();
    }

    // Draw Food
    ctx.fillStyle = '#ef4444';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ef4444';
    ctx.beginPath();
    ctx.arc(
      food.x * scale + scale / 2,
      food.y * scale + scale / 2,
      scale / 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Snake
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      ctx.fillStyle = isHead ? '#22c55e' : '#4ade80';
      ctx.shadowBlur = isHead ? 10 : 0;
      ctx.shadowColor = '#22c55e';
      
      const padding = 1;
      ctx.fillRect(
        segment.x * scale + padding,
        segment.y * scale + padding,
        scale - padding * 2,
        scale - padding * 2
      );
      
      if (isHead) {
        // Eyes
        ctx.fillStyle = '#000';
        const eyeSize = scale / 6;
        if (direction === 'UP' || direction === 'DOWN') {
          ctx.fillRect(segment.x * scale + scale/4, segment.y * scale + scale/4, eyeSize, eyeSize);
          ctx.fillRect(segment.x * scale + 3*scale/4 - eyeSize, segment.y * scale + scale/4, eyeSize, eyeSize);
        } else {
          ctx.fillRect(segment.x * scale + scale/4, segment.y * scale + scale/4, eyeSize, eyeSize);
          ctx.fillRect(segment.x * scale + scale/4, segment.y * scale + 3*scale/4 - eyeSize, eyeSize, eyeSize);
        }
      }
    });
    ctx.shadowBlur = 0;

  }, [snake, food, direction]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans text-slate-100">
      {/* Header */}
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex justify-between items-center bg-slate-900/50 p-6 rounded-2xl border border-slate-800 backdrop-blur-sm shadow-xl">
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Score</span>
            <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
              {score}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">High Score</span>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span className="text-2xl font-bold text-slate-200">{highScore}</span>
            </div>
          </div>
        </div>

        {/* Game Canvas Container */}
        <div className="relative aspect-square w-full bg-slate-900 rounded-2xl overflow-hidden border-4 border-slate-800 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="w-full h-full block"
          />

          {/* Overlays */}
          <AnimatePresence>
            {(gameOver || isPaused) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-8 text-center"
              >
                {gameOver ? (
                  <motion.div
                    initial={{ scale: 0.9, y: 10 }}
                    animate={{ scale: 1, y: 0 }}
                    className="flex flex-col items-center gap-6"
                  >
                    <div className="flex flex-col gap-1">
                      <h2 className="text-5xl font-black text-red-500 tracking-tight">GAME OVER</h2>
                      <p className="text-slate-400 font-medium">Your snake hit a {snake[0].x < 0 || snake[0].x >= GRID_SIZE || snake[0].y < 0 || snake[0].y >= GRID_SIZE ? 'wall' : 'segment'}!</p>
                    </div>
                    
                    <button
                      onClick={resetGame}
                      className="group flex items-center gap-3 bg-white text-slate-950 px-8 py-4 rounded-full font-bold text-lg hover:bg-emerald-400 transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                      <RefreshCw className="w-6 h-6 group-hover:rotate-180 transition-transform duration-500" />
                      PLAY AGAIN
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="flex flex-col items-center gap-6"
                  >
                    <h2 className="text-4xl font-bold text-white tracking-tight">READY?</h2>
                    <p className="text-slate-400">Use arrow keys to move. Press Space to play.</p>
                    <button
                      onClick={() => {
                        if (score === 0 && !gameOver) resetGame();
                        else setIsPaused(false);
                      }}
                      className="group flex items-center gap-3 bg-emerald-500 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-emerald-400 transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                      <Play className="w-6 h-6 fill-current" />
                      {score > 0 ? 'RESUME' : 'START GAME'}
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <div className="flex justify-between items-center text-slate-400 font-medium">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:text-white transition-colors"
              title={soundEnabled ? 'Disable Sound' : 'Enable Sound'}
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 opacity-50" />}
            </button>
            <div className="flex gap-2 text-xs uppercase tracking-widest text-slate-500 items-center">
              <span className="p-1 px-2 bg-slate-800 rounded border border-slate-700">Space</span>
              <span>Pause / Start</span>
            </div>
          </div>
          
          <div className="flex gap-1">
            {['↑', '←', '↓', '→'].map((arrow) => (
              <span key={arrow} className="w-8 h-8 flex items-center justify-center bg-slate-900 border border-slate-800 rounded text-xs">
                {arrow}
              </span>
            ))}
          </div>
        </div>
      </div>
      
      {/* Decorative background elements */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-1/4 -left-20 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-cyan-500/10 blur-[120px] rounded-full" />
      </div>
    </div>
  );
}

