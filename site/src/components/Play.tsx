/**
 * The play route's thin wrapper.
 *
 * TheGenesis does the world; this does the three things a page around it owes
 * a player and nothing more:
 *
 *   it says what a click means      — one line of instruction, because a canvas
 *                                     that answers clicks looks exactly like
 *                                     one that does not.
 *   it puts a number on the rebuild — the whole claim of this slice is that a
 *                                     day can be re-solved from (seed, log)
 *                                     fast enough to click through, so the cost
 *                                     is on screen rather than in a commit
 *                                     message.
 *   it shows the log                — the packed `?log=` is the save file, and
 *                                     a save file you can read is the easiest
 *                                     way to believe the world is a function
 *                                     of it.
 *
 * No world state lives here. The log is the island's, the URL is the island's,
 * and everything below is read out of one callback.
 */
import { useState } from 'react';
import TheGenesis, { type PlayInfo } from '@codemanethan/genesis/TheGenesis';

const ms = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} ms`;

export default function Play() {
  const [info, setInfo] = useState<PlayInfo | null>(null);
  const played = info && info.fells > 0;

  return (
    <>
      <div className="play-scene">
        <TheGenesis play onPlay={setInfo} />
      </div>

      <aside className="play-hud" aria-live="polite">
        <p className="play-hint">
          <b>Click a tree to fell it.</b> The day is rebuilt from the seed and your input log —
          the address bar carries the log, so the world you play is the world the link opens.
        </p>

        {played ? (
          <dl className="play-stats">
            <div>
              <dt>felled</dt>
              <dd>{info.fells}</dd>
            </div>
            <div>
              <dt>timeline</dt>
              <dd>{ms(info.rebuildMs)}</dd>
            </div>
            <div>
              <dt>{info.origin === 'link' ? 'from' : 're-bake'}</dt>
              <dd>{info.origin === 'link' ? 'the link' : ms(info.bakeMs)}</dd>
            </div>
          </dl>
        ) : (
          <p className="play-stats play-idle">nothing done yet</p>
        )}

        {played ? (
          <p className="play-log">
            <span>?log=</span>
            {info.log}
          </p>
        ) : null}

        {info?.text ? <p className="play-said">“{info.text}”</p> : null}
      </aside>
    </>
  );
}
