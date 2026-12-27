# Timmbr Monorepo Motion Architecture Rules

1. **Centralization in `@timmbr/motion`**:
   - All motion physics models, spring curves, transition tokens, and animation variants MUST reside strictly within `@timmbr/motion`.
   - All other packages (`@timmbr/ui`, apps) MUST ONLY consume from `@timmbr/motion`.
   - Never write ad-hoc variants or inline physics configurations in components.

2. **Motion-First Priority with Vanilla CSS Fallback**:
   - Every interactive component must prioritize physics-based motion animations powered by `@timmbr/motion` (`motion/react`, `AnimatePresence`, spring transitions, layout animations).
   - Components in `@timmbr/ui` must implement the `motion?: MotionProp` interface and subscribe to `useGlobalAnimation()`.
   - When motion is disabled (`motion={false}`, `disableAnimations={true}`, reduced-motion preferences, or SSR), components must cleanly fall back to vanilla CSS transitions and standard keyframes with zero layout breaking or visual glitches.

3. **Zero Redundancy & Token Reuse**:
   - Always reuse `getTransition(duration)` from `@timmbr/motion` instead of duplicate ternary chains.
   - Always reuse existing variants (`fadeVariants`, `slideVariants`, `scaleVariants`, `collapseVariants`, `popVariants`, `sidebarContainerMotionVariants`, etc.) rather than defining custom objects with identical `{ initial, animate, exit }` configurations.
