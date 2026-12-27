import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

const timmbrNativeTheme = create({
  base: 'light',

  brandTitle: 'Timmbr Native UI',
  brandUrl: '/native/',
  brandTarget: '_self',

  colorPrimary: '#C0643A',
  colorSecondary: '#C0643A',

  appBg: '#F0E8DA',
  appContentBg: '#FDFAF6',
  appPreviewBg: '#FFFFFF',
  appBorderColor: '#DDD3C3',
  appBorderRadius: 8,

  fontBase: '"Manrope", system-ui, sans-serif',
  fontCode: '"JetBrains Mono", "Fira Code", monospace',

  textColor: '#0B0B0B',
  textInverseColor: '#F7F1E6',
  textMutedColor: '#6D6D6D',

  barTextColor: '#5C4E3D',
  barHoverColor: '#C0643A',
  barSelectedColor: '#C0643A',
  barBg: '#F7F1E6',

  inputBg: '#FDFAF6',
  inputBorder: '#CEC0AF',
  inputTextColor: '#0B0B0B',
  inputBorderRadius: 6,

  buttonBg: '#F7F1E6',
  buttonBorder: '#CEC0AF',
  booleanBg: '#EDE4D6',
  booleanSelectedBg: '#C0643A',
});

addons.setConfig({
  theme: timmbrNativeTheme,
  sidebar: {
    showRoots: true,
  },
});
