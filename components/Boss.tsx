
import React from 'react';

interface BossProps {
  health: number;
  maxHealth: number;
  currentPhrase: string;
  isFiring: boolean;
  repeatLeft: number;
  attackTimerPercent: number;
  targetX: number | null;
}

const Boss: React.FC<BossProps> = ({ health, maxHealth, currentPhrase, isFiring, repeatLeft, attackTimerPercent, targetX }) => {
  const healthPercent = (health / maxHealth) * 100;

  return (
    <div className="relative w-full flex flex-col items-center justify-center p-6 bg-slate-800/80 rounded-[3rem] border-4 border-slate-600 shadow-2xl mb-24 backdrop-blur-md overflow-hidden">
      {/* Monster Tank Visual */}
      <div className="relative w-72 h-40 mb-6 flex items-center justify-center">
        {/* Tank Body (Monster) */}
        <div className={`w-56 h-20 bg-purple-900 rounded-xl relative border-4 border-purple-700 shadow-2xl transition-all duration-100 ${isFiring ? 'scale-110 translate-y-2' : ''}`}>
          {/* Treads */}
          <div className="absolute -left-4 -bottom-2 w-full h-6 flex justify-around">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="w-6 h-6 bg-slate-900 rounded-full border border-purple-500 animate-spin" style={{ animationDuration: '0.6s' }}></div>
            ))}
          </div>
          
          {/* Turret */}
          <div className="absolute left-1/2 -top-10 -translate-x-1/2 w-28 h-16 bg-purple-800 rounded-lg border-2 border-purple-600 flex items-center justify-center">
             <div className="flex gap-2">
                <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_red]"></div>
                <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_red]"></div>
             </div>
             
             {/* Main Cannon */}
             <div className={`absolute left-1/2 top-16 -translate-x-1/2 w-10 h-24 bg-slate-800 border-x-2 border-purple-400 rounded-b-xl origin-top transition-transform ${isFiring ? 'scale-y-125' : ''}`}>
                <div className="absolute bottom-0 left-0 w-full h-4 bg-red-600 animate-pulse"></div>
                <div 
                  className="absolute top-0 left-0 w-full bg-red-500/30 transition-all duration-100 ease-linear" 
                  style={{ height: `${attackTimerPercent}%` }}
                />
             </div>
          </div>
        </div>
      </div>

      {/* Health Bar */}
      <div className="w-full max-w-xl bg-slate-900 h-10 rounded-2xl border-4 border-slate-700 mb-6 relative overflow-hidden shadow-inner">
        <div 
          className="h-full bg-gradient-to-r from-purple-600 via-red-500 to-pink-500 transition-all duration-500 shadow-[0_0_20px_rgba(239,68,68,0.5)]"
          style={{ width: `${healthPercent}%` }}
        />
        <div className="absolute inset-0 flex items-center justify-center font-black text-white drop-shadow-md text-xl tracking-widest uppercase">
          Monster Tank: {Math.max(0, Math.ceil(health))} HP
        </div>
      </div>

      {/* Target Phrase Area */}
      <div className="text-center bg-slate-900/95 p-8 rounded-[2rem] border-4 border-red-500/50 w-full max-w-2xl shadow-2xl relative">
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-red-600 px-4 py-1 rounded-full text-[10px] font-black tracking-widest uppercase shadow-lg">
          {targetX !== null ? 'TARGET ACQUIRED!' : 'LOCKING ON...'}
        </div>
        
        <div className="w-full h-1 bg-slate-800 rounded-full mb-4 overflow-hidden">
           <div 
             className="h-full bg-red-500 transition-all duration-100 ease-linear" 
             style={{ width: `${attackTimerPercent}%` }}
           />
        </div>

        <h3 className="text-red-400 uppercase font-black tracking-[0.2em] mb-2 text-xs">Type the whole phrase:</h3>
        <p className="text-4xl font-black text-white mb-6 leading-tight drop-shadow-md uppercase tracking-tight">
          {currentPhrase}
        </p>
        
        <div className="flex items-center justify-center gap-4">
          <span className="text-slate-500 font-black uppercase text-[10px] tracking-widest">Rounds Left:</span>
          <div className="w-14 h-14 bg-red-600 text-white flex items-center justify-center rounded-2xl font-black text-3xl shadow-[0_6px_0_#991b1b] animate-bounce">
            {repeatLeft}
          </div>
        </div>
      </div>
      
      {/* Help Tip */}
      <p className="mt-4 text-slate-400 text-xs font-bold animate-pulse uppercase tracking-widest">
        Dodge the red laser with Arrow Keys or A/D!
      </p>
    </div>
  );
};

export default Boss;
