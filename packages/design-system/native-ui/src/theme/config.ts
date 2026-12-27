import * as React from 'react';
import { tokens } from '@timmbr/theme';
import { cn } from '@timmbr/utils';

export const vars = <T extends Record<string, string | number>>(variables: T): T => {
  return variables;
};

export const nativeThemes = {
  light: vars({
    '--background': '#FFFFFF',
    '--foreground': '#0B0B0B',
    '--card': '#FFFFFF',
    '--card-foreground': '#0B0B0B',
    '--popover': '#FFFFFF',
    '--popover-foreground': '#0B0B0B',
    '--primary': '#C0643A',
    '--primary-foreground': '#FFFFFF',
    '--secondary': '#F5EDE0',
    '--secondary-foreground': '#60321D',
    '--muted': '#DDD5CA',
    '--muted-foreground': '#6D6D6D',
    '--accent': '#F7F1E6',
    '--accent-foreground': '#60321D',
    '--destructive': '#DC2626',
    '--destructive-foreground': '#FFFFFF',
    '--success': '#059669',
    '--warning': '#D97706',
    '--info': '#2563EB',
    '--border': '#E7E7E7',
    '--input': '#E7E7E7',
    '--ring': '#C0643A',
  }),
  dark: vars({
    '--background': '#0B0B0B',
    '--foreground': '#F7F1E6',
    '--card': '#232323',
    '--card-foreground': '#F7F1E6',
    '--popover': '#232323',
    '--popover-foreground': '#F7F1E6',
    '--primary': '#C0643A',
    '--primary-foreground': '#FFFFFF',
    '--secondary': '#3C3C3C',
    '--secondary-foreground': '#F5EDE0',
    '--muted': '#3C3C3C',
    '--muted-foreground': '#9D9D9D',
    '--accent': '#3C3C3C',
    '--accent-foreground': '#F5EDE0',
    '--destructive': '#7f1d1d',
    '--destructive-foreground': '#F7F1E6',
    '--success': '#059669',
    '--warning': '#D97706',
    '--info': '#2563EB',
    '--border': '#3C3C3C',
    '--input': '#3C3C3C',
    '--ring': '#C0643A',
  }),
};

export const nativeTokens = {
  ...tokens,
  themes: nativeThemes,
};

export type VariantConfig<V> = {
  base?: string;
  variants?: V;
  compoundVariants?: Array<
    { [K in keyof V]?: keyof V[K] | boolean | string } & { class?: string; className?: string }
  >;
  defaultVariants?: { [K in keyof V]?: keyof V[K] | boolean | string };
};

export function tva<V extends Record<string, Record<string, string>>>(config: VariantConfig<V>) {
  return (
    props?: { [K in keyof V]?: keyof V[K] | boolean | string } & {
      class?: string;
      className?: string;
    },
  ): string => {
    const mergedProps = {
      ...(config.defaultVariants ?? {}),
      ...(props ?? {}),
    } as Record<string, any>;

    const classes: string[] = [];
    if (config.base) {
      classes.push(config.base);
    }

    if (config.variants) {
      for (const [variantKey, variantValues] of Object.entries(config.variants)) {
        const propValue = mergedProps[variantKey];
        if (propValue !== undefined && propValue !== null) {
          const stringVal = String(propValue);
          if (variantValues[stringVal]) {
            classes.push(variantValues[stringVal]);
          }
        }
      }
    }

    if (config.compoundVariants) {
      for (const cv of config.compoundVariants) {
        const { class: cvClass, className: cvClassName, ...cvConditions } = cv;
        const matches = Object.entries(cvConditions).every(([key, val]) => {
          return String(mergedProps[key]) === String(val);
        });
        if (matches) {
          if (cvClass) classes.push(cvClass);
          if (cvClassName) classes.push(cvClassName);
        }
      }
    }

    if (props?.class) {
      classes.push(props.class);
    }
    if (props?.className) {
      classes.push(props.className);
    }

    return cn(...classes);
  };
}

export function createStyleContext<T = Record<string, any>>() {
  const Context = React.createContext<T>({} as T);

  const useStyleContext = () => React.useContext(Context);

  const withStyleContext = <P extends object>(
    Component: React.ComponentType<P>,
    _scope = 'GLOBAL',
  ) => {
    const ForwardedComponent = React.forwardRef<any, P>((props, ref) => {
      return React.createElement(
        Context.Provider,
        { value: props as unknown as T },
        React.createElement(Component, { ...(props as any), ref }),
      );
    });
    ForwardedComponent.displayName = `withStyleContext(${Component.displayName || Component.name || 'Component'})`;
    return ForwardedComponent;
  };

  return {
    Context,
    Provider: Context.Provider,
    useStyleContext,
    withStyleContext,
  };
}

const defaultStyleContext = createStyleContext();
export const useStyleContext = defaultStyleContext.useStyleContext;
export const withStyleContext = defaultStyleContext.withStyleContext;
