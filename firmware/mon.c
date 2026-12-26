/* disk0rd: what we add to the KordBot+ firmware of 5 October 2026 for the ISLA KordBot. All of it is our own code; build.py puts it behind the maker's in their
   file and changes the few places of theirs that lead here. MIT licence. The addresses are the maker's functions and variables, found by reading their file.
   Tried on one real KordBot; at your own risk.
   Messages: F0 7D 4B 42 <op> <payload> F7. Numbers are septets, most significant first; bytes of data go as two nibbles.
     50 PEEK addr[5] len[2] -> 51 nibbles      52 POKE addr[5] len[2] nibbles -> 53 crc
     54 CALL fn[5] arg[5] x 0 to 4 -> 55 nibbles of r0      56 CRC addr[5] len[5], up to 64 KB -> 57 nibbles      00 PING -> 01 "KB" version      7F refused: op, why
     70 SCREEN again[1] -> 71 nothing when it is all told, or x[2] y[2] w[2] h[2] and its pixels, row by row.
        One piece of what has changed since it was last told; `again` 1: everything. Pixels: 0rrrrrg ggggbbb is one pixel of a colour, which takes the
        next of 8 places (from 0 on, round and round, empty at each piece); 1pppnnn: n more pixels of place p; n 0: length[1], or 0 length[2]
     72 KEY key velocity (0: up) -> 73      74 TAP key -> 73      76 KNOB knob kind (0 turn, 1 click, 2 down, 3 up) steps[1] (64 is none, 8 at most each way) -> 73
        what is held is let go when no request has come for 3 seconds
     78 STATE -> 79 changed[1] playing[1] lights[5] lights[5] pads[3]
     60 SEND ports name (ASCII, a file in /SYX) -> 61 result messages[2] bytes[4]
     62 CATCH ports quiet[1] (tenths of a second that end a dump) -> 63 result messages[2] bytes[4] name
     65 is sent when CATCH is listening: start the dump then. A cancelled or damaged dump is saved as .BAD
     The card's SYX folder, for the computer. Whole files, through memory, with a checksum at both ends; a name that is there is never written over:
     68 LIST skip[2] -> 69 result size[5] name (no name: that was all)
     6A FETCH name -> 6B result size[5] crc     6C READ at[5] len[2], up to 256 -> 6D nibbles
     58 STORE size[5] name -> 59 result         5A WRITE at[5] nibbles, up to 512 bytes -> 5B crc         5C COMMIT crc -> 59 result
     66 SAVE AGAIN what the last CATCH couldn't save -> 63      67 FORGET it -> 63
     64 CANCEL, taken at any time.   ports: 1 USB, 2 DIN.   Results: the R_ list below.
   The receive hook runs in the USB interrupt and only collects bytes; everything else runs in the main loop. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
/* the maker's functions: build.py takes the address from the name */
int fw_0802C6D0(u8 *, u32);
void fw_08021AD4(void);
int fw_0802C5B0(const u8 *, u32, u32, u32);
void fw_0800B81C(void);
void fw_0802DDF0(void);
void fw_0800AEA4(void);
int fw_0802741C(u32);
void fw_0807A428(u32, const u8 *, u32);
void fw_08027354(u32, u32);
void fw_0800AE7C(u32);
void fw_0801EE00(void);
void fw_0802150C(u32);
void fw_080273AC(u32);
void fw_0801EDAC(u32);
u32 fw_08032D40(void *, const char *, u32);
u32 fw_08032EC8(void *, volatile u8 *, u32, u32 *);
u32 fw_0803305C(void *, volatile u8 *, u32, u32 *);
u32 fw_0807995A(void *);
u32 fw_0800B808(const char *);
u32 fw_0800DB4C(const char *, const char *);
void fw_0807A28C(const char *);
void fw_0807A23C(const char *);
u32 fw_0802DF28(void);
u32 fw_0801F714(void);
void fw_0800B660(void);
void fw_0800AEE8(u32, u32, u32);
void fw_080170EC(u32, u32, int);
void fw_08009014(void *, const int *, const u8 *);
void fw_0802DD54(u32);
void fw_0802DDB8(u32);
u32 fw_08010AC4(const char *);
void fw_08016A7C(u32);
u32 fw_080305DC(u32);
u32 fw_080307E0(u32);
int fw_08030FCC(u8, u8 *, u32, u16);
int fw_080310B8(u8, u8 *, u32, u16);
int fw_0802CB10(void *, u32, void *);
void fw_0802CAC8(void *);
void fw_080290C8(void);
void fw_08029730(void);
u32 fw_08027C70(void *);
void fw_08027CAC(const void *);
void fw_0801E914(void);
u32 fw_080329F4(void *, const char *);
u32 fw_080325C8(void *, void *);
u32 fw_08079938(void *);
u32 fw_0800E148(void);
u32 fw_0806BDFC(u32);
void fw_080764DC(u32, u32);
void fw_080764C0(u32, u32);
void fw_08035C34(u32, int, int);
void fw_08035C80(u32, int);
void fw_0807662C(u32, u32);
void fw_0806CEE0(u32, const char *);
void fw_08037E0C(u32, u32);
void fw_08037EB4(u32, u32);
u32 fw_0800DBD8(void);
u32 fw_0800DC28(void);
u32 fw_0803648C(u32);
void fw_0803AC2C(u32);
void fw_08035D40(u32, int, int);
void fw_0803B3A4(u32, u32, u32);
void fw_0803B3CC(u32, u32, u32);
void fw_0806CD40(u32, u32);
void fw_0803BBD4(u32);
u32 fw_0800DBEC(void);
u32 fw_0800DB9C(void);
u32 fw_0800DBC4(void);
void fw_0801C3C8(u8 *);
void fw_080205A4(u32);
void fw_0800B064(u32, u32);
void fw_0801C964(void);
void fw_0801D638(u32, u32);
void fw_0801B16C(u32, u32, int, u32);
u32 fw_0801DB58(u32);
u32 fw_08020E70(u32);
#define MS      (*(volatile u32 *)0x2001210C)
#define OLD_RX  fw_0802C6D0          /* the stock handler: notes, and F0 7D 42 4F F7 */
#define OLD_MAIN fw_08021AD4
#define USB_PUT fw_0802C5B0      /* 0, or 2: no room */
#define CAP 0x720
typedef struct {
  u32 magic; volatile u32 n, ready; u32 open;
  volatile u32 gate;                                      /* GATE: what the stock code sends is held back (held()) */
  u32 spare;
  volatile u32 job, holds, torn, lost;                          /* job: SEND or CATCH, not a mere reply */
  struct { u8 port, m[3]; } hold[128];
  volatile u32 cancel, match;
  volatile u32 catching, from, len, msgs, inside, bad, last, sum, status, slip; /* catching: ports; from: the one that began */
  volatile u32 dirty[30];                                 /* the screen in pieces of 16 x 8: a word a row, a bit a piece */
  u32 begun, ours, tries, tried, was;                           /* it started without a card; a card put in later: at most 3 tries; one was in at the last pass */
  u32 down[3], knobs, asked;                              /* keys and knobs held for the host; when it last asked */
  volatile u32 pre, skip, dropped;                        /* a request of ours on USB while a dump is awaited there: seen so far, being skipped, was skipped */
  u32 got, put;                                           /* bytes of BUF that are a file on its way to the computer, or from it */
  u32 label[2], line; char shown[16];                     /* the bank's name and channel on the screen */
  u32 info[8]; char lfn[0x84], put_name[44], tmp[24];
  __attribute__((aligned(16))) u32 fil[0x230 / 4]; u32 count; char path[64], path2[64];
  __attribute__((aligned(16))) u8 msg[CAP];
} S;
_Static_assert(sizeof(S) <= 0xE00, "the host's scratch begins there");
#define ST ((S *)0x6407E000)                              /* the unused end of the external RAM: 8 KB; the host's scratch is behind it */
#define BUF ((volatile u8 *)0x64065730)                   /* MIDI Tools' buffers, and what is free behind them */
#define BUF_SIZE (0x6407E000 - 0x64065730)
#define CHORD_SETS (*(volatile unsigned short *)0x20013B04)       /* how many entries of the expansion pack's index lie at 0x640732F8, in our buffer */
#define CHORD_CATEGORY (*(volatile unsigned short *)0x200003DC)   /* the one it is for; 0xFFFF: none, so that any choice reads the index again */
#define CHORD_SETS_AT (0x640732F8 - 0x64065730)
/* The SysEx pages' state: the 2 KB of core-coupled RAM behind LVGL's memory, which nothing of the stock code uses (looked at on the unit); its last 16 bytes are
   the boot loader's */
typedef struct { u32 open, want, root, mine, count, top, sel, port, acc1, acc2, at, total, msgs, all, t0, paid, moved, sec, again, stop, down[3]; u32 o[24]; struct { char name[44]; u32 size; } row[5]; char find[44], note[64], title[2][40];
  /* what is held (held_on()): the channel + 1 that each note went out on; the last key; how many chord pads were held when a chord key went down; the pattern and track;
     which tracks were silent; the pedal's message */
  u8 held[128]; u32 key, under; volatile u32 place; u32 pedal; u8 silent[6]; } V;
#define UI ((V *)0x1000F800)
/* The timer interrupt's own words, behind the pages' state: start() clears them, before any interrupt */
typedef struct { u32 going, last, owed; volatile u32 out; } T;       /* out: for how many ticks no card was in the slot; from 30 on until card() has seen it */
#define TK ((T *)0x1000FFE0)
/* What was just played by hand and recorded: where it lies in the pattern, and the tick; the last 16 (by_hand()) */
typedef struct { struct { volatile u32 at, tick; } l[16]; u32 n; } H;
#define HAND ((H *)0x1000FF00)
_Static_assert(sizeof(V) <= 0x700 && sizeof(H) <= 0xE0 && sizeof(T) <= 0x10, "the notes by hand, the clock's words, then the boot loader's mark, are behind it");
#define MAGIC 0x4B424D32
#define VERSION 0x10                                      /* 1.0: the high half counts whole versions */
#define NAME "disk0rd v1.0"                               /* and so the unit says it on its screen */
#define GATE 0x47415445
#define BL4 0x2D                                          /* the SR-18's boot loader: F0 00 00 0E 2D 03 */
#define BL5 0x03
enum { R_OK, R_CANCELLED, R_BUSY, R_NO_CARD, R_NO_FILE, R_TOO_BIG, R_NOT_SYSEX, R_FIRMWARE, R_CARD, R_LINE, R_NOTHING, R_DAMAGED, R_FULL, R_UNSAVED, R_THERE };
#define AT(name) __attribute__((section(".text." name), used))

/* The external RAM isn't cleared at start-up and outlives a restart: a request that crashed or hung must not run again. So a mark in the
   8 bytes above the stock stack, which start() clears each time before the stock main program begins. */
#define ALIVE (*(volatile u32 *)0x2001FFFC)
void fw_0807AD7A(volatile void *, u32, u32);              /* the stock memset */
_Static_assert((u32)TK + sizeof(T) - (u32)HAND == 0xF0, "start() clears both");
AT("f_start") void start(void) { ALIVE = 0; fw_0807AD7A(HAND, 0, 0xF0); fw_0800B81C(); }
static void init(void) {
  if (ALIVE == MAGIC) return;
  ST->n = ST->ready = ST->open = ST->gate = ST->cancel = ST->match = ST->catching = ST->len = ST->job = ST->holds = ST->torn = ST->lost = 0;
  ST->down[0] = ST->down[1] = ST->down[2] = ST->knobs = ST->begun = ST->ours = ST->tries = ST->tried = ST->was = 0;
  ST->got = ST->put = ST->label[0] = ST->label[1] = ST->line = 0;
  for (u32 i = 0; i < sizeof(V) / 4; i++) ((u32 *)UI)[i] = 0;
  for (int i = 0; i < 30; i++) ST->dirty[i] = 0xFFFFF;
  ALIVE = MAGIC;
}

/* one received byte of a dump, from an interrupt */
static void caught(u32 port, u8 b) {
  if (!(ST->catching & port) || b >= 0xF8) return;
  if (ST->from && ST->from != port) return;               /* the first port that begins a message has the dump to itself */
  if (!ST->inside && b != 0xF0) {                         /* between messages other MIDI may pass; it doesn't keep the dump open */
    if (b == 0xF7) ST->bad = 1;                           /* the end of a message we didn't see begin */
    else if (b >= 0x80) ST->status = b;
    else if (!ST->status) ST->bad = 1;                    /* data with nothing before it: the middle of one */
    return;
  }
  if (!ST->from) {                                        /* a slip of the line just before the dump counts, one long before (a unit switched on) doesn't */
    ST->from = port;
    if (ST->slip && (int)(MS - ST->slip) < 500) ST->bad = 1;     /* signed: slip may be a millisecond ahead */
  }
  ST->last = MS;
  if (b == 0xF0) { if (ST->inside) ST->bad = 1; ST->inside = 1; ST->status = 0; }
  else if (b == 0xF7) { ST->inside = 0; ST->msgs++; }
  else if (b >= 0x80) { ST->bad = 1; }
  if (ST->len == BUF_SIZE) { ST->bad = 2; return; }
  BUF[ST->len] = b; ST->len++;
}

/* Only whole messages of other devices are caught from USB: what the page or a tool asks us meanwhile (F0 7D 4B 42) stays out of the dump. Its first bytes wait
   until it is clear whose message it is, so that they don't claim the dump for USB either. */
static void caught_usb(u8 b) {
  static const u8 own[] = {0xF0, 0x7D, 0x4B, 0x42};
  if (!(ST->catching & 1)) { ST->pre = ST->skip = 0; return; }
  if (b >= 0xF8) return;
  if (ST->skip) { if (b < 0x80) return; ST->skip = 0; if (b == 0xF7) return; }
  if (!ST->inside && (ST->pre || b == 0xF0)) {
    if (b == own[ST->pre]) { if (++ST->pre == 4) { ST->pre = 0; ST->skip = ST->dropped = 1; } return; }
    u32 n = ST->pre; ST->pre = 0;
    for (u32 i = 0; i < n; i++) caught(1, own[i]);
  }
  if (b == 0xF0) ST->dropped = 0;
  caught(1, b);
}
AT("a_rx") int rx(u8 *p, u32 len) {
  init();
  for (u32 at = 0; at + 4 <= (len & 0xFFFF); at += 4) {
    u32 cin = p[at] & 15, k = cin == 5 ? 1 : cin == 6 ? 2 : cin == 4 || cin == 7 ? 3 : 0;
    /* 15 is a single byte. macOS cuts a long SysEx into lengths of 750 and sends the first byte of the rest so, in the middle of the message */
    if (cin == 15 && p[at + 1] < 0xF8) k = 1;
    for (u32 i = 1; i <= k; i++) {
      u8 b = p[at + i];
      static const u8 stop[] = {0xF0, 0x7D, 0x4B, 0x42, 0x64, 0xF7};
      ST->match = b == stop[ST->match] ? ST->match + 1 : b == 0xF0;
      caught_usb(b);
      if (ST->match == 6) {                               /* CANCEL: it isn't part of the dump */
        ST->match = 0;
        if (ST->catching && ST->from == 1 && ST->bad != 2 && ST->len >= 6 && !ST->dropped) { ST->len -= 6; ST->msgs--; }
        ST->cancel = 1;
      }
      if (ST->ready) continue;                            /* one at a time: the last isn't answered yet */
      if (b == 0xF0) { ST->n = 0; ST->open = 1; }
      else if (b >= 0x80 && b != 0xF7) { ST->open = 0; }
      if (!ST->open) continue;
      if (ST->n == CAP) { ST->open = 0; continue; }
      ST->msg[ST->n++] = b;
      if (b == 0xF7) { ST->open = 0; if (ST->n >= 6 && ST->msg[1] == 0x7D && ST->msg[2] == 0x4B && ST->msg[3] == 0x42) { ST->cancel = 0; ST->ready = 1; } }      /* a CANCEL counts from here on */
    }
  }
  return ST->catching ? 0 : OLD_RX(p, len);
}

/* the DIN port's interrupt. While a dump is caught nothing is sent, so the stock handler isn't needed and can't take a byte from us. */
#define UART ((volatile u32 *)0x40004800)
#define OLD_DIN fw_0802DDF0
AT("c_din") void din_isr(void) {
  init();
  if (!(ST->catching & 2)) { OLD_DIN(); return; }
  for (u32 sr; (sr = UART[0]) & 0x2F;) {                  /* a byte, or an error: reading the byte clears both */
    u8 b = UART[1];
    if (sr & 0x0F) { if (!ST->from) { ST->slip = MS | 1; if (sr & 6) continue; } else if (ST->from == 2) ST->bad = 1; }              /* a byte was lost, or (6) this one is noise */
    if (sr & 0x20) caught(2, b);
  }
}

/* TIM10's interrupt, every 0.1 ms: the stock MIDI clock adds up its ticks. While the sequencer plays, its search for notes (TIM7, the same priority) holds this
   one off for 0.14 ms and more, 192 times a second at 120 BPM; the chip remembers one tick, so others are lost and the clock ran 0.8% slow (measured: unit_tim7.py).
   Before the stock handler runs, we add what was lost to its sum. How many: from the time of the timer's last overflow, by the processor's cycle counter.
   The stock code sends a clock only when its division gives exactly 1, so a tick never gets so much that it could give 2; the rest waits for the next. */
