/** disk0rd made from the maker's file: firmware/patch.json as the kit's recipe. All in the browser; nothing is uploaded and nothing of the maker's is shipped. */
import { fromHex, sha256 } from "jtx-panel-kit/files/bytes";
import { build, type Recipe, RecipeError } from "jtx-panel-kit/install/recipe";
export { fromHex, sha256 };

export interface Patch {
  version: number;
  maker: { name: string; size: number; sha256: string };
  result: { size: number; sha256: string };
  /** [offset, our bytes in hex]. Between the maker's last byte and ours the file is filled with FF. */
  edits: [number, string][];
}
export class PatchError extends Error {}
/** The chip starts here; no version of ours writes it. */
export const FIRST_SECTOR = 0x4000;

export async function apply(patch: Patch, maker: Uint8Array): Promise<Uint8Array> {
  if (maker.length !== patch.maker.size || (await sha256(maker)) !== patch.maker.sha256) throw new PatchError(`This isn't ${patch.maker.name}.`);
  const recipe: Recipe = { version: String(patch.version), stock: patch.maker.sha256, result: patch.result.sha256, length: patch.result.size, edits: patch.edits.map(([at, now]) => ({ at, now })) };
  try {
    return await build(maker, recipe, { length: patch.maker.size, keep: [[0, FIRST_SECTOR]] });
  } catch (e) {
    throw e instanceof RecipeError ? new PatchError("The finished file isn't what it should be. Nothing has been written anywhere.") : e;
  }
}
