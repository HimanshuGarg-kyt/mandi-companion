/* Weekly planner views and editors. The workspace owns records, validation and persistence. */
function createWeeklyPlanner(app) {
  const {$, uid, esc, icon, iconBtn, btn, badge, prettyDate, prettyTime, localDate, weekStart, addDays,
    subject, subLabel, field, selectField, parseMarkers, openModal, confirmDialog, change, render} = app;
  const {byDeadline, isSection, checkedCount, sectionStatus, markerStages} = MandiPlanner;
  let taskWeek=weekStart(), tasksAll=false;

  function planMarkers(lines,status='todo'){
    return parseMarkers(lines).map(({id,title})=>({id,title,status}));
  }
  const stages = [['todo','To do'],['doing','In progress'],['done','Completed']];
  const levels = [['low','Low'],['medium','Medium'],['high','High']];
  const symbols = {code:'Programming',sigma:'Maths',tree:'Data structures',book:'Reading',flask:'Science',folder:'General'};
  Object.assign(app.paths,{
    folder:'M3 6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
    newFolder:'M3 6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M12 11v6m-3-3h6',
    filter:'M3 5h18M6 12h12M9 19h6',
    code:'m7.2 7-5 5 5 5m9.6-10 5 5-5 5m-3-13-4 16',
    sigma:'M18.5 6V4H5.5l7.5 8-7.5 8h13v-2',
    tree:'M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4m-7 4v-4h14v4',
    flask:'M9 3h6m-5 0v7L4.5 19a1.3 1.3 0 0 0 1.1 2h12.8a1.3 1.3 0 0 0 1.1-2L14 10V3M8 14h8',
    down:'m6 9 6 6 6-6'
  });
  const folded = new Set();
  const taskById=id=>app.state.tasks.find(t=>t.id===id);
  const idAttr=t=>`data-id="${esc(t.id)}"`;
  const sectionSymbol=key=>Object.hasOwn(symbols,key)?key:'folder';
  const iconTile=key=>`<span class="topic-icon symbol-${sectionSymbol(key)}">${icon(sectionSymbol(key))}</span>`;
  function weekLabel(start) {
    const end=addDays(start,6);
    const label = start.slice(0,7)===end.slice(0,7) ? Number(start.slice(8)) :
       prettyDate(start,{day:'numeric',month:'short',...(start.slice(0,4)!==end.slice(0,4)?{year:'numeric'}:{})});
    return label+' – '+prettyDate(end,{day:'numeric',month:'short',year:'numeric'});
  }

  const subjectMatches=t=>!app.subjectFilter||t.subject===app.subjectFilter;
  const plannerRows=()=>app.state.tasks.filter(t=>(tasksAll||t.week===taskWeek)&&subjectMatches(t));
  const plannedFor=t=>tasksAll?`<span class="plan-stamp">${weekLabel(t.week)}</span>`:'';
  const dueOn=d=>app.state.tasks.filter(t=>t.due===d&&subjectMatches(t)).sort(byDeadline);
  function weekStrip(){
    const today=localDate();
    return `<section class="plan-week" aria-label="Week and deadlines">
      <div class="week-info"><h1>My weekly tasks</h1>
        <div class="plan-week-nav">
          ${iconBtn('Previous week','prev-week','left')}
          <strong aria-live="polite">${weekLabel(taskWeek)}</strong>
          ${iconBtn('Next week','next-week','chevron')}
          ${btn('This week','this-week','','to-today')}
        </div>
      </div>
      <div class="plan-days">${Array.from({length:7},(_,i)=>{
        const d=addDays(taskWeek,i),items=dueOn(d),n=items.filter(t=>t.status!=='done').length;
        const text=n?n+' due':items.length?items.length+' done':'All clear';
        const dayName=prettyDate(d,{weekday:'long',day:'numeric',month:'long'});
        return `<button type="button" data-action="plan-day" data-day="${d}" class="plan-day ${n?'has-due':items.length?'finished':''}"
          ${today===d?'aria-current="date"':''} aria-label="${dayName}${today===d?', today':''}, ${text}" title="View deadlines for ${dayName}">
          <span>${prettyDate(d,{weekday:'short'})}<b>${Number(d.slice(8))}</b></span>
          <small>${n?'<i></i>':items.length?icon('check'):''}<span>${text}</span></small>
        </button>`;
      }).join('')}</div>
    </section>`;
  }
  function tasksPage(){
    const rows=plannerRows();
    const topics=rows.filter(isSection);
    const tasks=rows.filter(t=>!isSection(t)).sort((a,b) =>
      Number(a.status==='done') - Number(b.status==='done') || byDeadline);
    const finished=tasks.filter(t=>t.status==='done').length;
    return `<div class="weekly">
      ${weekStrip()}
      <div class="plan-controls">
        <h2 class="sections-heading">Sections <span class="small-total">${topics.length}</span></h2>
        <label class="plan-filter">${icon('filter')}
          <select id="subject-filter" aria-label="Filter by subject">
            <option value="">All subjects</option>
            ${app.state.subjects.map(s=>`<option value="${esc(s.id)}" ${app.subjectFilter===s.id?'selected':''}>${esc(s.code+' · '+s.name)}</option>`).join('')}
          </select>
        </label>
        <label class="plan-all"><input type="checkbox" id="all-tasks" ${tasksAll?'checked':''}>Show all weeks</label>
        <div class="plan-create">
          ${btn('Add task','add-task','plus','secondary')}
          ${btn('New section','new-section','newFolder','primary')}
        </div>
      </div>
        <section class="topic-grid" aria-label="Topic sections">
          ${topics.map(t=>sectionCard(t)).join('')||`<button type="button" class="new-section-prompt" data-action="new-section">
            ${icon('newFolder')}<strong>Create a section</strong><span>Choose a subject or start your own topic, then add markers to check off.</span></button>`}
        </section>
        <section class="task-list" aria-label="Individual tasks">
          <div class="task-list-head"><h2>Individual tasks</h2><span class="small-total">${tasks.length}</span>
            ${tasks.length?`<div class="task-stat"><span>${finished} of ${tasks.length} completed</span>${progressLine(finished,tasks.length)}</div>`:''}
          </div>
          <div class="task-table">${tasks.map(listTask).join('')||'<p class="task-blank">No individual tasks in this view.</p>'}
            ${btn('Add task','add-task','plus','text-btn more-task')}
          </div>
        </section>
      </div>`;
  }
  const progressLine=(done,n)=>`<div class="check-progress" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${n||1}" aria-valuenow="${done}"><div style="width:${n?100*done/n:0}%"></div></div>`;
  const deadlineText=t=>t.due?(t.due===localDate()?'Today':prettyDate(t.due)):'No deadline';
  function deadlineButton(t) {
    const late=t.due&&t.due<localDate()&&t.status!=='done';
    const dateText=deadlineText(t);
    return `<button type="button" class="plain plan-deadline ${late?'is-late':''} ${t.due?'':'undated'}" data-action="plan-deadline" ${idAttr(t)}
      title="${t.due?prettyDate(t.due,{day:'numeric',month:'long',year:'numeric'})+' · '+prettyTime(t.time||'18:00'):'Set deadline'}"
      aria-label="Edit deadline for ${esc(t.title)}, ${late?'overdue, ':''}${dateText}">${icon('month')}${dateText}</button>`;
  }
  function markerPicker(m,inline=false){
    const label=markerStages.find(([value])=>value===m.status)[1];
    return `<span class="marker-picker" data-stage="${m.status}">
      <span class="marker-pill" aria-hidden="true"><span>${label}</span>${icon('down')}</span>
      <select class="marker-status" aria-label="Status for ${esc(m.title||'new marker')}" ${inline?`data-status-id="${esc(m.id)}"`:''}>
        ${markerStages.map(([v,name])=>`<option value="${v}" ${m.status===v?'selected':''}>${name}</option>`).join('')}
      </select>
    </span>`;
  }
  function markerItem(t,m){
    return `<div class="marker-line">
      <label class="tick-marker">
        <input type="checkbox" data-marker-id="${esc(m.id)}" ${m.status==='done'?'checked':''}>
        <span class="tick-box">${icon('check')}</span><span class="marker-title">${esc(m.title)}</span>
      </label>
      ${iconBtn('Edit marker '+m.title,'edit-marker','edit',`${idAttr(t)} data-marker="${esc(m.id)}"`)}
      ${markerPicker(m,true)}
    </div>`;
  }
  function sectionCard(t){
    const n=t.markers.length, done=checkedCount(t), collapsed=folded.has(t.id), sub=subject(t.subject);
    const context=sub?sub.code+(sub.name!==t.title?' · '+sub.name:''):'Custom topic';
    return `<article class="section-card symbol-${sectionSymbol(t.symbol)} ${collapsed?'collapsed':''}" data-section="${esc(t.id)}" aria-label="${esc(t.title)}">
      <div class="section-top">
        <button type="button" class="section-id plain" data-action="fold-section" ${idAttr(t)} aria-expanded="${!collapsed}" title="${collapsed?'Expand':'Collapse'} section">
          ${iconTile(t.symbol)}
          <span><strong>${esc(t.title)}</strong><small>${esc(context)}</small></span>
        </button>
        <div class="section-actions">
          ${iconBtn('Edit section '+t.title,'edit-task','edit',idAttr(t))}
          ${iconBtn((collapsed?'Expand ':'Collapse ')+t.title,'fold-section',collapsed?'chevron':'down',`${idAttr(t)} aria-expanded="${!collapsed}"`)}
        </div>
      </div>
      ${plannedFor(t)}
      <div class="section-count" aria-live="polite">${progressLine(done,n)}<strong>${done} / ${n}</strong></div>
      ${collapsed?'':`
        ${t.note?`<p class="section-note">${esc(t.note)}</p>`:''}
        <div class="marker-list">${t.markers.map(m=>markerItem(t,m)).join('')||'<p class="task-blank">Add your first marker below.</p>'}</div>
        <div class="section-bottom">${btn('Add marker','add-marker','plus','text-btn',idAttr(t))}${deadlineButton(t)}</div>
      `}
    </article>`;
  }
  const priorityChip=t=>badge(t.priority||'medium',levels.find(([p])=>t.priority===p)?.[0]||'medium');
  const statusPicker=t=>`<select class="plan-status" aria-label="Status for ${esc(t.title)}" data-task-id="${esc(t.id)}">
    ${stages.map(([v,l])=>`<option value="${v}" ${t.status===v?'selected':''}>${l}</option>`).join('')}
  </select>`;
  function completionButton(t){
    return `<button type="button" class="tick-box plain ${t.status==='done'?'marked':''}" data-action="toggle-task" ${idAttr(t)}
      aria-label="${t.status==='done'?'Reopen':'Complete'} ${esc(t.title)}">${icon('check')}</button>`;
  }
  function listTask(t){
    return `<div class="plain-task">
      <div class="plan-name">${completionButton(t)}
        <div><button class="plain task-title ${t.status==='done'?'completed':''}" data-action="edit-task" ${idAttr(t)}>${esc(t.title)}</button>
        ${plannedFor(t)}${t.note?`<p>${esc(String(t.note).slice(0,180))}</p>`:''}</div>
      </div>
      <span class="task-sub">${subLabel(t.subject)}</span>${priorityChip(t)}${deadlineButton(t)}${statusPicker(t)}
      ${iconBtn('Edit task '+t.title,'edit-task','edit',idAttr(t))}
    </div>`;
  }
  function taskRow(t){
    const deadline=t.due?deadlineText(t)+' · '+prettyTime(t.time||'18:00'):'No deadline';
    const late=t.due&&t.due<localDate()&&t.status!=='done';
    return `<div class="task-row">
      ${isSection(t)?`<button class="plain section-link" data-action="edit-task" ${idAttr(t)} aria-label="Open ${esc(t.title)}">${icon('folder')}</button>`:completionButton(t)}
      <div class="task-text"><button class="plain task-title" data-action="edit-task" ${idAttr(t)}>${esc(t.title)}</button>
      <div class="row-meta">${subLabel(t.subject)}${isSection(t)?`<span>${checkedCount(t)}/${t.markers.length} markers</span>`:''}
      <span class="${late?'danger-text':''}">${late?'Overdue · ':''}${deadline}</span></div></div>${priorityChip(t)}
    </div>`;
  }

  function plannerSubjects(value,required=false){
    return `<label class="form-subject"><span>${required?'Subject':'Subject (optional)'}</span>
      <select name="subject" ${required?'required':''}>
        <option value="">${required?'Choose a subject':'No subject'}</option>
        ${app.state.subjects.map(s=>`<option value="${esc(s.id)}" ${value===s.id?'selected':''}>${esc(s.code+' · '+s.name)}</option>`).join('')}
      </select></label>`;
  }
  function deadlineFields(t,active=!!t.due){
    const suggested=t.due||(t.week===weekStart()?localDate():t.week);
    return `<div class="deadline-set">
      <label class="date-on">${icon('month')}<span>Set a deadline <span class="optional">(optional)</span></span>
        <input type="checkbox" role="switch" data-toggle-due ${active?'checked':''}><i></i>
      </label>
      <div class="form-grid due-fields" ${active?'':'hidden'}>
        ${field('Due date','due',suggested,'date',active?'required':'disabled')}
        ${field('Due time','time',t.time||'18:00','time',active?'required':'disabled')}
      </div>
    </div>`;
  }
  function formFooter(t,label,editing=false){
    return `<div class="form-actions">
      ${editing?`<button type="button" class="btn danger-btn" data-action="delete-record" data-kind="task" ${idAttr(t)}>${icon('trash')}Delete</button>`:''}
      <span class="spacer"></span>
      <button class="btn secondary" type="button" data-action="close-modal">Cancel</button>
      <button class="btn primary" type="submit">${label}</button></div>`;
  }
  function taskForm(id,status='todo',defaults={}){
    const t=taskById(id)||{title:'',subject:app.subjectFilter,due:'',time:'',week:app.nav==='tasks'?taskWeek:weekStart(),priority:'medium',status,note:'',...defaults};
    if(isSection(t))return sectionForm(t);
    openModal(id?'Edit task':'Add task',`<form id="record-form" data-kind="task" data-id="${esc(id||'')}" class="stack-form plan-form">
      ${t.roadmapRef?`<input type="hidden" name="roadmapRef" value="${esc(t.roadmapRef)}"><p class="form-help">This task is linked to a roadmap. Mark the topic complete separately when you’ve practised it.</p>`:''}
      ${field('What needs to get done?','title',t.title,'text','required maxlength="180" pattern=".*\\S.*" placeholder="Task name"')}
      ${plannerSubjects(t.subject)}
      <div class="form-grid">
        ${field('Plan for week of','week',t.week,'date','required')}
        ${selectField('Priority','priority',levels,t.priority)}
        ${selectField('Status','status',stages,t.status)}
      </div>
      ${deadlineFields(t)}
      <label>Notes<textarea name="note" rows="3" maxlength="5000">${esc(t.note)}</textarea></label>
      ${formFooter(t,'Save task',!!id)}
    </form>`);
    $('#modal [name=title]').focus();
  }
  function markerEditRow(m={id:uid(),title:'',status:'todo'}){
    return `<div class="marker-editor" data-key="${esc(m.id)}">
      <input type="checkbox" aria-label="Marker completed" ${m.status==='done'?'checked':''}>
      <input type="text" aria-label="Marker name" value="${esc(m.title)}" maxlength="200" placeholder="New marker" ${m.title?'required pattern=".*\\S.*"':''}>
      ${markerPicker(m)}
      <button class="icon-btn" type="button" data-action="discard-marker" aria-label="Remove marker">${icon('close')}</button>
    </div>`;
  }
  function sectionForm(existing){
    const t=existing||{title:'',subject:app.subjectFilter,week:app.nav==='tasks'?taskWeek:weekStart(),priority:'medium',note:'',symbol:'folder',markers:[]};
    const fromCourse=!!(t.subject && (!existing||t.title===subject(t.subject)?.name));
    const mode=fromCourse?'course':'custom';
    openModal(existing?'Edit section':'New section',`<form id="record-form" class="stack-form plan-form" data-kind="task" data-plan-section="true" data-id="${esc(t.id||'')}">
      <div class="choice-group" role="group" aria-label="Section type">
        <button type="button" class="btn" data-action="section-mode" data-mode="custom" aria-pressed="${mode==='custom'}">${icon('folder')}Custom topic</button>
        <button type="button" class="btn" data-action="section-mode" data-mode="course" aria-pressed="${mode==='course'}">${icon('book')}From subject</button>
      </div>
      <div class="form-grid section-name">
        ${field('Section name','title',t.title||subject(t.subject)?.name||'','text','required maxlength="180" pattern=".*\\S.*" placeholder="e.g. CS50 lectures"')}
        ${plannerSubjects(t.subject,fromCourse)}
      </div>
      <div class="symbol-picker" role="group" aria-label="Section icon">
        <span>Icon</span>
        ${Object.entries(symbols).map(([value,label])=>`<label title="${label}"><input type="radio" name="symbol" value="${value}" aria-label="${label}" ${value===sectionSymbol(t.symbol)?'checked':''}>${iconTile(value)}</label>`).join('')}
      </div>
      ${existing?`<div class="edit-checklist">
        <div class="marker-editor-label"><strong>Markers</strong>
          <button type="button" class="btn text-btn" data-action="more-marker">${icon('plus')}Add marker</button>
        </div>
        <div class="editable-list">${t.markers.map(markerEditRow).join('')}</div>
        </div>`:
        `<label>Markers <span class="optional">(one per line)</span><textarea name="markers" rows="4" maxlength="20000" placeholder="Lecture 1&#10;Lecture 2&#10;Lecture 3"></textarea></label>`}
      <div class="form-grid plan-scope">${field('Plan for week of','week',t.week,'date','required')}${selectField('Priority','priority',levels,t.priority)}</div>
      ${deadlineFields(t)}
      <details class="section-notes" ${t.note?'open':''}><summary>Notes <span class="optional">(optional)</span></summary>
        <textarea aria-label="Notes" rows="3" name="note" maxlength="5000">${esc(t.note)}</textarea></details>
      ${formFooter(t,existing?'Save section':'Create section',!!existing)}
    </form>`);
    configureSource(mode,false);
    $('#modal [name='+(fromCourse?'subject':'title')+']').focus();
  }
  function configureSource(mode,autofill){
    const f=$('#record-form'),course=mode==='course',s=f.elements.subject;
    const current=f.elements.title;
    const name=subject(s.value)?.name||'';
    for(const el of f.querySelectorAll('[data-action="section-mode"]'))el.setAttribute('aria-pressed',el.dataset.mode===mode);
    f.dataset.mode=mode;
    s.required=course;
    f.querySelector('.form-subject span').textContent=course?'Subject':'Subject (optional)';
    s.options[0].textContent=course?'Choose a subject':'No subject';
    if(!app.state.subjects.length){
      if(course&& !f.querySelector('.course-help'))f.querySelector('.section-name').insertAdjacentHTML('afterend','<p class="course-help">Add a subject in Attendance first, or choose Custom topic to start a section now.</p>');
      if(!course)f.querySelector('.course-help')?.remove();
    }
    if(autofill){
      if(!course&&current.value===name){current.value=f.dataset.draft||'';if(!app.subjectFilter)s.value='';}
      if(course&&!current.value.trim())current.value=name;
      (course?s:current).focus();
    }
    f.dataset.prefill=current.value===name?name:'';
  }
  function readDeadline(form){
    const active=form.querySelector('[data-toggle-due]').checked;
    return {due:active?form.elements.due.value:'',time:active?form.elements.time.value:''};
  }
  function readPlanFields(form,row){
    row.title=row.title.trim();
    row.week=weekStart(row.week);
    Object.assign(row,readDeadline(form));
    if(!form.dataset.planSection)return true;
    if(!form.dataset.id){
      row.markers=checkedLines(form.elements.markers);
      if(!row.markers)return false;
    }else{
      row.markers=Array.from(form.querySelectorAll('.marker-editor'),r=>({
        id:r.dataset.key,status:r.querySelector('.marker-status').value,title:r.querySelector('input[type=text]').value.trim()
      })).filter(m=>m.title);
    }
    row.status=sectionStatus(row.markers);
    return true;
  }
  // A newly added item may be outside the current week or subject filter.
  function revealTask(row){
    if((!tasksAll && taskWeek!==row.week) || !subjectMatches(row)){
      if(!tasksAll)taskWeek=row.week;
      if(!subjectMatches(row))app.subjectFilter='';
      render();
    }
    const control=document.querySelector(`.weekly [data-action="edit-task"][data-id="${CSS.escape(row.id)}"]`);
    const card=control?.closest('.section-card,.plain-task');
    if(card){
      card.scrollIntoView({block:'nearest'});
      control.focus({preventScroll:true});
    }
  }

  function openDeadline(t){
    openModal('Deadline',`<form id="deadline-form" class="stack-form plan-form" ${idAttr(t)}>
      <strong class="editing-for">${esc(t.title)}</strong>${deadlineFields(t,true)}
      <div class="form-actions">
        ${t.due?`<button class="btn danger-btn" type="button" data-action="clear-deadline" ${idAttr(t)}>Remove deadline</button>`:''}
        <span class="spacer"></span>
        <button type="button" class="btn secondary" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn primary">Save</button>
      </div>
    </form>`);
    $('#modal [name=due]').focus();
  }
  function openDay(day){
    const items=dueOn(day);
    openModal(prettyDate(day,{weekday:'long',day:'numeric',month:'long'}),`<div class="daily-items">
      ${items.map(t=>`<button class="plain day-item" data-action="edit-task" ${idAttr(t)}>
        ${icon(isSection(t)?'folder':'tasks')}<strong>${esc(t.title)}</strong>
        <span>${t.status==='done'?'Completed':prettyTime(t.time||'18:00')}</span>
      </button>`).join('')||'<p class="muted">No deadlines for this day.</p>'}
      <div class="form-actions">${btn('Add task','task-on-date','plus','primary',`data-day="${day}"`)}</div>
    </div>`);
  }

  function markerDialog(t,id){
    const m=t.markers.find(row=>row.id===id);
    openModal(m?'Edit marker':'Add markers',`<form id="weekly-marker-form" class="stack-form plan-form" ${idAttr(t)} data-marker="${esc(id||'')}">
      <strong class="editing-for">${esc(t.title)}</strong>
      ${m?field('Marker name','label',m.title,'text','maxlength="200" required pattern=".*\\S.*"'):
        `<label>Markers <span class="optional">(one per line)</span><textarea name="label" rows="4" maxlength="20000" required placeholder="Add a lecture, exercise or reading"></textarea></label>`}
      ${selectField(m?'Status':'Starting status','markerStage',markerStages,m?.status||'todo')}
      <div class="form-actions">
        ${m?`<button class="btn danger-btn" type="button" data-action="remove-plan-marker" ${idAttr(t)} data-marker="${esc(id)}">Delete</button>`:''}
        <span class="spacer"></span>
        <button class="btn secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn primary" type="submit">${m?'Save marker':'Add markers'}</button>
      </div>
    </form>`);
    $('#modal [name=label]').focus();
  }
  function persistMarkers(t,fn){
    return change(()=>{fn();t.status=sectionStatus(t.markers);});
  }
  function addEditableMarker(){
    const list=$('#modal .editable-list');
    if(list.childElementCount>=1000){
      list.lastElementChild.querySelector('input[type=text]').focus();
      return;
    }
    list.insertAdjacentHTML('beforeend',markerEditRow());
    list.lastElementChild.querySelector('input[type=text]').focus();
  }
  function handleAction(a,el){
    const t=el.dataset.id && el.closest('.weekly, #modal') ? taskById(el.dataset.id) : null;
    switch(a){
      case 'prev-week':
      case 'next-week':
      case 'this-week':
        taskWeek=a==='this-week'?weekStart():addDays(taskWeek,a==='prev-week'?-7:7);
        tasksAll=false;
        render();
        document.querySelector(`[data-action="${a}"]`)?.focus({preventScroll:true});
        break;
      case 'plan-day':openDay(el.dataset.day);break;
      case 'task-on-date':taskForm(undefined,'todo',{due:el.dataset.day,week:weekStart(el.dataset.day)});break;
      case 'plan-deadline':openDeadline(t);break;
      case 'clear-deadline':if(change(()=>Object.assign(t,{due:'',time:''})))$('#modal').close();break;
      case 'new-section':sectionForm();break;
      case 'section-mode':configureSource(el.dataset.mode,true);break;
      case 'fold-section':{
        const key=t.id;
        if(folded.has(key))folded.delete(key);else folded.add(key);
        render();
        document.querySelector('[data-section="'+CSS.escape(key)+'"] [data-action="fold-section"]')?.focus({preventScroll:true});
        break;
      }
      case 'add-marker':markerDialog(t);break;
      case 'edit-marker':markerDialog(t,el.dataset.marker);break;
      case 'remove-plan-marker':
        confirmDialog('Delete this marker?','This removes the marker and updates section progress.','remove-plan-marker',`${idAttr(t)} data-marker="${esc(el.dataset.marker)}"`);break;
      case 'confirm-remove-plan-marker':
        if(persistMarkers(t,()=>{t.markers=t.markers.filter(m=>m.id!==el.dataset.marker);}))$('#modal').close();
        break;
      case 'more-marker':addEditableMarker();break;
      case 'discard-marker':el.closest('.marker-editor').remove();break;
      default:return false;
    }
    return true;
  }
  document.addEventListener('change',e=>{
    const el=e.target;
    if(el.id==='all-tasks'){
      tasksAll=el.checked;
      render();
      $('#all-tasks')?.focus({preventScroll:true});
      return;
    }
    if(el.matches('[data-marker-id],[data-status-id]')){
      const t=taskById(el.closest('[data-section]').dataset.section);
      const key=el.dataset.markerId||el.dataset.statusId;
      const marker=t?.markers.find(m=>m.id===key);
      if(!marker)return;
      const checkbox=el.type==='checkbox';
      const status=checkbox?(el.checked?'done':'todo'):el.value;
      const old=marker.status;
      if(!persistMarkers(t,()=>marker.status=status)){
        if(checkbox)el.checked=old==='done';else el.value=old;
        return;
      }
      const control=checkbox?'data-marker-id':'data-status-id';
      document.querySelector(`[data-section="${CSS.escape(t.id)}"] [${control}="${CSS.escape(key)}"]`)?.focus({preventScroll:true});
      return;
    }
    if(el.matches('.marker-editor input[type=checkbox],.marker-editor select')){
      const row=el.closest('.marker-editor'),select=row.querySelector('select'),box=row.querySelector('input[type=checkbox]');
      if(el===box)select.value=box.checked?'done':'todo';
      else box.checked=select.value==='done';
      row.querySelector('.marker-picker').dataset.stage=select.value;
      row.querySelector('.marker-pill span').textContent=select.selectedOptions[0].textContent;
      return;
    }
    if(el.matches('[data-toggle-due]')){
      const fields=el.closest('.deadline-set').querySelector('.due-fields');
      fields.hidden=!el.checked;
      for(const field of fields.querySelectorAll('input')){field.disabled=!el.checked;field.required=el.checked;}
      if(el.checked)fields.querySelector('input').focus();
    }
    const f=el.closest('.plan-form');
    if(!f)return;
    if(el.name==='week'&&el.value&&f.elements.due?.disabled)f.elements.due.value=weekStart(el.value)===weekStart()?localDate():el.value;
    if(el.name==='subject'&&f.dataset.mode==='course'){
      const title=f.elements.title;
      if(!title.value.trim()||title.value===f.dataset.prefill){
        title.value=subject(el.value)?.name||'';f.dataset.prefill=title.value;
      }
    }
  });
  document.addEventListener('input',e=>{
    const el=e.target,form=el.closest('form');
    if(el.name==='title'&&form?.dataset.mode==='custom')form.dataset.draft=el.value;
    if(el.name==='label'||el.name==='markers')el.setCustomValidity('');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&e.target.matches('.marker-editor input[type=text]')){
      e.preventDefault();addEditableMarker();
    }
  });
  function checkedLines(el){
    try{
      const rows=planMarkers(el.value,el.form.elements.markerStage?.value);
      const existing=el.form.dataset.marker ? 0 : taskById(el.form.dataset.id)?.markers?.length || 0;
      if(existing+rows.length>1000)throw new Error('Use up to 1,000 markers per section.');
      if(!rows.length&&el.required)throw new Error('Enter at least one marker.');
      return rows;
    }catch(err){
      el.setCustomValidity(err.message);el.reportValidity();return null;
    }
  }
  document.addEventListener('submit',e=>{
    const f=e.target;
    if(f.id==='deadline-form'){
      const t=taskById(f.dataset.id);
      if(change(()=>Object.assign(t,readDeadline(f))))$('#modal').close();
    }
    if(f.id==='weekly-marker-form'){
      const t=taskById(f.dataset.id),m=t.markers.find(row=>row.id===f.dataset.marker);
      const entries=checkedLines(f.elements.label);
      if(!entries)return;
      if(persistMarkers(t,()=>{
        if(m){m.title=entries[0].title;m.status=entries[0].status;}
        else t.markers.push(...entries);
      }))$('#modal').close();
    }
  });

  return {tasksPage, taskRow, taskForm, readPlanFields, revealTask, handleAction};
}
