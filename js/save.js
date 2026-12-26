// Autosave in this browser, plus export and import.
CT.save = {
  KEY: 'mi-consultorio-save',
  ok: true,
  store(state) {
    try { localStorage.setItem(this.KEY, JSON.stringify(state)); this.ok = true; } catch (e) { this.ok = false; }
    return this.ok;
  },
  load() {
    try { const t = localStorage.getItem(this.KEY); return t ? this.parse(t).state || null : null; } catch (e) { this.ok = false; return null; }
  },
  clear() { try { localStorage.removeItem(this.KEY); } catch (e) { this.ok = false; } },
  // Returns { state } or { error }.
  parse(text) {
    let s;
    try { s = JSON.parse(text); } catch (e) { return { error: 'This is not a save file. It may have been cut short when copied.' }; }
    try { s = CT.rules.state.upgrade(s); } catch (e) { return { error: 'This save is damaged and could not be brought up to date.' }; }
    const error = CT.rules.state.problem(s);
    return error ? { error } : { state: s };
  },
  fileName(state) {
    const slug = state.config.clinic.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'clinic';
    return `${slug}-month-${state.month + 1}.json`;
  },
  download(state) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = this.fileName(state);
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
