import React from 'react';

interface CosmicBackgroundProps {
  variant?: 'showcase' | 'workspace';
  showPlanets?: boolean;
  className?: string;
}

const SHOWCASE_STARS = [
  { top: '4%', left: '8%', size: 2, color: 'bg-cyan-300', dur: '3.6s', delay: '0.2s' },
  { top: '8%', left: '24%', size: 1.5, color: 'bg-violet-200', dur: '4.6s', delay: '1.1s' },
  { top: '12%', left: '42%', size: 2, color: 'bg-white', dur: '4.1s', delay: '0.7s' },
  { top: '6%', left: '61%', size: 2, color: 'bg-cyan-200', dur: '5.1s', delay: '1.8s' },
  { top: '10%', left: '78%', size: 2.5, color: 'bg-violet-300', dur: '4.2s', delay: '0.4s' },
  { top: '15%', left: '92%', size: 2, color: 'bg-sky-200', dur: '3.8s', delay: '1.4s' },
  { top: '20%', left: '15%', size: 1.5, color: 'bg-fuchsia-200', dur: '4.8s', delay: '2.1s' },
  { top: '24%', left: '34%', size: 2, color: 'bg-cyan-300', dur: '3.9s', delay: '0.9s' },
  { top: '19%', left: '53%', size: 1.5, color: 'bg-white', dur: '4.5s', delay: '2.5s' },
  { top: '26%', left: '71%', size: 2, color: 'bg-cyan-200', dur: '3.4s', delay: '0.6s' },
  { top: '30%', left: '87%', size: 1.5, color: 'bg-violet-200', dur: '5.2s', delay: '1.3s' },
  { top: '35%', left: '5%', size: 2, color: 'bg-sky-300', dur: '4.1s', delay: '1.7s' },
  { top: '40%', left: '22%', size: 1.5, color: 'bg-white', dur: '3.8s', delay: '0.3s' },
  { top: '44%', left: '48%', size: 2, color: 'bg-violet-300', dur: '4.7s', delay: '2.0s' },
  { top: '48%', left: '66%', size: 1.5, color: 'bg-cyan-200', dur: '3.7s', delay: '1.1s' },
  { top: '52%', left: '94%', size: 2, color: 'bg-fuchsia-300', dur: '4.9s', delay: '0.8s' },
  { top: '57%', left: '11%', size: 2, color: 'bg-cyan-300', dur: '4.3s', delay: '1.9s' },
  { top: '62%', left: '39%', size: 1.5, color: 'bg-violet-200', dur: '3.9s', delay: '0.5s' },
  { top: '66%', left: '58%', size: 2, color: 'bg-white', dur: '5.0s', delay: '2.3s' },
  { top: '70%', left: '81%', size: 2, color: 'bg-sky-300', dur: '3.7s', delay: '1.2s' },
  { top: '75%', left: '6%', size: 1.5, color: 'bg-violet-300', dur: '4.4s', delay: '0.4s' },
  { top: '79%', left: '27%', size: 2, color: 'bg-cyan-200', dur: '4.1s', delay: '1.6s' },
  { top: '83%', left: '49%', size: 1.5, color: 'bg-fuchsia-200', dur: '3.6s', delay: '2.2s' },
  { top: '86%', left: '72%', size: 2, color: 'bg-cyan-300', dur: '4.8s', delay: '0.7s' },
  { top: '90%', left: '90%', size: 2, color: 'bg-violet-200', dur: '3.9s', delay: '1.5s' },
  { top: '93%', left: '16%', size: 2, color: 'bg-white', dur: '4.5s', delay: '0.9s' },
];

