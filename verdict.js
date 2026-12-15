/* Score the MOVIE only. This never certifies work, tracks identity or grades a goal.
   The vision models emit only coarse events. Live counters contain durations, not
   images, coordinates, eye measurements or a timestamped behaviour log. */
(() => {
  'use strict';
  const fields = ['seen', 'direction', 'eye', 'turn', 'lean', 'phone', 'pair', 'away'];
  const read = (old = {}) => Object.fromEntries(fields.map(k =>
    [k, Number.isFinite(old?.[k]) ? Math.max(0, Math.min(5940000, old[k])) : 0]));
  const valid = x => x === 'normal' || x === 'changed';
  function create(snapshot) {
    const stats = read(snapshot);
    let previous = null, streak = 0, seated = false;
    function cut() {
      previous = null;
      streak = 0;
      seated = false;
    }
    function observe(s, now) {
      const single = s.scene === 'single' && s.calibration === 1 &&
        (valid(s.head) || valid(s.gaze) || valid(s.posture));
      const absent = s.scene === 'absent';
      if (!single && !absent) { cut(); return; }
      let dt = previous ? now - previous.at : 0;
      // Account only for time between fresh, consecutive samples. Do not
      // interpolate across a suspended tab, missing model, or frozen video.
      if (dt <= 0 || dt > 4000) { cut(); dt = 0; }
      if (absent && !seated) { cut(); return; }
      const eye = s.gaze === 'changed', turn = s.head === 'changed';
      const lean = s.posture === 'changed', phone = s.phone === true;
      // Head and gaze are one family so the same sideways glance never
      // supplies two independent cues. A phone lying on the desk is also insufficient.
      const pair = Number(eye || turn) + Number(lean) + Number(phone) >= 2;
      const kind = absent ? 'away' : pair ? 'pair' : 'single';
      const curr = { at: now, kind, eye, turn, lean, phone, direction: valid(s.gaze) || valid(s.head) };
      if (single && previous && previous.kind !== 'away') {
        stats.seen += dt;
        if (curr.direction && previous.direction) seated = true;
        for (const k of ['direction', 'eye', 'turn', 'lean', 'phone']) {
          if (curr[k] && previous[k]) stats[k] += dt;
        }
      }
      const threshold = absent ? 20000 : 15000;
      if (previous?.kind !== kind || kind === 'single') streak = 0;
      else {
        const before = streak;
        streak += dt;
        // Only after confirmation does the full uninterrupted run count.
        if (streak >= threshold) stats[kind] += before < threshold ? streak : dt;
      }
      previous = curr;
    }
    return { observe, cut, snapshot: () => ({...stats}) };
  }
  function decide(snapshot, seconds) {
    const s = read(snapshot);
    const length = Math.max(0, seconds * 1000);
    const seen = Math.min(s.seen, length), away = Math.min(s.away, length - seen);
    const validTime = seen + away, pair = Math.min(seen, s.pair);
    const readable = s.direction >= 4000 && s.direction >= seen * .20;
    const enough = validTime >= 30000 && validTime >= length * .60 && readable;
    const film = !enough ? null : (pair + away) * 3 >= validTime ? 'goodbye' : 'flowers';
    const sec = n => Math.round(n / 1000);
    return {
      film, valid: sec(validTime), pair: sec(pair), away: sec(away), overlap: sec(pair + away),
      eye: sec(s.eye), turn: sec(s.turn), lean: sec(s.lean), phone: sec(s.phone),
      coverage: length ? Math.floor(100 * validTime / length) : 0,
      reason: enough ? 'ok' : validTime < 30000 ? 'short' : validTime < length * .60 ? 'coverage' : 'direction'
    };
  }
  window.DeskVerdict = Object.freeze({create, decide});
})();
