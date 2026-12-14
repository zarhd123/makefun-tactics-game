// Turn order: within each phase units act fastest-first. The strip at
// the top of the screen shows who is next, who is done, and who is acting.
export function phaseOrder(units, side) {
  return units.filter((u) => !u.dead && u.side === side)
    .slice().sort((a, b) => b.speed - a.speed || a.id - b.id);
}
export function nextToAct(units, side) {
  return phaseOrder(units, side).find((u) => !u.acted) || null;
}
export function orderStrip(units, phase, activeId) {
  const mine = phaseOrder(units, phase);
  const theirs = phaseOrder(units, phase === 'player' ? 'enemy' : 'player');
  return [...mine, ...theirs].map((u) => ({
    unit: u,
    state: u.id === activeId ? 'acting' : (u.side === phase && u.acted ? 'done' : 'waiting'),
  }));
}
