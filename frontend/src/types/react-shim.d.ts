declare module 'react';
declare module 'react-dom/client';

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
