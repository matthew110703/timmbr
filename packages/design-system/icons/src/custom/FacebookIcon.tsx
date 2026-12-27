import * as React from 'react';

/** Facebook icon, drawn in `currentColor` with default 32px dimensions. */
export const FacebookIcon: React.FC<React.SVGProps<SVGSVGElement>> = ({
  width = 32,
  height = 32,
  ...props
}) => (
  <svg
    viewBox="0 0 33 33"
    width={width}
    height={height}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path
      d="M16.4999 2.80504C8.93744 2.80504 2.74995 8.97878 2.74995 16.5825C2.74995 23.4575 7.78244 29.1638 14.3549 30.195V20.57H10.8624V16.5825H14.3549V13.5438C14.3549 10.0925 16.4037 8.19503 19.5524 8.19503C21.0512 8.19503 22.6187 8.45628 22.6187 8.45628V11.8525H20.8862C19.1812 11.8525 18.6449 12.9113 18.6449 13.9975V16.5825H22.4674L21.8487 20.57H18.6449V30.195C21.885 29.6832 24.8354 28.0301 26.9635 25.5338C29.0916 23.0376 30.2573 19.8627 30.2499 16.5825C30.2499 8.97878 24.0624 2.80504 16.4999 2.80504Z"
      fill="currentColor"
    />
  </svg>
);
FacebookIcon.displayName = 'FacebookIcon';
