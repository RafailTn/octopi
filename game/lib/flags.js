// Keep lesson notes in the same format on disk and in browser exports.
export function lessonNote({ lesson, step, note, checkpoint }) {
  const entry = {
    at: new Date().toISOString(),
    lesson: String(lesson || '').slice(0, 80),
    step: typeof step === 'string' && step.startsWith('trial:') ? step.slice(0, 100) : Number(step) || 0,
    note: String(note || '').slice(0, 2000),
  };
  if (checkpoint && Number.isSafeInteger(checkpoint.run) && checkpoint.run >= 0) {
    const { district, run, id, body, options } = checkpoint;
    entry.checkpoint = {
      district: String(district).slice(0, 80), run,
      id: String(id).slice(0, 100), body: String(body).slice(0, 2000),
    };
    if (Array.isArray(options)) entry.checkpoint.options = options.slice(0, 10).map(o => String(o).slice(0, 500));
  }
  return entry;
}
