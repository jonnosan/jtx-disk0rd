import type { ComponentChildren } from "preact";
import { called } from "../../device/protocol.js";
import { reportUrl } from "../../report.js";
import type { Model } from "../model.js";

declare const __PAGE_VERSION__: string;
const GH = "https://github.com/jonnosan/jtx-disk0rd";
const Out = ({ to, children }: { to: string; children: ComponentChildren }) => <a href={to} target="_blank" rel="noopener">{children}</a>;
export const pageNow = () => `disk0rd page ${__PAGE_VERSION__}`;
export const firmwareNow = (m: Model) => (m.firmware ? `${called(m.firmware.version)}${m.mode === "demo" ? ", demo unit" : ""}` : "no answer from a unit");
export const BugReport = ({ m, children = "report a bug" }: { m: Model; children?: ComponentChildren }) => <Out to={reportUrl(pageNow(), firmwareNow(m))}>{children}</Out>;
export const FirmwareSource = ({ children }: { children: ComponentChildren }) => <Out to={`${GH}/tree/main/firmware`}>{children}</Out>;
export const PageSource = ({ children }: { children: ComponentChildren }) => <Out to={GH}>{children}</Out>;
