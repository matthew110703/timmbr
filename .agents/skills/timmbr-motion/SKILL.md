---
name: timmbr-motion
description: Enforces centralized motion animation patterns, spring physics, and zero-redundancy rules across the Timmbr monorepo. Use whenever adding, modifying, or auditing animations, transitions, variants, or interactive components in @timmbr/motion, @timmbr/ui, or consuming applications.
---

# Timmbr Motion Architecture Skill

This skill governs the authoring, refactoring, and consumption of motion animations, physics models, and interactive transitions across the Timmbr Design System (`@timmbr/motion`, `@timmbr/ui`) and consuming applications (`@timmbr/console`, `@timmbr/storefront`).

---

## 1. Core Principles

1. **Centralized in `@timmbr/motion`**:
   - All motion physics, spring presets, transitions, and variants MUST live strictly within `@timmbr/motion` (`packages/design-system/motion`).
   - Packages like `@timmbr/ui` or application code MUST ONLY consume these animations.
   - **Never** write ad-hoc variants, inline spring curves, or duplicate animation maps inside components.

2. **Motion-First with Vanilla CSS Fallback**:
   - Every interactive component must prioritize motion animations powered by `@timmbr/motion` (`motion/react`, `AnimatePresence`, spring physics, layout animations).
   - Components in `@timmbr/ui` must implement the `motion?: MotionProp` interface and subscribe to `useGlobalAnimation()`.
   - When motion is disabled (`motion={false}`, `disableAnimations={true}`, reduced-motion preferences, or SSR), components MUST cleanly fall back to vanilla CSS transitions and standard keyframes with zero layout breaking or visual glitches.

3. **Zero Redundancy & Token Reuse**:
   - Always reuse `getTransition(duration)` from `transitions/tokens.ts` instead of duplicating inline ternaries (`duration === 'fast' ? ...`).
   - Always reuse centralized variants (`fadeVariants`, `slideVariants`, `scaleVariants`, `collapseVariants`, `popVariants`, `sidebarContainerMotionVariants`, `sidebarContentFadeVariants`, `sidebarAccordionVariants`, `sidebarToggleIconVariants`) rather than declaring custom objects with identical `{ initial, animate, exit }` shapes.

---

## 2. Standard Pattern for Interactive Components

When authoring or refactoring an animated component in `@timmbr/ui`:

```tsx
'use client';

import * as React from 'react';
import { motion, AnimatePresence, collapseVariants, getTransition } from '@timmbr/motion';
import { useGlobalAnimation } from '../../providers';
import { resolveMotion, type MotionProps } from '../../types/motion';
import { cn } from '@timmbr/utils';

export interface MyComponentProps extends MotionProps {
  open?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export const MyComponent: React.FC<MyComponentProps> = ({
  open,
  motion: motionProp,
  className,
  children,
}) => {
  const globalMotion = useGlobalAnimation();
  const { shouldAnimate, motionClass, dataAttributes } = resolveMotion(motionProp, globalMotion);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={shouldAnimate ? 'hidden' : false}
          animate={shouldAnimate ? 'visible' : undefined}
          exit={shouldAnimate ? 'exit' : undefined}
          variants={shouldAnimate ? collapseVariants : undefined}
          transition={getTransition('normal')}
          {...dataAttributes}
          className={cn(
            'overflow-hidden',
            !shouldAnimate && 'transition-none', // CSS fallback
            motionClass,
            className,
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
```

---

## 3. Spring Presets & Transition Tokens

| Preset / Token      | Timing / Physics                         | Recommended Usage                             |
| :------------------ | :--------------------------------------- | :-------------------------------------------- |
| `instant`           | `duration: 0`                            | Reduced motion, unit testing, instant disable |
| `fast`              | `150ms`, `easeOutExpo`                   | Micro-interactions, icons, chevrons, tooltips |
| `normal`            | `250ms`, `easeOut`                       | Standard dialogs, popovers, accordions        |
| `slow`              | `400ms`, `easeOutExpo`                   | Full page transitions, large reveals          |
| `spring` / `snappy` | `stiffness: 500, damping: 30, mass: 0.8` | Tabs gliders, card selections                 |
| `sidebar`           | `stiffness: 350, damping: 32, mass: 0.8` | Sidebar width collapse/expand                 |
| `bouncy`            | `stiffness: 400, damping: 15, mass: 1.0` | Badges, pops, playful alerts                  |
| `gentle`            | `stiffness: 180, damping: 24, mass: 1.0` | Soft floating dialogs, toast decks            |
| `firm`              | `stiffness: 300, damping: 35, mass: 1.2` | Heavy drawers, sheets                         |

---

## 4. Checklist Before Finishing Motion Work

- [ ] Are all new variants declared in `packages/design-system/motion/src/variants/`?
- [ ] Are all new spring configs registered in `packages/design-system/motion/src/transitions/tokens.ts`?
- [ ] Does `@timmbr/ui` import motion variants from `@timmbr/motion` without local duplicate definitions?
- [ ] Does the component gracefully handle `motion={false}` without console warnings or layout popping?
- [ ] Did `pnpm --filter @timmbr/motion build` and `pnpm --filter @timmbr/ui build` pass?
- [ ] Did all Vitest test suites pass?
