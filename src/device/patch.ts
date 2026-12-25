/** The maker's file, checked, with our bytes put in, checked again. All in the browser; nothing is uploaded and nothing of the maker's is shipped. */
export interface Patch {
  version: number;
  maker: { name: string; size: number; sha256: string };
  result: { size: number; sha256: string };
  /** [offset, our bytes in hex]. Between the maker's last byte and ours the file is filled with FF. */
  edits: [number, string][];
}
export class PatchError extends Error {}

export const sha256 = async (d: Uint8Array) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", d as BufferSource)), (b) => b.toString(16).padStart(2, "0")).join("");

export const fromHex = (h: string) => Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16));

export async function apply(patch: Patch, maker: Uint8Array): Promise<Uint8Array> {
  if (maker.length !== patch.maker.size || (await sha256(maker)) !== patch.maker.sha256)
    throw new PatchError(`This isn't ${patch.maker.name}.`);
  const out = new Uint8Array(patch.result.size).fill(0xff);
  out.set(maker);
  for (const [at, hex] of patch.edits) {
    const ours = fromHex(hex);
    if (at < 0 || at + ours.length > out.length) throw new PatchError("The patch doesn't fit the file.");
    out.set(ours, at);
  }
  if ((await sha256(out)) !== patch.result.sha256) throw new PatchError("The finished file isn't what it should be. Nothing has been written anywhere.");
  return out;
}
