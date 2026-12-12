/* Calendar and focus projections are always derived from existing records. */
const MandiPlanner = (() => {
  function shiftMonth(day, delta) {
    const [year, month, date] = day.split('-').map(Number);
    const end = new Date(year, month + delta, 0, 12);
    return [end.getFullYear(), String(end.getMonth()+1).padStart(2,'0'),
      String(Math.min(date, end.getDate())).padStart(2,'0')].join('-');
  }

  function collect(state, from, to, filter = 'all') {
    const data = new Map();
    const subjects = new Map(state.subjects.map(s => [s.id, s]));
    const add = (kind, row, day, time) => {
      if (!day || day < from || day > to || (filter !== 'all' && filter !== kind)) return;
      if (!data.has(day)) data.set(day, []);
      data.get(day).push({kind, row, time, subject:subjects.get(row.subject)});
    };
    for (const row of state.classes) {
      if (row.status !== 'cancelled') add('class',row,row.date,row.time);
    }
    for (const row of state.tasks) add('task',row,row.due,row.time || '18:00');
    for (const row of state.assessments) add('assessment',row,row.date,'');
    for (const row of state.settings.exams || []) add('exam',row,row.date,'');
    for (const rows of data.values()) {
      rows.sort((a,b) => a.time.localeCompare(b.time) || a.kind.localeCompare(b.kind));
    }
    return data;
  }

  function focusTotals(sessions, dates) {
    const days = new Map(dates.map(d => [d,0]));
    const subjects = new Map();
    let count=0, total=0;
    for (const session of sessions) {
      const minutes=Number(session.minutes);
      if (!days.has(session.date) || !Number.isFinite(minutes) || minutes <= 0 || minutes === 5) continue;
      count++; total+=minutes;
      days.set(session.date, days.get(session.date) + minutes);
      const id=session.subject || '';
      subjects.set(id,(subjects.get(id)||0) + minutes);
    }
    return {days, subjects:[...subjects].sort((a,b)=>b[1]-a[1]), count, total};
  }

  function openTasks(tasks) {
    return tasks.filter(t => t.status !== 'done').sort((a,b) =>
      (a.due+(a.time||'18:00')).localeCompare(b.due+(b.time||'18:00')));
  }

  return {shiftMonth,collect,focusTotals,openTasks};
})();
if (typeof module !== 'undefined') module.exports = MandiPlanner;
