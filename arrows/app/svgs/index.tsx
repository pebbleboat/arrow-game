import React from 'react';
import Svg, {Path} from 'react-native-svg';

export function SvgHome(props: any) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={25}
      height={25}
      viewBox="0 0 25 25"
      fill="none"
      {...props}>
      <Path d="M21.33 8.26l-6.55-5.24C13.5 2 11.5 1.99 10.23 3.01L3.68 8.26c-.94.75-1.51 2.25-1.31 3.43l1.26 7.54c.29 1.69 1.86 3.02 3.57 3.02h10.6c1.69 0 3.29-1.36 3.58-3.03l1.26-7.54c.18-1.17-.39-2.67-1.31-3.42zm-8.08 9.99c0 .41-.34.75-.75.75s-.75-.34-.75-.75v-3c0-.41.34-.75.75-.75s.75.34.75.75v3z" />
    </Svg>
  );
}
export function SvgPassword(props: any) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={12}
      height={14}
      viewBox="0 0 12 14"
      fill="none"
      {...props}>
     <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d= "M6.25.335A3.538 3.538 0 019.78 3.869v1.05a3.033 3.033 0 012.035 2.862v2.859a3.031 3.031 0 01-3.028 3.028H3.694A3.031 3.031 0 01.666 10.64V7.78c0-1.321.851-2.448 2.034-2.86V3.869a3.519 3.519 0 011.046-2.51C4.416.694 5.302.309 6.249.335zm2.538 5.418H3.694A2.03 2.03 0 001.666 7.78v2.859a2.03 2.03 0 002.028 2.028h5.094a2.03 2.03 0 002.028-2.028V7.78a2.03 2.03 0 00-2.028-2.027zM6.241 7.97a.5.5 0 01.5.5v1.48a.5.5 0 01-1 0V8.47a.5.5 0 01.5-.5zm.006-6.635h-.01c-.676 0-1.308.26-1.786.734a2.512 2.512 0 00-.75 1.788l-.001.895h5.08l.001-.883a2.537 2.537 0 00-2.534-2.534z"
      />
    </Svg>
  );
}
export function SvgEmail(props: any) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={15}
      height={14}
      viewBox="0 0 15 14"
      fill="none"
      {...props}>
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11.105.333C13.325.333 15 2.145 15 4.547v4.579c0 1.229-.434 2.34-1.224 3.128-.709.706-1.628 1.08-2.659 1.08H4.547c-1.028 0-1.947-.374-2.656-1.08-.79-.788-1.225-1.9-1.225-3.128v-4.58C.666 2.146 2.34.334 4.56.334h6.545zm0 1H4.56c-1.677 0-2.894 1.352-2.894 3.214v4.579c0 .962.33 1.82.93 2.419.518.517 1.193.789 1.953.789h6.556c.002-.002.007 0 .011 0 .76 0 1.435-.272 1.953-.79.6-.597.93-1.457.93-2.418v-4.58c0-1.861-1.217-3.213-2.894-3.213zm1.051 3.086a.5.5 0 01-.073.704L9.121 7.53a2.028 2.028 0 01-2.533.004l-2.99-2.411a.5.5 0 01.627-.779l2.988 2.408a1.03 1.03 0 001.282-.002l2.957-2.404a.5.5 0 01.704.072z"
      />
    </Svg>
  );
}
export function SvgSearch(props: any) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={18}
      height={18}
      viewBox="0 0 18 18"
      fill="none"
      {...props}>
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.782.666c4.475 0 8.115 3.64 8.115 8.115 0 2.111-.81 4.037-2.136 5.482l2.609 2.604a.624.624 0 11-.884.885l-2.64-2.633a8.076 8.076 0 01-5.064 1.778c-4.475 0-8.116-3.641-8.116-8.116S4.306.666 8.782.666zm0 1.25a6.873 6.873 0 00-6.866 6.865 6.874 6.874 0 006.866 6.866 6.874 6.874 0 006.865-6.866 6.873 6.873 0 00-6.865-6.865z"
      />
    </Svg>
  );
}
export function SvgArrow(props: any) {
  return (
    <Svg
      xmlns="http://www.w3.org/2000/svg"
      width={24}
      height={25}
      viewBox="0 0 24 25"
      fill="none"
      {...props}>
      <Path
        d="M15 20.848l-6.52-6.52c-.77-.77-.77-2.03 0-2.8L15 5.008"
        strokeWidth={1.5}
        strokeMiterlimit={10}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgArrowUp({color = '#22303E', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M12 4L12 20M12 4L6 10M12 4L18 10"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgArrowDown({color = '#22303E', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M12 20L12 4M12 20L6 14M12 20L18 14"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgArrowLeft({color = '#22303E', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M4 12L20 12M4 12L10 6M4 12L10 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgArrowRight({color = '#22303E', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M20 12L4 12M20 12L14 6M20 12L14 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgHeart({color = '#FFB82D', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={color}
      />
    </Svg>
  );
}

export function SvgChevronLeft({color = '#6C7FD8', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M15 5L8 12L15 19"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgRestart({color = '#6C7FD8', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M4 12a8 8 0 108-8 8 8 0 00-5.7 2.4L4 8.7"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M4 4v4.7h4.7"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SvgHint({color = '#6C7FD8', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"
        fill={color}
      />
      <Path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" fill={color} />
    </Svg>
  );
}

export function SvgGrid({color = '#6C7FD8', ...props}: any) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M9 3v18M15 3v18M3 9h18M3 15h18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
