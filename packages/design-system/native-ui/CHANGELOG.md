# @timmbr/native-ui

## 1.0.2

### Patch Changes

- Native `Actionsheet` now stays above the on-screen keyboard. The sheet tracks the keyboard height and lifts its content (animated on iOS), so inputs and footer buttons inside it are no longer hidden behind the keyboard; `ActionsheetContent`'s max height shrinks to the space that is left.
- Updated dependencies
  - @timmbr/icons@1.8.0

## 1.0.1

### Patch Changes

- Add dark-mode contrast and theme-aware defaults across React Native primitives (`Button`, `Badge`, `InputField`, `TextareaInput`, `Actionsheet`, `Modal`, `Switch`, `Icon`), stabilize `TimmbrNativeProvider` callbacks, export `Button` and `Badge` variant/action/size union types, and add ambient React Native declarations (`src/native-env.d.ts`) for local IDE typechecking.
