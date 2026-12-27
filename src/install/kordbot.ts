/** Putting firmware on a KordBot in update mode, and taking it off again. The order is the one used on our own unit:
 *   1. read all of the flash twice: that is the owner's backup, and nothing is written without it;
 *   2. the application (0x08008000 on), read back and compared;
 *   3. only then the boot loader's one sector that differs (0x08004000), read back and compared.
 *  The boot loader's first sector and the settings bytes of the chip are never written. The chip's own update mode is in ROM: whatever goes wrong here, the
 *  pinhole button still leads to it. Every step looks at what is in the unit first, so a job that broke off is finished by doing it again. */
import { same, sha256 } from "jtx-panel-kit/files/bytes";
import { readTwice, type Sector } from "jtx-panel-kit/install/dfu";

export const FLASH = 0x08000000, SIZE = 0x100000, APP = 0x8000, LOADER_SECTOR = 0x4000;
/** `begun`: the unit may have been changed by then, so that it won't start until the job is done again. */
export class InstallError extends Error {
  constructor(message: string, readonly begun = false) {
    super(message);
    this.name = "InstallError";
  }
}
export interface Chip {
  read(at: number, size: number, tell?: (done: number) => void): Promise<Uint8Array>;
  erase(at: number): Promise<void>;
  write(at: number, data: Uint8Array, tell?: (done: number) => void): Promise<void>;
}
const AGAIN = "The KordBot won't start until it is finished: go back to update mode, and do it again from there.";
export type Step = "backup" | "check" | "erase" | "write" | "verify" | "loader";
export type Tell = (step: Step, done: number, of: number) => void;

/** The STM32F405's 1 MB, the only chip this is for. */
export function rightChip(s: readonly Sector[]) {
  const sizes = [16, 16, 16, 16, 64, ...Array<number>(7).fill(128)].map((k) => k * 1024);
  let at = FLASH;
  return s.length === sizes.length && sizes.every((n, i) => { const ok = s[i]!.at === at && s[i]!.size === n; at += n; return ok; });
}

const words = (e: unknown) => (e instanceof Error ? e.message.replace(/\.$/, "") : String(e));
export async function backup(chip: Chip, tell: Tell = () => undefined): Promise<Uint8Array> {
  let all: Uint8Array | null;
  try { all = await readTwice(chip, FLASH, SIZE, (d, of) => tell("backup", d, of)); } catch (e) { throw new InstallError(`The reading broke off (${words(e)}). Nothing was written. Find it again.`); }
  if (!all) throw new InstallError("Two readings of the unit differ, so there is no safe backup. Nothing was written. Try another cable or USB port.");
  return all;
}

/** `near`: the maker's code with ours put into it, but not this version of ours, or a job that broke off near its end. `other`: another firmware, or a job
 *  that broke off earlier; the two can't always be told apart, so the page names both. */
export type Found = "maker" | "ours" | "near" | "other";
/** Places in the maker's code that versions of ours before this one changed and this one doesn't: 0.6 to 0.8. */
const EARLIER = [[0x74a4c, 4]] as const;
/** What a unit holds. `edits`: where our bytes go in the maker's code, and how many. They differ a little from version to version, so a few bytes round each don't count. */
export function whatIs(flash: Uint8Array, maker: Uint8Array, ours: Uint8Array, edits: readonly (readonly [at: number, length: number])[]): Found {
  const holds = (image: Uint8Array) => same(flash.subarray(0, image.length), image);
  if (holds(maker)) return flash.subarray(maker.length).every((v) => v === 0xff) ? "maker" : "near";
  if (holds(ours)) return "ours";
  const ground = maker.slice();
  for (const [at, length] of [...edits, ...EARLIER]) for (let k = Math.max(0, at - 4); k < Math.min(at + Math.max(length + 4, 8), maker.length); k++) ground[k] = flash[k]!;
  return holds(ground) ? "near" : "other";
}

/** Says of every accident whether anything had been changed by then. */
export async function install(chip: Chip, sectors: readonly Sector[], image: Uint8Array, want: string, loaders: readonly Uint8Array[], tell: Tell = () => undefined): Promise<void> {
  const begun = { yes: false };
  try { await put(chip, sectors, image, want, loaders, tell, begun); } catch (e) {
    if (e instanceof InstallError) throw new InstallError(e.message, begun.yes);
    throw new InstallError(begun.yes ? `The write broke off (${words(e)}). ${AGAIN}` : `It broke off (${words(e)}) before anything was written.`, begun.yes);
  }
}
/** Writes `image` (its SHA-256 is asked for again here). `loaders`: the boot loaders this may meet, the maker's and ours. */
async function put(chip: Chip, sectors: readonly Sector[], image: Uint8Array, want: string, loaders: readonly Uint8Array[], tell: Tell, begun: { yes: boolean }): Promise<void> {
  if (!rightChip(sectors)) throw new InstallError("This isn't a KordBot's chip. Nothing was written.");
  if (image.length <= APP || image.length > SIZE || (await sha256(image)) !== want) throw new InstallError("The file to write isn't whole. Nothing was written.");
  const target = image.subarray(0, APP);
  if (!loaders.some((l) => same(l, target))) throw new InstallError("The file's start-up part isn't one this page knows. Nothing was written.");
  const there = await chip.read(FLASH, APP, (d) => tell("check", d, APP));
  // the second sector may be half written by a job that broke off; the first never is, by anything of ours
  if (!loaders.some((l) => same(l.subarray(0, LOADER_SECTOR), there.subarray(0, LOADER_SECTOR)))) throw new InstallError("The unit's start-up part isn't a KordBot's of 5 October 2026. Nothing was written.");
  const app = image.subarray(APP), uses = sectors.filter((s) => s.at >= FLASH + APP && s.at < FLASH + image.length);
  let n = 0;
  begun.yes = true;
  for (const s of uses) { await chip.erase(s.at); tell("erase", ++n, uses.length); }
  await chip.write(FLASH + APP, app, (d) => tell("write", d, app.length));
  if (!same(await chip.read(FLASH + APP, app.length, (d) => tell("verify", d, app.length)), app)) throw new InstallError(`What is in the unit isn't what was sent. ${AGAIN}`);
  if (same(there, target)) return;
  const part = image.subarray(LOADER_SECTOR, APP);
  tell("loader", 0, 1);
  await chip.erase(FLASH + LOADER_SECTOR);
  await chip.write(FLASH + LOADER_SECTOR, part);
  if (!same(await chip.read(FLASH, APP), target)) throw new InstallError(`The start-up part didn't go in right. ${AGAIN}`);
  tell("loader", 1, 1);
}
