import { useState } from "preact/hooks";
import { CAN, PORT } from "../../device/protocol.js";
import type { Model } from "../model.js";
type Ports = 1 | 2 | 3;
export function Sysex({ m }: { m: Model }) {
  const [name, setName] = useState(""), [ports, setPorts] = useState<Ports>(PORT.din);
  const busy = !!m.session?.status.busy, can = m.linked && !!m.firmware && (m.firmware.can & CAN.librarian) !== 0, ok = /^[ -.0-9;-[\]-~]{1,40}$/.test(name);
  return (
    <>
      <h2>SysEx files on its card</h2>
      <p>The KordBot can send a SysEx file from its card to another device, or catch a dump from one onto the card. The computer only gives the word.</p>
      <label class="pick">Through<select value={ports} onChange={(e) => setPorts(Number(e.currentTarget.value) as Ports)}><option value={PORT.din}>the MIDI sockets</option><option value={PORT.usb}>USB</option><option value={PORT.both}>both</option></select></label>
      <h3>Send</h3>
      <p>The file must be in a folder named <code>SYX</code> on the card. The page can't list the card yet: type the name as it is there. <b>Don't send firmware updates:</b> only those of the Alesis SR-18 and the KordBot's own are recognised and refused.</p>
      <div class="row"><input id="sx-name" aria-label="File name" placeholder="BANK1.SYX" value={name} maxLength={40} onInput={(e) => setName(e.currentTarget.value)} /><button id="sx-send" class="main" disabled={!can || busy || !ok} onClick={() => void m.library({ op: "send", name, ports })}>Send it</button></div>
      <h3>Catch</h3>
      <p>Press the button, then start the dump on the other device. It ends two seconds after the last message, and is saved in the same folder under a new name.</p>
      <div class="row"><button id="sx-catch" disabled={!can || busy} onClick={() => void m.library({ op: "catch", ports, quiet: 20 })}>Catch a dump</button><button disabled={!busy || !m.linked} onClick={() => m.cancel()}>Cancel</button></div>
      {m.unsaved && <div class="unknown"><p><b>The dump it caught isn't on the card yet.</b> It is still in the KordBot's memory, until it is switched off. Until it is saved or forgotten, nothing else can be sent or caught.</p>
        <div class="row"><button id="sx-save" class="main" disabled={!can || busy} onClick={() => void m.library({ op: "save" })}>Save it again</button><button id="sx-forget" disabled={!can || busy} onClick={() => void m.library({ op: "forget" })}>Forget it</button></div></div>}
      {m.linked && m.firmware && m.firmware.version < 8 && <p class="unknown" id="sx-old"><b>This KordBot has disk0rd v0.{m.firmware.version}: update it before you catch dumps from a computer.</b> It loses at least a byte of nearly every message longer than 750 bytes that a Mac sends over USB, and says nothing of it. Sending, and dumps into the MIDI socket, aren't affected.</p>}
      {!can && <p class="unknown">Connect a KordBot with disk0rd on it, or start the demo unit.</p>}
      {m.mode === "demo" && <p class="muted">The demo unit has no card, so it says so.</p>}
    </>
  );
}
