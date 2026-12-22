/**
 * Genesis — the boundary with the phone app.
 *
 * The game may run inside the Android app or in any browser, and this is all
 * it needs to know about the difference. In the app, the app offers one object
 * called `genesisPhone` that carries JSON messages both ways; this module puts
 * names and types on them. With no app there, everything here still works:
 * saves go to the browser's own database and the rest does nothing.
 *
 * What the game must do in the app: call `started()` once it is drawing. A
 * version that hasn't within twenty seconds on screen is dropped, and the last
 * good one comes back.
 *
 * Nothing here is part of the rules, and nothing touches the page until
 * `connectPhone()` is called.
 */

/** Raised only when a message changes its meaning. New kinds of message leave it alone. */
export const PHONE_BRIDGE_VERSION = 1;

/** What the game gives for a report, both as plain text. */
export interface PhoneHandover {
  /** What has happened, in whatever form the game keeps it. */
  log?: string;
  /** How things stand now. */
  state?: string;
}

export interface PhoneSave {
  text: string;
  /** The version of the game that wrote it; 0 in a browser. After going back,
   * this can be higher than the version running. */
  gameVersion: number;
  /** When it was written, as an ISO date and time. */
  time: string;
  /** The last copy was damaged, and this is the one before it. */
  older: boolean;
  /** The last save each other version of the game wrote, newest version first,
   * three at most. If `text` came from a newer version and means nothing to
   * this one, the one to go on with is here. Empty in a browser. */
  others: Omit<PhoneSave, 'others'>[];
}

export interface PhoneBridge {
  /** False in a plain browser. */
  readonly inApp: boolean;
  /** The game is up and drawing. */
  started(): void;
  /** Called when a report is being made. Answer within two seconds, or the
   * report goes without. */
  onHandover(give: () => PhoneHandover | Promise<PhoneHandover>): void;
  /** Called when the app is about to put another version in place of this one,
   * because it was asked to. Save now; there are two seconds. */
  onLeaving(leave: () => void | Promise<void>): void;
  /** Resolves once the whole text is safely on disk. Rejects if it could not be
   * written, and then the save before it is still there. Names are 1 to 40 small
   * letters, digits and dashes. */
  save(name: string, text: string): Promise<void>;
  /** The save by that name, or null if there never was one. */
  load(name: string): Promise<PhoneSave | null>;
}

/* ------------------------------ the messages ----------------------------- */

/** From the game to the app. The app answers each with an `Answer` of the same id. */
export type GameMessage =
  | { v: 1; id: number; ask: 'hello' }
  | { v: 1; id: number; ask: 'started' }
  | { v: 1; id: number; ask: 'save'; name: string; text: string }
  | { v: 1; id: number; ask: 'load'; name: string }
  /** These two answer the app's `want` of the same number. */
  | { v: 1; id: number; ask: 'handover'; to: number; log?: string; state?: string }
  | { v: 1; id: number; ask: 'left'; to: number };

/** From the app to the game. */
export type AppMessage =
  | { v: 1; id: number; ok: true; save?: PhoneSave | null }
  | { v: 1; id: number; ok: false; why: string }
  | { v: 1; want: 'handover' | 'leaving'; number: number };

interface AppPort {
  postMessage(text: string): void;
  onmessage: ((e: { data: unknown }) => void) | null;
}

/* --------------------------------- the app ------------------------------- */

type Unsent = GameMessage extends infer M ? (M extends GameMessage ? Omit<M, 'v' | 'id'> : never) : never;
type Yes = Extract<AppMessage, { ok: true }>;

function inApp(port: AppPort): PhoneBridge {
  let last = 0;
  let give: (() => PhoneHandover | Promise<PhoneHandover>) | null = null;
  let leave: (() => void | Promise<void>) | null = null;
  const waiting = new Map<number, { done: (m: Yes) => void; fail: (e: Error) => void }>();

  const ask = (m: Unsent): Promise<Yes> =>
    new Promise((done, fail) => {
      const id = ++last;
      waiting.set(id, { done, fail });
      port.postMessage(JSON.stringify({ v: PHONE_BRIDGE_VERSION, id, ...m }));
    });
  const tell = (m: Unsent): void => void ask(m).catch(() => {});

  const wanted = async (want: string, to: number): Promise<void> => {
    if (want === 'handover') {
      let h: PhoneHandover = {};
      try {
        h = (await give?.()) ?? {};
      } catch (e) {
        h = { state: `The game could not say: ${String(e)}` };
      }
      tell({ ask: 'handover', to, log: h.log, state: h.state });
    } else if (want === 'leaving') {
      try {
        await leave?.();
      } catch {
        // Leaving goes ahead whatever happened.
      }
      tell({ ask: 'left', to });
    }
  };

  port.onmessage = (e) => {
    const m = JSON.parse(String(e.data)) as AppMessage;
    if ('want' in m) {
      void wanted(m.want, m.number);
      return;
    }
    const w = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.ok) w?.done(m);
    else w?.fail(new Error(m.why));
  };
  // The app can only write to a page that has written to it.
  tell({ ask: 'hello' });

  return {
    inApp: true,
    started: () => tell({ ask: 'started' }),
    onHandover: (f) => void (give = f),
    onLeaving: (f) => void (leave = f),
    save: async (name, text) => void (await ask({ ask: 'save', name, text })),
    load: async (name) => (await ask({ ask: 'load', name })).save ?? null,
  };
}

/* ------------------------------- the browser ----------------------------- */

const NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;

function inBrowser(): PhoneBridge {
  const store = (mode: IDBTransactionMode, use: (s: IDBObjectStore) => IDBRequest): Promise<unknown> =>
    new Promise((done, fail) => {
      const open = indexedDB.open('genesis', 1);
      open.onupgradeneeded = () => void open.result.createObjectStore('saves');
      open.onerror = () => fail(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const t = db.transaction('saves', mode);
        const r = use(t.objectStore('saves'));
        t.oncomplete = () => (db.close(), done(r.result));
        t.onabort = () => (db.close(), fail(t.error));
      };
    });
  const check = (name: string): void => {
    if (!NAME.test(name)) throw new Error("a save's name is 1 to 40 small letters, digits and dashes");
  };
  return {
    inApp: false,
    started: () => {},
    onHandover: () => {},
    onLeaving: () => {},
    save: async (name, text) => {
      check(name);
      const saved: PhoneSave = { text, gameVersion: 0, time: new Date().toISOString(), older: false, others: [] };
      await store('readwrite', (s) => s.put(saved, name));
    },
    load: async (name) => {
      check(name);
      return ((await store('readonly', (s) => s.get(name))) as PhoneSave | undefined) ?? null;
    },
  };
}

/** Call once, when the page starts. */
export function connectPhone(): PhoneBridge {
  const port = (globalThis as { genesisPhone?: AppPort }).genesisPhone;
  return port ? inApp(port) : inBrowser();
}
