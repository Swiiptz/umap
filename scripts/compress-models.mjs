import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import validator from "gltf-validator";

// Vite copies public/ into dist/. Only replace the output, never the originals.
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder,
});
// Meshopt may rotate a triangle's three indices, preserving winding and topology.
function sameTriangles(a,b) {
  if (a.length !== b.length || a.length % 3) return false;
  for (let i=0; i<a.length; i+=3) {
    if (![0,1,2].some(k => a[i] === b[i+k] && a[i+1] === b[i+(k+1)%3] && a[i+2] === b[i+(k+2)%3])) return false;
  }
  return true;
}
const bytes = a => Buffer.from(a.buffer,a.byteOffset,a.byteLength);

const root = "dist/models";
const models = (await readdir(root, {recursive:true})).filter(name => name.endsWith(".glb"));
let before = 0, after = 0, changed = 0;
for (const name of models) {
  const file = join(root, name);
  const source = await readFile(join("public/models", name));
  before += source.length;
  after += source.length;
  const json = JSON.parse(source.toString("utf8",20,20+source.readUInt32LE(12)));
  if (json.images?.some(image => image.uri && image.uri !== "Textures/colormap.png")) continue;
  const document = await io.read(join("public/models",name));
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const index = primitive.getIndices();
      if (index?.getArray() instanceof Uint8Array) index.setArray(new Uint16Array(index.getArray()));
    }
  }
  // Keep the original attributes, node names and hierarchy used by livingModels.
  document.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE});
  const packed = await io.writeBinary(document);
  if (packed.length >= source.length) continue;
  const unpacked = await io.readBinary(packed);
  const original = document.getRoot().listAccessors();
  const decoded = unpacked.getRoot().listAccessors();
  const indices = new Set(document.getRoot().listMeshes().flatMap(mesh =>
    mesh.listPrimitives().filter(p => p.getMode() === 4).map(p => p.getIndices())));
  if (original.length !== decoded.length || original.some((a,i) => {
    const x = a.getArray(), y = decoded[i].getArray();
    return !bytes(x).equals(bytes(y)) && !(indices.has(a) && sameTriangles(x,y));
  })) throw new Error("Échec du contrôle de géométrie pour " + name);
  const report = await validator.validateBytes(packed, {uri:name});
  if (report.issues.numErrors) { console.log(name,report.issues.messages.filter(m=>m.severity===0)[0].code); continue; }
  await writeFile(file, packed);
  after += packed.length - source.length;
  changed++;
}
console.log(`Meshopt · ${changed}/${models.length} modèles allégés · ${before} → ${after} octets`);
