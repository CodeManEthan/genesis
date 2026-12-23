/* A name for the town whose sign has just been put up: one line to write in. Without a name it stays a camp, and the sign can be named later. */
import { useEffect, useRef, useState } from 'react';

export const LONGEST_NAME = 24;
export function Naming({ keys, give, close }: { keys: boolean; give(name: string): void; close(): void }) {
  const [name, setName] = useState(''); const el = useRef<HTMLInputElement>(null); const good = name.trim().replace(/\s+/g, ' ');
  useEffect(() => { if (keys) el.current?.focus({ preventScroll: true }); }, [keys]); // on a phone the letters would come up over the valley before anybody asked for them
  return (
    <form className="gw-name" onSubmit={(e) => { e.preventDefault(); if (good) give(good); }}>
      <label htmlFor="gw-name">What is built around the sign belongs to this town.</label>
      <input id="gw-name" ref={el} type="text" value={name} maxLength={LONGEST_NAME} placeholder="Name of the town" autoComplete="off" autoCapitalize="words" enterKeyHint="done" spellCheck={false} onChange={(e) => setName(e.target.value)} />
      <div className="gw-row"><button type="button" className="quiet" data-do="name-later" onClick={close}>Not now</button><button type="submit" className={good ? 'main' : 'no'} aria-disabled={!good} data-do="name-it">Name it</button></div>
    </form>
  );
}
export const NAMING_CSS = `
.gw-name { display: grid; gap: 10px; } .gw-name label { color: #5f5872; } .gw .gw-name input { font: inherit; font-size: 18px; min-height: 50px; width: 100%; padding: 6px 12px; border: 2px solid #4b3a35; border-radius: 0; background: #fff; color: inherit; -webkit-user-select: text; user-select: text; } .gw .gw-name input:focus-visible { outline: 3px solid #f0c75e; outline-offset: 0; } .gw .gw-name .gw-row { margin-top: 0; }
`;
