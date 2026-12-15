import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * Smooth page transition wrapper with fade and subtle vertical entrance.
 */
export function PageTransition({ children, className = "" }) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const staggerContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const staggerItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
};

/**
 * Staggered animation container for card grids and lists.
 */
export function StaggerGroup({ children, className = "" }) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Child item inside a StaggerGroup.
 */
export function StaggerItem({ children, className = "" }) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Lightweight smooth numeric transition for KPIs and counters.
 * Renders the formatted target value immediately on initial mount and animates only subsequent numeric updates.
 */
export function AnimatedNumber({ value, format = (v) => String(v), duration = 450, className = "" }) {
  const prefersReducedMotion = useReducedMotion();
  const isNumeric = typeof value === "number" && Number.isFinite(value);
  const [displayValue, setDisplayValue] = useState(value);
  const prevRef = useRef(isNumeric ? value : null);

  useEffect(() => {
    if (!isNumeric || prefersReducedMotion) {
      setDisplayValue(value);
      prevRef.current = isNumeric ? value : null;
      return undefined;
    }

    const start = prevRef.current;
    const end = value;

    // Never count up from 0 on initial mount or after a non-numeric placeholder
    if (typeof start !== "number" || !Number.isFinite(start) || start === end) {
      prevRef.current = end;
      setDisplayValue(end);
      return undefined;
    }

    let rafId = null;
    const startTime = window.performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = start + (end - start) * eased;
      setDisplayValue(current);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
        setDisplayValue(end);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [value, isNumeric, duration, prefersReducedMotion]);

  return (
    <span className={className}>
      {isNumeric ? format(typeof displayValue === "number" && Number.isFinite(displayValue) ? displayValue : value) : value}
    </span>
  );
}

/**
 * Mouse-responsive 3D perspective card clamped to +-4deg with luminous hairline top edge,
 * dynamic radial specular highlight, and elevated inner content plane on desktop hover.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export function TiltCard({ children, className = "", as = "div", hairline = true, ...rest }) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef(null);
  const [isTouch, setIsTouch] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const rotateX = useSpring(0, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(0, { stiffness: 260, damping: 24 });
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);
  const glowOpacity = useSpring(0, { stiffness: 220, damping: 26 });

  const specular = useMotionTemplate`radial-gradient(280px circle at ${glowX}% ${glowY}%, rgba(56, 189, 248, 0.13), transparent 72%)`;

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      const mq = window.matchMedia("(pointer: coarse)");
      setIsTouch(mq.matches);
      if (typeof mq.addEventListener === "function") {
        const handleChange = (e) => setIsTouch(e.matches);
        mq.addEventListener("change", handleChange);
        return () => mq.removeEventListener("change", handleChange);
      }
    }
    return undefined;
  }, []);

  const disabled = Boolean(prefersReducedMotion || isTouch);
  const hairlineClass = hairline ? "smart-card-hairline" : "";

  const handleMouseMove = (e) => {
    if (disabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const clampedX = Math.max(0, Math.min(1, px));
    const clampedY = Math.max(0, Math.min(1, py));

    rotateX.set((0.5 - clampedY) * 8); // +-4 deg
    rotateY.set((clampedX - 0.5) * 8); // +-4 deg
    glowX.set(clampedX * 100);
    glowY.set(clampedY * 100);
    glowOpacity.set(1);
    if (!isHovered) setIsHovered(true);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    glowOpacity.set(0);
    setIsHovered(false);
  };

  const Component = as === "article" ? motion.article : motion.div;

  if (disabled) {
    const StaticTag = as === "article" ? "article" : "div";
    return (
      <StaticTag {...rest} className={`relative overflow-hidden ${hairlineClass} ${className}`}>
        {children}
      </StaticTag>
    );
  }

  return (
    <div className="perspective-1000 h-full">
      <Component
        {...rest}
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY }}
        className={`preserve-3d relative h-full overflow-hidden ${hairlineClass} ${className}`}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity"
          style={{ background: specular, opacity: glowOpacity }}
        />
        <div
          className="relative z-10 h-full transition-transform duration-200 ease-out"
          style={{ transform: isHovered ? "translateZ(12px)" : "translateZ(0px)" }}
        >
          {children}
        </div>
      </Component>
    </div>
  );
}
