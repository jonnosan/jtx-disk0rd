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
#define MS      (*(volatile u32 *)0x2001210C)
#define OLD_RX  ((int (*)(u8 *, u32))0x0802C6D1)          /* the stock handler: notes, and F0 7D 42 4F F7 */
#define OLD_MAIN ((void (*)(void))0x08021AD5)
#define USB_PUT ((int (*)(const u8 *, u32, u32, u32))0x0802C5B1)      /* 0, or 2: no room */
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
typedef struct { u32 open, want, root, mine, count, top, sel, port, acc1, acc2, at, total, msgs, all, t0, paid, moved, sec, again, stop, down[3]; u32 o[24]; struct { char name[44]; u32 size; } row[5]; char find[44], note[64], title[2][40]; } V;
#define UI ((V *)0x1000F800)
/* The timer interrupt's own words, behind the pages' state: start() clears them, before any interrupt */
typedef struct { u32 going, last, owed; volatile u32 out; } T;       /* out: for how many ticks no card was in the slot; from 30 on until card() has seen it */
#define TK ((T *)0x1000FFE0)
_Static_assert(sizeof(V) <= 0x7E0 && sizeof(T) <= 0x10, "the clock's words, then the boot loader's mark, are behind it");
#define MAGIC 0x4B424D32
#define GATE 0x47415445
#define BL4 0x2D                                          /* the SR-18's boot loader: F0 00 00 0E 2D 03 */
#define BL5 0x03
enum { R_OK, R_CANCELLED, R_BUSY, R_NO_CARD, R_NO_FILE, R_TOO_BIG, R_NOT_SYSEX, R_FIRMWARE, R_CARD, R_LINE, R_NOTHING, R_DAMAGED, R_FULL, R_UNSAVED, R_THERE };
#define AT(name) __attribute__((section(".text." name), used))

/* The external RAM isn't cleared at start-up and outlives a restart: a request that crashed or hung must not run again. So a mark in the
   8 bytes above the stock stack, which start() clears each time before the stock main program begins. */
#define ALIVE (*(volatile u32 *)0x2001FFFC)
AT("f_start") void start(void) { ALIVE = 0; TK->going = TK->last = TK->owed = TK->out = 0; ((void (*)(void))0x0800B81D)(); }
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
#define OLD_DIN ((void (*)(void))0x0802DDF1)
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
#define OLD_TICK ((void (*)(void))0x0800AEA5)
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
  if (!SLOT) { if (TK->out < 1000) TK->out++; } else if (TK->out < 30) TK->out = 0;           /* shorter than 3 ms: a contact that jumps */
  OLD_TICK();
}

/* The notes' tempo. The stock code takes a sixteenth in whole milliseconds, rounded down, so most tempos ran fast (122 at 122.96: measured, unit_tempo.py; 124 at 125).
   In place of its jump to the timer's setting: the length of a tick in microseconds, rounded only at the end. The shortest step, 10 ms, stays the stock code's. */
#define SEQ_BPM (*(volatile u16 *)0x20010792)
#define PATTERN (*(volatile u8 *)0x20010799)
#define PATTERNS (*(volatile u8 *volatile *)0x200106C8)
#define NOTE_TICK (*(volatile u32 *)0x200179A8)           /* a 96th of a beat, in microseconds */
#define SET_NOTE_TIMER ((void (*)(u32))0x0800AE7D)        /* 1 to 65535; anything else it ignores */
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
#define SESSION_NOTES ((void (*)(void))0x0801EE01)
#define PROJECT_SETTINGS ((u32 (*)(u32, u32))0x08079FA9)
#define SET_TEMPO ((void (*)(u32))0x0802150D)             /* notes, clock and settings */
#define SET_CLOCK ((void (*)(u32))0x080273AD)             /* the MIDI clock alone */
#define SETTINGS_BPM (*(volatile u16 *)0x2001205C)
static void agree(void) {
  u32 bpm = SEQ_BPM, e = 31 - __builtin_clz(bpm | 1), number = (127 + e) << 23 | (bpm << (23 - e) & 0x7FFFFF);      /* as the clock keeps it: a float */
  if (!bpm || (CLOCK[1] && CLOCK[0x30])) return;          /* another clock is there: it sets both */
  if (CLOCK[1]) { if (number != CLOCK_W(4)) SET_CLOCK(bpm); }
  else if (bpm != SETTINGS_BPM || number != CLOCK_W(4)) SET_TEMPO(bpm);
}
AT("c_session") void session_tempo(void) { SESSION_NOTES(); agree(); }
AT("c_project") u32 project_tempo(u32 at, u32 length) { u32 r = PROJECT_SETTINGS(at, length); agree(); return r; }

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
#define F_OPEN  ((u32 (*)(void *, const char *, u32))0x08032D41)
#define F_READ  ((u32 (*)(void *, volatile u8 *, u32, u32 *))0x08032EC9)
#define F_WRITE ((u32 (*)(void *, volatile u8 *, u32, u32 *))0x0803305D)
#define F_CLOSE ((u32 (*)(void *))0x0807995B)
#define EXISTS  ((u32 (*)(const char *))0x0800B809)
#define RENAME  ((u32 (*)(const char *, const char *))0x0800DB4D)
#define UNLINK  ((void (*)(const char *))0x0807A28D)
#define MKDIRS  ((void (*)(const char *))0x0807A23D)
#define DIN_FREE ((u32 (*)(void))0x0802DF29)
#define DIN_RING ((volatile u32 *)0x20019A70)
#define MOUNTED (*(volatile u8 *)0x2000EEA1)
#define FIL_SIZE(f) ((f)[0x20C / 4])
#define RUNNING (*(volatile u8 *)0x20010794 || *(volatile u8 *)0x200010A9)
#define PLAYING (RUNNING || (((u32 (*)(void))0x0801F715)() & 1))     /* the sequencer; the
   arpeggiator; the stock code's own question: chords held, or a key or note in the last 1.5 s */
