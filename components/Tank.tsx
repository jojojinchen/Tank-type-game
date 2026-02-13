
import React from 'react';

interface TankProps {
  isFiring: boolean;
  isHit?: boolean;
  cannonLevel: number;
  healthLevel: number;
  velocity?: number;
}

const Tank: React.FC<TankProps> = ({ isFiring, isHit, cannonLevel, healthLevel, velocity = 0 }) => {
  const tilt = velocity * 15; // Degrees of tilt based on horizontal velocity

  return (
    <div 
      className={`relative w-20 h-20 flex items-center justify-center transition-transform duration-75 ${isHit ? 'animate-[shake_0.5s_ease-in-out_infinite] scale-105' : ''}`}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <style>{`
        @keyframes shake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-5px) rotate(-2deg); }
          50% { transform: translateX(5px) rotate(2deg); }
          75% { transform: translateX(-5px) rotate(-1deg); }
          100% { transform: translateX(0); }
        }
      `}</style>
      
      {/* Health Upgrade Shield Bubble */}
      {healthLevel > 0 && (
        <div className="absolute inset-0 border border-cyan-400/30 rounded-full animate-pulse scale-125">
           <div className="absolute inset-0 bg-cyan-400/5 rounded-full blur-md"></div>
        </div>
      )}

      {/* Tank Hit Flash */}
      {isHit && (
        <div className="absolute inset-0 bg-red-500/40 rounded-full blur-xl animate-ping z-0"></div>
      )}

      {/* Muzzle Flash Effect */}
      {isFiring && (
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-12 h-12 bg-gradient-to-t from-yellow-400 to-transparent rounded-full blur-xl animate-pulse z-10"></div>
      )}
      
      {/* Tank Detail Structure */}
      <div className={`relative transition-transform duration-75 ${isFiring ? 'translate-y-1 scale-y-95' : ''} ${isHit ? 'brightness-150' : ''}`}>
        
        {/* Antenna */}
        <div className="absolute -top-8 right-1 w-0.5 h-8 bg-slate-500 rounded-full">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_5px_red]"></div>
        </div>

        {/* Treads (Left) */}
        <div className="absolute -left-4 top-1 w-4 h-12 bg-slate-800 rounded-md border border-slate-700 shadow-inner overflow-hidden">
          <div className="w-full h-full flex flex-col gap-0.5 py-0.5">
            {[1, 2, 3].map(i => (
              <div key={i} className={`w-full h-2 bg-slate-700/50 ${Math.abs(velocity) > 0.1 ? 'animate-pulse' : ''}`}></div>
            ))}
          </div>
        </div>

        {/* Treads (Right) */}
        <div className="absolute -right-4 top-1 w-4 h-12 bg-slate-800 rounded-md border border-slate-700 shadow-inner overflow-hidden">
          <div className="w-full h-full flex flex-col gap-0.5 py-0.5">
            {[1, 2, 3].map(i => (
              <div key={i} className={`w-full h-2 bg-slate-700/50 ${Math.abs(velocity) > 0.1 ? 'animate-pulse' : ''}`}></div>
            ))}
          </div>
        </div>

        {/* Main Chassis */}
        <div className={`w-16 h-12 ${healthLevel > 0 ? 'bg-cyan-900 border-cyan-700' : 'bg-emerald-700 border-emerald-900'} rounded-lg relative shadow-xl border-b-2 flex items-center justify-center overflow-hidden transition-colors duration-500`}>
           <div className="absolute top-0 left-0 w-full h-2 bg-white/10"></div>
           {/* Speed Lines */}
           {Math.abs(velocity) > 1 && (
             <div className={`absolute top-1/2 -translate-y-1/2 w-8 h-0.5 bg-white/20 blur-[1px] ${velocity > 0 ? '-left-8' : '-right-8'}`}></div>
           )}
        </div>

        {/* Turret Base */}
        <div className={`absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 w-8 h-8 ${healthLevel > 0 ? 'bg-cyan-800 border-cyan-400' : 'bg-emerald-600 border-emerald-400'} rounded-full border shadow-lg z-20 transition-colors duration-500`}>
           
           <div className="flex gap-2 absolute top-1 left-1">
              <div className="w-1.5 h-1.5 bg-black/40 rounded-full"></div>
           </div>
           
           {/* Cannon Barrel(s) */}
           {cannonLevel > 0 ? (
             <div className="absolute left-1/2 -top-10 -translate-x-1/2 w-7 h-10 flex justify-between px-0.5">
                <div className="w-2.5 h-full bg-amber-500 rounded-t-md border-x border-amber-300/50 shadow-[0_0_5px_rgba(245,158,11,0.4)]"></div>
                <div className="w-2.5 h-full bg-amber-500 rounded-t-md border-x border-amber-300/50 shadow-[0_0_5px_rgba(245,158,11,0.4)]"></div>
             </div>
           ) : (
             <div className="absolute left-1/2 -top-10 -translate-x-1/2 w-4 h-10 bg-emerald-500 rounded-t-md border-x border-emerald-400/30">
                <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-3 bg-slate-800 rounded-sm"></div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default Tank;
