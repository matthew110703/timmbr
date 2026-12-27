import * as React from 'react';

/** Twitter / X mark, drawn in `currentColor` with default 32px dimensions. */
export const TwitterXIcon: React.FC<React.SVGProps<SVGSVGElement>> = ({
  width = 32,
  height = 32,
  ...props
}) => (
  <svg
    viewBox="0 0 27 27"
    width={width}
    height={height}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path
      d="M21.2625 1.26562H25.4036L16.3586 11.6302L27 25.7344H18.6688L12.1433 17.1788L4.67606 25.7344H0.53325L10.2077 14.6475L0 1.26562H8.54381L14.4416 9.08381L21.2625 1.26562ZM19.8112 23.2504H22.1063L7.29506 3.61969H4.83469L19.8112 23.2504Z"
      fill="currentColor"
    />
  </svg>
);
TwitterXIcon.displayName = 'TwitterXIcon';

/** Convenience aliases */
export const XIcon = TwitterXIcon;
export const TwitterIcon = TwitterXIcon;