#define REMOUNT ((void (*)(void))0x0800B661)
/* Never on an empty slot: the driver would keep that error, and the stock code's try with the next card would fail (up to version 11). Both looks at the switch: a card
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
#define EVENT_KEY ((void (*)(u32, u32, u32))0x0800AEE9)   /* into the stock code's own queue */
#define OLD_KNOB ((void (*)(u32, u32, int))0x080170ED)
void knob_hook(u32 k, u32 kind, int d);
#define KNOB knob_hook
#define OLD_FLUSH ((void (*)(void *, const int *, const u8 *))0x08009015)
#define LCD_COMMAND ((void (*)(u32))0x0802DD55)
#define LCD_WORD ((void (*)(u32))0x0802DDB9)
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
   with the 96 of versions 5 to 9 the clock ran 2 to 4% slow while a page showed the screen (measured: unit_ticks.py) */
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
#define LOAD_FILE ((u32 (*)(const char *))0x08010AC5)
#define SHOW ((void (*)(u32))0x08016A7D)                  /* builds the page again */
#define SESSION "0:/state/session.kbs"
#define RESCUE "0:/state/session.kbs.tmp"                 /* the stock code's own: the only good one if the power failed while it saved */
/* It started without a card and one is there now: the session on it is the owner's. When the stock code is about to save over it, it gets another name. */
static u32 keep_one(const char *from) {                   /* 1: it is safe, or there is none */
  char to[] = "0:/state/kept01.kbs";
  u32 is = there(from);
  if (is != 1) return !is;
  for (u32 n = 1; n < 100; n++) {
    to[13] = '0' + n / 10; to[14] = '0' + n % 10;
    if ((is = there(to)) == 1) continue;
    return !is && !(RENAME(from + 2, to + 2) & 255) && !there(from);
  }
  return 0;
}
static void keep_session(void) {
  ST->ours = 0;
  if (!keep_one(SESSION) || !keep_one(RESCUE)) AUTOSAVE = 0;      /* then nothing is saved until the next start */
}
#define LENT (*(volatile u32 *)0x20010D4C != 0)           /* to a computer, as a USB drive */
/* The settings, as the stock start reads them */
#define READ_SETTINGS ((u32 (*)(void *))0x08027C71)       /* 0: they are there and can't be read, or no card */
#define USE_SETTINGS ((void (*)(const void *))0x08027CAD)
#define SAVE_SETTINGS (*(volatile u8 *)0x200107D8)        /* they are saved by themselves */
#define SETTINGS_CHANGED (*(volatile u8 *)0x20010AAD)
#define SETTINGS_OLD (*(volatile u8 *)0x20011D79)         /* of an older version: to be saved anew */
#define SETTINGS_UNREAD (*(volatile u8 *)0x20010C45)      /* 0: those in use came from the card's file */
#define CARD_STATE ((u32 (*)(u32))0x080305DD)
/* Started without the card, the unit runs on its defaults. They aren't written over the owner's file; on a card that has none they are kept like any others. */
static int may_save(void) {
  if (SAVE_SETTINGS || !MOUNTED) return 1;
  if (SETTINGS_UNREAD && there("0:/settings/settings.dat")) return 0;
  return SAVE_SETTINGS = 1;
}
AT("c_settings") void save_settings(void) { if (may_save()) ((void (*)(void))0x0801E915)(); }      /* in place of the stock function where it is called at once: a knob was assigned */
static void card(void) {
  if (!CARD_IN || LENT) { if (!CARD_IN) { ST->tries = 0; ST->tried = MS; } ST->was = TK->out = 0; return; }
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
        if (LOAD_FILE(&SESSION[2]) || LOAD_FILE(&RESCUE[2])) { CHANGED = 0; SHOW(0); return; }
      }
    }
  }
  ST->ours = 1;                                           /* a card may come later, or is there and couldn't be read just now: its session is the owner's */
}

