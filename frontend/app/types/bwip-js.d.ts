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
  const bwipjs: {
    toCanvas(canvas: HTMLCanvasElement, arg1: { bcid: string; eclevel: string; paddingwidth: number; paddingheight: number; text: string; scale: number; backgroundcolor: string; } | { bcid: string; height: number; includetext: boolean; textxalign: string; textsize: number; paddingwidth: number; paddingheight: number; text: string; scale: number; backgroundcolor: string; }): unknown; toSVG(opts: RenderOptions): string 
};
  export default bwipjs;
}
