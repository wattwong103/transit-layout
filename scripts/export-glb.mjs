import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

export async function exportGLB(scene) {
  // The binary exporter only needs Blob → ArrayBuffer from FileReader.
  globalThis.FileReader ??= class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer();
      this.onloadend();
    }
  };
  return Buffer.from(
    await new GLTFExporter().parseAsync(scene, { binary: true }),
  );
}
