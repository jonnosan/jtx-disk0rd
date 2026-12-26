import type { Model } from "../model.js";
import { BugReport, FirmwareSource } from "./Links.js";

export function Help({ m, version, firmware }: { m: Model; version: string; firmware: () => void }) {
  const a = (href: string, t: string) => <a href={href} rel="noopener">{t}</a>;
  return (
    <>
      <h2>Start</h2>
      <ul><li><b>With no KordBot:</b> press "Start the demo unit". Everything on the page works on it but sound; its card is a pretend one.</li>
        <li><b>With yours:</b> a USB cable from the KordBot to a computer, Chrome or Edge, "Connect my KordBot", and allow MIDI. It needs disk0rd on it (<button class="link" onClick={firmware}>Firmware</button>). Firefox may work; it hasn't been tried.</li>
        <li><b>First things to do:</b> press F2 on the panel; flip the knob banks with the arrow keys − and +; drag E5 up and watch the name's value.</li></ul>
      <h2>Controls</h2>
      <ul><li><b>Keys and pads:</b> click or tap; they stay down as long as you hold them. Shift+click holds SHIFT, ALT or X down until you press it again.</li>
        <li><b>Knobs:</b> drag up or down, or give one the focus and use the arrow keys or the wheel. Click to press.</li>
        <li><b>Let go:</b> releases everything the page holds. It also happens when the tab closes or the connection goes.</li>
        <li><b>Dimmed:</b> the unit doesn't answer, or can't do that just now; the bar at the top says which.</li></ul>
      <h2>The KordBot with disk0rd</h2>
      <p>It is the maker's KordBot+ firmware with an addition. One thing goes: the maker's update files (<code>.upf</code>) on the card no longer work; update over USB. New: this page; cards that used to stop it at the start no longer do; a card put in while it is on is taken up by itself; SysEx files sent from the card and caught onto it, from this page or on the KordBot itself; the name and MIDI channel of the knob bank on the f2 page. If you start it without a card and put one in later, your last session on that card is kept as <code>state/kept01.kbs</code> before a new one is saved over it (then <code>kept02.kbs</code> and so on; delete the ones you don't need, for after 99 of them it stops saving).</p>
      <p>New in v0.13: about 30 faults of the maker's firmware put right. The ones you are most likely to have met: notes that hang when you change track or page with a key held; Diatonic scales that played chords of C major; notes played in the count-in that all landed on step 1; pads wiped by opening a file in MIDI Tools; a track's channel that wasn't saved; "USB Drive" that hung without a card. Three things to know: pads and tracks stored from the Diatonic page in most of the later scales now play other chords; a song always opens with a full drum mix; and Start and Stop from an outside clock are passed on. <a href="https://github.com/jonnosan/jtx-disk0rd/blob/main/firmware/README.md#disk0rd-v013-against-islas-build" target="_blank" rel="noreferrer">The whole list</a>.</p>
      <p>Since v0.12: a card that is put in or pulled out while the KordBot is on, or whose contact is bad, no longer makes it stand still, and is taken up again by itself. A very bad card can still hold it up for a minute or so.</p>
      <p>Since v0.11: the tempo is the one you set. With the maker's firmware the notes run a little fast at most tempos (set to 124, they play at 125), the MIDI clock runs slow while the sequencer plays (0.8% with a pattern of 16 steps), and after a session is opened the clock keeps its old tempo. So music made at such a tempo now plays up to 2% slower than before. Opening a session also sets the KordBot's own tempo, as its knob does.</p>
      <h2>SysEx without a computer</h2>
      <p>On the KordBot press f4, go to MIDI Tools, push E1, then press f2. E1 goes through the files, E2 chooses where they are sent: DIN, USB or both.</p>
      <ul><li><b>f1</b> sends the marked file. <b>X</b> stops it.</li><li><b>f2</b> catches a dump from DIN or USB, whichever begins first: start it on the other device within a minute. It ends two seconds after the last message, and is saved under a new name.</li>
        <li>A dump that came in damaged or was stopped is kept as <code>.BAD</code>, never as a good file. One that the card can't take stays in memory: put in another card and save it from there. Don't open MIDI Tools, a chord set or a file before that, they use the same memory.</li><li><b>X</b> goes back. While a dump is awaited the KordBot sends no MIDI of its own.</li><li>While the KordBot itself sends a long file to USB, this page gets no answers and may say so; it goes on by itself.</li></ul>
      <h2>Limits</h2>
      <ul><li>If the card ever gives an error, copy its files to a computer and format it. Don't just delete a file named <code>CATCH00.TMP</code> (or 01, 02 …) there: after an error it can share its place on the card with a good file.</li><li>The touch strip can't be played from the page.</li><li>Of the card, the page sees only the folder SYX.</li><li>It is made for the firmware of 5 October 2026 only.</li><li>The page can't hear what other devices send to the KordBot.</li></ul>
      <h2>Nothing happens?</h2>
      <ol><li>The maker's firmware never answers this page: see <button class="link" onClick={firmware}>Firmware</button>.</li><li>The wrong port: choose the KordBot's own for both directions.</li><li>A cable that only carries power.</li><li>Another program has the port, on Windows above all: close it.</li></ol>
      <p>Still stuck, or something is wrong? <BugReport m={m}>Report a bug</BugReport> on GitHub (it needs a free account there). The form opens with this page's version, the firmware and your browser filled in; please add the MIDI log.</p>
      <h2>Credits</h2>
      <ul><li>Made by Jonno Downes with Claude Code. MIT licence. Our firmware's source, with its build script, is <FirmwareSource>on GitHub</FirmwareSource>.</li>
        <li>The KordBot and its firmware are the work of {a("https://islaelectronics.com/", "ISLA Electronics")}. This is an independent project, not made or endorsed by them; none of their code is in this page. KordBot is their name.</li>
        <li>{a("https://github.com/devanlai/webdfu", "webdfu")} by Devan Lai (ISC) showed that a browser can use this chip's update mode.</li>
        <li>{a("https://preactjs.com/", "Preact")} (MIT), {a("https://github.com/jonnosan/jtx-panel-kit", "jtx-panel-kit")} (MIT).</li></ul>
      <h2>Privacy</h2>
      <p>The page sends nothing anywhere (Report a bug opens GitHub, where you see what you send). Your knob banks, chord banks and the names of the MIDI ports you chose are kept in this browser. Files you choose stay on your computer.</p>
      <p class="muted">Page version {version}.</p>
    </>
  );
}