export const CosmicBackground: React.FC<CosmicBackgroundProps> = ({
  variant = 'workspace',
  showPlanets = variant === 'showcase',
  className = '',
}) => {
  const isShowcase = variant === 'showcase';
  const stars = isShowcase ? SHOWCASE_STARS : SHOWCASE_STARS.slice(0, 18);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
    >
      {/* Subtle Animated Nebula Clouds */}
      <div
        className={`cosmic-nebula absolute -top-36 -left-24 w-[520px] h-[520px] rounded-full blur-[120px] ${
          isShowcase ? 'opacity-80' : 'opacity-45'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(139, 92, 246, 0.28) 0%, rgba(59, 130, 246, 0.12) 45%, transparent 72%)',
        }}
      />
      <div
        className={`cosmic-nebula absolute top-[18%] -right-28 w-[500px] h-[500px] rounded-full blur-[125px] ${
          isShowcase ? 'opacity-75' : 'opacity-40'
        }`}
        style={{
          animationDelay: '4s',
          background:
            'radial-gradient(circle, rgba(34, 211, 238, 0.2) 0%, rgba(139, 92, 246, 0.12) 50%, transparent 74%)',
        }}
      />
      <div
        className={`cosmic-nebula absolute -bottom-36 left-[28%] w-[560px] h-[400px] rounded-full blur-[125px] ${
          isShowcase ? 'opacity-70' : 'opacity-35'
        }`}
        style={{
          animationDelay: '8s',
          background:
            'radial-gradient(circle, rgba(217, 70, 239, 0.16) 0%, rgba(59, 130, 246, 0.14) 48%, transparent 72%)',
        }}
      />

      {/* Soft Distant Galaxy Haze */}
      <div
        className={`absolute top-[10%] left-1/2 -translate-x-1/2 w-[880px] h-[260px] rounded-full blur-3xl rotate-[-12deg] ${
          isShowcase ? 'opacity-35' : 'opacity-20'
        }`}
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.26) 0%, rgba(34, 211, 238, 0.14) 42%, transparent 72%)',
        }}
      />

      {/* Lightweight Twinkling Stars & Floating Particles */}
      {stars.map((s, idx) => (
        <span
          key={idx}
          className={`cosmic-star absolute rounded-full ${s.color} ${
            isShowcase ? 'opacity-90' : 'opacity-55'
          } shadow-[0_0_8px_currentColor]`}
          style={
            {
              top: s.top,
              left: s.left,
              width: `${s.size * 2}px`,
              height: `${s.size * 2}px`,
              '--twinkle-duration': s.dur,
              '--twinkle-delay': s.delay,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Optional Floating Glowing Planets */}
      {showPlanets && (
        <>
          <div
            className="cosmic-planet-float hidden sm:block absolute top-24 left-[5%] w-20 h-20 opacity-85"
            style={{ '--planet-duration': '11s', '--planet-delay': '0s' } as React.CSSProperties}
          >
            <div
              className="w-14 h-14 mx-auto rounded-full shadow-[0_0_32px_rgba(139,92,246,0.45)]"
              style={{
                background:
                  'radial-gradient(circle at 30% 30%, #e9d5ff 0%, #8b5cf6 45%, #1e1b4b 92%)',
              }}
            />
            <div className="absolute top-5 left-0 w-20 h-5 rounded-full border border-cyan-300/45 shadow-[0_0_12px_rgba(34,211,238,0.3)] -rotate-18 pointer-events-none" />
          </div>

          <div
            className="cosmic-planet-float hidden md:block absolute top-32 right-[6%] w-14 h-14 opacity-80"
            style={{ '--planet-duration': '13s', '--planet-delay': '2s' } as React.CSSProperties}
          >
            <div
              className="w-full h-full rounded-full shadow-[0_0_36px_rgba(34,211,238,0.42)]"
              style={{
                background:
                  'radial-gradient(circle at 32% 28%, #cffafe 0%, #22d3ee 38%, #1e3a8a 92%)',
              }}
            />
          </div>

          <div
            className="cosmic-planet-float hidden lg:block absolute bottom-20 right-[9%] w-10 h-10 opacity-70"
            style={{ '--planet-duration': '9.5s', '--planet-delay': '1.2s' } as React.CSSProperties}
          >
            <div
              className="w-full h-full rounded-full shadow-[0_0_24px_rgba(217,70,239,0.38)]"
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #fae8ff 0%, #d946ef 48%, #2e1065 95%)',
              }}
            />
          </div>
        </>
      )}

      {/* Subtle Occasional Shooting Stars */}
      <div
        className={`cosmic-shooting-star absolute top-[14%] right-[12%] w-28 h-[1.5px] rounded-full bg-gradient-to-l from-transparent via-cyan-300 to-white shadow-[0_0_8px_rgba(34,211,238,0.8)] ${
          isShowcase ? '' : 'opacity-65'
        }`}
        style={{ '--shoot-duration': '12s', '--shoot-delay': '1.8s' } as React.CSSProperties}
      />
      {isShowcase && (
        <div
          className="cosmic-shooting-star hidden sm:block absolute top-[28%] right-[36%] w-20 h-[1.5px] rounded-full bg-gradient-to-l from-transparent via-violet-300 to-white shadow-[0_0_8px_rgba(139,92,246,0.8)]"
          style={{ '--shoot-duration': '14s', '--shoot-delay': '6s' } as React.CSSProperties}
        />
      )}
    </div>
  );
};