#define CYCLES (*(volatile u32 *)0xE0001004)
#define TIM10_COUNT (*(volatile u32 *)0x40014424)         /* 4 cycles each, 4200 a tick */
#define TICK 16800u
#define CLOCK ((volatile u8 *)0x200013F0)                 /* the stock clock: its state, 4: running; +1 where it comes from, 0: its own; +0x30 another's is there */
#define CLOCK_W(o) (*(volatile u32 *)(0x200013F0 + (o)))  /* +8 one step, +0x18 what a tick adds, +0x20 the sum */
#define ARP_RUNS (*(volatile u8 *)0x20017AF6)             /* 0 from an outside Stop on */
#define OLD_TICK fw_0800AEA4
#define CARD_IN (*(volatile int *)0x2000006C == 1)        /* the slot's switch, as the stock main loop last saw it */
#define SLOT (!(*(volatile u32 *)0x40020010 & 0x200))     /* and as it is now */
AT("c_tick") void tick_isr(void) {
  u32 now = CYCLES; now -= TIM10_COUNT * 4;               /* in this order: an overflow in between makes it a few cycles early, not a tick late */
  u32 n = (now - TK->last + TICK / 2) / TICK; TK->last = now;
  if (!TK->going || CLOCK[0] != 4 || (CLOCK[1] && CLOCK[0x30])) { TK->going = 1; TK->owed = 0; }
  else {
    if (n > 1 && n <= 100) TK->owed += n - 1;             /* longer than 10 ms: not the sequencer's doing, and no burst of clocks for it */
    if (TK->owed) {
      u32 step = CLOCK_W(8), add = CLOCK_W(0x18), sum = CLOCK_W(0x20);
      while (TK->owed && add < step && sum + 2 * add < 2 * step) { sum += add; TK->owed--; }
      CLOCK_W(0x20) = sum;
    }
  }
  /* A master that sends Stop and then no clock: the stock code goes over to its own clock after half a second only while it runs, so the arpeggiator stayed silent.
     Set running again, it does so by itself in the next lines. */
  if (CLOCK[0] == 1 && CLOCK[1] && MS - CLOCK_W(0x34) > 500) { ARP_RUNS = 1; CLOCK[0] = 4; }
  if (!SLOT) { if (TK->out < 1000) TK->out++; } else if (TK->out < 30) TK->out = 0;           /* shorter than 3 ms: a contact that jumps */
  OLD_TICK();
}

/* Clock, Start, Continue and Stop that come in (n: 0, 2, 3, 4). The stock code asks here whether they are from the clock it follows: that is still the answer.
   What it left out: the last three go where it passes that clock on (Clock Out), and with MIDI Thru all four go to the ports without Clock Out, so none gets a clock
   twice. Nothing goes back to USB that came from there; DIN In and DIN Out are two sockets, a chain. In the MIDI clock's interrupt, like the stock code's own. */
#define IS_MASTER fw_0802741C
#define CLOCK_OUT (*(volatile u8 *)0x20012062)            /* a bit a port: 1 USB, 2 DIN, 4 Bluetooth */
#define THRU (*(volatile u8 *)0x20012060)
#define MIDI_SEND fw_0807A428
#define ARP_CUT (*(volatile u8 *)0x20014F29)              /* an arpeggio played when Stop came from outside */
#define ARP_START (*(volatile u8 *)0x20018E54)            /* the next clock starts it anew */
AT("c_pass") int clock_in(u32 port, u32 a, u32 b, u32 n) {
  int master = IS_MASTER(port);
  u32 m = 0xF8 + n, outs = CLOCK_OUT, to = 0;
  if (master) {                                           /* the stock code passes F8 on, but from DIN never to DIN. With MIDI Thru on we do, for a chain; without it a master wired both ways would hear itself */
    if (n) to = port ? outs : outs & ~1;
    if (port == 1) { if (!THRU) to &= ~2; else if (!n) to = outs & 2; }
  }
  if (master && n == 3 && ARP_CUT) ARP_START = 1;         /* Continue: the arpeggio that Stop cut off goes on, at the next clock */
  if (THRU) to |= ~(outs | 1 << port);
  for (u32 i = 0; i < 3; i++, to >>= 1) if (to & 1) MIDI_SEND(i, (const u8 *)&m, 0);
  return master;
}
/* Another's clock again: a period more than half off the smoothed one was thrown away, for good if the tempo had jumped. The code there now asks this first: is it the second
   in a row, off to the same side? Then it is the new tempo. A late clock isn't: the next one comes early. r0 and [r1]: the smoothed period; its low two bits, which one that
   fits sets to 0, remember the side; r5: 0 longer, -1 shorter. Answer: equal */
AT("c_jump") __attribute__((naked)) void tempo_jump(void) { __asm__("adds r5, #2\n mov r2, r0\n bfi r2, r5, #0, #2\n cmp r2, r0\n str r2, [r1]\n bx lr"); }
/* The sequencer's own Start or Stop with an outside clock chosen: the stock code sent none. While that clock isn't there ours goes out, and they go with it. */
#define SEND_CLOCK fw_08027354
AT("c_own") void own_start(u32 status, u32 a, u32 b, volatile u8 *clock) { if (!clock[0x30]) SEND_CLOCK(status, 0); }

/* The notes' tempo. The stock code takes a sixteenth in whole milliseconds, rounded down, so most tempos ran fast (122 at 122.96: measured, unit_tempo.py; 124 at 125).
   In place of its jump to the timer's setting: the length of a tick in microseconds, rounded only at the end. The shortest step, 10 ms, stays the stock code's. */
#define SEQ_BPM (*(volatile u16 *)0x20010792)
#define PATTERN (*(volatile u8 *)0x20010799)
#define PATTERNS (*(volatile u8 *volatile *)0x200106C8)
#define NOTE_TICK (*(volatile u32 *)0x200179A8)           /* a 96th of a beat, in microseconds */
#define SET_NOTE_TIMER fw_0800AE7C        /* 1 to 65535; anything else it ignores */
AT("c_note") void note_timer(u32 us) {
  u32 bpm = SEQ_BPM, speed = 24;                          /* a pattern's length of a step: 24 is a sixteenth */
  if (!bpm) bpm = 120;
  if (PATTERN < 32) { speed = PATTERNS[PATTERN * 0x3016 + 3]; if (!speed) speed = 24; }
  if (15000 / bpm * speed >= 240) {
    u32 all = bpm * 576, exact = (15000000 * speed + all / 2) / all;
    if (exact > 65535 && us <= 65535) exact = 65535;
    NOTE_TICK = us = exact;
  }
  SET_NOTE_TIMER(us);
}
/* Opening a session and starting a new one, the stock code gives the tempo to the notes only, and a project's settings then set the MIDI clock to a tempo of their own.
   After each of the three the clock gets the notes' tempo; with the unit's own clock the settings too, as its own tempo function does. With another clock chosen
   the settings are left alone: they keep that clock's tempo, and would be written to the card at every start. */
#define SESSION_NOTES fw_0801EE00
#define SET_TEMPO fw_0802150C             /* notes, clock and settings */
#define SET_CLOCK fw_080273AC             /* the MIDI clock alone */
#define SETTINGS_BPM (*(volatile u16 *)0x2001205C)
#define LIVE ((volatile u8 *)0x2001201E)                  /* the stock play state: its page, 5 is the sequencer; +0x40 the live channel */
#define TRACK (*(volatile u8 *)0x2001079B)
#define SELECT_TRACK fw_0801EDAC
static void agree(void) {
  /* The keys' channel, octave and ports came from the track of the session before, until < or > was pressed */
  if (LIVE[0] == 5) SELECT_TRACK(TRACK);
  u32 bpm = SEQ_BPM, e = 31 - __builtin_clz(bpm | 1), number = (127 + e) << 23 | (bpm << (23 - e) & 0x7FFFFF);      /* as the clock keeps it: a float */
  if (!bpm || (CLOCK[1] && CLOCK[0x30])) return;          /* another clock is there: it sets both */
  if (CLOCK[1]) { if (number != CLOCK_W(4)) SET_CLOCK(bpm); }
  else if (bpm != SETTINGS_BPM || number != CLOCK_W(4)) SET_TEMPO(bpm);
}
AT("c_session") void session_tempo(void) { SESSION_NOTES(); agree(); }
u32 project_names(u32 at, u32 length);                    /* PROJECT_SETTINGS, below */
AT("c_project") u32 project_tempo(u32 at, u32 length) { u32 r = project_names(at, length); agree(); return r; }

/* ---- the sequencer: mistakes of the stock code, each corrected where build.py says ---- */
#define SEQ ((volatile u8 *)0x200106C8)                   /* +CC plays; +D1 pattern; +D3 track; +D8 count-in, +DA its ticks so far, +DC all of them; 33 bytes a track */
#define TICKS (*(volatile u32 *)0x20012598)               /* 96 a beat, always counting */
/* stock functions; build.py makes the calls */
u32 fw_0801E1BC(void);                                    /* the step that plays */
void fw_0801F040(void); void fw_0801EE00(void); void fw_08020D1C(void); void fw_0801F15C(u32); void fw_0801EFC0(u32, u32, u32, u32);

/* May a note be recorded now? The stock code asked only whether the sequencer plays, so all that was played in the count-in went to step 1. The count-in's last half
   step counts: that is the first beat, played early. */
AT("h_seq") u32 recording(void) {
  volatile u8 *s = SEQ + 0xCC;
  if (s[0] && s[12]) return (u32)(*(volatile u16 *)(s + 16) - *(volatile u16 *)(s + 14) - 13) >> 31;    /* 1: at most 12 ticks are left */
  return s[0];
}

/* A knob writes automation: the value holds from this step on, as far as the lane had one value; what was recorded further on stays. The first time it is the whole
   lane's. The stock code wrote this one step, and the others stayed 0. While nothing plays, a lane that is there changes in one step only, as before. */
AT("h_seq") void write_lane(volatile u8 *lane, u32 value) {
  volatile u8 *v = lane + 0x415, *p = v + fw_0801E1BC(); u32 was = *p;
  if (!v[128]) fw_0807AD7A(v, value, 128);                /* +128: something is recorded */
  do *p++ = value; while (SEQ[0xCC] && p < v + 128 && *p == was);
}

/* A new or another session begins with the drum mixer as at the start: nothing muted, no solo, all levels full. The stock code kept those of the last one.
   And without a name: a file that can't be read to its end left half of itself under the name of the song before, and "Save Sequence (name)" wrote that over the good file.
   The stock code sets the name when all of it is read. */
AT("h_seq") void fresh(void) { fw_0807AD7A((void *)0x20010AB4, 0, 144); fw_0807AD7A((void *)0x20010B44, 127, 72); *(volatile u8 *)0x20013B4D = 0; fw_0801F040(); }

/* A song's start sends Program Change, Bank and Volume, as a pattern's does. */
AT("h_seq") void song_start(void) { fw_0801EE00(); fw_08020D1C(); }

/* A note recorded a little early is due again when quantising or swing puts it later, and sounded twice. What is recorded is remembered with its tick; due within a
   step from then, it is left out, once. `what`: for single notes and pads the pattern, track and step, for the notes in the pattern's list the address of the 4th byte there. */
AT("h_seq") __attribute__((noinline)) void by_hand(u32 what) { if (SEQ[0xCC]) { u32 i = HAND->n++ & 15; HAND->l[i].tick = TICKS; HAND->l[i].at = what; } }
AT("h_seq") u32 live_step(u32 step, signed char *nudge, int n) { *nudge = n; by_hand(PATTERN << 16 | SEQ[0xD3] << 8 | step); return step; }
AT("h_seq") void due(u32 *kept, u32 what) {
  if (what < 0x10000) what |= PATTERN << 16;
  for (u32 i = 0; i < 16; i++) if (HAND->l[i].at == what && TICKS - HAND->l[i].tick <= 24) { HAND->l[i].at = (u32)kept; kept[4] += kept[2]; return; }     /* no longer anybody's; go on behind it */
}
/* live_note: an entry is in the list, r4 its address; r1 must stay, the stock callers find the step there. The other two are called in the timer's interrupt where a note
   is due: r6 is a list's entry; or r6 is the track, r7 the step. r3: how far to go on when it is left out. Then what these calls replaced. */
AT("h_seq") __attribute__((naked)) void live_note(void) {
  __asm__("push {r1, lr}\n mov r0, r4\n bl by_hand\n pop.w {r1, lr}\n b.w fw_0801EBB0\n"
          ".global event_due, step_due\n .thumb_func\n event_due:\n adds r1, r6, #3\n movw r3, #0x286\n b 1f\n .thumb_func\n step_due:\n orr.w r1, r7, r6, lsl #8\n movs r3, #0x82\n"
          "1: push.w {r0, r2, r3, r12, lr}\n mov r0, sp\n bl due\n pop.w {r0, r2, r3, r12, lr}\n add.w r3, r5, r5, lsl #5\n cmp.w r12, #1\n bx lr\n");
}

/* Track Type: Drum takes channel 10, as before, but the page says so; and a track that leaves Drum gets its own number back when it still has 10. */
AT("h_seq") void type_channel(u32 track, u32 type, u32 was) {
  volatile u8 *c = SEQ + 4 + track * 33; u32 now = *c;
  if (type != was) { if (type == 1) now = 9; else if (was == 1 && now == 9) now = track; }
  *c = now; *(volatile u32 *)0x20014258 = now + 1;
}

/* The touch strip writes automation too. With Return on Last the value stays, so the lane holds it, as with a knob; else the rest of a new lane is where the strip goes back to: Left is 0,
   Center (and Bipolar, +0x55) the middle, and so is pitch bend, as before. The stock code had 0 for all but pitch bend. */
AT("h_seq") void strip_lane(volatile u8 *lane, u32 value, u32 bend) {
  volatile u8 *v = lane + 0x415; u32 back = LIVE[0x55] ? 1 : LIVE[0x4F];
  if (!bend && back == 2) write_lane(lane, value);
  else { if (!v[128]) fw_0807AD7A(v, bend || back == 1 ? 64 : 0, 128); v[fw_0801E1BC()] = value; }
  v[128] = 1;
}

/* Metronome, count-in and the lights that blink with the beat took 96 ticks for a beat, but a step is always 24 ticks: right only for a Step Size of 1/16. Called in the timer's interrupt too. */
AT("h_seq") static __attribute__((noinline)) u32 beat(void) { u32 step = PATTERN < 32 ? PATTERNS[PATTERN * 0x3016 + 3] : 0; return 96 * 24 / (step ? step : 24); }
AT("h_seq") __attribute__((noinline)) u32 beat_at(u32 at) { u32 b = beat(); return at % b ? 0 : at % (4 * b) ? 1 : 2; }          /* 1: a beat, 2: the first of a bar */
AT("h_seq") void metronome(void) { u32 b = beat_at(*(volatile u16 *)(SEQ + 0xD6)); if (b) fw_0801F15C(b - 1); }
AT("h_seq") void count_in(void) { *(volatile u16 *)(SEQ + 0xDC) = SEQ[0xE5] * 4 * beat(); }
AT("h_seq") __attribute__((used)) static u32 blink_at(void) { return *(volatile u16 *)(SEQ + 0xD6) * 96u / beat(); }
/* in place of "ldrh r3, [.., #0xD6]", the position: as if a step were a sixteenth */
AT("h_seq") __attribute__((naked)) void blink(void) { __asm__("push {r0, r1, r2, lr}\n bl blink_at\n mov r3, r0\n pop {r0, r1, r2, pc}\n"); }

/* Stop left the pitch bent where a lane had it. The end of the stock code's "all notes off" comes here: a track whose lane has sent a bend since the start, and not the middle last, gets the
   middle. SENT: the last value each lane sent, 0xFF: none */
#define SENT ((volatile u8 *)0x2000FBA3)
AT("h_seq") __attribute__((used)) static void unbend(void) {
  if (PATTERN < 32) for (u32 i = 0; i < 24; i++) {
    u32 t = i / 4;
    if (SENT[i] < 128 && SENT[i] != 64 && PATTERNS[PATTERN * 0x3016 + t * 0x658 + i % 4 * 0x96 + 0x49B] & 2) { SENT[i] = 64; fw_0801EFC0(t, 0xE0 | (SEQ[4 + t * 33] & 15), 0, 64); }
  }
}
AT("h_seq") __attribute__((naked)) void stopped(void) { __asm__("add sp, #8\n pop.w {r4, lr}\n b.w unbend\n"); }

static u32 off(void) { u32 p; __asm__ volatile("mrs %0, primask\n cpsid i" : "=r"(p) :: "memory"); return p; }
static void on(u32 p) { __asm__ volatile("msr primask, %0" :: "r"(p) : "memory"); }

/* every MIDI message the stock code sends goes through 0x0807A428; its first six bytes are replaced by a jump to this. raw_out is the old way in. */
void raw_out(u32 port, const u8 *m, u32 unused);
AT("d_gate") __attribute__((naked)) void gate(void) {
  __asm__("movw r3, #0xE010\n movt r3, #0x6407\n ldr r3, [r3]\n movw r12, #0x5445\n movt r12, #0x4741\n cmp r3, r12\n bne 1f\n b.w held\n 1:\n"
          ".global raw_out\n .thumb_func\n raw_out:\n"
          "movw r12, #0xA42F\n movt r12, #0x0807\n cmp r0, #2\n push.w {r0, r1, r2, r4, r5, r6, r7, r8, r9, r10, r11, lr}\n bx r12\n");
}
_Static_assert(__builtin_offsetof(S, gate) == 0x10, "gate() has its address");
/* the SD card's DMA moves 16 bytes at a time, and no group may cross a 1 KB line */
_Static_assert(__builtin_offsetof(S, fil) % 16 == 0 && __builtin_offsetof(S, msg) % 16 == 0 && 0x6407E000 % 1024 == 0, "DMA alignment");
_Static_assert(sizeof(S) <= 0xE00, "the host's scratch begins at 0x6407EE00");

