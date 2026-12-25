export function Help({ version, firmware }: { version: string; firmware: () => void }) {
  const a = (href: string, t: string) => <a href={href} rel="noopener">{t}</a>;
  return (
    <>
      <h2>Start</h2>
      <ul><li><b>With no KordBot:</b> press "Start the demo unit". Everything on the page works on it but the SD card and sound.</li>
        <li><b>With yours:</b> a USB cable from the KordBot to a computer, Chrome or Edge, "Connect my KordBot", and allow MIDI. It needs disk0rd on it (<button class="link" onClick={firmware}>Firmware</button>). Firefox may work; it hasn't been tried.</li>
        <li><b>First things to do:</b> press F2 on the panel; flip the knob banks with the arrow keys − and +; drag E5 up and watch the name's value.</li></ul>
      <h2>Controls</h2>
      <ul><li><b>Keys and pads:</b> click or tap; they stay down as long as you hold them. Shift+click holds SHIFT, ALT or X down until you press it again.</li>
        <li><b>Knobs:</b> drag up or down, or give one the focus and use the arrow keys or the wheel. Click to press.</li>
        <li><b>Let go:</b> releases everything the page holds. It also happens when the tab closes or the connection goes.</li>
        <li><b>Dimmed:</b> the unit doesn't answer, or can't do that just now; the bar at the top says which.</li></ul>
      <h2>The KordBot with disk0rd</h2>
      <p>It is the maker's KordBot+ firmware with an addition. One thing goes: the maker's update files (<code>.upf</code>) on the card no longer work; update over USB. New: this page; cards that used to stop it at the start no longer do; a card put in while it is on is taken up by itself; SysEx files sent from the card and caught onto it. If you start it without a card and put one in later, your last session on that card is kept as <code>state/kept01.kbs</code> before a new one is saved over it (then <code>kept02.kbs</code> and so on; delete the ones you don't need, for after 99 of them it stops saving).</p>
      <h2>Limits</h2>
      <ul><li>The touch strip can't be played from the page.</li><li>The page can't list the card's files or edit chord banks.</li><li>It is made for the firmware of 5 October 2026 only.</li><li>The page can't hear what other devices send to the KordBot.</li></ul>
      <h2>Nothing happens?</h2>
      <ol><li>The maker's firmware never answers this page: see <button class="link" onClick={firmware}>Firmware</button>.</li><li>The wrong port: choose the KordBot's own for both directions.</li><li>A cable that only carries power.</li><li>Another program has the port, on Windows above all: close it.</li></ol>
      <h2>Credits</h2>
      <ul><li>Made by Jonno with Claude Code. MIT licence.</li>
        <li>The KordBot and its firmware are the work of {a("https://islaelectronics.com/", "ISLA Electronics")}. This is an independent project, not made or endorsed by them; none of their code is in this page. KordBot is their name.</li>
        <li>{a("https://github.com/devanlai/webdfu", "webdfu")} by Devan Lai (ISC) showed that a browser can use this chip's update mode.</li>
        <li>{a("https://preactjs.com/", "Preact")} (MIT), {a("https://github.com/jonnosan/jtx-panel-kit", "jtx-panel-kit")} (MIT).</li></ul>
      <h2>Privacy</h2>
      <p>The page sends nothing anywhere. Your knob banks and the names of the MIDI ports you chose are kept in this browser. Files you choose stay on your computer.</p>
      <p class="muted">Page version {version}.</p>
    </>
  );
}
