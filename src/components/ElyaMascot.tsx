import React, { useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export type ElyaExpression =
  | 'happy'
  | 'excited'
  | 'sleepy'
  | 'surprised'
  | 'thinking'
  | 'crying'
  | 'laughing'
  | 'waving';

export interface ElyaMascotProps {
  expression?: ElyaExpression;
  customSrc?: string;
  customAlt?: string;
  size?: number | 'sm' | 'md' | 'lg';
  animated?: boolean;
  variant?: 'sticker' | 'badge';
  isStreaming?: boolean;
  priority?: boolean;
  onClick?: () => void;
  title?: string;
  className?: string;
}

const EXPRESSION_META: Record<
  ElyaExpression,
  { src: string; alt: string; glow: string }
> = {
  happy: {
    src: '/assets/mascot/happy.png',
    alt: 'ELYA AI elf mascot smiling happily',
    glow: 'from-[#8B5CF6]/45 via-[#3B82F6]/35 to-[#22D3EE]/35',
  },
  excited: {
    src: '/assets/mascot/excited.png',
    alt: 'ELYA AI elf mascot looking excited with sparkling eyes',
    glow: 'from-[#D946EF]/45 via-[#8B5CF6]/40 to-[#22D3EE]/35',
  },
  sleepy: {
    src: '/assets/mascot/sleepy.png',
    alt: 'ELYA AI elf mascot yawning sleepily during idle state',
    glow: 'from-[#3B82F6]/35 via-[#8B5CF6]/30 to-[#22D3EE]/25',
  },
  surprised: {
    src: '/assets/mascot/surprised.png',
    alt: 'ELYA AI elf mascot looking pleasantly surprised',
    glow: 'from-[#22D3EE]/45 via-[#8B5CF6]/35 to-[#D946EF]/35',
  },
  thinking: {
    src: '/assets/mascot/thinking.png',
    alt: 'ELYA AI elf mascot thinking deeply while processing your request',
    glow: 'from-[#8B5CF6]/45 via-[#22D3EE]/35 to-[#3B82F6]/35',
  },
  crying: {
    src: '/assets/mascot/crying.png',
    alt: 'ELYA AI elf mascot looking sympathetic after an error',
    glow: 'from-[#D946EF]/40 via-[#8B5CF6]/30 to-[#3B82F6]/30',
  },
  laughing: {
    src: '/assets/mascot/laughing.png',
    alt: 'ELYA AI elf mascot laughing cheerfully',
    glow: 'from-[#D946EF]/45 via-[#8B5CF6]/40 to-[#22D3EE]/35',
  },
  waving: {
    src: '/assets/mascot/waving.png',
    alt: 'ELYA AI elf mascot waving warmly to welcome you',
    glow: 'from-[#22D3EE]/45 via-[#8B5CF6]/35 to-[#D946EF]/35',
  },
};

function resolvePixelSize(size: ElyaMascotProps['size']): number {
  if (typeof size === 'number' && Number.isFinite(size)) {
    return Math.max(24, size);
  }
  switch (size) {
    case 'sm':
      return 38;
    case 'md':
      return 72;
    case 'lg':
    default:
      return 128;
  }
}

export const ElyaMascot: React.FC<ElyaMascotProps> = ({
  expression,
  customSrc,
  customAlt,
  size = 120,
  animated = true,
  variant = 'sticker',
  isStreaming = false,
  priority = false,
  onClick,
  title,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const activeExpression: ElyaExpression = expression ?? (isStreaming ? 'thinking' : 'happy');
  const px = resolvePixelSize(size);
  const shouldAnimate = Boolean(animated && !prefersReducedMotion);
  const baseMeta = EXPRESSION_META[activeExpression];
  const meta = customSrc
    ? {
        ...baseMeta,
        src: customSrc,
        alt: customAlt || baseMeta.alt,
      }
    : baseMeta;

  const floatAnim = useMemo(() => {
    if (!shouldAnimate) return undefined;
    const amp = px <= 48 ? -2 : px <= 84 ? -4 : -7;

    switch (activeExpression) {
      case 'excited':
        return {
          y: [0, amp * 1.25, 0, amp * 0.65, 0],
          scale: [1, 1.04, 1, 1.02, 1],
          transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'sleepy':
        return {
          y: [0, amp * 0.45, 0],
          rotate: [-1.2, 1.2, -1.2],
          opacity: [0.92, 1, 0.92],
          transition: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'thinking':
        return {
          y: [0, amp * 0.7, 0],
          rotate: [0, -1.5, 0, 1.2, 0],
          transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'crying':
        return {
          x: [-1.5, 1.5, -1.5],
          y: [0, amp * 0.35, 0],
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'laughing':
        return {
          y: [0, amp * 0.9, 0, amp * 0.6, 0],
          rotate: [-1.8, 1.8, -1.8],
          transition: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'surprised':
        return {
          y: [0, amp * 0.75, 0],
          scale: [1, 1.03, 1],
          transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' as const },
        };
      case 'waving':
      case 'happy':
      default:
        return {
          y: [0, amp, 0],
          rotate: px >= 96 ? [0, 1.2, 0, -1.2, 0] : [0, 0.8, 0, -0.8, 0],
          transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const },
        };
    }
  }, [shouldAnimate, activeExpression, px]);

  // Show gentle blink sheen only on larger sticker views where eyes are open
  const canBlink =
    shouldAnimate &&
    px >= 96 &&
    variant === 'sticker' &&
    (activeExpression === 'happy' ||
      activeExpression === 'excited' ||
      activeExpression === 'thinking' ||
      activeExpression === 'surprised');

  const glowVisible = px >= 56;
  const WrapperTag = onClick ? 'button' : 'div';

  return (
    <WrapperTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      aria-label={onClick ? title || meta.alt : undefined}
      style={{ width: px, height: px }}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        onClick
          ? 'cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400'
          : ''
      } ${className}`}
    >
      {/* Ambient Cosmic Violet / Cyan / Magenta Halo */}
      {glowVisible && (
        <motion.div
          aria-hidden="true"
          className={`absolute inset-1 rounded-full bg-gradient-to-tr ${meta.glow} blur-xl pointer-events-none`}
          animate={
            shouldAnimate
              ? {
                  scale: isStreaming || activeExpression === 'thinking' ? [0.95, 1.15, 0.95] : [0.92, 1.06, 0.92],
                  opacity: activeExpression === 'sleepy' ? [0.3, 0.55, 0.3] : [0.5, 0.85, 0.5],
                }
              : undefined
          }
          transition={{ duration: activeExpression === 'thinking' ? 1.8 : 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* Badge frame mode for compact navbar/avatar slots */}
      {variant === 'badge' ? (
        <motion.div
          className="relative w-full h-full rounded-full p-[1.5px] bg-gradient-to-tr from-[#22D3EE] via-[#8B5CF6] to-[#D946EF] shadow-[0_0_14px_rgba(139,92,246,0.45)] overflow-hidden"
          animate={floatAnim}
          whileHover={shouldAnimate ? { scale: 1.07 } : undefined}
        >
          <div className="w-full h-full rounded-full bg-[#0B1026] overflow-hidden flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.img
                key={activeExpression}
                src={meta.src}
                alt={meta.alt}
                width={px}
                height={px}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full h-full object-contain"
              />
            </AnimatePresence>
          </div>
        </motion.div>
      ) : (
        /* Full transparent die-cut sticker mode preserving original proportions */
        <motion.div
          className="relative w-full h-full flex items-center justify-center"
          animate={floatAnim}
          whileHover={shouldAnimate ? { scale: 1.05 } : undefined}
          whileTap={onClick && shouldAnimate ? { scale: 0.96 } : undefined}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeExpression}
              initial={{ opacity: 0, scale: 0.9, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full h-full flex items-center justify-center"
            >
              <img
                src={meta.src}
                alt={meta.alt}
                width={px}
                height={px}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_14px_26px_rgba(34,211,238,0.28)]"
              />

              {/* Subtle starlight eye-twinkle / blink pulse */}
              {canBlink && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[48%] left-[38%] right-[34%] h-[9%] rounded-full bg-gradient-to-b from-cyan-100/75 to-[#8B5CF6]/25 blur-[2px]"
                  animate={{ opacity: [0, 0, 0.7, 0, 0], scaleY: [0.2, 0.2, 1, 0.2, 0.2] }}
                  transition={{
                    duration: 4.5,
                    repeat: Infinity,
                    times: [0, 0.9, 0.94, 0.98, 1],
                    ease: 'easeInOut',
                  }}
                />
              )}

              {/* Subtle floating sleepy Zzz shimmer when in sleepy state */}
              {shouldAnimate && activeExpression === 'sleepy' && px >= 80 && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[10%] right-[12%] text-[11px] font-bold text-[#22D3EE]"
                  animate={{ y: [0, -8, -12], opacity: [0, 0.95, 0] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut' }}
                >
                  zZz
                </motion.span>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </WrapperTag>
  );
};