/* The gate is closed. Clock may go inside a reply, not inside a job. The rest waits; when there is little room left, only what ends notes. */
AT("e_held") void held(u32 port, const u8 *m, u32 unused) {
  u8 s = m[0], k = s & 0xF0;
  if (s >= 0xF8) { if (!ST->job) raw_out(port, m, unused); return; }
  if (!ST->job && port) {                                 /* a reply goes to USB only: the others go on, unless something of theirs still waits */
    u32 waits = 0;
    for (u32 i = 0; i < ST->holds; i++) waits |= ST->hold[i].port == port;
    if (!waits) { raw_out(port, m, unused); return; }
  }
  int ends = k == 0x80 || (k == 0x90 && !m[2]) || (k == 0xB0 && (m[1] == 64 || m[1] >= 120));
  u32 p = off();
  if (ST->holds >= 128) ST->lost = 1;
  if (ST->holds < (ends ? 128 : 32)) {
    u32 h = ST->holds++;
    ST->hold[h].port = port; for (int i = 0; i < 3; i++) ST->hold[h].m[i] = m[i];
  }
  on(p);
}
static void shut(void) { ST->gate = GATE; }
/* the USB queue: 1 KB; the stock code drops messages when it is nearly full */
#define USB_FREE ((*(volatile u32 *)0x200182CC - *(volatile u32 *)0x200182C8 - 1) & 0x3FF)
static void untear(void) { const u8 e[4] = {5, 0xF7, 0, 0}; if (ST->torn && !USB_PUT(e, 4, 0, 0)) ST->torn = 0; }   /* a message broken off when nobody read */
static void release(void) {                               /* what waited goes first, in its order; then the gate opens */
  u32 t = MS;
  while (USB_FREE < 0x200 && MS - t < 100) {}
  untear();
  for (u32 i = 0;; i++) {
    u32 p = off();                                        /* interrupts stay off: the stock function isn't made to be interrupted by itself */
    if (i >= ST->holds) { ST->holds = 0; ST->gate = 0; on(p); break; }
    u32 m = ST->hold[i].m[0] | ST->hold[i].m[1] << 8 | ST->hold[i].m[2] << 16;
    raw_out(ST->hold[i].port, (const u8 *)&m, 0);
    on(p);
  }
  if (ST->lost) {                                         /* more notes ended than fit: end them all */
    ST->lost = 0;
    for (u32 port = 0; port < 2; port++) for (u32 c = 0; c < 16; c++) {
      u32 m = 0x7BB0 | c, w = MS; while (USB_FREE < 0x80 && MS - w < 20) {}
      u32 p = off(); raw_out(port, (const u8 *)&m, 0); on(p);
    }
  }
}

