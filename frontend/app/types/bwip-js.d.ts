// Shim tipe opsional: bwip-js memakai kondisi "browser"/"node" pada exports, yang tidak selalu
// dikenali TypeScript. Shim ini hanya mendeklarasikan fungsi yang dipakai di useLabelCode.ts.
declare module "bwip-js" {
  interface RenderOptions {
    bcid: string;
    text: string;
    scale?: number;
    height?: number;
    eclevel?: string;
    includetext?: boolean;
    paddingwidth?: number;
    paddingheight?: number;
    [key: string]: unknown;
  }
  const bwipjs: { toSVG(opts: RenderOptions): string };
  export default bwipjs;
}
