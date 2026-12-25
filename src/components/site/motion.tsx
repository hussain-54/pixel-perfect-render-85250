/**
 * Public-marketing motion helpers (Framer `motion` package).
 * Do not import from portal/auth routes — portals stay on CSS gr-motion*.
 */
import { type ReactNode, useEffect, useState } from "react";
import { LazyMotion, MotionConfig, domAnimation, m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export function PublicMotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Avoid SSR/client style mismatch: animate only after mount. */
function useMotionReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  return ready;
}

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay in seconds after enter. */
  delay?: number;
  /** Slightly longer section entrance (capped ~0.45s). */
  section?: boolean;
  as?: "div" | "section" | "article" | "li" | "header";
};

export function Reveal({
  children,
  className,
  delay = 0,
  section = false,
  as = "div",
}: RevealProps) {
  const ready = useMotionReady();
  const reduce = useReducedMotion();
  const Tag = m[as];
  const duration = section ? 0.42 : 0.28;

  if (!ready || reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }

  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18, margin: "0px 0px -40px 0px" }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </Tag>
  );
}

type StaggerProps = {
  children: ReactNode;
  className?: string;
  /** Stagger between children (seconds). */
  stagger?: number;
  as?: "div" | "ul" | "ol" | "section";
};

export function Stagger({ children, className, stagger = 0.06, as = "div" }: StaggerProps) {
  const ready = useMotionReady();
  const reduce = useReducedMotion();
  const Tag = m[as];

  if (!ready || reduce) {
    const Static = as;
    return <Static className={className}>{children}</Static>;
  }

  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.12, margin: "0px 0px -32px 0px" }}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: stagger, delayChildren: 0.04 },
        },
      }}
    >
      {children}
    </Tag>
  );
}

type StaggerItemProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "li";
  id?: string;
};

export function StaggerItem({ children, className, as = "div", id }: StaggerItemProps) {
  const ready = useMotionReady();
  const reduce = useReducedMotion();
  const Tag = m[as];

  if (!ready || reduce) {
    const Static = as;
    return (
      <Static id={id} className={className}>
        {children}
      </Static>
    );
  }

  return (
    <Tag
      id={id}
      className={cn(className)}
      variants={{
        hidden: { opacity: 0, y: 10 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: EASE },
        },
      }}
    >
      {children}
    </Tag>
  );
}

type HeroMotionProps = {
  children: ReactNode;
  className?: string;
};

/** Mount entrance for above-the-fold hero content (not whileInView). */
export function HeroMotion({ children, className }: HeroMotionProps) {
  const ready = useMotionReady();
  const reduce = useReducedMotion();

  if (!ready || reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      {children}
    </m.div>
  );
}
