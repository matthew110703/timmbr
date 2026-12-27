import * as React from 'react';

/** LinkedIn icon, drawn in `currentColor` with default 32px dimensions. */
export const LinkedInIcon: React.FC<React.SVGProps<SVGSVGElement>> = ({
  width = 32,
  height = 32,
  ...props
}) => (
  <svg
    viewBox="0 0 30 30"
    width={width}
    height={height}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M6.82641 29.3099V9.99945H0.408691V29.3098H6.82641V29.3099ZM3.61822 7.36391C5.85551 7.36391 7.24916 5.87984 7.24916 4.02682C7.20686 2.1326 5.85551 0.69043 3.66018 0.69043C1.46449 0.690488 0.0292969 2.13266 0.0292969 4.02688C0.0292969 5.8799 1.42219 7.36397 3.57598 7.36397L3.61822 7.36391ZM10.3784 29.3099C10.3784 29.3099 10.4626 11.8113 10.3784 9.99951H16.7971V12.7999H16.7545C17.5985 11.4822 19.119 9.54605 22.581 9.54605C26.8048 9.54605 29.9706 12.306 29.9706 18.2374V29.31H23.553V18.9794C23.553 16.3837 22.6244 14.6124 20.3012 14.6124C18.5285 14.6124 17.4721 15.8065 17.0081 16.9608C16.8384 17.3717 16.7971 17.9487 16.7971 18.5259V29.3099H10.3784Z"
      fill="currentColor"
    />
  </svg>
);
LinkedInIcon.displayName = 'LinkedInIcon';
