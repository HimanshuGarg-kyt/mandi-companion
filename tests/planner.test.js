const test = require('node:test');
const assert = require('node:assert/strict');
const {
  sectionStatus, checkedCount, validateSection, isSection, openTasks, collect
} = require('../planner.js');

function markers(...statuses) {
  return statuses.map((status,i) => ({id: String(i), title: 'Lecture ' + (i+1), status}));
}

test('a section stays open until every marker is done', () => {
  assert.equal(isSection({title:'Read notes'}), false);
  assert.equal(isSection({markers:[]}), true);
  assert.equal(sectionStatus([]), 'todo');
  assert.equal(sectionStatus(markers('todo','todo')), 'todo');
  assert.equal(sectionStatus(markers('doing','todo')), 'doing');
  assert.equal(sectionStatus(markers('done','todo')), 'doing');
  const section = {markers: markers('done','doing','todo')};
  assert.equal(checkedCount(section), 1);
  assert.equal(sectionStatus(section.markers), 'doing');
  section.markers.forEach(m => m.status='done');
  assert.equal(sectionStatus(section.markers), 'done');
  section.markers[1].status='doing';
  assert.equal(sectionStatus(section.markers), 'doing');
  assert.equal(checkedCount(section), 2);
});

test('old checklists retain order, names, IDs and progress after restore', () => {
  const rows = markers('done','todo');
  const section = {status:'doing',markers:rows.map(({id,title,status})=>({id,title,done:status==='done'}))};
  validateSection(section);
  assert.deepEqual(section.markers, rows);
  validateSection(section);
  assert.deepEqual(section.markers, rows);
});

test('inconsistent progress, duplicate IDs and invalid statuses fail validation', () => {
  assert.throws(() => validateSection({markers:markers('todo'),status:'done'}), /progress/);
  const rows = markers('doing','todo');
  rows[1].id=rows[0].id;
  assert.throws(() => validateSection({markers:rows,status:'doing'}), /unique ID/);
  assert.throws(() => validateSection({markers:markers('unknown'),status:'todo'}), /status/);
});

test('undated tasks remain in the to-do list and only dated entries reach the calendar', () => {
  const day='2026-05-01';
  const tasks=[
    {id:'topic',status:'doing',markers:markers('doing'),due:''},
    {id:'later',status:'todo',due:day,time:'19:00'},
    {id:'unplanned',status:'todo',due:''},
    {id:'earlier',status:'doing',due:day,time:'10:00',markers:markers('done','todo')},
    {id:'complete',status:'done',due:''}
  ];
  assert.deepEqual(openTasks(tasks).map(t=>t.id), ['earlier','later','topic','unplanned']);
  const events=collect({tasks,classes:[],subjects:[],assessments:[],settings:{}},day,day);
  assert.deepEqual(events.get(day).map(e=>e.row.id), ['earlier','later']);
  assert.equal(events.size,1);
});
