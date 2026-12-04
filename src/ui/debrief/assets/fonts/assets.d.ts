// Vite `?url` asset module declarations for bundled Rule Card font files
// (tsconfig.json does not include `vite/client`, task 13.3).
declare module '*.ttf?url' {
  const src: string;
  export default src;
}

declare module '*.woff2?url' {
  const src: string;
  export default src;
}
