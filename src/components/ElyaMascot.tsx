import React from 'react';
import { motion } from 'motion/react';

interface ElyaMascotProps {
  size?: 'sm' | 'md' | 'lg';
  isStreaming?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ElyaMascotProps['size']>, string> = {
  sm: 'w-9 h-9 p-[1.5px]',
  md: 'w-16 h-16 p-[2px]',
  lg: 'w-28 h-28 sm:w-32 sm:h-32 p-1',
};

export const ElyaMascot: React.FC<ElyaMascotProps> = ({
  size = 'lg',
  isStreaming = false,
  className = '',
}) => {
  const floatAmplitude = size === 'sm' ? -2.5 : size === 'md' ? -4 : -7;
  const floatDuration = size === 'sm' ? 3.2 : 3.8;
  const showDetailGlow = size !== 'sm';

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      animate={{
        y: [0, floatAmplitude, 0],
        rotate: size === 'lg' ? [0, 1.2, 0, -1.2, 0] : [0, 0.8, 0, -0.8, 0],
      }}
      transition={{
        duration: floatDuration,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      whileHover={{ scale: 1.06 }}
    >
      {/* Subtle ambient starlight halo behind the mascot */}
      {showDetailGlow && (
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-violet-500/35 via-emerald-400/25 to-blue-500/35 blur-xl pointer-events-none"
          animate={{
            scale: isStreaming ? [1, 1.18, 1] : [0.96, 1.08, 0.96],
            opacity: isStreaming ? [0.6, 0.95, 0.6] : [0.45, 0.75, 0.45],
          }}
          transition={{
            duration: isStreaming ? 1.6 : 3.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}

      {/* Tri-color luminous circular frame */}
      <div
        className={`relative rounded-full bg-gradient-to-tr from-violet-400 via-emerald-400 to-blue-500 shadow-xl ${SIZE_CLASSES[size]}`}
      >
        <div className="relative w-full h-full rounded-full overflow-hidden bg-surface">
          <img
            src="/assets/aistudio/c5cdd587-fd43-48ae-af48-dc9a543199d0_7b41f465.png"
            alt="ELYA AI Cute Elf Mascot"
            className="w-full h-full object-cover"
            draggable={false}
          />

          {/* Left Eye Blink Eyelid Overlay */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-[999px] bg-gradient-to-b from-[#d8e2ff] via-[#b8c6f6] to-[#6374b8] border-b-[1.5px] border-[#1c1638]"
            style={{
              left: '31.5%',
              top: '49.5%',
              width: '17%',
              height: '15.5%',
              rotate: '-16deg',
              transformOrigin: 'top center',
            }}
            animate={{
              scaleY: [0, 0, 1.05, 0, 0],
              opacity: [0, 0, 0.96, 0, 0],
            }}
            transition={{
              duration: 4.4,
              repeat: Infinity,
              times: [0, 0.9, 0.94, 0.98, 1],
              ease: 'easeInOut',
            }}
          />

          {/* Right Eye Blink Eyelid Overlay */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-[999px] bg-gradient-to-b from-[#d8e2ff] via-[#b8c6f6] to-[#6374b8] border-b-[1.5px] border-[#1c1638]"
            style={{
              left: '56.5%',
              top: '39.5%',
              width: '16.5%',
              height: '15%',
              rotate: '-18deg',
              transformOrigin: 'top center',
            }}
            animate={{
              scaleY: [0, 0, 1.05, 0, 0],
              opacity: [0, 0, 0.96, 0, 0],
            }}
            transition={{
              duration: 4.4,
              repeat: Infinity,
              times: [0, 0.9, 0.94, 0.98, 1],
              ease: 'easeInOut',
            }}
          />
        </div>
      </div>
    </motion.div>
  );
};
