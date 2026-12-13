declare module 'virtual:curio-example-code' {
  export const files: Record<string,string[]>;
  export const load: Record<string,()=>Promise<string>>;
}
