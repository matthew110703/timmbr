// Ambient React Native declarations for IDE/typecheck inside timmbr-ds
// where react-native is not installed; excluded from dist and package exports.
declare module 'react-native' {
  import type * as React from 'react';

  export type ColorSchemeName = 'light' | 'dark' | null | undefined;
  export type StyleProp<T = unknown> = T | T[] | null | undefined | false;
  export type ViewStyle = Record<string, unknown>;
  export type TextStyle = Record<string, unknown>;

  export interface GestureResponderEvent {
    nativeEvent: Record<string, unknown>;
    preventDefault(): void;
    stopPropagation(): void;
  }

  export interface NativeSyntheticEvent<T = Record<string, unknown>> {
    nativeEvent: T;
  }

  export interface LayoutChangeEvent {
    nativeEvent: {
      layout: { x: number; y: number; width: number; height: number };
    };
  }

  export interface AccessibilityProps {
    accessible?: boolean;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    accessibilityRole?: string;
    accessibilityState?: {
      disabled?: boolean;
      selected?: boolean;
      checked?: boolean | 'mixed';
      busy?: boolean;
      expanded?: boolean;
    };
    accessibilityValue?: {
      min?: number;
      max?: number;
      now?: number;
      text?: string;
    };
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-hidden'?: boolean;
    'aria-disabled'?: boolean;
    'aria-busy'?: boolean;
    'aria-checked'?: boolean | 'mixed';
    'aria-selected'?: boolean;
    'aria-expanded'?: boolean;
  }

  export interface ViewProps extends AccessibilityProps {
    children?: React.ReactNode;
    className?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    nativeID?: string;
    id?: string;
    pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
    onLayout?: (event: LayoutChangeEvent) => void;
    hitSlop?: number | { top?: number; left?: number; bottom?: number; right?: number };
  }

  export interface TextProps extends AccessibilityProps {
    children?: React.ReactNode;
    className?: string;
    style?: StyleProp<TextStyle>;
    testID?: string;
    nativeID?: string;
    id?: string;
    numberOfLines?: number;
    ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
    selectable?: boolean;
    allowFontScaling?: boolean;
    onPress?: (event: GestureResponderEvent) => void;
    onLongPress?: (event: GestureResponderEvent) => void;
    onLayout?: (event: LayoutChangeEvent) => void;
  }

  export interface PressableStateCallbackType {
    pressed: boolean;
  }

  export interface PressableProps extends AccessibilityProps {
    children?: React.ReactNode | ((state: PressableStateCallbackType) => React.ReactNode);
    className?: string;
    style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
    testID?: string;
    nativeID?: string;
    id?: string;
    disabled?: boolean | null;
    hitSlop?: number | { top?: number; left?: number; bottom?: number; right?: number } | null;
    onPress?: ((event: GestureResponderEvent) => void) | null;
    onPressIn?: ((event: GestureResponderEvent) => void) | null;
    onPressOut?: ((event: GestureResponderEvent) => void) | null;
    onLongPress?: ((event: GestureResponderEvent) => void) | null;
    onLayout?: (event: LayoutChangeEvent) => void;
  }

  export interface TextInputProps extends AccessibilityProps {
    className?: string;
    style?: StyleProp<TextStyle>;
    testID?: string;
    nativeID?: string;
    id?: string;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    placeholderTextColor?: string;
    editable?: boolean;
    multiline?: boolean;
    numberOfLines?: number;
    maxLength?: number;
    secureTextEntry?: boolean;
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
    autoComplete?: string;
    autoCorrect?: boolean;
    autoFocus?: boolean;
    keyboardType?:
      'default' | 'email-address' | 'numeric' | 'phone-pad' | 'number-pad' | 'decimal-pad' | 'url';
    returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send' | 'default';
    textAlignVertical?: 'auto' | 'top' | 'bottom' | 'center';
    selectionColor?: string;
    readOnly?: boolean;
    onChangeText?: (text: string) => void;
    onSubmitEditing?: (event: NativeSyntheticEvent<{ text: string }>) => void;
    onFocus?: (event: NativeSyntheticEvent) => void;
    onBlur?: (event: NativeSyntheticEvent) => void;
    onLayout?: (event: LayoutChangeEvent) => void;
  }

  export interface SwitchProps extends AccessibilityProps {
    className?: string;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    nativeID?: string;
    id?: string;
    value?: boolean;
    disabled?: boolean;
    trackColor?: { false?: string | null; true?: string | null };
    thumbColor?: string;
    ios_backgroundColor?: string;
    onValueChange?: (value: boolean) => void;
    onChange?: (event: NativeSyntheticEvent<{ value: boolean }>) => void;
  }

  export interface ActivityIndicatorProps extends ViewProps {
    animating?: boolean;
    color?: string;
    hidesWhenStopped?: boolean;
    size?: number | 'small' | 'large';
  }

  export interface ModalProps extends AccessibilityProps {
    children?: React.ReactNode;
    className?: string;
    visible?: boolean;
    transparent?: boolean;
    animationType?: 'none' | 'slide' | 'fade';
    presentationStyle?: 'fullScreen' | 'pageSheet' | 'formSheet' | 'overFullScreen';
    statusBarTranslucent?: boolean;
    hardwareAccelerated?: boolean;
    onRequestClose?: () => void;
    onShow?: () => void;
    onDismiss?: () => void;
    testID?: string;
  }

  export const View: React.ComponentType<ViewProps>;
  export const Text: React.ComponentType<TextProps>;
  export const Pressable: React.ComponentType<PressableProps>;
  export const TextInput: React.ComponentType<TextInputProps>;
  export const Modal: React.ComponentType<ModalProps>;
  export const Switch: React.ComponentType<SwitchProps>;
  export const ActivityIndicator: React.ComponentType<ActivityIndicatorProps>;

  export function useColorScheme(): ColorSchemeName;

  export interface KeyboardEvent {
    duration: number;
    easing: string;
    endCoordinates: { screenX: number; screenY: number; width: number; height: number };
  }

  export type KeyboardEventName =
    'keyboardWillShow' | 'keyboardDidShow' | 'keyboardWillHide' | 'keyboardDidHide';

  export const Keyboard: {
    addListener(
      eventName: KeyboardEventName,
      listener: (event: KeyboardEvent) => void,
    ): { remove(): void };
    dismiss(): void;
  };

  export const LayoutAnimation: {
    Types: { keyboard: string; easeInEaseOut: string; linear: string };
    create(duration: number, type?: string, property?: string): unknown;
    configureNext(config: unknown): void;
  };

  export const Platform: {
    OS: 'ios' | 'android' | 'web' | 'windows' | 'macos';
  };
}
