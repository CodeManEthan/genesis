import { useEffect, useRef } from 'react';

const PAD_DEAD = 9;
const PAD_REACH = 40;

/**
 * The thumb pad. It writes the heading under the thumb into a ref that the
 * tick reads, exactly where the held keys go, and draws its own knob without
 * a React render. It is its own element with its own pointer, so one thumb
 * walks while another finger drags the map. What a direction is worth as a
 * heading is the caller's to say; 0 is no heading.
 */
export function WalkPad({
  headingRef,
  onStart,
  toward,
}: {
  headingRef: { current: number };
  onStart(): void;
  toward(x: number, y: number): number;
}) {
  const knob = useRef<HTMLSpanElement | null>(null);
  const id = useRef<number | null>(null);
  /** The direction the current heading was picked for, so a thumb resting on
   * the line between two does not flicker between them. */
  const picked = useRef(0);

  const track = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(x, y);
    const k = d > PAD_REACH ? PAD_REACH / d : 1;
    if (knob.current) knob.current.style.transform = `translate(${x * k}px, ${y * k}px)`;
    if (d < PAD_DEAD) {
      headingRef.current = 0;
      return;
    }
    const a = Math.atan2(y, x);
    const turn = Math.abs(Math.atan2(Math.sin(a - picked.current), Math.cos(a - picked.current)));
    if (headingRef.current && turn < 0.12) return;
    const mask = toward(x, y);
    if (!headingRef.current) onStart();
    if (mask !== headingRef.current) {
      headingRef.current = mask;
      picked.current = a;
    }
  };
  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    headingRef.current = 0;
    if (knob.current) knob.current.style.transform = '';
  };

  useEffect(
    () => () => {
      headingRef.current = 0;
    },
    [headingRef]
  );

  return (
    <>
      <style>{CSS}</style>
      <div
        className="gen-pad"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (id.current !== null) return;
          id.current = e.pointerId;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          track(e);
        }}
        onPointerMove={(e) => {
          if (id.current === e.pointerId) track(e);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onContextMenu={(e) => e.preventDefault()}
      >
        <i>▴</i>
        <i>▸</i>
        <i>▾</i>
        <i>◂</i>
        <span ref={knob} />
      </div>
    </>
  );
}

const CSS = `
.gen-pad {
  position: absolute;
  left: max(14px, env(safe-area-inset-left));
  bottom: max(18px, env(safe-area-inset-bottom));
  z-index: 3;
  width: 128px;
  height: 128px;
  border-radius: 50%;
  background: rgba(253, 248, 239, 0.62);
  border: 2px solid rgba(65, 58, 85, 0.35);
  touch-action: none;
}
.gen-pad i {
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  padding-top: 3px;
  font-style: normal;
  font-size: 0.9rem;
  line-height: 1;
  color: rgba(65, 58, 85, 0.75);
  pointer-events: none;
}
.gen-pad i:nth-of-type(2) { align-items: center; justify-content: flex-end; padding: 0 6px; }
.gen-pad i:nth-of-type(3) { align-items: flex-end; padding: 0 0 3px; }
.gen-pad i:nth-of-type(4) { align-items: center; justify-content: flex-start; padding: 0 6px; }
.gen-pad span {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 52px;
  height: 52px;
  margin: -26px 0 0 -26px;
  border-radius: 50%;
  background: #c23a4b;
  border: 3px solid #fdf8ef;
  box-shadow: 0 2px 8px rgba(31, 28, 45, 0.35);
  pointer-events: none;
}
`;