static u32 sept(const u8 *p, u32 n) { u32 v = 0; while (n--) v = v << 7 | *p++; return v; }
static int inside(u32 a, u32 n, u32 lo, u32 hi) { return a >= lo && a <= hi && n <= hi - a; }
static int ram(u32 a, u32 n) { return inside(a, n, 0x20000000, 0x20020000) || inside(a, n, 0x10000000, 0x10010000) || inside(a, n, 0x64000000, 0x64080000); }
static int readable(u32 a, u32 n) { return ram(a, n) || inside(a, n, 0x08000000, 0x08100000); }
static u32 crc(const u8 *p, u32 n) { u32 c = ~0u; while (n--) { c ^= *p++; for (int i = 0; i < 8; i++) c = c >> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c; }

typedef struct { u8 pk[4]; u32 k; int bad; } O;
static void flush(O *o, u32 cin) {
  o->pk[0] = cin; u32 t = MS;
  while (!o->bad && USB_PUT(o->pk, 4, 0, 0)) if (MS - t > 200) o->bad = 1;      /* nobody listens: give up, never hang */
  o->k = 0; o->pk[1] = o->pk[2] = o->pk[3] = 0;
}
static void out(O *o, u8 b) { if (o->k == 3) flush(o, 4); o->pk[1 + o->k++] = b; }
static void begin(O *o, u8 op) {
  shut(); for (u32 t = MS; ST->torn && MS - t < 200;) untear();
  ST->torn = 0;                                           /* if it couldn't be closed, our F0 ends it */
  o->k = 0; o->bad = 0; o->pk[1] = o->pk[2] = o->pk[3] = 0; out(o, 0xF0); out(o, 0x7D); out(o, 0x4B); out(o, 0x42); out(o, op); }
static void byte(O *o, u8 b) { out(o, b >> 4); out(o, b & 15); }
static void word(O *o, u32 v) { for (int i = 24; i >= 0; i -= 8) byte(o, v >> i); }
static void end(O *o) { out(o, 0xF7); flush(o, 4 + o->k); if (o->bad) ST->torn = 1; if (!ST->job) release(); }   /* no note of the unit's own inside a reply */

/* ---- the librarian: whole files through memory, never card and MIDI at once ---- */
#define F_OPEN  fw_08032D40
#define F_READ  fw_08032EC8
#define F_WRITE fw_0803305C
#define F_CLOSE fw_0807995A
#define EXISTS  fw_0800B808
#define RENAME  fw_0800DB4C
#define UNLINK  fw_0807A28C
#define MKDIRS  fw_0807A23C
#define DIN_FREE fw_0802DF28
#define DIN_RING ((volatile u32 *)0x20019A70)
#define MOUNTED (*(volatile u8 *)0x2000EEA1)
#define FIL_SIZE(f) ((f)[0x20C / 4])
#define RUNNING (*(volatile u8 *)0x20010794 || *(volatile u8 *)0x200010A9)
#define PLAYING (RUNNING || (fw_0801F714() & 1))     /* the sequencer; the
   arpeggiator; the stock code's own question: chords held, or a key or note in the last 1.5 s */
#define REMOUNT fw_0800B660
/* Never on an empty slot: the driver would keep that error, and the stock code's try with the next card would fail. Both looks at the switch: a card
   that went in just now gets the stock code's 0.3 s first. build.py gives the stock driver's one wait without an end, for a card that sends no data, a limit. */
static __attribute__((noinline)) void remount(void) {
  if (!CARD_IN || !SLOT) { MOUNTED = 0; return; }
  *(volatile u32 *)0x40012C2C = 0;                        /* no reading left over from a try that failed, and none of its errors */
  *(volatile u32 *)0x40012C38 = 0x5FF;
  REMOUNT();
}
#define TOOLS_OPEN (*(volatile u8 *)0x200107BD || *(volatile u8 *)0x200107BE)  /* the file browser and MIDI Tools use our buffer */

static int nap(u32 ms) { u32 t = MS; while (MS - t < ms) if (ST->cancel) return 1; return 0; }
static void path(char *to, const char *name) { const char *d = "0:/SYX/"; while (*d) *to++ = *d++; while ((*to++ = *name++)) {} }
static int din(u8 b) {
  u32 t = MS;
  while (!DIN_FREE()) if (MS - t > 200) return 1;
  u32 p = off(), w = DIN_RING[0];
  *(volatile u8 *)w = b; w++; DIN_RING[0] = w == 0x20019C78 ? 0x20019A78 : w; UART[3] |= 0x80;
  on(p); return 0;
}
static int usb3(const u8 *b, u32 n, int last) {
  u8 pk[4] = {last ? 4 + n : 4, b[0], n > 1 ? b[1] : 0, n > 2 ? b[2] : 0}; u32 t = MS;
  while (USB_PUT(pk, 4, 0, 0)) if (MS - t > 200) return 1;
  return 0;
}

/* one message; at DIN speed on either port. A message that is broken off is ended with F7. */
static u32 send_one(volatile u8 *m, u32 n, u32 ports) {
  for (u32 i = 0; i < n; i += 3) {
    u8 b[3]; u32 k = n - i < 3 ? n - i : 3, t = MS, stop = ST->cancel, bad = 0;
    for (u32 j = 0; j < k; j++) b[j] = m[i + j];
    if (stop) { if (!i) return R_CANCELLED; b[0] = 0xF7; k = 1; }
    if (ports & 1) bad |= usb3(b, k, stop || i + k == n);
    if (ports & 2) for (u32 j = 0; j < k; j++) bad |= din(b[j]);
    if (bad) { if (ports & 1) ST->torn = 1; if (ports & 2) din(0xF7); return R_LINE; }   /* the port that still works isn't left inside a message */
    if (stop) return R_CANCELLED;
    while (MS == t) {}
  }
  return R_OK;
}

/* F0 ... F7 F0 ... F7 and nothing else; no firmware for a unit we know */
static u32 check(volatile u8 *d, u32 n, u32 *msgs) {
  u32 in = 0; *msgs = 0;
  for (u32 i = 0; i < n; i++) {
    if (!in) { if (d[i] != 0xF0) return R_NOT_SYSEX; in = i + 1; }
    else if (d[i] == 0xF7) {
      volatile u8 *m = d + in - 1; u32 l = i + 2 - in;
      if (l >= 7 && m[1] == 0 && m[2] == 0 && m[3] == 0x0E && m[4] == BL4 && m[5] == BL5) return R_FIRMWARE;
      if (l == 5 && m[1] == 0x7D && m[2] == 0x42 && m[3] == 0x4F) return R_FIRMWARE;                   /* our own update mode */
      in = 0; ++*msgs;
    } else if (d[i] >= 0x80) return R_NOT_SYSEX;
  }
  return in || !n ? R_NOT_SYSEX : R_OK;
}

static int kept(void) { return ST->len && ST->len <= BUF_SIZE && crc((const u8 *)BUF, ST->len) == ST->sum; }
static u32 allowed(void) { return UI->open && !UI->mine ? R_BUSY : !MOUNTED ? R_NO_CARD : PLAYING || TOOLS_OPEN ? R_BUSY : R_OK; }

/* A card error can leave the file open and locked in the stock FatFs; mounting again frees it. */
static u32 failed(void) { remount(); return R_CARD; }

static u32 load(const char *name, u32 *len) {
  path(ST->path, name);
  u32 r = F_OPEN(ST->fil, ST->path, 1);
  if (r) return r == 4 || r == 5 ? R_NO_FILE : failed();
  u32 n = FIL_SIZE(ST->fil); *len = n;
  if (n > BUF_SIZE) { F_CLOSE(ST->fil); return R_TOO_BIG; }
  if (n > CHORD_SETS_AT) { CHORD_SETS = 0; CHORD_CATEGORY = 0xFFFF; }                  /* the chord-set browser's list is overwritten: empty until a category is chosen again */
  r = F_READ(ST->fil, BUF, n, &ST->count) || ST->count != n;
  return F_CLOSE(ST->fil) || r ? failed() : R_OK;
}

static u32 send(const char *name, u32 ports, u32 *msgs, u32 *len) {
  u32 r = allowed(), at = 0, total; *msgs = *len = 0;
  if (r) return r;
  if (kept()) return R_UNSAVED;                           /* a dump that isn't on the card yet: SAVE AGAIN or FORGET first */
  ST->len = ST->got = ST->put = 0;
  if ((r = load(name, len))) return r;
  if ((r = check(BUF, *len, &total))) return r;
  ST->job = 1; shut();
  if (nap(100)) r = R_CANCELLED;                          /* what is still in the queues goes out first */
  while (!r && at < *len) {
    u32 e = at; while (BUF[e] != 0xF7) e++;
    r = send_one(BUF + at, e + 1 - at, ports);
    if (!r) { ++*msgs; at = e + 1; if (nap(100) && at < *len) r = R_CANCELLED; }
  }
  *len = at; ST->job = 0; release(); return r;
}

/* 0: no such file, 1: it is there, 2: the card doesn't say */
static u32 there(const char *p) {
  u32 r = F_OPEN(ST->fil, p, 1);
  return r == 4 || r == 5 ? 0 : r || F_CLOSE(ST->fil) ? 2 : 1;
}
/* Not ST->msg: while our own page saves, a request may be coming in there. The computer's tool (kb.py) keeps its data here, but it doesn't copy meanwhile */
#define READ_BACK ((volatile u8 *)0x6407F400)
/* What is in BUF into a new file, read back and compared; its path is left in ST->tmp. Always a name that isn't there: the stock rename writes the new entry
   and then deletes the old one, so a card that fails between the two leaves both names on the same clusters, and writing to the old one again would put other
   bytes into the renamed file. For the same reason a file whose rename failed is never touched again. */
static u32 save_tmp(u32 len) {
  MKDIRS("/SYX");
  char *q = ST->tmp; u32 is = 1;
  path(q, "CATCH00.TMP");
  for (u32 k = 0; k < 100 && (is = there(q)) == 1; k++) { q[12] = '0' + (k + 1) / 10 % 10; q[13] = '0' + (k + 1) % 10; }
  if (is) return is == 2 ? failed() : R_FULL;
  if (F_OPEN(ST->fil, q, 10)) return failed();
  u32 r = F_WRITE(ST->fil, BUF, len, &ST->count), no = ST->count != len;
  r |= F_CLOSE(ST->fil) != 0;
  if (r) return failed();
  if (no) { UNLINK(q + 2); return R_FULL; }               /* no room: the card is well, and this file, just made, shares nothing with another. Left there it would fill the card */
  /* read it back in pieces, beside the original: until it is known to be whole on the card, memory holds the only copy */
  if (F_OPEN(ST->fil, q, 1)) return failed();
  if (FIL_SIZE(ST->fil) != len) r = 1;
  for (u32 at = 0; !r && at < len; at += ST->count) {
    u32 k = len - at < 512 ? len - at : 512;
    if (F_READ(ST->fil, READ_BACK, k, &ST->count) || ST->count != k) { r = 1; break; }
    for (u32 i = 0; i < k; i++) if (READ_BACK[i] != BUF[at + i]) r = 1;
  }
  return F_CLOSE(ST->fil) || r ? failed() : R_OK;
}
static u32 save(u32 len, int damaged, char *name) {
  u32 r = save_tmp(len);
  if (r) return r;
  for (u32 k = 1; k < 1000; k++) {
    char *q = name; const char *a = "DUMP"; while (*a) *q++ = *a++;
    *q++ = '0' + k / 100; *q++ = '0' + k / 10 % 10; *q++ = '0' + k % 10;
    for (a = ".SYX"; *a;) *q++ = *a++;
    *q = 0;
    path(ST->path2, name); if (EXISTS(ST->path2 + 2)) continue;
    q[-3] = 'B'; q[-2] = 'A'; q[-1] = 'D';                /* neither a good nor a bad one has this number */
    path(ST->path2, name); if (EXISTS(ST->path2 + 2)) continue;
    if (!damaged) { q[-3] = 'S'; q[-2] = 'Y'; q[-1] = 'X'; path(ST->path2, name); }
    return RENAME(ST->tmp + 2, ST->path2 + 2) & 255 ? failed() : R_OK;
  }
  return R_FULL;
}

/* saves what was caught; it stays in memory until it is on the card, so this can be asked again with another card in */
static u32 keep(char *name) {
  u32 r, damaged = ST->bad || ST->inside;
  if (TOOLS_OPEN) return R_BUSY;                          /* perhaps lent to a computer as a USB drive: not ours to touch */
  if (!MOUNTED) remount();                                /* another card is in, perhaps */
  if ((r = allowed())) return r;
  if (!kept()) return R_NOTHING;                          /* or MIDI Tools or the chord sets used the memory since: it is gone */
  if ((r = save(ST->len, damaged, name))) return r;
  ST->len = 0;
  return ST->bad == 2 ? R_TOO_BIG : ST->bad == 3 ? R_CANCELLED : damaged ? R_DAMAGED : R_OK;
}

#define WAIT 60000                                        /* nothing came for a minute: the unit is given back */
static u32 catch_begin(u32 ports) {
  u32 r = allowed();
  if (r) return r;
  if (kept()) return R_UNSAVED;
  ST->got = ST->put = 0;
  ST->job = 1; shut(); CHORD_SETS = 0; CHORD_CATEGORY = 0xFFFF;
  for (u32 t = MS; DIN_FREE() != 511 && MS - t < 200;) {} /* the DIN queue runs empty, so its interrupt is only ours */
  nap(2);
  ST->from = ST->len = ST->msgs = ST->inside = ST->bad = ST->status = ST->slip = ST->pre = ST->skip = ST->dropped = 0;
  ST->last = MS; ST->catching = ports;
  return R_OK;
}
/* `from` is read before `last`: the first byte sets both in one interrupt, and the other way round a dump that begins between the two reads would be measured
   from the time CATCH was asked for, and taken to be over. Signed: a byte that comes after `last` was read makes it the later one */
static int catch_going(u32 since, u32 quiet) {
  u32 begun = ST->from; int still = (int)(MS - ST->last);
  return !ST->cancel && ST->bad != 2 && (begun ? still <= (int)(quiet * 100) : MS - since <= WAIT);
}
static u32 catch_end(void) {
  u32 p = off(); ST->catching = 0; on(p);
  ST->job = 0; release();
  if (ST->cancel && !ST->bad) ST->bad = 3;                /* it may have had more to say: never a good one */
  if (!ST->len) return R_NOTHING;
  ST->sum = crc((const u8 *)BUF, ST->len);
  return R_OK;
}
static u32 catch(u32 ports, u32 quiet, u32 *msgs, u32 *len, char *name) {
  *msgs = *len = 0; name[0] = 0;
  u32 r = catch_begin(ports), t = MS;
  if (r) return r;
  { O o; begin(&o, 0x65); end(&o); }                      /* LISTENING: start the dump now, not before */
  while (catch_going(t, quiet)) {}
  r = catch_end();
  *msgs = ST->msgs; *len = ST->len;
  return r ? r : keep(name);
}

/* ---- the panel: what a browser page needs ---- */
#define KEYS 78
#define EVENT_KEY fw_0800AEE8   /* into the stock code's own queue */
#define OLD_KNOB fw_080170EC
void knob_hook(u32 k, u32 kind, int d);
#define KNOB knob_hook
#define OLD_FLUSH fw_08009014
#define LCD_COMMAND fw_0802DD54
#define LCD_WORD fw_0802DDB8
#define LCD_DATA (*(volatile u8 *)0x60010000)
#define LCD_TIMING (*(volatile u32 *)0xA0000004)
#define LCD_BUSY (*(volatile u8 *)0x2000DD35 != 1)        /* its DMA */

/* every drawing goes through one pointer. The state may be used only once init() has been here: before, everything counts as changed anyway */
AT("g_flush") void flushed(void *display, const int *area, const u8 *pixels) {
  if (ALIVE == MAGIC) {
    int x0 = area[0] < 0 ? 0 : area[0], y0 = area[1] < 0 ? 0 : area[1], x1 = area[2] > 319 ? 319 : area[2], y1 = area[3] > 239 ? 239 : area[3];
    for (int r = y0 >> 3; y0 <= y1 && x0 <= x1 && r <= y1 >> 3; r++) ST->dirty[r] |= (2u << (x1 >> 4)) - (1u << (x0 >> 4));
  }
  OLD_FLUSH(display, area, pixels);
}

/* up to 16 pixels of a line, as the stock screenshot reads them. Interrupts are off meanwhile, so the pieces are short: the sequencer's timer ticks every 0.1 ms, and a tick that is lost makes the MIDI clock slow. 16 pixels take about 35 us;
   with 96 the clock ran 2 to 4% slow while a page showed the screen (measured: unit_ticks.py) */
static void part(u32 x, u32 y, u32 w, u16 *to) {
  u32 p = off(), old = LCD_TIMING;
  LCD_TIMING = (old & 0xFFF00000) | 0x2500F;
  LCD_COMMAND(0x2A); LCD_WORD(x); LCD_WORD(x + w - 1);
  LCD_COMMAND(0x2B); LCD_WORD(y); LCD_WORD(y);
  LCD_COMMAND(0x2E); (void)LCD_DATA;
  while (w--) { u32 r = LCD_DATA, g = LCD_DATA, b = LCD_DATA; *to++ = r >> 3 << 8 | g >> 3 << 3 | b >> 5; }
  LCD_TIMING = old;
  on(p);
}
static void line(u32 x, u32 y, u32 w, u16 *to) { for (; w > 16; x += 16, to += 16, w -= 16) part(x, y, 16, to); part(x, y, w, to); }
typedef struct { u32 c[8], next; } Places;
static void run(O *o, Places *q, u32 c, u32 n) {
  u32 i = 0;
  while (i < 8 && q->c[i] != c) i++;
  if (i == 8) { i = q->next++ & 7; q->c[i] = c; out(o, c >> 7); out(o, c & 127); if (!--n) return; }
  if (n < 8) { out(o, 0x40 | i << 3 | n); return; }
  out(o, 0x40 | i << 3);
  if (n < 128) out(o, n); else { out(o, 0); out(o, n >> 7); out(o, n & 127); }
}
__attribute__((noinline)) static void screen(u32 again) {
  O o; u32 r = 0, a, b, t = MS; u16 px[320]; Places q = {{~0u, ~0u, ~0u, ~0u, ~0u, ~0u, ~0u, ~0u}, 0};
  if (again) for (int i = 0; i < 30; i++) ST->dirty[i] = 0xFFFFF;
  while (LCD_BUSY && MS - t < 50) {}
  begin(&o, 0x71);
  while (r < 30 && !ST->dirty[r]) r++;
  if (r < 30 && !LCD_BUSY) {
    for (a = 0; !(ST->dirty[r] >> a & 1);) a++;
    u32 most = RUNNING ? 5 : 20;                          /* small pieces while it plays: its USB notes wait for each */
    for (b = a; b < 19 && b - a + 1 < most && ST->dirty[r] >> (b + 1) & 1;) b++;
    u32 mask = (2u << b) - (1u << a), rows = 0;
    do { ST->dirty[r + rows] &= ~mask; rows++; }          /* marked as told before it is read: a change meanwhile is told again */
    while (r + rows < 30 && (ST->dirty[r + rows] & mask) == mask && (rows + 1) * (b - a + 1) <= most);
    u32 x = a * 16, w = (b - a + 1) * 16, y = r * 8, h = rows * 8, c = 0, n = 0, v[4] = {x, y, w, h};
    for (int i = 0; i < 4; i++) { out(&o, v[i] >> 7); out(&o, v[i] & 127); }
    for (u32 j = 0; j < h; j++) {
      line(x, y + j, w, px);
      for (u32 i = 0; i < w; i++) { if (n && px[i] == c) n++; else { if (n) run(&o, &q, c, n); c = px[i]; n = 1; } }
    }
    run(&o, &q, c, n);
  }
  end(&o);
}
static void letgo(void) {                                  /* 16 a time: the stock queue has 32 places */
  u32 left = 16;
  for (u32 k = 0; k < KEYS && left; k++) if (ST->down[k >> 5] >> (k & 31) & 1) { EVENT_KEY(k, 0, 0); ST->down[k >> 5] &= ~(1u << (k & 31)); left--; }
  for (u32 k = 0; k < 8; k++) if (ST->knobs >> k & 1) KNOB(k, 3, 0);
  ST->knobs = 0;
}
static int panel(u32 op, const u8 *p, u32 n) {            /* 1: done, answer 73 */
  u32 k = p[0];
  if (op == 0x74 && n == 1 && k < KEYS) { EVENT_KEY(k, 100, 1); EVENT_KEY(k, 0, 0); ST->down[k >> 5] &= ~(1u << (k & 31)); return 1; }
  if (op == 0x72 && n == 2 && k < KEYS) {
    EVENT_KEY(k, p[1], p[1] ? 1 : 0);
    if (p[1]) ST->down[k >> 5] |= 1u << (k & 31); else ST->down[k >> 5] &= ~(1u << (k & 31));
    return 1;
  }
  if (op == 0x76 && n == 3 && k < 8 && p[1] < 4) {
    int d = p[2] - 64;
    if (d < -8 || d > 8) return 0;                        /* each step runs the stock code, which may read a file */
    if (p[1] == 0) { while (d) { int s = d > 0 ? 1 : -1; KNOB(k, 0, 2 * s); d -= s; } }                 /* as the stock script runner turns them */
    else if (p[1] == 1) { KNOB(k, 1, 0); KNOB(k, 3, 0); KNOB(k, 2, 0); }                 /* press, release, click: the order a real knob gives */
    else if (p[1] == 2) { KNOB(k, 1, 0); ST->knobs |= 1u << k; }
    else { KNOB(k, 3, 0); ST->knobs &= ~(1u << k); }
    return 1;
  }
  return 0;
}
static void state(void) {
  O o; u32 any = 0, a = *(volatile u32 *)0x2000FC28, b = *(volatile u32 *)0x2000FC2C, c = *(volatile unsigned short *)0x2000FF68;
  for (int i = 0; i < 30; i++) any |= ST->dirty[i];
  begin(&o, 0x79); out(&o, any != 0); out(&o, *(volatile u8 *)0x20010794 != 0);
  for (int i = 28; i >= 0; i -= 7) out(&o, a >> i & 127);
  for (int i = 28; i >= 0; i -= 7) out(&o, b >> i & 127);
  for (int i = 14; i >= 0; i -= 7) out(&o, c >> i & 127);
  end(&o);
}

/* ---- the session on a card that is put in after the start ---- */
#define CHANGED (*(volatile u8 *)0x20011D78)              /* the stock code saves the session to the card when this is set */
#define AUTOSAVE (*(volatile u8 *)0x200140AC)
#define LOAD_FILE fw_08010AC4
#define SHOW fw_08016A7C                  /* builds the page again */
#define SESSION "0:/state/session.kbs"
#define RESCUE "0:/state/session.kbs.tmp"                 /* the stock code's own: the only good one if the power failed while it saved */
/* there(), but a card that doesn't answer (it kept us waiting: a quick error is a damaged folder on a good card) counts as not there until it is taken out and put in again: each
   question more would hold the main loop up for seconds. Nothing is written to it */
static u32 answers(const char *p) { u32 t = MS, is = there(p); if (is == 2 && MS - t > 500) { MOUNTED = 0; ST->tries = 3; } return is; }
/* It started without a card and one is there now: the session on it is the owner's. When the stock code is about to save over it, it gets another name. */
static u32 keep_one(const char *from) {                   /* 1: it is safe, or there is none */
  char to[] = "0:/state/kept01.kbs";
  u32 is = answers(from);
  if (is != 1) return !is;
  for (u32 n = 1; n < 100; n++) {
    to[13] = '0' + n / 10; to[14] = '0' + n % 10;
    if ((is = answers(to)) == 1) continue;
    return !is && !(RENAME(from + 2, to + 2) & 255) && !there(from);
  }
  return 0;
}
static void keep_session(void) {
  ST->ours = 0;
  if (keep_one(SESSION) && keep_one(RESCUE)) return;
  if (MOUNTED) AUTOSAVE = 0; else ST->ours = 1;           /* nothing is saved until the next start, or until the card was put in again: then it is asked anew */
}
#define LENT (*(volatile u32 *)0x20010D4C != 0)           /* to a computer, as a USB drive */
/* ---- "USB Drive": the card lent to a computer. The stock code answers the computer from the USB interrupt, where its own clock stands still, so its limits never
   come; it goes on without a card; and it takes a failed read or write for a good one. Now: it isn't opened without a card, it closes by itself when the card is taken
   out, like after "eject" on the computer, and what failed is said to have failed. A card is never changed for another while lent: the computer would write the
   contents of the first onto the second. build.py gives the data waits of the transfer, used by nothing else, a limit of 1 s in the card interface itself. */
#define SD 0x2000EBB8
#define SD_STATE (*(volatile u8 *)0x2000EBEC)
#define SD_ERROR (*(volatile u32 *)0x2000EBF0)            /* cleared as a transfer begins */
#define SD_CLOCK (*(volatile u32 *)0x40023844 & 0x800)    /* without it the stock driver's waits take forever */
#define CARD_STATE fw_080305DC             /* 4: ready for the next, 5 to 7: at work, less: it doesn't answer, or has forgotten that it was chosen */
#define CARD_STOP fw_080307E0
#define DRIVE_READ fw_08030FCC
#define DRIVE_WRITE fw_080310B8
#define DRIVE_CLOSE (*(volatile u32 *)0x20014F24)         /* the computer has ejected it: the main loop closes it */
static int drive_there(void) {                            /* TK->out from 30 on: the card was out, 3 ms or more. It stays so until the drive is closed */
  for (u32 t = CYCLES; !SLOT;) if (CYCLES - t > 504000) { TK->out = 1000; break; }
  return TK->out < 30 && SD_STATE && SD_CLOCK;
}
AT("d_read") int drive_read(u8 lun, u8 *to, u32 at, u16 n) { return drive_there() && !DRIVE_READ(lun, to, at, n) ? 0 : -1; }
AT("d_write") int drive_write(u8 lun, u8 *from, u32 at, u16 n) {
  return drive_there() && !DRIVE_WRITE(lun, from, at, n) && !SD_ERROR && drive_there() && (CARD_STATE(SD) & 15) == 4 ? 0 : -1;
}
/* in place of the stock wait before and after a transfer, 400,000 questions long */
AT("d_settle") void drive_settle(void) {
  u32 t = CYCLES, silent = 0, stopped = 0;
  while (drive_there()) {
    u32 is = CARD_STATE(SD) & 15;
    if (is == 4) return;
    if ((is == 5 || is == 6) && !stopped) { stopped = 1; CARD_STOP(0x40012C00); }          /* a transfer broke off in the middle, and the card waits for its end */
    if ((is < 4 && ++silent == 3) || CYCLES - t > 168000000) TK->out = 1000;     /* it isn't coming back: close the drive */
  }
}
/* A piece of a read after the first that fails: the computer must not take the report for data */
AT("d_scsi") int drive_scsi(void *usb, u32 lun, void *command) {
  int r = fw_0802CB10(usb, lun, command);
  if (r < 0) fw_0802CAC8(usb);
  return 0;
}
/* The settings, as the stock start reads them */
#define READ_SETTINGS fw_08027C70       /* 0: they are there and can't be read, or no card */
#define USE_SETTINGS fw_08027CAC
#define SAVE_SETTINGS (*(volatile u8 *)0x200107D8)        /* they are saved by themselves */
#define SETTINGS_CHANGED (*(volatile u8 *)0x20010AAD)
#define SETTINGS_OLD (*(volatile u8 *)0x20011D79)         /* of an older version: to be saved anew */
#define SETTINGS_UNREAD (*(volatile u8 *)0x20010C45)      /* 0: those in use came from the card's file */
/* Started without the card, the unit runs on its defaults. They aren't written over the owner's file; on a card that has none they are kept like any others. */
static int may_save(void) {
  if (SAVE_SETTINGS || !MOUNTED) return 1;
  if (SETTINGS_UNREAD && answers("0:/settings/settings.dat")) return 0;
  return SAVE_SETTINGS = 1;
}
AT("d_open") void drive_open(void) {                      /* the menu's "USB Drive". A card without a file system may be lent, to be formatted there */
  if (!MOUNTED) {                                         /* the stock code saves the session and the settings first: as in main_hook(), not a start without a card over the owner's */
    remount();
    if (MOUNTED) { if (SETTINGS_CHANGED && !may_save()) SETTINGS_CHANGED = 0; if (ST->ours && MOUNTED && CHANGED) keep_session(); }
  }
  if (SLOT && (MOUNTED || *(volatile u8 *)0x200000F0 == 13)) fw_080290C8();
  else fw_08029730();                    /* "SD Card Info": it says "SD card not mounted" */
}
AT("c_settings") void save_settings(void) { if (may_save()) fw_0801E914(); }      /* in place of the stock function where it is called at once: a knob was assigned */
static void card(void) {
  if (LENT) { if (TK->out >= 30) DRIVE_CLOSE = 1; ST->was = 0; return; }
  if (!CARD_IN) { if (!AUTOSAVE) AUTOSAVE = ST->ours = 1;   /* the next card is asked anew */
    ST->tries = 0; ST->tried = MS; ST->was = TK->out = 0; return; }
  if (!ST->was) { ST->was = 1; TK->out = 0; }             /* it went in just now, and the stock code has tried it */
  if (TK->out >= 30 && SLOT) {                            /* out and in again while the main loop was held up: the stock code hasn't seen it, and the card has forgotten who it is */
    TK->out = 0;                                          /* or only the switch jumped: a card that still answers as the one chosen (4: ready, and up) is left alone */
    if (!MOUNTED || (CARD_STATE(0x2000EBB8) & 15) < 4) { MOUNTED = 0; ST->tries = 0; ST->tried = MS - 1200; }
  }
  if (MOUNTED) { ST->tries = 0; return; }
  if (TOOLS_OPEN || RUNNING || ST->tries >= 3 || MS - ST->tried < 1500) return;
  u32 t = MS;
  ST->tries++; remount();                                 /* the stock code tries once, 0.3 s after the card goes in */
  if (MS - t > 2000) ST->tries = 3;                       /* a card that takes so long to fail holds up everything: not again */
  ST->tried = MS;
}
/* the first pass of the main loop: the stock start has loaded the settings and the last session, if the card was there */
static void begin_here(void) {
  if (MOUNTED) { ST->was = 1; return; }                   /* the usual start; if the card was out since then, card() sees to it */
  if (CARD_IN && !LENT) {
    u32 t = MS; remount(); ST->tries = MS - t > 2000 ? 3 : 1; ST->tried = MS;
    if (MOUNTED) {
      u32 set[45];
      if (READ_SETTINGS(set)) {
        USE_SETTINGS(set); SETTINGS_CHANGED = SETTINGS_OLD; SAVE_SETTINGS = 1;
        if (LOAD_FILE(&SESSION[2]) || LOAD_FILE(&RESCUE[2])) { CHANGED = ST->ours = 0; SHOW(0); return; }
      }
    }
  }
  ST->ours = 1;                                           /* a card may come later, or is there and couldn't be read just now: its session is the owner's */
}

/* ---- the card's SYX folder, for the computer ---- */
#define F_OPENDIR  fw_080329F4
#define F_READDIR  fw_080325C8
#define F_CLOSEDIR fw_08079938
/* CATCHnn.TMP: what a card that failed has left. It isn't shown and can't be asked for */
static int ours_tmp(const u8 *s) {
  const char *t = "CATCH"; u32 i = 0;
  for (; i < 5; i++) if ((s[i] & 0xDF) != (u8)t[i]) return 0;
  if (s[5] == '.') s += 5; else if (s[5] && s[6] && s[7] == '.') s += 7; else return 0;
  return (s[1] & 0xDF) == 'T' && (s[2] & 0xDF) == 'M' && (s[3] & 0xDF) == 'P' && !s[4];
}
/* a name of ours for the card, or 0: 1 to 40 plain characters, no path and nothing FAT refuses */
static int file_name(const u8 *p, u32 n, char *to) {
  if (!n || n > 40 || p[0] == '.') return 0;
  for (u32 i = 0; i < n; i++) {
    const char *no = "/:\\*?\"<>|";
    if (p[i] < ' ' || p[i] > '~') return 0;
    while (*no) if (p[i] == (u8)*no++) return 0;
    to[i] = p[i];
  }
  to[n] = 0; if (to[n - 1] == ' ' || to[n - 1] == '.') return 0;                       /* the card would drop those from the end */
  return !ours_tmp((const u8 *)to);
}
/* the next file of an open folder: 0 no more, 1 a file, 2 the card failed */
static u32 next_file(char *name, u32 room, u32 *size) {
  for (;;) {
    ST->info[6] = (u32)ST->lfn; ST->info[7] = sizeof ST->lfn; ST->lfn[0] = 0;
    if (F_READDIR(ST->fil, ST->info) & 255) return 2;
    const u8 *s = (const u8 *)ST->info + 9, attr = s[-1];
    if (!*s) return 0;
    /* The stock code keeps only the low half of each letter of a long name, so another file's name could come out. The whole letters are in FatFs's own buffer */
    const u16 *wide = *(const u16 **)((u8 *)ST->fil + 0x220); int is_long = ST->lfn[0] && *(u16 *)((u8 *)ST->fil + 0x224) != 0xFFFF;
    u32 i = 0;
    for (; i < room - 1; i++) { u32 c = is_long ? wide[i] : s[i]; if (!c) break; name[i] = c >= ' ' && c <= '~' ? c : '?'; }       /* a ? can't be asked for: the page says so */
    name[i] = 0;
    if (*s == '.' || name[0] == '.' || attr & 0x16 || ours_tmp((const u8 *)name)) continue;    /* folders, hidden files, what macOS leaves behind */
    *size = ST->info[0]; return 1;
  }
}
static u32 open_folder(void) {                            /* 0 open, 1 there is none, 2 the card failed */
  u32 r = F_OPENDIR(ST->fil, "0:/SYX") & 255;
  return !r ? 0 : r == 4 || r == 5 ? 1 : 2;
}
static u32 list(u32 skip, u32 *size, char *name, u32 room) {
  u32 r = allowed(), is; *size = 0; name[0] = 0;
  if (r) return r;
  if ((is = open_folder())) return is == 1 ? R_OK : failed();
  do is = next_file(name, room, size); while (is == 1 && skip--);
  if (is != 1) { name[0] = 0; *size = 0; }
  return (F_CLOSEDIR(ST->fil) & 255) || is == 2 ? failed() : R_OK;
}
static u32 fetch(const char *name) {
  u32 r = allowed(), n = 0;
  if (r) return r;
  if (kept()) return R_UNSAVED;
  ST->len = ST->got = ST->put = 0;
  if ((r = load(name, &n))) return r;
  ST->got = n; return R_OK;
}
static u32 store(u32 size) {                              /* the name is in put_name */
  u32 r = allowed(), is;
  if (r) return r;
  if (kept()) return R_UNSAVED;
  ST->len = ST->got = ST->put = 0;
  if (!size || size > BUF_SIZE) return size ? R_TOO_BIG : R_NOT_SYSEX;
  path(ST->path, ST->put_name);
  if ((is = there(ST->path))) return is == 1 ? R_THERE : failed();
  if (EXISTS(ST->path + 2)) return R_THERE;               /* a folder of that name */
  if (size > CHORD_SETS_AT) { CHORD_SETS = 0; CHORD_CATEGORY = 0xFFFF; }
  ST->put = size; return R_OK;
}
static u32 commit(u32 sum) {                              /* busy, or an error of the card: what came stays, and can be committed again */
  u32 r, n = ST->put;
  if (!n) return R_NOTHING;
  if ((r = allowed())) return r;
  if (crc((const u8 *)BUF, n) != sum) r = R_DAMAGED; else r = check(BUF, n, &ST->count);
  if (r) { ST->put = 0; return r; }
  MKDIRS("/SYX");
  if ((r = save_tmp(n))) return r;
  path(ST->path, ST->put_name);
  if ((r = there(ST->path))) { if (r == 2) return failed(); ST->put = 0; return R_THERE; }
  if (EXISTS(ST->path + 2)) { ST->put = 0; return R_THERE; }
  if (RENAME(ST->tmp + 2, ST->path + 2) & 255) return failed();
  ST->put = 0; return R_OK;
}

/* ---- on the pattern page: the bank's name and MIDI channel, above the knobs' names. Two labels of the unit's own LVGL 9, on its top layer, which the
   stock pages never clear ---- */
#define TITLE     fw_0800E148             /* the stock code's own choice of the word at the top left */
#define COVERED   (*(volatile u32 *)0x20014830 || *(volatile u32 *)0x20014F70 || *(volatile u8 *)0x20017310)   /* a big knob, a chord's name, the name editor: over the page, with its title unchanged */
#define P_PLAY    0x0807CDF7
#define DISPLAY   (*(u32 *)0x2000FD78)                    /* lv_global's default display; its top layer is at 0x2C4 */
#define LV_LABEL  fw_0806BDFC
#define LV_FONT   fw_080764DC
#define LV_COLOUR fw_080764C0
#define LV_POS    fw_08035C34
#define LV_WIDTH  fw_08035C80
#define LV_ALIGN  fw_0807662C
#define LV_TEXT   fw_0806CEE0
#define LV_FLAG   fw_08037E0C
#define LV_UNFLAG fw_08037EB4
#define HIDDEN 1
#define WHITE fw_0800DBD8                 /* of the colour theme in use */
#define RED   fw_0800DC28
static void bank_line(void) {
  const u8 *seq = (const u8 *)0x200106C8; u32 t = seq[0xD3], on = TITLE() == P_PLAY && t < 6 && !COVERED;
  if (!on) {
    if (ST->line) { LV_FLAG(ST->label[0], HIDDEN); LV_FLAG(ST->label[1], HIDDEN); ST->line = 0; }
    return;
  }
  if (!ST->label[1]) {
    if (!DISPLAY) return;
    for (int i = 0; i < 2; i++) {
      u32 l = LV_LABEL(*(u32 *)(DISPLAY + 0x2C4));
      if (!l) return;
      LV_FONT(l, 0x080A547C); LV_POS(l, i ? 165 : 5, 207); LV_WIDTH(l, 150); LV_ALIGN(l, i ? 3 : 1);
      ST->label[i] = l;
    }
  }
  char now[16]; const u8 *track = seq + 33 * t; u32 ch = (track[4] & 15) + 1, i = 0;
  for (; i < 11 && track[9 + i]; i++) now[i] = track[9 + i];
  while (i < 12) now[i++] = 0;
  now[12] = ch; now[13] = now[14] = now[15] = 0;
  u32 same = ST->line;
  for (i = 0; i < 16; i++) if (now[i] != ST->shown[i]) same = 0;
  if (same) return;
  for (i = 0; i < 16; i++) ST->shown[i] = now[i];
  char c[6] = {'C', 'H', ' ', ch > 9 ? '1' : '0' + ch, ch > 9 ? '0' + ch - 10 : 0, 0};
  LV_TEXT(ST->label[0], now); LV_TEXT(ST->label[1], c);
  if (!ST->line) { LV_COLOUR(ST->label[0], WHITE()); LV_COLOUR(ST->label[1], RED()); LV_UNFLAG(ST->label[0], HIDDEN); LV_UNFLAG(ST->label[1], HIDDEN); ST->line = 1; }
}

static void report(u8 op, u32 r, u32 msgs, u32 len, const char *name) {
  O o; begin(&o, op); out(&o, r); out(&o, msgs >> 7 & 127); out(&o, msgs & 127);
  for (int i = 21; i >= 0; i -= 7) out(&o, len >> i & 127);
  while (*name) out(&o, *name++ & 127);
  end(&o);
}

static void serve(void) {
  u8 *p = ST->msg + 5; u32 op = ST->msg[4], n = ST->n - 6, why = 1; O o;
  u32 a = n >= 5 ? sept(p, 5) : 0;
  ST->asked = MS;
  if (op == 0x70 && n == 1) { screen(p[0]); return; }
  if (op == 0x78 && n == 0) { state(); return; }
  if (panel(op, p, n)) { begin(&o, 0x73); end(&o); return; }
  if (op == 0 && n == 0) { begin(&o, 1); out(&o, 'K'); out(&o, 'B'); out(&o, VERSION); out(&o, 23); end(&o); return; }    /* version; 1 monitor, 2 librarian, 4 panel, 8 was built-in banks, 16 files */
  if (op == 0x50 && n == 7) {
    u32 l = sept(p + 5, 2);
    if (l && l <= 256 && readable(a, l)) { begin(&o, 0x51); while (l--) byte(&o, *(volatile u8 *)a++); end(&o); return; }
    why = 2;
  } else if (op == 0x52 && n >= 7) {
    u32 l = sept(p + 5, 2);
    if (n != 7 + 2 * l) why = 3;
    else if (!l || !ram(a, l) || (a < (u32)ST + sizeof(S) && a + l > (u32)ST)) why = 2;   /* not over the monitor itself */
    else { for (u32 i = 0; i < l; i++) ((volatile u8 *)a)[i] = p[7 + 2 * i] << 4 | (p[8 + 2 * i] & 15); begin(&o, 0x53); word(&o, crc((u8 *)a, l)); end(&o); return; }
  } else if (op == 0x54 && n >= 5 && n <= 25 && n % 5 == 0) {
    u32 v[4] = {0, 0, 0, 0};
    for (u32 i = 5; i < n; i += 5) v[i / 5 - 1] = sept(p + i, 5);
    if (readable(a & ~1u, 2)) { u32 r = ((u32 (*)(u32, u32, u32, u32))(a | 1))(v[0], v[1], v[2], v[3]); begin(&o, 0x55); word(&o, r); end(&o); return; }
    why = 2;
  } else if (op == 0x56 && n == 10) {
    u32 l = sept(p + 5, 5);
    if (l <= 0x10000 && readable(a, l)) { u32 c = crc((u8 *)a, l); begin(&o, 0x57); word(&o, c); end(&o); return; }
    why = 2;
  }
  if (op == 0x60 && n >= 2 && n <= 41 && p[0] >= 1 && p[0] <= 3) {
    char name[41]; u32 m = 0, l = 0, r = file_name(p + 1, n - 1, name) ? R_OK : R_NO_FILE;
    if (!r) r = send(name, p[0], &m, &l);
    report(0x61, r, m, l, ""); return;
  }
  if (op == 0x62 && n == 2 && p[0] >= 1 && p[0] <= 3 && p[1]) {
    char name[16]; u32 m, l, r = catch(p[0], p[1], &m, &l, name);
    report(0x63, r, m, l, name); return;
  }
  if (op == 0x67 && n == 0 && UI->open) { report(0x63, R_BUSY, 0, 0, ""); return; }
  if (op == 0x67 && n == 0) { u32 l = ST->len; ST->len = 0; report(0x63, R_OK, 0, l, ""); return; }
  if (op == 0x66 && n == 0) {
    char name[16]; u32 m = ST->msgs, l = ST->len, r; name[0] = 0; r = keep(name);
    report(0x63, r, m, l, name); return;
  }
  if (op == 0x68 && n == 2) {
    char name[80]; u32 size, r = list(sept(p, 2), &size, name, sizeof name), i;
    begin(&o, 0x69); out(&o, r); for (i = 5; i--;) out(&o, size >> 7 * i & 127);
    for (i = 0; name[i]; i++) out(&o, name[i]);
    end(&o); return;
  }
  if (op == 0x6A && n) {
    char name[41]; u32 r = file_name(p, n, name) ? fetch(name) : R_NO_FILE, size = r ? 0 : ST->got;
    begin(&o, 0x6B); out(&o, r); for (int i = 5; i--;) out(&o, size >> 7 * i & 127);
    word(&o, crc((const u8 *)BUF, size)); end(&o); return;
  }
  if (op == 0x6C && n == 7) {
    u32 l = sept(p + 5, 2);
    if (l && l <= 256 && a < ST->got && l <= ST->got - a) { begin(&o, 0x6D); while (l--) byte(&o, BUF[a++]); end(&o); return; }
    why = 2;
  }
  if (op == 0x58 && n > 5) {
    u32 r; ST->put = 0;                                   /* a store that is refused leaves nothing of the last one to commit */
    r = file_name(p + 5, n - 5, ST->put_name) ? store(a) : R_NO_FILE;
    begin(&o, 0x59); out(&o, r); end(&o); return;
  }
  if (op == 0x5A && n > 5 && n % 2) {
    u32 l = (n - 5) / 2, at = a;
    if (TOOLS_OPEN) ST->put = 0;                          /* they were opened meanwhile: the memory is theirs now */
    if (l <= 512 && a < ST->put && l <= ST->put - a) {
      if (at + l > CHORD_SETS_AT) { CHORD_SETS = 0; CHORD_CATEGORY = 0xFFFF; }
      for (u32 i = 0; i < l; i++) BUF[at + i] = p[5 + 2 * i] << 4 | (p[6 + 2 * i] & 15);
      begin(&o, 0x5B); word(&o, crc((const u8 *)BUF + at, l)); end(&o); return;
    }
    why = 2;
  }
  if (op == 0x5C && n == 8) {
    u32 v = 0, r; for (int i = 0; i < 8; i++) v = v << 4 | (p[i] & 15);
    r = commit(v); begin(&o, 0x59); out(&o, r); end(&o); return;
  }
  begin(&o, 0x7F); out(&o, op); out(&o, why); end(&o);
}

/* ---- SysEx files on the unit's own screen: Setup, MIDI Tools, F2. While it is open the stock code sees no key and no knob; it goes on underneath. SEND goes
   out in slices and CATCH comes in by interrupt, so the screen and the X key live on meanwhile ---- */
#define KEYS_N (*(volatile u8 *)0x200103CC)               /* the stock queue of keys: how many, where to read, then 32 times code, velocity, one more */
#define KEYS_R (*(volatile u8 *)0x200103CE)
#define KEYS_AT ((volatile u8 *)0x2000E229)
#define TOOLS_LIST (*(volatile u8 *)0x200107BE && *(volatile u8 *)0x2001721D == 1)  /* MIDI Tools at its list; 2 is the import page (seen on the unit) */
#define LV_OBJ    fw_0803648C
#define LV_BARE   fw_0803AC2C
#define LV_SIZE   fw_08035D40
#define LV_BG     fw_0803B3A4
#define LV_OPA    fw_0803B3CC
#define LV_LONG   fw_0806CD40
#define LV_DELETE fw_0803BBD4
#define DIM   fw_0800DBEC
#define BLACK fw_0800DB9C
#define MARKED fw_0800DBC4
#define SMALL 0x080A547C
#define MIDDLE 0x080A54A0
#define LARGE 0x080A54C4
#define SEGMENTS 0x080AA7D0
enum { BACK, OUT, TITLE_, RIGHT, MARK, ROW, SIZE = ROW + 5, C1 = SIZE + 5, C2, C3, HINT, OUT0, OUT1, PROG0, PROG1, THINGS };
#define TOOLS_CLEAR 0xC000                                /* MIDI Tools empty what lies behind this when they are opened, and only they lead back to our page */
enum { SHUT, LIST, SENDING, CATCHING, SAVING, MESSAGE };
_Static_assert(THINGS <= 23, "o[23] is the line in MIDI Tools");
static char *cat(char *to, const char *s) { while ((*to = *s++)) to++; return to; }
static char *number(char *to, u32 v) {
  char d[12]; u32 n = 0;
  do { d[n++] = '0' + v % 10; v /= 10; } while (v);
  while (n--) { *to++ = d[n]; if (n && n % 3 == 0) *to++ = ','; }
  *to = 0; return to;
}
static char *counted(char *to, u32 msgs, u32 bytes) { to = cat(number(to, msgs), msgs == 1 ? " message, " : " messages, "); return cat(number(to, bytes), " bytes"); }
static int alike(const char *a, const char *b) { while (*a && *a == *b) a++, b++; return *a == *b; }
static void words(u32 i, const char *s) { u32 l = UI->o[i]; const char *now = *(const char **)(l + 0x34); if (!now || !alike(now, s)) LV_TEXT(l, s); }
static void seen(u32 i, int on) { u32 l = UI->o[i], hidden = *(u32 *)(l + 0x2C) & HIDDEN; if (on && hidden) LV_UNFLAG(l, HIDDEN); if (!on && !hidden) LV_FLAG(l, HIDDEN); }
static u32 a_label(u32 parent, u32 font, u32 colour, int x, int y, int w, u32 align) {
  u32 l = LV_LABEL(parent); LV_FONT(l, font); LV_COLOUR(l, colour); LV_POS(l, x, y); LV_WIDTH(l, w); LV_ALIGN(l, align); LV_LONG(l, 4); LV_TEXT(l, ""); return l;
}
static u32 a_box(u32 parent, u32 colour, int x, int y, int w, int h) { u32 b = LV_OBJ(parent); LV_BARE(b); LV_POS(b, x, y); LV_SIZE(b, w, h); LV_BG(b, colour, 0); LV_OPA(b, 255, 0); return b; }
static void draw(void) {
  u32 s = UI->open; char t[64];
  words(BACK, s == LIST ? "< SETUP" : s == SENDING ? "SEND" : "CATCH"); words(TITLE_, "SYSEX");
  words(OUT, UI->port == 1 ? "Out: USB" : UI->port == 2 ? "Out: DIN" : "Out: both"); LV_SIZE(UI->o[OUT1], 25 * (UI->port == 2 ? 1 : UI->port == 1 ? 2 : 3), 3);
  if (s == LIST) cat(number(t, UI->count), UI->count == 1 ? " file" : " files"); else cat(t, s == SENDING ? (UI->port == 1 ? "to USB" : UI->port == 2 ? "to DIN" : "to both") : s == CATCHING ? (!ST->from ? "DIN or USB" : ST->from == 1 ? "from USB" : "from DIN") : "");
  words(RIGHT, t);
  for (u32 i = 0; i < 5; i++) {
    int on = s == LIST && UI->top + i < UI->count;
    if (on) { words(ROW + i, UI->row[i].name); number(t, UI->row[i].size); words(SIZE + i, t); }
    seen(ROW + i, on); seen(SIZE + i, on);
  }
  int marked = s == LIST && UI->count; seen(MARK, marked); if (marked) LV_POS(UI->o[MARK], 0, 68 + 26 * (UI->sel - UI->top));
  int text = s != LIST || !UI->count; seen(C1, text); seen(C2, text); seen(C3, text); seen(PROG0, s == SENDING); seen(PROG1, s == SENDING);
  LV_COLOUR(UI->o[C1], s == MESSAGE ? RED() : WHITE());
  if (s == LIST) { words(C1, "No files yet"); words(C2, "f2 catches a dump"); words(C3, ""); words(HINT, UI->note[0] ? UI->note : "f1 = send    f2 = catch a dump    X = back"); }
  if (s == SENDING) {
    words(C1, UI->row[UI->sel - UI->top].name); char *e = cat(number(t, UI->at), " of "); cat(number(e, UI->total), " bytes"); words(C2, t);
    e = cat(t, "message "); e = cat(number(e, UI->msgs < UI->all ? UI->msgs + 1 : UI->all), " of "); number(e, UI->all); words(C3, t);
    LV_SIZE(UI->o[PROG1], UI->at * 280 / UI->total + 1, 8); words(HINT, "X = cancel");
  }
  if (s == CATCHING && !ST->from) { words(C1, "Start the dump now"); words(C2, "on the other device"); u32 gone = (MS - UI->t0) / 1000; char *e = cat(t, "gives up in "); cat(number(e, gone < 60 ? 60 - gone : 0), " s"); words(C3, t); words(HINT, "X = cancel"); }
  if (s == CATCHING && ST->from) { cat(number(t, ST->len), " bytes"); words(C1, t); cat(number(t, ST->msgs), ST->msgs == 1 ? " message" : " messages"); words(C2, t); words(C3, ""); words(HINT, "ends 2 s after the last message    X = cancel"); }
  if (s == SAVING) { words(C1, "Saving ..."); counted(t, ST->msgs, ST->len); words(C2, t); words(C3, ""); words(HINT, ""); }
  if (s == MESSAGE) { words(C1, UI->title[0]); words(C2, UI->title[1]); words(C3, UI->note); words(HINT, UI->again == 1 ? (ST->len > TOOLS_CLEAR ? "f1 = save again    f2 = forget it" : "f1 = save again    f2 = forget it    X = back") : UI->again == 2 ? "f2 = try again    X = back" : "X = back"); }
}
static void message(u32 again, const char *a, const char *b, const char *c) { UI->open = MESSAGE; UI->again = again; cat(UI->title[0], a); cat(UI->title[1], b); cat(UI->note, c); draw(); }
/* what stands in the way, on a page of its own */
static void trouble(u32 r) {
  message(0, r == R_NO_CARD ? "No card" : r == R_BUSY ? "The KordBot is playing" : r == R_NO_FILE ? "The file is gone" : r == R_TOO_BIG ? "Too big: 100 KB at most" : r == R_NOT_SYSEX ? "That isn't a SysEx file" : r == R_FIRMWARE ? "A firmware update: not sent"
    : r == R_LINE ? "The line gave out" : "The card gave an error", r == R_BUSY ? "Stop it, and wait two seconds." : r == R_NO_CARD ? "Put one in and try again." : r == R_LINE ? "It took no more bytes." : "", "");
}
/* the folder: how many files, and the five on the screen. A file just caught is looked for and marked */
static u32 look(void) {
  for (u32 again = 0; again < 2; again++) {
    u32 r = allowed(), is, size, found = 0; char name[44];
    UI->count = 0;
    if (r) return r;
    if ((is = open_folder())) return is == 1 ? R_OK : failed();
    while ((is = next_file(name, sizeof name, &size)) == 1) {
      if (UI->find[0] && alike(name, UI->find)) { UI->sel = UI->count; found = 1; }
      if (UI->count >= UI->top && UI->count < UI->top + 5) { cat(UI->row[UI->count - UI->top].name, name); UI->row[UI->count - UI->top].size = size; }
      UI->count++;
    }
    if ((F_CLOSEDIR(ST->fil) & 255) || is == 2) { UI->count = 0; return failed(); }
    if (UI->sel >= UI->count) UI->sel = UI->count ? UI->count - 1 : 0;
    u32 top = UI->sel < UI->top ? UI->sel : UI->sel > UI->top + 4 ? UI->sel - 4 : UI->top;
    if (found) UI->find[0] = 0;
    if (top == UI->top) return R_OK;
    UI->top = top;                                        /* the window moved: once more, for the names in it */
  }
  return R_OK;
}
static void to_list(void) { u32 r = look(); if (r) { trouble(r); return; } UI->open = LIST; draw(); }
static void unsaved(const char *why) { char t[40]; cat(number(t, ST->len), " bytes are still in memory."); message(1, why, t, "Put in another card, or make room."); }
static void ui_open(void) {
  u32 r = LV_OBJ(*(u32 *)(DISPLAY + 0x2C4)), w = WHITE(), d = DIM(), red = RED(); u32 *o = UI->o;
  UI->root = r; LV_BARE(r); LV_POS(r, 0, 0); LV_SIZE(r, 320, 240); LV_BG(r, BLACK(), 0); LV_OPA(r, 255, 0);
  o[MARK] = a_box(r, MARKED(), 0, 68, 320, 26); o[OUT0] = a_box(r, 0x2C2C26, 82, 19, 75, 3); o[OUT1] = a_box(r, red, 82, 19, 25, 3); o[PROG0] = a_box(r, 0x2C2C26, 20, 116, 280, 8); o[PROG1] = a_box(r, red, 20, 116, 1, 8);
  o[BACK] = a_label(r, MIDDLE, red, 6, 3, 74, 1); o[OUT] = a_label(r, SMALL, w, 82, 4, 75, 2); o[TITLE_] = a_label(r, SEGMENTS, w, 4, 33, 150, 1); o[RIGHT] = a_label(r, SMALL, d, 200, 42, 114, 3);
  for (u32 i = 0; i < 5; i++) { o[ROW + i] = a_label(r, LARGE, w, 8, 72 + 26 * i, 226, 1); o[SIZE + i] = a_label(r, MIDDLE, d, 236, 73 + 26 * i, 78, 3); }
  o[C1] = a_label(r, LARGE, w, 4, 88, 312, 2); o[C2] = a_label(r, MIDDLE, w, 4, 134, 312, 2); o[C3] = a_label(r, MIDDLE, d, 4, 158, 312, 2); o[HINT] = a_label(r, SMALL, d, 6, 222, 310, 1);
  UI->mine = 1; UI->want = UI->acc1 = UI->acc2 = UI->top = UI->sel = 0; UI->note[0] = UI->find[0] = 0; if (!UI->port) UI->port = 2;
  ST->got = ST->put = 0; UI->open = LIST;                 /* a copy to or from the computer ends here: the memory is wanted */
  if (kept()) { unsaved("The last dump isn't saved"); return; }
  if (ST->len) { ST->len = 0; cat(UI->note, "The dump that wasn't saved is gone."); }
  to_list();
}
static void ui_close(void) { LV_DELETE(UI->root); UI->open = SHUT; UI->root = 0; UI->mine = 0; }
static void job_over(void) { ST->job = 0; ST->cancel = UI->stop = 0; release(); }
static void start_send(void) {
  char name[41]; u32 n = 0, r; const char *f = UI->row[UI->sel - UI->top].name;
  if (!UI->count) return;
  while (f[n]) n++;
  UI->note[0] = 0;
  if (!file_name((const u8 *)f, n, name)) { message(0, "That name can't be used", "At most 40 plain letters.", "Rename the file on a computer."); return; }
  if ((r = allowed())) { trouble(r); return; }
  ST->len = 0;
  if ((r = load(name, &UI->total)) || (r = check(BUF, UI->total, &UI->all))) { trouble(r); return; }
  ST->job = 1; ST->cancel = UI->stop = 0; shut(); UI->at = UI->msgs = UI->paid = 0; UI->moved = MS; UI->t0 = MS + 100;       /* what is still in the queues goes out first */
  UI->open = SENDING; draw();
}
/* a slice: three bytes a millisecond since the message began, as DIN takes them, and never more than the queues have room for. paid: bytes of this message */
static void pass_send(void) {
  u32 now = MS, r = 0, left = 64;
  if (UI->stop) r = R_CANCELLED;
  while (!r && UI->at < UI->total && (int)(now - UI->t0) >= 0 && UI->paid < (now - UI->t0 + 1) * 3 && left--) {
    u8 b[4] = {4, 0, 0, 0}; u32 k = 0, last = 0;
    if (UI->port & 2 && DIN_FREE() < 4) break;
    while (k < 3 && !last) { u8 c = BUF[UI->at + k]; b[++k] = c; last = c == 0xF7; }
    if (last) b[0] = 4 + k;
    if (UI->port & 1 && USB_PUT(b, 4, 0, 0)) break;       /* no room: the same bytes the next time round */
    if (UI->port & 2) for (u32 i = 1; i <= k; i++) din(b[i]);
    UI->at += k; UI->paid += k; UI->moved = now;
    if (last) { UI->msgs++; UI->paid = 0; UI->t0 = now + 100; }
  }
  if (!r && UI->at < UI->total) {
    if ((int)(now - UI->t0) < 0) UI->moved = now;
    if (now - UI->moved < 2000) { if (now - UI->sec >= 150) { UI->sec = now; draw(); } return; }
    r = R_LINE;
  }
  if (r && UI->paid) {                                    /* inside a message: it is ended, on each port that still takes a byte */
    u8 b[4] = {5, 0xF7, 0, 0};
    if (UI->port & 1) for (u32 t = MS; USB_PUT(b, 4, 0, 0);) if (MS - t > 200) { ST->torn = 1; break; }
    if (UI->port & 2) din(0xF7);
  }
  job_over();
  if (r == R_LINE) { trouble(r); return; }
  counted(cat(UI->note, r ? "Cancelled after " : "Sent: "), UI->msgs, UI->at); to_list();
}
static void start_catch(void) {
  u32 r = catch_begin(3); UI->note[0] = 0;
  if (r == R_UNSAVED) { unsaved("The last dump isn't saved"); return; }
  if (r) { trouble(r); return; }
  ST->cancel = UI->stop = 0; UI->t0 = UI->sec = MS; UI->open = CATCHING; draw();
}
static void pass_catch(void) {
  if (UI->stop) ST->cancel = 1;                           /* X has a flag of its own: a request from a computer clears the other */
  if (catch_going(UI->t0, 20)) { if (MS - UI->sec >= 150) { UI->sec = MS; draw(); } return; }
  if (UI->stop && !ST->bad) ST->bad = 3;                  /* here, not by ST->cancel: a request that comes just now would clear that, and a part would pass for the whole */
  u32 r = catch_end(); ST->cancel = UI->stop = 0;
  if (r) { cat(UI->note, "Nothing came."); to_list(); return; }
  UI->open = SAVING; UI->t0 = MS; draw();
}
static void save_it(void) {
  char name[16]; u32 m = ST->msgs, l = ST->len, r; name[0] = 0; UI->note[0] = 0;
  r = keep(name);
  if (!r) { counted(cat(UI->note, "Saved: "), m, l); cat(UI->find, name); to_list(); return; }
  if (r == R_DAMAGED || r == R_CANCELLED || r == R_TOO_BIG) {
    char t[40]; cat(cat(t, "Kept as "), name);
    message(2, r == R_DAMAGED ? "Not whole" : r == R_CANCELLED ? "Cancelled" : "Too big: 100 KB at most", r == R_DAMAGED ? "A byte was lost on the way." : "Only a part of it came in.", t); return;
  }
  if (r == R_NOTHING) { trouble(R_CARD); return; }
  unsaved(r == R_FULL ? "Not saved: the card is full" : r == R_NO_CARD ? "Not saved: no card" : r == R_BUSY ? "Not saved: it is playing" : "Not saved: a card error");
}
static void ui_key(u32 key, u32 down) {
  u32 s = UI->open;
  if (key == 63 && !down) { if (UI->want && s == LIST) ui_close(); UI->want = 0; return; }         /* closed when X comes up, so that the stock code never sees half a key */
  if (!down) return;
  if (key == 63) {
    if (s == LIST) UI->want = 1;
    else if (s == SENDING || s == CATCHING) UI->stop = 1;
    else if (s == MESSAGE && UI->again == 1 && ST->len > TOOLS_CLEAR) {}          /* leaving would lose it: F1 or F2 */
    else if (s == MESSAGE) { UI->note[0] = 0; if (UI->again == 1 || !MOUNTED) { UI->open = LIST; UI->want = 1; } else to_list(); if (UI->open == MESSAGE) { UI->open = LIST; UI->want = 1; } }
  }
  else if (s == LIST && key == 56) start_send();
  else if (s == LIST && key == 57) start_catch();
  else if (s == MESSAGE && UI->again == 1 && key == 56) { UI->open = SAVING; UI->t0 = MS; draw(); }
  else if (s == MESSAGE && UI->again == 1 && key == 57) { ST->len = 0; UI->note[0] = 0; to_list(); }
  else if (s == MESSAGE && UI->again == 2 && key == 57) start_catch();
}
/* before the stock main function takes the keys. A key that went down before our page was there comes up for the stock code too, or its note would sound on */
static void went(const volatile u8 *e) { if (e[0] < 96) { if (e[1]) UI->down[e[0] >> 5] |= 1u << (e[0] & 31); else UI->down[e[0] >> 5] &= ~(1u << (e[0] & 31)); } }
#define KEY_IN fw_0800AEE8      /* into the stock queue */
static void ui_keys(void) {
  if (UI->open) {
    u8 up[32]; u32 n = 0;
    while (KEYS_N) {
      u32 r = KEYS_R; volatile u8 *e = KEYS_AT + 3 * r; u32 key = e[0], down = e[1];
      u32 p = off(); KEYS_R = (r + 1) & 31; KEYS_N--; on(p);
      if (!down && key < 96 && UI->down[key >> 5] >> (key & 31) & 1) { UI->down[key >> 5] &= ~(1u << (key & 31)); if (n < 32) up[n++] = key; continue; }
      ui_key(key, down);
      if (!UI->open) break;                               /* what comes after belongs to the stock code again */
    }
    for (u32 i = 0, rest = KEYS_N; i < rest; i++) went(KEYS_AT + 3 * ((KEYS_R + i) & 31));
    for (u32 i = 0; i < n; i++) KEY_IN(up[i], 0, 0);
    return;
  }
  for (u32 i = 0, n = KEYS_N; i < n; i++) {
    volatile u8 *e = KEYS_AT + 3 * ((KEYS_R + i) & 31);
    if (e[0] != 57 || !e[1] || UI->want || !TOOLS_LIST) { went(e); continue; }
    e[0] = 63; KEY_IN(63, 0, 0); UI->want = 1; UI->sec = MS;       /* F2: MIDI Tools get an X, down and up, and close; then we open */
  }
}
static void ui_turn(u32 k, int d) {
  if (UI->open != LIST || k > 1) return;
  int *acc = (int *)(k ? &UI->acc2 : &UI->acc1); *acc += d; int n = *acc / 2;       /* a detent is 2 */
  if (!n) return;
  *acc -= 2 * n;
  if (k) { UI->port = n > 0 ? (UI->port == 2 ? 1 : UI->port == 1 ? 3 : 2) : (UI->port == 2 ? 3 : UI->port == 3 ? 1 : 2); draw(); return; }
  int to = (int)UI->sel + n; if (to >= (int)UI->count) to = (int)UI->count - 1; if (to < 0) to = 0;
  if ((u32)to == UI->sel && !UI->note[0]) return;
  UI->sel = to; UI->note[0] = 0;
  if (UI->sel < UI->top || UI->sel > UI->top + 4) to_list(); else draw();
}
AT("e_knob") void knob_hook(u32 k, u32 kind, int d) { init(); if (!UI->open) OLD_KNOB(k, kind, d); else if (!kind) ui_turn(k, d); }
static void ui_pass(void) {
  u32 list = !UI->open && TOOLS_LIST;
  if (list && !UI->o[23] && DISPLAY) UI->o[23] = a_label(*(u32 *)(DISPLAY + 0x2C4), SMALL, DIM(), 165, 205, 150, 3);
  if (UI->o[23]) { if (list) words(23, "f2 = SysEx files"); seen(23, list); }
  if (!UI->open) {
    if (!UI->want) return;
    if (!TOOLS_OPEN && DISPLAY) ui_open(); else if (MS - UI->sec > 1000) UI->want = 0;
    return;
  }
  if (UI->open == SENDING) pass_send();
  else if (UI->open == CATCHING) pass_catch();
  else if (UI->open == SAVING && MS - UI->t0 > 120) save_it();                   /* first the screen says so */
}

/* Notes held on the keys. The stock code works out a note's channel and number again when the key comes up, and by then the page, the track, its octave, the play channel
   or the arpeggio may have changed: the note sounded on. We remember them as the note goes out. */
#define SEND fw_0801C3C8                 /* status, note, velocity, 3, port */
#define KEY_NOTES ((volatile u8 *)0x20010C11)             /* the note of each of the 24 keys on the play pages, 0xFF: none; now in the sequencer too */
#define RECORD_OFF fw_080205A4
#define KEY_LIGHT fw_0800B064
#define PLACE ((*(volatile u32 *)0x20010798 & 0xFF00FF00) | *(volatile u8 *)0x20010794)      /* the pattern, the track, and whether it plays */
#define RECORDED ((volatile u8 *)0x2000FCD4)              /* the steps that notes still held were recorded on: 12 pads, 128 notes; 0xFF: none */
#define PADS_HELD (*(volatile u8 *)0x20014730)            /* the pads (and chords from outside) that are held */
#define CHORDS_HELD (*(volatile u8 *)0x20017382)          /* and the chord keys of the Diatonic page */
#define CHORD_HELD ((volatile u8 *)0x2001737A)
#define CHORD_STOP fw_0801C964
#define CHORD_PLAY fw_0801D638
#define PAD_DOWN fw_0801B16C
#define PAD_UP fw_0801DB58                 /* plays the one below again */
/* The length of a note being recorded was written to the same step of whatever pattern and track are there when it ends. It now keeps the length it has.
   The same after Stop: a key let go then left its step behind, for the next key up */
AT("n_notes") static __attribute__((noinline)) void same_place(void) {
  u32 p = PLACE;
  if (p != UI->place) { UI->place = p; for (u32 i = 0; i < 140; i++) RECORDED[i] = 0xFF; }
}
AT("n_notes") __attribute__((noinline)) void note_out(u8 *m) { SEND(m); }
AT("n_notes") __attribute__((noinline)) void held_on(u8 *m) { UI->held[m[1]] = m[0] - 0x8F; note_out(m); }
AT("n_notes") void own_on(u8 *m) { KEY_NOTES[UI->key] = m[1]; held_on(m); }
AT("n_notes") __attribute__((noinline)) void held_off(u8 *m) {
  u8 *h = &UI->held[m[1]];
  same_place();
  if (*h) { m[0] = *h + 0x7F; *h = 0; }
  note_out(m);
}
/* Each key before the stock code looks at it. A key that comes up ends its own note here; the stock code's three calls that did it are gone, the rest of its work stays */
AT("n_notes") __attribute__((noinline, used)) static void key_first(u32 key, u32 down) {
  same_place();
  UI->key = key;
  if (down) { if (key - 24 < 32) UI->under = PADS_HELD; return; }
  u32 note;
  if (key >= 24 || (note = KEY_NOTES[key]) > 127) return;
  if (!UI->held[note]) { if (LIVE[0] == 5) KEY_NOTES[key] = 0xFF; return; }      /* an outside key ended it. In the sequencer the stock code doesn't look at the table */
  u32 m = note << 8 | 3 << 24;
  KEY_NOTES[key] = 0xFF;
  held_off((u8 *)&m); RECORD_OFF(note); KEY_LIGHT(key, 0);
}
/* in place of "ldrb.w fp, [r4]", with the key in r5 and whether it went down in r9 */
AT("n_notes") __attribute__((naked)) void key_event(void) {
  __asm__ volatile("push {r4, lr}\n mov r0, r5\n mov r1, r9\n bl key_first\n ldrb.w r11, [r4]\n pop {r4, pc}");
}
AT("n_notes") void pedal(u8 *m) { if (m[2]) UI->pedal = m[0]; else if (UI->pedal) { m[0] = UI->pedal; UI->pedal = 0; } note_out(m); }
AT("n_notes") static __attribute__((noinline)) void chord_off(void) { CHORD_STOP(); }
/* Chord keys and pads together on the Diatonic page: the stock code stopped the chord when either came up, though the other was held.
   A chord key or a pad came up and it wants to stop the chord: */
AT("n_notes") void chord_stop(void) {
  u32 n = PADS_HELD;
  if (UI->key >= 56 && (n | CHORDS_HELD)) return;         /* a pad that is empty, or was only stored to */
  if (n) {
    if (n <= UI->under) { PAD_DOWN(0x7F00, 0, 0, 0); PAD_UP(0x7F00); }       /* the pad was there first: it sounds again. Else it sounds already */
    LIVE[4] = 1;
  } else chord_off();
}
/* the last pad came up */
AT("n_notes") void pads_empty(void) {
  u32 n = CHORDS_HELD;
  if (!n) { chord_off(); return; }
  if (!UI->under) CHORD_PLAY(CHORD_HELD[n - 1], LIVE[3]);
  UI->under = 0; LIVE[4] = 1;
}
/* Mute and Solo stopped only the notes of tracks with one voice. When a track falls silent, from wherever, its up to 12 notes are due now, and the timer's interrupt ends them;
   so is the chord, if this track played it, and the stock main loop ends that */
#define IS_SILENT fw_08020E70
#define NOTE_ENDS ((volatile u32 *)0x200102AC)
#define NOW_TICK (*(volatile u32 *)0x20012598)
#define CHORD_TRACK (*(volatile u8 *)0x2001755A)
#define CHORD_ENDS (*(volatile u32 *)0x20017548)          /* in milliseconds */
AT("n_notes") static __attribute__((noinline)) void silence(void) {
  for (u32 t = 0; t < 6; t++) {
    u32 now = IS_SILENT(t), was = UI->silent[t];
    UI->silent[t] = now;
    if (now <= was) continue;
    if (CHORD_TRACK == t) CHORD_ENDS = MS;
    for (u32 i = 0; i < 12; i++) NOTE_ENDS[12 * t + i] = NOW_TICK;
  }
}
/* ---- pads, banks and files: errors of the stock firmware put right. What could be changed in place is in build.py; here is what needs room, in assembler where that is
   smaller. A function called fw_ and an address is the maker's: build.py takes the address from the name, and a call is 4 bytes instead of 10 ---- */

/* A file opened in MIDI Tools lays its first chords on the pads, and a tap there lays another. X wrote them over the owner's pads on the card. Now his pads are put
   aside before the first (0x2001761E: that was done since the page was opened), and come back, with their lights, when it is closed; what was laid on a pad that was
   empty stays. A pad: 44 bytes, the first says that it is in use. 0x6407DDF0: the end of BUF, which MIDI Tools don't use, and we don't while they are open */
_Static_assert(0x6407DDF0 + 12 * 44 == (u32)ST, "the pads put aside end where ST begins: the loop looks for 13 zero bits");
AT("p_files") __attribute__((naked)) void pads_lay(void) {
  __asm__("push {r4, lr}\n ldr r4, 8f\n ldrb r0, [r4]\n cbnz r0, 1f\n movs r0, #1\n strb r0, [r4]\n ldr r0, 9f\n ldr r1, 7f\n mov.w r2, #528\n bl fw_0807BAF4\n"          /* memcpy */
          "1: bl fw_080270AC\n pop {r4, pc}\n"
          ".global pads_back\n .thumb_func\n pads_back: push {r3, r4, r5, lr}\n ldr r4, 9f\n ldr r5, 7f\n"
          "2: ldrb r3, [r4]\n cbz r3, 3f\n mov r0, r5\n mov r1, r4\n movs r2, #44\n bl fw_0807BAF4\n"
          "3: adds r4, #44\n adds r5, #44\n lsls r3, r4, #19\n bne 2b\n bl fw_0800FA84\n bl fw_0807A27C\n pop {r3, r4, r5, pc}\n"                               /* the lights; the card */
          ".p2align 2\n 7: .word 0x200010DC\n 8: .word 0x2001761E\n 9: .word 0x6407DDF0\n");
}
/* While a file's chords lie there (0x2001761E), the pads aren't written to the card: a tap did, and with the power gone before X the owner's were lost. pads_back() writes them.
   editor_opens: the voicing editor wrote the pad as it opened; what is left of that is "draw the page again" */
AT("p_files") __attribute__((naked)) void pads_save(void) {
  __asm__("ldr r3, 8f\n ldrb r3, [r3]\n cbnz r3, 1f\n b.w fw_0807A27C\n 1: bx lr\n"
          ".global editor_opens\n .thumb_func\n editor_opens: ldr r2, 9f\n ldr r3, [r2]\n adds r3, #1\n str r3, [r2]\n bx lr\n .p2align 2\n 8: .word 0x2001761E\n 9: .word 0x200141DC\n");
}
/* "Save Bank (name)" and "Save Sequence (name)" write over the file of that name. The names (at 8 and 9) stayed when the pads or the sequence had come from somewhere
   else since: a pad library's bank that is kept, a sequence with pads of its own, a project */
AT("p_files") __attribute__((naked)) void library_kept(void) {
  __asm__("ldr r3, 8f\n strb r2, [r3]\n b.w fw_0801F734\n"                               /* r2 is 0 here */
          ".global song_pads\n .thumb_func\n song_pads: ldr r3, 8f\n mov.w r12, #0\n strb.w r12, [r3]\n b.w fw_0801F750\n"
          ".global project_names\n .thumb_func\n project_names: movs r3, #0\n ldr r2, 8f\n strb r3, [r2]\n ldr r2, 9f\n strb r3, [r2]\n b.w fw_08079FA8\n"
          ".p2align 2\n 8: .word 0x200126E1\n 9: .word 0x20013B4D\n");
}
/* The voicing editor knows roots and shapes. A pad stored in Diatonic has a key, a scale and a degree: the editor showed it empty. In place of its look at the pad's kind
   (r3: the pad, r4: the editor, r5: the pad's number, r0: the pads): for such a pad it gets one with the same chord as root and shape. */
AT("p_files") __attribute__((naked)) void edit_diatonic(void) {
  __asm__("ldrb r2, [r3, #2]\n cmp r2, #2\n bne 1f\n mov r6, lr\n"
          "ldrb r0, [r3, #6]\n ldrb r1, [r3, #7]\n ldrb r2, [r3, #5]\n mov r8, r1\n"
          "ldrsb.w r7, [r4, #0x8C]\n cmp r2, #7\n itt eq\n addeq r7, #12\n moveq r2, #0\n"      /* the 8th degree is the first, an octave up; r7: Diatonic's own octave */
          "bl fw_08025E24\n add r7, r0\n mov r0, r8\n mov r1, r2\n bl fw_08025E04\n"
          "add r3, sp, #8\n strb r7, [r3, #4]\n strb r0, [r3, #5]\n movs r2, #0x2C\n mls r0, r2, r5, r3\n movs r2, #1\n mov lr, r6\n"
          "1: cmp r2, #4\n bx lr\n");
}
/* The editor writes a new pad, and the inversion was left out. r2: the pad; sp + 0x2C, before the push: its place in the new one. Where it is depends on the pad's kind; pads of plain notes have
   none. "tri" (16) is a chord of two notes: the stock code plays it without its inversion, but not what the editor makes of it, so there it goes */
AT("p_files") __attribute__((naked)) void edit_inversion(void) {
  __asm__("push {r0, r1, r3, lr}\n ldrb r0, [r2, #2]\n movs r6, #0\n cmp r0, #5\n bne 1f\n ldrb r6, [r2, #0x1E]\n b 4f\n"
          "1: cmp r0, #2\n bhi 4f\n beq 2f\n ldrb r6, [r2, #6]\n ldrb r0, [r2, #5]\n b 3f\n"
          "2: ldrb r6, [r2, #8]\n ldrb r0, [r2, #7]\n ldrb r1, [r2, #5]\n cmp r1, #7\n it eq\n moveq r1, #0\n bl fw_08025E04\n"     /* Diatonic: which chord is it? */
          "3: cmp r0, #16\n it eq\n moveq r6, #0\n"
          "4: strb.w r6, [sp, #0x3C]\n ldrb.w r2, [r2, #0x20]\n pop {r0, r1, r3, pc}\n");
}
/* A few words (r0) over the page, for 1.2 seconds: the page the stock code shows for a knob that is turned (0x20014830; its bar is 8 before), handed to what takes a chord's
   name away again (0x20014F70, and its time), as the time of the first is a setting that may be 0 */
AT("p_files") __attribute__((naked)) void say(const char *what) {
  __asm__("push {r4, lr}\n mov r4, r0\n bl fw_080161C0\n movs r2, #0\n movs r3, #1\n push {r2, r3}\n mov r2, sp\n mov r1, r4\n bl fw_08016708\n"
          "ldr r4, 8f\n ldr r0, [r4]\n movs r1, #1\n bl fw_08037E0C\n ldr r0, [r4, #8]\n ldr r1, [r4, #12]\n movs r2, #0\n str r2, [r4, #8]\n str.w r0, [r4, #0x748]\n str.w r1, [r4, #0x74C]\n"
          "pop {r2, r3, r4, pc}\n .p2align 2\n 8: .word 0x20014828\n");
}
/* The rows that save threw a bad result away, and did nothing without a card. The unit's own saving doesn't come through here: it would say so every 3 seconds */
AT("p_files") __attribute__((naked)) void save_bank(void) {
  __asm__("push {r3, lr}\n bl fw_08016B8C\n b 1f\n"
          ".global save_project\n .thumb_func\n save_project: push {r3, lr}\n bl fw_08018250\n b 1f\n"
          ".global save_sequence\n .thumb_func\n save_sequence: push {r3, lr}\n bl fw_0800F7AC\n"
          "1: cbnz r0, 2f\n adr r0, 3f\n bl say\n movs r0, #0\n 2: pop {r3, pc}\n .p2align 2\n 3: .asciz \"Save failed\"\n .p2align 2\n");
}
/* MIDI Tools' Save Memory Bank names the bank after the MIDI file, and wrote over a bank of that name: now it takes the next free one, "name 2". In place of the call that
   makes the path (r0: to, r1: its room, r2: "/banks/%s.kmb", r3: the name, 64 bytes; the unit's list shows none longer than 59) */
AT("p_files") __attribute__((naked)) void free_name(void) {
  __asm__("push {r0, r1, r2, r3, r4, r5, r6, lr}\n mov r0, r3\n bl fw_08008284\n cmp r0, #56\n it hi\n movhi r0, #56\n ldr r3, [sp, #12]\n adds r4, r0, r3\n movs r5, #2\n"
          "1: ldm.w sp, {r0, r1, r2, r3}\n bl fw_0807BCA0\n ldr r0, [sp]\n bl fw_0800B808\n cbz r0, 2f\n"          /* snprintf; is there such a file? */
          "mov r0, r4\n movs r1, #6\n adr r2, 3f\n mov r3, r5\n adds r5, #1\n bl fw_0807BCA0\n b 1b\n 2: pop {r0, r1, r2, r3, r4, r5, r6, pc}\n .p2align 2\n 3: .asciz \" %u\"\n");
}
/* F1 in MIDI Tools on a file it can't play did nothing. In place of the call that draws the list again. r5: is one playing (X comes here too, with something else in it);
   r6: -1 if F1 was there to stop it, or there is no file at all; else an address */
AT("p_files") __attribute__((naked)) void play_tried(void) {
  __asm__("push {r3, lr}\n bl fw_0802A784\n ldr r3, 3f\n cmp r3, r5\n bne 1f\n ldrb r3, [r5]\n cbnz r3, 1f\n cmp r6, #0\n ble 1f\n adr r0, 2f\n bl say\n 1: pop {r3, pc}\n"
          ".p2align 2\n 2: .asciz \"Can't play\"\n .p2align 2\n 3: .word 0x2001528D\n");
}
/* "Save As" with a name that is there already: the first OK asks, with the stock code's own words, the second goes on. In the name editor (r6; r3: what it does with
   the name). Asked for one name (its sum is kept in two free bytes of the editor, which are 0 when it opens), it asks again for another */
extern u32 fw_0800B808(const char *);                     /* is there such a file? */
extern int fw_0807BCA0(char *, u32, const char *, ...);   /* snprintf */
extern void fw_080743F8(char *, const char *), fw_0806CEE0(u32, const char *);
AT("p_ask") u32 may_replace(char *ed) {
  static const u32 where[][3] = {{0x08010E49, 0x080A6FCF, 0x080F8F13}, {0x08010FC1, 0x080A7079, 0x080A6FE1}, {0x080145C1, 0x080A6FBE, 0x080A70AE}};     /* "/banks", ".kmb"; projects; sequences */
  u32 sum = 1; char name[64], file[96];
  for (u32 i = 1; i < 18; i++) sum = sum * 31 + ed[i];
  if (*(u16 *)(ed + 0x12) != (u16)sum) for (u32 i = 0; i < 3; i++) if (*(u32 *)(ed + 0x20) == where[i][0]) {
    fw_080743F8(name, ed + 1); fw_0807BCA0(file, 96, (const char *)0x080A6FD9, where[i][1], name, where[i][2]);
    if (fw_0800B808(file)) { *(u16 *)(ed + 0x12) = sum; fw_0806CEE0(*(u32 *)(ed + 0x54), (const char *)0x080AADC8); return 0; }
  }
  ed[0] = 0; return 1;
}
AT("p_ok") __attribute__((naked)) void name_done(void) { __asm__("push {r3, lr}\n mov r0, r6\n bl may_replace\n cmp r0, #0\n pop {r3, pc}\n"); }

/* ---- Diatonic: the chords of a scale ----
   The stock table has the chord kinds of the first ten scales; every later scale played those of Major, with notes that aren't in it. These are the other 39 (Chromatic keeps
   Major's): the kind of chord, one of the unit's own, on each of the seven keys. In a scale of seven notes, the major, minor, diminished or augmented chord of every second note of the scale; else
   the one it had if that stays in the scale, or the plainest one that stays in the scale; and where none does, the major or minor chord with one note outside. */
AT("d_kinds") const u8 KINDS[39][7] = {
  {1, 2, 2, 1, 1, 2, 3}, {1, 12, 2, 12, 2, 1, 12}, {3, 2, 3, 1, 3, 2, 3}, {6, 6, 6, 6, 6, 6, 6},      /* Chromatic, Pentatonic, Diminished, Whole Tone */
  {2, 2, 12, 16, 6, 12, 1}, {2, 1, 12, 2, 12, 2, 1}, {1, 12, 2, 12, 2, 1, 12}, {2, 17, 6, 16, 1, 1, 2},      /* Blues 2, Pentatonic Minor, Pentatonic Major, Hungarian Minor */
  {6, 1, 1, 2, 12, 6, 12}, {2, 16, 1, 12, 1, 2, 16}, {6, 3, 6, 2, 6, 6, 1}, {12, 2, 1, 12, 2, 12, 2},      /* Persian, Hirojoshi, Arabian, Scottish */
  {1, 1, 2, 2, 17, 6, 16}, {1, 1, 2, 2, 17, 6, 16}, {6, 6, 1, 6, 3, 6, 2}, {6, 2, 1, 1, 6, 3, 12},      /* Hungarian Folk, Byzantine, Leading Tone, Enigmatic */
  {1, 1, 3, 3, 2, 2, 6}, {1, 3, 3, 2, 2, 6, 1}, {1, 3, 3, 3, 2, 2, 16}, {1, 1, 3, 2, 3, 6, 2},      /* Overtone, Hindu, Hungarian Major, Spanish Gypsy */
  {17, 6, 16, 1, 1, 2, 2}, {2, 6, 1, 6, 2, 1, 6}, {2, 6, 1, 1, 3, 3, 2}, {2, 1, 6, 2, 6, 1, 6},      /* Oriental, Gypsy Minor, Javanese, Neapolitan Minor */
  {2, 6, 6, 1, 6, 3, 6}, {12, 16, 12, 3, 2, 12, 16}, {16, 1, 12, 1, 2, 16, 1}, {2, 12, 16, 12, 3, 2, 12},      /* Neapolitan Major, In Sen, Iwato, Kumoi */
  {12, 2, 12, 2, 1, 12, 2}, {12, 2, 1, 12, 2, 12, 2}, {2, 13, 1, 16, 1, 2, 13}, {1, 12, 2, 12, 2, 1, 12},      /* Egyptian, Yo, Balinese, Mongolian */
  {1, 6, 2, 6, 1, 6, 1}, {2, 17, 6, 12, 3, 2, 6}, {17, 1, 16, 3, 2, 6, 17}, {1, 2, 2, 1, 1, 3, 2},      /* Augmented, Pelog, Mystic, Bebop */
  {1, 2, 1, 3, 1, 2, 3}, {1, 2, 2, 1, 1, 2, 1}, {3, 2, 2, 6, 2, 1, 1},      /* Bebop Dorian, Bebop Dominant, Spanish 8-Tone */
};
/* chord_type(scale, key), chord_root(key note, scale, key). In a scale of five or six notes the keys past its end played the first note again: now they go on, an octave up.
   In assembler, as the callers count on r1 and r2 staying as they are */
AT("d_chords") __attribute__((naked)) void chord_type(void) {
  __asm__("cmp r1, #6\n bhi 1f\n cmp r0, #48\n it hi\n movhi r0, #10\n cmp r0, #9\n ite hi\n ldrhi r3, 8f\n ldrls r3, 9f\n rsb r0, r0, r0, lsl #3\n add r0, r3\n ldrb r0, [r0, r1]\n bx lr\n"
          "1: movs r0, #1\n bx lr\n .p2align 2\n 8: .word KINDS - 70\n 9: .word 0x080B05B6\n");
}
AT("d_chords") __attribute__((naked)) void chord_root(void) {
  __asm__("push {r2, r4, lr}\n cmp r2, #6\n bhi 2f\n cmp r1, #48\n bhi 2f\n ldr r3, 9f\n movs r4, #24\n mla r4, r4, r1, r3\n ldrb r3, [r4, #8]\n cmp r1, #11\n blo 1f\n"
          "cmp r2, r3\n itt hs\n subhs r2, r3\n addhs r0, #12\n 1: cmp r2, r3\n bhs 2f\n add r4, r2\n ldrb r3, [r4, #9]\n add r0, r3\n uxtb r0, r0\n"
          "2: pop {r2, r4, pc}\n .p2align 2\n 9: .word 0x080A57C4\n");
}
/* ---- the unit says what is on it: a line under ISLA's own at the start, and in Setup > About ----
   The letters: Montserrat Medium (SIL Open Font License 1.1, Copyright 2024 The Montserrat.Git Project Authors), 10 rows of 4 bit points each, the first point of a byte in its high half */
void fw_0801AD56(u32 *);
void fw_0801AD1E(u32, u32, u32, u32);
AT("s_name") const char LETTERS[] = "0123456789disk rv.";
AT("s_name") const u8 WIDTHS[] = {9, 5, 7, 7, 9, 7, 8, 8, 8, 8, 9, 4, 7, 8, 3, 5, 7, 3};
AT("s_name") const u8 POINTS[] = {
  0x00, 0x00, 0x10, 0x00, 0x00, 0x00, 0xBF, 0xFE, 0x70, 0x00, 0x0C, 0xFA, 0x7D, 0xF6, 0x00, 0x2F, 0xA0, 0x00, 0xEE, 0x00, 0x7F, 0x40, 0x00, 0xBF, 0x00, 0x9F, 0x10, 0x00, 0x9F, 0x20, 0x6F, 0x40, 0x00, 0xBF, 0x00, 0x2F, 0xB0, 0x00, 0xEE, 0x00, 0x0B, 0xFB, 0x7D, 0xF5, 0x00, 0x00, 0xBF, 0xFE, 0x70, 0x00,
  0x00, 0x00, 0x00, 0xFF, 0xFB, 0x00, 0x66, 0xFB, 0x00, 0x00, 0xFB, 0x00, 0x00, 0xFB, 0x00, 0x00, 0xFB, 0x00, 0x00, 0xFB, 0x00, 0x00, 0xFB, 0x00, 0x00, 0xFB, 0x00, 0x00, 0xFB, 0x00,
  0x00, 0x02, 0x00, 0x00, 0x2D, 0xFF, 0xFC, 0x00, 0xCE, 0x87, 0xBF, 0xA0, 0x00, 0x00, 0x0F, 0xD0, 0x00, 0x00, 0x3F, 0xA0, 0x00, 0x02, 0xFE, 0x10, 0x00, 0x3F, 0xF2, 0x00, 0x04, 0xFE, 0x20, 0x00, 0x5F, 0xF8, 0x66, 0x61, 0xCF, 0xFF, 0xFF, 0xF2,
  0x00, 0x00, 0x00, 0x00, 0xCF, 0xFF, 0xFF, 0xC0, 0x46, 0x66, 0xFF, 0x50, 0x00, 0x09, 0xF7, 0x00, 0x00, 0x6F, 0xD0, 0x00, 0x00, 0x9F, 0xFF, 0x50, 0x00, 0x00, 0x3F, 0xE0, 0x10, 0x00, 0x0E, 0xF0, 0xEE, 0x87, 0xBF, 0xC0, 0x6E, 0xFF, 0xFC, 0x10,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x8F, 0x70, 0x00, 0x00, 0x05, 0xFB, 0x00, 0x00, 0x00, 0x2F, 0xE0, 0x00, 0x00, 0x00, 0xEF, 0x25, 0x80, 0x00, 0x0C, 0xF4, 0x0A, 0xF0, 0x00, 0x8F, 0xEA, 0xAF, 0xFA, 0x70, 0xAE, 0xEE, 0xEF, 0xFE, 0xA0, 0x00, 0x00, 0x0B, 0xF0, 0x00, 0x00, 0x00, 0x0B, 0xF0, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x0E, 0xFF, 0xFF, 0xC0, 0x0F, 0xE6, 0x66, 0x40, 0x0F, 0x90, 0x00, 0x00, 0x2F, 0xFB, 0x94, 0x00, 0x3E, 0xEE, 0xFF, 0x90, 0x00, 0x00, 0x1E, 0xF0, 0x10, 0x00, 0x0B, 0xF1, 0xDE, 0x96, 0xAF, 0xE0, 0x5E, 0xFF, 0xFD, 0x20,
  0x00, 0x00, 0x11, 0x00, 0x00, 0x9E, 0xFF, 0xF3, 0x0A, 0xFD, 0x85, 0xA0, 0x1F, 0xA0, 0x00, 0x00, 0x6F, 0x59, 0xC9, 0x20, 0x9F, 0xFE, 0xDF, 0xF4, 0x7F, 0xE0, 0x02, 0xFC, 0x3F, 0x90, 0x00, 0xED, 0x0C, 0xF7, 0x4A, 0xF8, 0x00, 0xCF, 0xFF, 0xA0,
  0x00, 0x00, 0x00, 0x00, 0xDF, 0xFF, 0xFF, 0xF7, 0xDF, 0x66, 0x6E, 0xF3, 0xBB, 0x00, 0x1F, 0xD0, 0x00, 0x00, 0x9F, 0x50, 0x00, 0x00, 0xFE, 0x00, 0x00, 0x07, 0xF6, 0x00, 0x00, 0x0E, 0xE0, 0x00, 0x00, 0x6F, 0x80, 0x00, 0x00, 0xDF, 0x00, 0x00,
  0x00, 0x01, 0x20, 0x00, 0x05, 0xEF, 0xFF, 0x90, 0x0F, 0xE7, 0x5C, 0xF7, 0x3F, 0xA0, 0x02, 0xFA, 0x0E, 0xFC, 0xCE, 0xF4, 0x0B, 0xFF, 0xFF, 0xE2, 0x6F, 0xB1, 0x05, 0xFC, 0xAF, 0x30, 0x00, 0xEE, 0x4F, 0xE7, 0x5B, 0xFB, 0x06, 0xEF, 0xFF, 0xB1,
  0x00, 0x02, 0x00, 0x00, 0x09, 0xFF, 0xFC, 0x10, 0x8F, 0xA4, 0x7F, 0xD0, 0xDE, 0x00, 0x09, 0xF4, 0xBF, 0x40, 0x0E, 0xF8, 0x3F, 0xFE, 0xFF, 0xFA, 0x01, 0x7A, 0x74, 0xF6, 0x00, 0x00, 0x0B, 0xF1, 0x0A, 0x56, 0xCF, 0x90, 0x3F, 0xFF, 0xE9, 0x00,
  0x00, 0x00, 0x00, 0x9A, 0x00, 0x00, 0x00, 0x00, 0xDE, 0x00, 0x00, 0x00, 0x00, 0xDE, 0x00, 0x02, 0xDF, 0xFC, 0xDE, 0x00, 0x1F, 0xF9, 0x8E, 0xFE, 0x00, 0x7F, 0x50, 0x01, 0xFE, 0x00, 0xAF, 0x00, 0x00, 0xFF, 0x00, 0x7F, 0x40, 0x01, 0xFE, 0x00, 0x1F, 0xF8, 0x7E, 0xFE, 0x00, 0x03, 0xDF, 0xFD, 0xDE, 0x00,
  0x0D, 0x90, 0x1F, 0xC0, 0x00, 0x00, 0x0E, 0xA0, 0x0F, 0xB0, 0x0F, 0xB0, 0x0F, 0xB0, 0x0F, 0xB0, 0x0F, 0xB0, 0x0F, 0xB0,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1B, 0xFF, 0xFC, 0x00, 0x8F, 0xA6, 0x9A, 0x00, 0xAF, 0x71, 0x00, 0x00, 0x2E, 0xFF, 0xE9, 0x00, 0x00, 0x15, 0xDF, 0x20, 0x9C, 0x65, 0xCF, 0x20, 0x8E, 0xFF, 0xF9, 0x00,
  0x0B, 0x70, 0x00, 0x00, 0x0F, 0xB0, 0x00, 0x00, 0x0F, 0xB0, 0x00, 0x00, 0x0F, 0xB0, 0x09, 0xF9, 0x0F, 0xB0, 0xAF, 0xA0, 0x0F, 0xBC, 0xF9, 0x00, 0x0F, 0xFF, 0xF8, 0x00, 0x0F, 0xF6, 0xDF, 0x50, 0x0F, 0xC0, 0x1E, 0xF2, 0x0F, 0xB0, 0x03, 0xFE,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x0E, 0xBD, 0xF0, 0x0F, 0xFE, 0x90, 0x0F, 0xF0, 0x00, 0x0F, 0xC0, 0x00, 0x0F, 0xB0, 0x00, 0x0F, 0xB0, 0x00, 0x0F, 0xB0, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xFB, 0x00, 0x05, 0xF4, 0xBF, 0x10, 0x0D, 0xE0, 0x3F, 0x90, 0x3F, 0x80, 0x0D, 0xF0, 0xBF, 0x00, 0x05, 0xF8, 0xFA, 0x00, 0x00, 0xEF, 0xF1, 0x00, 0x00, 0x7F, 0xC0, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x5E, 0x40, 0x7F, 0x60,
};
AT("s_name") const char ABOUT[] = "%.*s + " NAME;   /* in place of "Firmware %.*s", which got 17 letters of the date and now gets 11; the room is 32 */
_Static_assert(11 + sizeof(ABOUT) - 4 <= 32, "About's line");
/* In place of the call that draws ISLA's date, the second of two lines over the moving picture: the date, and ours below it */
AT("s_line") void name_line(u32 *date) {
  static const char said[] __attribute__((section(".text.s_name"))) = NAME;
  u32 all = 0; fw_0801AD56(date);
  for (const char *s = said; *s; s++) { u32 i = 0; while (LETTERS[i] != *s) i++; all += WIDTHS[i]; }
  fw_0801AD1E(160 - all / 2, 159 - all / 2 + all, 229, 238);
  for (u32 y = 0; y < 10; y++) for (const char *s = said; *s; s++) {
    u32 i = 0, at = 0; for (; LETTERS[i] != *s; i++) at += (WIDTHS[i] + 1) / 2 * 10;
    for (u32 x = 0; x < WIDTHS[i]; x++) { u32 p = POINTS[at + (WIDTHS[i] + 1) / 2 * y + x / 2]; p = x & 1 ? p & 15 : p >> 4; fw_0802DDB8((p * 31 / 15) << 11 | (p / 4) << 6 | p / 4); }
  }
}

/* MIDI to USB. The timer's interrupt marks a packet as on its way (0x2001874C) before it looks whether there is a computer that takes MIDI, and only its arrival takes the mark
   away. So one message while the unit was a USB drive, and it sent none any more, until switched off. In place of the start of the MIDI connection: the mark goes, and what
   was waiting for the last connection */
int fw_0802C840(void *);
AT("u_start") int usb_start(void *usb) { *(volatile u32 *)0x200182CC = *(volatile u32 *)0x200182C8; *(volatile u8 *)0x2001874C = 0; ST->torn = 0; return fw_0802C840(usb); }

/* ---- settings, MIDI and the card: the last round ---- */
/* The metronome's settings and its switch were never saved. They go to the end of settings.dat, in a record of their own: 8 bytes, before the 0 that ends the file. The stock
   reader goes over a tag it doesn't know; the file has 354 bytes, its buffers 384. A project's copy of the settings doesn't have it. */
#define METRONOME ((volatile u8 *)0x200107A8)             /* on, channel, first beat, the others, velocity, bars before recording */
#define OUR_TAG 0xD0                                      /* the stock code's go up to 0x5C */
u32 fw_08077F78(const void *, u8 *);
u32 fw_08027638(const u8 *, u32, void *);
AT("s_out") u32 settings_out(const void *set, u8 *file) {
  u32 n = fw_08077F78(set, file);
  if (n - 9 > 0x180 - 8 - 9) return n;                    /* 0: it failed; or no room */
  u8 *p = file + n - 1; n += 8;
  *p++ = OUR_TAG; *p++ = 6;
  for (u32 i = 0; i < 6; i++) *p++ = METRONOME[i];
  *p = 0; *(u16 *)(file + 6) = n - 8; return n;
}
AT("s_in") u32 settings_in(const u8 *file, u32 n, void *set) {
  const u8 *p = file + n - 9;
  if (n > 16 && p[0] == OUR_TAG && p[1] == 6 && p[2] < 2 && p[3] < 16 && p[4] < 128 && p[5] < 128 && (u8)(p[6] - 1) < 127 && p[7] < 3) for (u32 i = 0; i < 6; i++) METRONOME[i] = p[2 + i];
  return fw_08027638(file, n, set);
}
/* Metronome On and Off, in place of "strb.w r2, [r3, #0xe0]", the switch: a setting has changed. r1 is 0 for Off: the code there goes on by that */
AT("s_metro") __attribute__((naked)) void metronome_kept(void) { __asm__("strb.w r2, [r3, #0xE0]\n mov r12, lr\n bl fw_080274D8\n cmp r1, #0\n bx r12\n"); }
/* A clock after Stop started the arpeggio anew, 20 ms after Stop had ended it, when the master's clock never rests. Now one that Stop cut off waits for Start, Continue or a new
   chord; with none cut off all is as before, for masters that send a clock and nothing else. In place of "strbeq.w r3, [sl]", r3 being 1 then; the flags must stay */
AT("c_wait") __attribute__((naked)) void clock_after_stop(void) {
  __asm__("bne 1f\n ldr r0, 8f\n ldrb r1, [r0]\n cbnz r1, 2f\n strb.w r3, [r10]\n 1: bx lr\n 2: ldr r0, 9f\n strb r3, [r0]\n bx lr\n .p2align 2\n 8: .word 0x20014F29\n 9: .word 0x20017AF6\n");
}
/* With MIDI Thru on and the keyboard on the channel that is played, a note went out twice: once passed on, once played. What Thru has just sent, the same note to every port but
   the one it came from, isn't sent again. Only the note's beginning: an end too many harms nobody, one too few does. Where it came from stands in the list of what came in; its
   place is safe there until the next is read */
#define CAME_IN ((volatile u8 *)0x20014850)               /* 64 times status, note, velocity, length, port; read up to: */
#define CAME_READ (*(volatile u8 *)0x2000FFA1)
AT("n_thru") void outside_on(u8 *m) {
  volatile u8 *e = CAME_IN + 5 * ((CAME_READ - 1) & 63);
  if (!THRU || e[0] != m[0]) { held_on(m); return; }
  UI->held[m[1]] = m[0] - 0x8F;
  if (LIVE[0x43] >> e[4] & 1) MIDI_SEND(e[4], m, 0);
}
/* That list, for the sequencer, is emptied by the main loop, and while a page is drawn or a card written what came when it was full was lost, the end of a note too. With fewer
   than 16 places left controllers, bend and aftertouch are dropped, with fewer than 8 all but what ends notes. In the interrupt; r0: the message, r2: read up to, r3: the next
   place, one too far still. Answer: equal, to drop it */
AT("c_room") __attribute__((naked)) void room(void) {
  __asm__("and r3, r3, #63\n subs r4, r2, r3\n ands r4, r4, #63\n beq 9f\n cmp r4, #15\n bhi 9f\n"
          "ldrb r5, [r0]\n ldrb r6, [r0, #2]\n lsrs r5, r5, #4\n cmp r5, #8\n beq 7f\n cmp r5, #9\n bne 2f\n cbz r6, 7f\n"
          "1: cmp r4, #7\n bhi 9f\n 0: cmp r0, r0\n 9: bx lr\n"                          /* a note: while there are 8 */
          "2: cmp r5, #12\n beq 1b\n cmp r5, #15\n beq 1b\n cmp r5, #11\n bne 0b\n"      /* a program, or none of these; not a controller: dropped */
          "ldrb r5, [r0, #1]\n cmp r5, #119\n bhi 9b\n cmp r5, #64\n bne 0b\n cmp r6, #63\n bhi 0b\n"      /* all notes off; the pedal comes up */
          "7: movs r4, #1\n bx lr\n");
}
/* The result of closing a file that was saved was thrown away: when just that failed, the good file was deleted for one without a length. r4: did all go well so far. The stock
   file system keeps such a file locked until the card is mounted again, which card() does */
AT("p_close") __attribute__((naked)) void saved_well(void) {
  __asm__("push {r3, lr}\n bl fw_0807A350\n cbz r0, 1f\n movs r4, #0\n ldr r3, 2f\n strb r4, [r3]\n 1: pop {r3, pc}\n .p2align 2\n 2: .word 0x2000EEA1\n");
}
/* A sequence or a project that can't be read to its end: it is said, and no name is left to save the half of it under (fresh() sees to the sequence's; r5: 0 when it failed) */
AT("p_load") u32 load_sequence(const char *p) { u32 r = LOAD_FILE(p); if (!r) say("Load failed"); return r; }
AT("p_load") __attribute__((naked)) void project_loaded(void) {
  __asm__("push {r3, lr}\n bl fw_08010990\n cbnz r5, 1f\n ldr r3, 2f\n strb r5, [r3]\n adr r0, 3f\n bl say\n 1: pop {r3, pc}\n .p2align 2\n 2: .word 0x20013649\n 3: .asciz \"Load failed\"\n .p2align 2\n");
}
/* At the start: neither the last session nor the one before could be read. What is there gets another name before the first saving, as after a start without a card */
AT("p_load") u32 session_spoilt(const char *p) { u32 r = LOAD_FILE(p); if (!r) { init(); ST->ours = 1; } return r; }

/* A knob held for 0.8 s opens the Assign list. Over the name editor that deleted the page under it, and the next turn of E1 hung the unit; over "USB Drive" it ended the
   drive. So there no knob counts as held. */
#define NAMING (*(volatile u8 *)0x20014221)
#define DRIVE_PAGE (*(volatile u8 *)0x200107BD)
#define HELD ((volatile u32 *)0x200145B8)                 /* a byte a knob */
AT("b_main") void main_hook(void) {
  init(); same_place(); ui_keys(); if (NAMING || DRIVE_PAGE) HELD[0] = HELD[1] = 0; OLD_MAIN(); silence(); untear();
  if (!ST->begun) { ST->begun = 1; begin_here(); }
  card(); bank_line(); ui_pass();
  if (MOUNTED && SETTINGS_CHANGED && !may_save()) SETTINGS_CHANGED = 0;     /* else "USB Drive" would write them */
  if (ST->ours && MOUNTED && CHANGED) keep_session();     /* before the stock code's turn to save, later in the same round */
  if ((ST->down[0] | ST->down[1] | ST->down[2] | ST->knobs) && MS - ST->asked > 3000) letgo();
  /* A file that is on its way out to USB isn't cut up by an answer: a request that comes inside a message waits for its end */
  if (ST->ready && !(UI->open == SENDING && UI->port & 1 && UI->paid)) { u32 mine = UI->mine; UI->mine = 0; serve(); if (UI->open) UI->mine = mine;      /* our own pages may use the card while they are open, a computer may not */ ST->n = 0; ST->ready = 0; } }