/* ---- the card's SYX folder, for the computer ---- */
#define F_OPENDIR  ((u32 (*)(void *, const char *))0x080329F5)
#define F_READDIR  ((u32 (*)(void *, void *))0x080325C9)
#define F_CLOSEDIR ((u32 (*)(void *))0x08079939)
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
#define TITLE     ((u32 (*)(void))0x0800E149)             /* the stock code's own choice of the word at the top left */
#define COVERED   (*(volatile u32 *)0x20014830 || *(volatile u32 *)0x20014F70 || *(volatile u8 *)0x20017310)   /* a big knob, a chord's name, the name editor: over the page, with its title unchanged */
#define P_PLAY    0x0807CDF7
#define DISPLAY   (*(u32 *)0x2000FD78)                    /* lv_global's default display; its top layer is at 0x2C4 */
#define LV_LABEL  ((u32 (*)(u32))0x0806BDFD)
#define LV_FONT   ((void (*)(u32, u32))0x080764DD)
#define LV_COLOUR ((void (*)(u32, u32))0x080764C1)
#define LV_POS    ((void (*)(u32, int, int))0x08035C35)
#define LV_WIDTH  ((void (*)(u32, int))0x08035C81)
#define LV_ALIGN  ((void (*)(u32, u32))0x0807662D)
#define LV_TEXT   ((void (*)(u32, const char *))0x0806CEE1)
#define LV_FLAG   ((void (*)(u32, u32))0x08037E0D)
#define LV_UNFLAG ((void (*)(u32, u32))0x08037EB5)
#define HIDDEN 1
#define WHITE ((u32 (*)(void))0x0800DBD9)                 /* of the colour theme in use */
#define RED   ((u32 (*)(void))0x0800DC29)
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
  if (op == 0 && n == 0) { begin(&o, 1); out(&o, 'K'); out(&o, 'B'); out(&o, 12); out(&o, 23); end(&o); return; }    /* version; 1 monitor, 2 librarian, 4 panel, 8 was built-in banks, 16 files */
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
#define LV_OBJ    ((u32 (*)(u32))0x0803648D)
#define LV_BARE   ((void (*)(u32))0x0803AC2D)
#define LV_SIZE   ((void (*)(u32, int, int))0x08035D41)
#define LV_BG     ((void (*)(u32, u32, u32))0x0803B3A5)
#define LV_OPA    ((void (*)(u32, u32, u32))0x0803B3CD)
#define LV_LONG   ((void (*)(u32, u32))0x0806CD41)
#define LV_DELETE ((void (*)(u32))0x0803BBD5)
#define DIM   ((u32 (*)(void))0x0800DBED)
#define BLACK ((u32 (*)(void))0x0800DB9D)
#define MARKED ((u32 (*)(void))0x0800DBC5)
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
#define KEY_IN ((void (*)(u32, u32, u32))0x0800AEE9)      /* into the stock queue */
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

AT("b_main") void main_hook(void) {
  init(); ui_keys(); OLD_MAIN(); untear();
  if (!ST->begun) { ST->begun = 1; begin_here(); }
  card(); bank_line(); ui_pass();
  if (MOUNTED && SETTINGS_CHANGED && !may_save()) SETTINGS_CHANGED = 0;     /* else "USB Drive" would write them */
  if (ST->ours && MOUNTED && CHANGED) keep_session();     /* before the stock code's turn to save, later in the same round */
  if ((ST->down[0] | ST->down[1] | ST->down[2] | ST->knobs) && MS - ST->asked > 3000) letgo();
  /* A file that is on its way out to USB isn't cut up by an answer: a request that comes inside a message waits for its end */
  if (ST->ready && !(UI->open == SENDING && UI->port & 1 && UI->paid)) { u32 mine = UI->mine; UI->mine = 0; serve(); if (UI->open) UI->mine = mine;      /* our own pages may use the card while they are open, a computer may not */ ST->n = 0; ST->ready = 0; } }
