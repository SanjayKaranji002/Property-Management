/// <reference types="vite/client" />
// Vite asset imports used by the client (e.g. "file?url").
declare module "*?url" {
  const src: string;
  export default src;
}
