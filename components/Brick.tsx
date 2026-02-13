
import React from 'react';
import { BrickData } from '../types';

interface BrickProps {
  brick: BrickData;
  isTargeted: boolean;
}

const Brick: React.FC<BrickProps> = ({ brick, isTargeted }) => {
  // Color based on hits remaining
  const getColorClasses = (hits: number) => {
    if (hits >= 3) return 'from-red-600 to-red-800 border-red-400 text-red-100 shadow-[0_6px_0_#991b1b]';
    if (hits === 2) return 'from-slate-500 to-slate-700 border-slate-300 text-slate-100 shadow-[0_6px_0_#334155]';
    return 'from-amber-400 to-amber-600 border-amber-200 text-amber-900 shadow-[0_6px_0_#b45309]';
  };

  const isDamaged = brick.hitsRemaining < brick.maxHits;

  return (
    <div 
      className={`absolute transition-all duration-300 transform bg-gradient-to-br ${getColorClasses(brick.hitsRemaining)} border-2 rounded-lg flex flex-col items-center justify-center overflow-hidden`}
      style={{
        left: `${brick.x}%`,
        top: `${brick.y}%`,
        width: '140px',
        height: '70px',
        transform: 'translate(-50%, -50%)',
      }}
    >
      {/* Brick Texture/Grit/Rivets */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle,black_1px,transparent_0)] bg-[size:10px_10px]"></div>
      
      {/* Corner Rivets */}
      <div className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-black/30"></div>
      <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-black/30"></div>
      <div className="absolute bottom-1 left-1 w-1.5 h-1.5 rounded-full bg-black/30"></div>
      <div className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-black/30"></div>

      {/* Crack Overlay if damaged */}
      {isDamaged && (
        <div className="absolute inset-0 pointer-events-none opacity-50">
           <svg className="w-full h-full" viewBox="0 0 140 70">
             <path d="M10,10 L30,40 L15,60 M120,10 L100,35 L130,65 M70,5 L75,30 L60,45" stroke="black" strokeWidth="2" fill="none" />
           </svg>
        </div>
      )}

      {/* Glossy Bevel Reflection */}
      <div className="absolute top-0 left-0 w-full h-1 bg-white/20"></div>
      <div className="absolute top-0 left-0 w-1 h-full bg-white/20"></div>

      <div className="relative z-10 font-black text-xl tracking-tighter px-2 text-center uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] select-none italic">
        {brick.word}
      </div>

      <div className="relative z-10 flex gap-2 mt-2 bg-black/30 px-3 py-1 rounded-full border border-black/20">
        {Array.from({ length: brick.maxHits }).map((_, i) => (
          <div 
            key={i} 
            className={`w-3 h-3 rounded-sm border border-black/20 transition-all duration-500 ${i < brick.hitsRemaining ? 'bg-current scale-100 shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)]' : 'bg-transparent scale-75 opacity-10'}`}
          />
        ))}
      </div>
      
      {/* Targeted Highlight */}
      {isTargeted && (
        <div className="absolute inset-0 border-4 border-white animate-pulse z-20 rounded-lg"></div>
      )}
    </div>
  );
};

export default Brick;
