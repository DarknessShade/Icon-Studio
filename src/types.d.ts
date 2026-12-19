/// <reference types="vite/client" />
declare module 'svg-points' {
  export function toPath(shape: Record<string, string | number>): string
}
