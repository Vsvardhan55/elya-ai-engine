import React from 'react';

interface CosmicBackgroundProps {
  variant?: 'showcase' | 'workspace';
  showPlanets?: boolean;
  className?: string;
}

/**
 * Restrained architectural deep-navy background with subtle cyan atmospheric
 * depth — keeps focus on workspace content without neon clutter.
 */
export const CosmicBackground: React.FC<CosmicBackgroundProps> = ({
  variant = 'workspace',
  className = '',
}) => {
  const isShowcase = variant === 'showcase';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
    >
      <div
        className={`absolute -top-44 left-1/4 w-[640px] h-[380px] rounded-full blur-[130px] ${
          isShowcase ? 'opacity-65' : 'opacity-35'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(8, 199, 214, 0.22) 0%, rgba(2, 2, 62, 0.16) 55%, transparent 78%)',
        }}
      />
      <div
        className={`absolute -bottom-44 right-[12%] w-[560px] h-[340px] rounded-full blur-[130px] ${
          isShowcase ? 'opacity-50' : 'opacity-28'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(8, 199, 214, 0.14) 0%, rgba(2, 2, 62, 0.24) 55%, transparent 78%)',
        }}
      />
    </div>
  );
};
