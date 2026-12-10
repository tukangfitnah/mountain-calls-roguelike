// Keyboard input: one keypress, one turn.
// Arrows, WASD and vi keys move. H eats a herb, F eats rations, E looks
// around, . waits a turn, Enter starts or restarts, N rolls a new seed on
// the title screen, ? opens the help panel.

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

export function createInput(handlers) {
  function onKey(event) {
    const key = event.key;
    // Capital H uses a herb; lowercase h is the vi key for "move left".
    if (key === 'H') {
      handlers.onHerb();
      event.preventDefault();
      return;
    }
    if (MOVES[key]) {
      // Lowercase h conflicts with the herb key above only for capital H;
      // lowercase h moves left, as in vi.
      handlers.onMove(MOVES[key][0], MOVES[key][1]);
      event.preventDefault();
      return;
    }
    if (key === '.' || key === ' ') {
      handlers.onWait();
      event.preventDefault();
      return;
    }
    if (key === 'f' || key === 'F') {
      handlers.onRation();
      event.preventDefault();
      return;
    }
    if (key === 'e' || key === 'E') {
      handlers.onExamine();
      event.preventDefault();
      return;
    }
    if (key === 'Enter') {
      handlers.onConfirm();
      event.preventDefault();
      return;
    }
    if (key === 'n' || key === 'N') {
      handlers.onNewSeed();
      event.preventDefault();
      return;
    }
    if (key === '?') {
      handlers.onHelp();
      event.preventDefault();
      return;
    }
    if (key === 'Escape') {
      handlers.onHelp();
      return;
    }
  }
  document.addEventListener('keydown', onKey);
  return { detach() { document.removeEventListener('keydown', onKey); } };
}
