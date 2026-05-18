import { build } from "esbuild";
import glob from "tiny-glob";
import pkg from "./package.json";

async function run() {
  const entryPoints = await glob("src/**/*.ts");

  build({
    entryPoints,
    logLevel: "verbose",
    outdir: "build",
    bundle: true,
    minify: true,
    platform: "node",
    format: "cjs",
    sourcemap: true,
    external: Object.keys(pkg.dependencies),
    tsconfig: "./tsconfig.json",
  });
}

run();
