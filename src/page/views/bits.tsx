import type { ComponentChildren } from "preact";
import { Untested as Label } from "jtx-panel-kit/app/Untested";
import type { Report } from "jtx-panel-kit/core/report";
import { called } from "../../device/protocol.js";
import { CLAIMS } from "../claims.js";
import type { Model } from "../model.js";

declare const __BUILD__: string;
export const REPO = "jonnosan/jtx-disk0rd", GH = `https://github.com/${REPO}`;
export const SOURCES = { firmware: `${GH}/tree/main/firmware`, page: GH, notes: "https://github.com/jonnosan/jtx-undocumented-midi-details/tree/main/kordbot" };
export const pageNow = `disk0rd page ${__BUILD__}`;
export const firmwareNow = (m: Model) => (m.firmware ? `${called(m.firmware.version)}${m.mode === "demo" ? ", demo unit" : ""}` : "no answer from a unit");
export const reportOf = (m: Model): Report => ({ repo: REPO, page: pageNow, firmware: firmwareNow(m) });
export const Out = ({ to, children }: { to: string; children: ComponentChildren }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
export const Untested = ({ of }: { of: keyof typeof CLAIMS }) => <Label of={CLAIMS[of]} />;
