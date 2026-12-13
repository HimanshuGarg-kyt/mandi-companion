/* The main app owns data, validation, dialogs and writes. These views share those paths. */
function createWorkspace(app) {
  const {esc, icon, btn, iconBtn, badge, prettyDate, prettyTime, localDate, weekStart, addDays,
    navItems, money, attendance, expenseSummary, sgpa, progress, attendanceLine, spendingChart,
    classRow, taskRow, customHub, heading, openModal, render, calendarICS, download, toast,
    learningTracks, customRoadmap, customRoadmaps, taskForm, rememberLearningOpen, timerRemaining} = app;
  const {collect, openTasks, shiftMonth, focusTotals} = MandiPlanner;
  const names = {class:'Class', task:'Task', exam:'Exam', assessment:'Assessment'};
  const actions = {class:'edit-class',task:'edit-task',exam:'exam-edit',assessment:'edit-assessment'};
  const quick = [
    ['Add task','add-task','tasks'], ['Schedule class','add-class','calendar'],
    ['Record marks','add-assessment','chart'], ['Add expense','add-transaction','wallet'],
    ['Add subject','add-subject','book'], ['Write note','add-note','edit'], ['Add friend','friend-add','people']
  ];
  const plural = (n,label) => n+' '+label+(n===1?'':'s');
  const week = date => Array.from({length:7},(_,i) => addDays(weekStart(date),i));
  const dmy = d => prettyDate(d,{weekday:'long',day:'numeric',month:'long'});
  const dateTitle = d => prettyDate(d,{month:'long',year:'numeric'});
  const selectedDay = () => day || localDate();
  const buttons = (prev,next,label) => `<div class="period-buttons">
    ${iconBtn('Previous '+label,prev,'left')}${btn('Today','agenda-today','','text-btn')}${iconBtn('Next '+label,next,'chevron')}
  </div>`;
  let day='', filter='all', focusWeek='', topicTasks = new Map();
  const panelTitle = (title, action='', glyph='') => `<div class="block-head"><h2>${glyph?icon(glyph):''}${title}</h2>${action}</div>`;
  const link = (target,label) => `<a class="sub-link" href="#${target}">${label}</a>`;

  function shell(content) {
    const state=app.state, nav=app.nav, open=app.mobileOpen;
    const hidden=matchMedia('(max-width:760px)').matches && !open;
    const name=String(state.settings.name||'Student');
    const pending=state.tasks.filter(t=>t.status!=='done').length;
    const navRow=([id,title,glyph])=>`<a href="#${id}" class="nav-item ${nav===id?'active':''}" ${nav===id?'aria-current="page"':''}>
      ${icon(glyph)}<span>${title}</span>${id==='tasks'&&pending?`<small>${pending}</small>`:''}</a>`;
    const pageTitle = navItems.find(x=>x[0]===nav)?.[1]||'Settings';
    const avatar = `<span class="avatar">${esc(name.slice(0,1).toUpperCase())}</span>`;
    const tabs=[['overview','Home','grid'],['attendance','Classes','calendar'],['tasks','Tasks','tasks'],['expenses','Money','wallet'],['settings','Settings','settings']];
    const timer=app.timer;
    const hasTimer=timer.running || timer.remaining < timer.minutes*60;
    return `<aside class="sidebar ${open?'open':''}" ${hidden?'inert aria-hidden="true"':''}>
      <a class="brand" href="#overview" aria-label="Mandi Companion home">
        <img src="./icon.svg" alt="" width="44" height="44"><div>mandi<span>COMPANION</span></div>
      </a>
      <nav aria-label="Main navigation">
        <div class="workspace-label">Workspace</div>${navItems.slice(0,5).map(navRow).join('')}
        <div class="workspace-label">Tools</div>${navItems.slice(5).map(navRow).join('')}
      </nav>
      <div class="sidebar-bottom">
        ${navRow(['settings','Settings & devices','settings'])}
        <a class="profile" href="#settings">${avatar}<div><strong>${esc(name)}</strong>
        <span>IIT Mandi · ${esc(state.settings.semester)}</span></div>${icon('chevron')}</a>
      </div>
    </aside>
    ${open?'<button class="sidebar-shade" data-action="menu" aria-label="Close navigation"></button>':''}
    <div class="main-wrap">
      <header class="topbar">
        <div class="breadcrumb">${iconBtn('Open menu','menu','menu')}<strong>${pageTitle}</strong></div>
        <button class="find" data-action="commands" aria-label="Search / quick add" title="Search or quick add">${icon('search')}<span>Search or quick add</span><kbd>Ctrl K</kbd></button>
        <div class="top-actions"><span id="connection" class="connection"></span>
          ${iconBtn('Backup','backup','download')}${iconBtn('Customise','customise','sliders')}
          <button class="icon-btn theme-button" data-appearance-toggle aria-label="Switch to dark mode">${icon('moon')}${icon('sun')}</button>
          ${iconBtn('Reminders','reminders','bell')}
        </div>
      </header>
      <main id="main" tabindex="-1">
        <div id="sync-banner"></div>
        ${hasTimer&&nav!=='focus'?`<a class="live-focus" href="#focus">${icon('clock')}${timer.minutes===5?'Break':'Focus session'} ${timer.running?'':'paused'} <strong id="live-time">${timeLabel()}</strong><span>Open timer</span></a>`:''}
        ${state.settings.demo?`<div class="demo-banner"><span>Sample workspace</span>${btn('Use my own data','clear-demo','','text-btn')}</div>`:''}
        ${nav!=='overview'&&!state.subjects.length?`<details class="setup-tools"><summary>Set up your workspace</summary>${setupActions()}</details>`:''}
        ${content}
        <footer><span>Mandi Companion · v4.5</span><span>Independent student tool · Not an official IIT Mandi app</span></footer>
      </main>
    </div>
    <nav class="mobile-tabs" aria-label="Quick navigation">${tabs.map(([id,title,glyph])=>`<a href="#${id}" ${nav===id?'aria-current="page"':''}>${icon(glyph)}${title}</a>`).join('')}</nav>`;
  }

  function setupActions() {
    return `<div class="setup-actions">${btn('Add subject','add-subject','plus','primary')}
      ${btn('Restore backup','restore','upload','secondary')}
      <a class="setup-profile" href="#settings">Set name &amp; budget</a></div>`;
  }

  function welcome(today,pending) {
    const {settings,subjects}=app.state, hr=new Date().getHours();
    const named=settings.name && settings.name!=='Student';
    const greeting=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
    const items = collect(app.state,today,today).get(today) || [];
    const highlights=[];
    const count=items.filter(x=>x.kind==='class').length;
    const due=pending.filter(t=>t.due===today).length;
    const exams=items.filter(x=>x.kind==='exam').length;
    const assessments=items.filter(x=>x.kind==='assessment').length;
    const overdue=pending.filter(t=>t.due&&t.due<today).length;
    if(count) highlights.push(count===1?'1 class':count+' classes');
    if(exams) highlights.push(plural(exams,'exam'));
    if(assessments) highlights.push(plural(assessments,'assessment'));
    if(due) highlights.push(plural(due,'task')+' due');
    const headline=!subjects.length&&!named?'Welcome to Mandi':greeting+(named?', '+esc(settings.name):'');
    const info=!subjects.length?'Add your first subject or bring your records from a backup.':
      highlights.length?'Today · '+highlights.join(' · '):overdue?
        plural(overdue,'task')+(overdue===1?' is':' are')+' overdue. Review your to-do list.':'Nothing scheduled for today.';
    return `<section class="valley">
      <div class="intro">
        <div class="today-label">${icon('calendar')}${prettyDate(today,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
        <h1>${headline}</h1><p>${info}</p>
        ${!subjects.length?setupActions():`<div class="setup-actions">${btn('Add task','add-task','plus','primary')}
          <a class="btn secondary" href="#focus">${icon('play')}${app.timer.running?'Open timer':'Start focus'}</a></div>`}
      </div>
    </section>`;
  }

  function stats(today,pending) {
    const s=app.state, at=s.subjects.map(x=>attendance(x,s.classes));
    const total=at.reduce((n,a)=>n+a.total,0), held=at.reduce((n,a)=>n+a.present,0);
    const low=at.filter(a=>a.below).length, exp=expenseSummary(s.transactions,today.slice(0,7));
    const gpa=sgpa(s.subjects), budget=s.settings.budget, left=budget-exp.net;
    const due=pending.filter(t=>t.due===today).length, overdue=pending.filter(t=>t.due&&t.due<today).length;
    const card=(url,glyph,hue,label,value,detail,warn=false)=>`<a class="stat-card metric" href="#${url}">
      <div class="metric-head"><span class="metric-icon ${hue}">${icon(glyph)}</span>${label}</div>
      <div class="metric-value">${value}</div><div class="metric-detail ${warn?'danger-text':''}">${detail}</div></a>`;
    return `<div class="metrics">
      ${card('attendance','calendar-check','sage','Attendance',total?(held/total*100).toFixed(1)+'%':'—',
        low?plural(low,'subject')+' below target':total?held+' of '+total+' attended':'No classes marked',low)}
      ${card('tasks','tasks','violet','Open tasks',pending.length,`${due} due today · ${overdue} overdue`,overdue)}
      ${card('expenses','wallet','coral','Monthly spend',money(exp.net),money(Math.abs(left))+(left<0?' over budget':' remaining'),left<0)}
      ${card('marks','cap','sky','Planned SGPA',gpa.value?.toFixed(2)||'—',gpa.credits?plural(gpa.credits,'credit')+' · Estimate':'Add grade points')}
    </div>`;
  }

  function overview() {
    const state=app.state, today=localDate(), ui=state.settings.ui||{};
    const pending=openTasks(state.tasks), date=selectedDay(), dates=week(date);
    const rows=collect(state,dates[0],dates[6]);
    const shortcuts=ui.quick===false?'':`<section class="shortcuts" aria-label="Quick actions">
      ${quick.map(([l,a,i])=>btn(l,a,i,'quick')).join('')}</section>`;
    const expenses=expenseSummary(state.transactions,today.slice(0,7));
    return `<div class="home">
      ${welcome(today,pending)}${stats(today,pending)}
      <div class="home-pair">
        <section class="panel week-panel">
          ${panelTitle('My schedule',link('calendar','Open calendar'),'calendar')}
          <div class="dates-toolbar"><strong>${dateTitle(date)}</strong>${buttons('agenda-prev-week','agenda-next-week','week')}</div>
          <div class="days week-dates">${dates.map(d=>dayButton(d,rows.get(d)||[],true)).join('')}</div>
          ${agenda(date,rows.get(date)||[],true)}
        </section>
        <section class="panel todo-panel">
          ${panelTitle('To-do list',link('tasks','Open planner'),'tasks')}
          ${pending.length?pending.slice(0,5).map(taskRow).join(''):`<div class="quiet">
            <div>${icon('taskCheck')}</div><strong>No open tasks</strong><p>Add an assignment or a revision session.</p></div>`}
          ${btn('Add task','add-task','plus','add-inline')}
        </section>
      </div>
      ${shortcuts}
      ${ui.exams!==false||ui.goals!==false?customHub():''}
      <div class="home-pair">
        <section class="panel">${panelTitle('Attendance check',link('attendance','Manage attendance'),'calendar-check')}
          ${state.subjects.slice(0,4).map(attendanceLine).join('')||`<div class="quiet"><p>Track attendance against each course target.</p>${btn('Add subject','add-subject','plus','secondary')}</div>`}
        </section>
        <section class="panel">${panelTitle('Spending',link('expenses','View expenses'),'wallet')}
          <p class="muted spend-month">${dateTitle(today)}</p>
          ${expenses.rows.length?spendingChart(expenses):`<div class="quiet"><p>No expenses recorded this month.</p>${btn('Add expense','add-transaction','plus','secondary')}</div>`}
        </section>
      </div>
      <div class="home-links">
        <a href="#learning">${icon('route')}<div><strong>Learning roadmap</strong><p>DSA, AI/ML &amp; custom roadmaps</p></div></a>
        <a href="#focus">${icon('clock')}<div><strong>Focus room</strong><p>Start a session or review your week</p></div></a>
        <a href="#notes">${icon('book')}<div><strong>Campus resources</strong><p>LMS, academic calendar &amp; notes</p></div></a>
      </div>
    </div>`;
  }

  function dayButton(date, rows, compact) {
    const active=selectedDay()===date, today=date===localDate();
    const kindList=Object.keys(names).filter(kind=>rows.some(r=>r.kind===kind));
    const outside=!compact && date.slice(0,7)!==selectedDay().slice(0,7);
    const summary=kindList.map(kind=>names[kind]+' '+rows.filter(r=>r.kind===kind).length).join(', ');
    const label=dmy(date)+(today?', today':'')+(summary?', '+summary:', no events');
    return `<button class="date-btn ${today?'today':''} ${outside?'outside':''}" aria-label="${esc(label)}" title="${esc(label)}"
      aria-pressed="${active}" ${today?'aria-current="date"':''} data-action="agenda-day" data-day="${date}">
      ${compact?`<span>${prettyDate(date,{weekday:'short'})}</span>`:''}<strong>${Number(date.slice(-2))}</strong>
      <span class="date-dots">${kindList.map(k=>`<i class="kind-${k}"></i>`).join('')}</span>
    </button>`;
  }

  function eventRow({kind,row,time,subject}) {
    if (kind==='class') return classRow(row);
    const task=kind==='task', done=task&&row.status==='done';
    const info=[row.markers?'Section':names[kind],subject?.code,task?(done?'Done':(row.priority||'medium')+' priority'):'',
      kind==='assessment'?(row.scored==null||row.scored===''?'Result pending':row.scored+' / '+row.maximum):''].filter(Boolean).join(' · ');
    const id=esc(row.id), title=esc(row.title);
    return `<div class="class-row event-row">
      <div class="class-time">${time?prettyTime(time):'All day'}<small>${task?'Due':''}</small></div>
      <span class="class-accent kind-${kind}"></span>
      <div class="class-info"><button class="plain event-title ${done?'complete':''}" data-action="${actions[kind]}" data-id="${id}">${title}</button>
        <span>${esc(info)}</span>
      </div>
      <div class="mark-actions">
        ${task&&!row.markers?`<button class="checkbox ${done?'checked':''}" data-action="toggle-task" data-id="${id}" aria-label="${done?'Reopen':'Complete'} ${title}">${done?icon('check'):''}</button>`:''}
        ${iconBtn('Edit '+(row.markers?'section':names[kind].toLowerCase())+' · '+row.title,actions[kind],'edit',`data-id="${id}"`)}
      </div>
    </div>`;
  }

  function agenda(date,rows,compact) {
    const filtered=!compact && filter!=='all';
    const label=(date===localDate()?'Today, ':'')+prettyDate(date,{day:'numeric',month:'short',...(date===localDate()?{}:{weekday:'short'})});
    return `<div class="agenda">
      <div class="agenda-head"><h3 aria-live="polite">${label}</h3>${btn('Add event','agenda-add','plus','text-btn')}</div>
      ${rows.length?`<div class="event-list">${rows.map(eventRow).join('')}</div>`:
        `<div class="quiet"><div>${icon('calendar')}</div><strong>${filtered?'No matching events':'Nothing scheduled'}</strong><p>${filtered?'Choose another day or show all events.':'Add a class, task, exam or assessment.'}</p>
          ${filtered?btn('Show all','agenda-clear','','text-btn'):''}</div>`}
      ${compact?`<div class="schedule-foot">${link('attendance','View timetable')}</div>`:''}
    </div>`;
  }

  function calendar() {
    const date=selectedDay(), first=date.slice(0,8)+'01', start=weekStart(first);
    const end=addDays(weekStart(addDays(shiftMonth(first,1),-1)),6);
    const rows=collect(app.state,start,end,filter);
    const cells=[];
    for(let d=start;d<=end && cells.length<42;d=addDays(d,1)) cells.push(dayButton(d, rows.get(d)||[], false));
    const kinds=[['all','All events'],['class','Classes'],['task','Tasks'],['exam','Exams'],['assessment','Assessments']];
    const filters=kinds.map(([kind,label])=>`<button type="button" class="filter-type" data-action="agenda-filter" data-kind="${kind}" aria-pressed="${filter===kind}">${kind==='all'?'':`<i class="kind-${kind}"></i>`}${label}</button>`).join('');
    return heading('Semester planner','Calendar','Select a date to view or add events.',
      btn('Export month','agenda-export','download')+btn('Add event','agenda-add','plus','primary'))+`
      <div class="calendar-layout">
        <section class="panel month-panel">
          <div class="dates-toolbar"><h2 aria-live="polite">${dateTitle(date)}</h2>${buttons('agenda-prev-month','agenda-next-month','month')}</div>
          <div class="calendar-filters" aria-label="Filter calendar">${filters}</div>
          <div class="days month-labels">${week(date).map(d=>`<span>${prettyDate(d,{weekday:'short'})}</span>`).join('')}</div>
          <div class="days month-dates">${cells.join('')}</div>
        </section>
        <section class="panel day-panel">${agenda(date,rows.get(date)||[],false)}
          <label class="jump">Jump to date<input type="date" id="agenda-date" min="1000-01-01" max="9998-12-31" value="${date}"></label>
        </section>
      </div>`;
  }

  function addDialog() {
    const requires=!app.state.subjects.length;
    const options=[['task','Add task','tasks'],['class','Schedule class','calendar'],['exam','Add exam','cap'],['assessment','Add assessment','chart']];
    openModal('Add to '+dmy(selectedDay()),`<div class="event-choices">${options.map(([kind,label,glyph])=>
      btn(label,'agenda-create',glyph,'secondary',`data-kind="${kind}" ${requires&&['assessment','class'].includes(kind)?'disabled':''}`)).join('')}</div>
      ${requires?`<div class="subject-help"><p>Add a subject to schedule classes or record assessments.</p>${btn('Add subject','add-subject','plus','primary')}</div>`:''}`);
  }

  function onDate(kind) {
    const date=selectedDay();
    if(filter!=='all' && kind!==filter) {filter='all';render();}
    if(kind==='task') taskForm(undefined,'todo',{due:date,week:weekStart(date)});
    if(kind==='class') app.classForm(undefined,date);
    if(kind==='assessment') app.assessmentForm(undefined,date);
    if(kind==='exam') app.plannerForm('exam',undefined,date);
  }

  function downloadMonth() {
    const month=selectedDay().slice(0,7), state=app.state;
    const keep=(kind,date)=>(filter==='all'||filter===kind)&&date?.slice(0,7)===month;
    const subset={subjects:state.subjects,classes:state.classes.filter(c=>keep('class',c.date)&&c.status==='planned'),
      tasks:state.tasks.filter(t=>keep('task',t.due)&&t.status!=='done')};
    const allDay=[
      ...(state.settings.exams||[]).filter(e=>keep('exam',e.date)).map(e=>({kind:'exam',id:e.id,date:e.date,title:'Exam · '+e.title})),
      ...state.assessments.filter(a=>keep('assessment',a.date)).map(a=>({kind:'assessment',id:a.id,date:a.date,
        title:(app.subject(a.subject)?.code||'Assessment')+' · '+a.title}))
    ];
    const count=subset.classes.length+subset.tasks.length+allDay.length;
    openModal('Export '+dateTitle(selectedDay()),`<p>${count?plural(count,'event')+' in the current filter.':'No events to export in this view.'}</p>
      <p class="export-copy">Includes planned classes, open tasks with deadlines, exams and dated assessments. Exams and assessments use all-day entries. Times use your local time zone.</p>
      <div class="form-actions">${btn('Close','close-modal','', 'secondary')}
      ${count?btn('Download .ics','agenda-download','download','primary'):''}</div>`);
    const button=document.querySelector('[data-action="agenda-download"]');
    button?.addEventListener('click',()=>{
      download('mandi-'+month+'-'+filter+'.ics', calendarICS(subset,allDay),'text/calendar;charset=utf-8');
      document.querySelector('#modal').close();
    },{once:true});
  }

  function timeLabel() {
    const n=timerRemaining();
    return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  }

  function focusReport() {
    const dates=week(focusWeek||localDate()), totals=focusTotals(app.state.sessions,dates);
    const scale=Math.max(...totals.days.values(),1);
    const label=prettyDate(dates[0])+' – '+prettyDate(dates[6],{day:'numeric',month:'short',year:'numeric'});
    const bars=dates.map(d=>{
      const n=totals.days.get(d);
      return `<div class="study-bar" aria-label="${dmy(d)}, ${n} minutes" title="${dmy(d)}, ${n} minutes">
        <strong>${n}</strong><div><i style="height:${n/scale*100}%"></i></div><span>${prettyDate(d,{weekday:'short'})}</span></div>`;
    }).join('');
    return `<section class="panel study-report">
      <div class="report-heading">
        <div><h2>Weekly focus</h2><p class="muted">${label}</p></div>
        <div class="period-buttons">
          ${iconBtn('Previous focus week','report-prev','left')}
          ${btn('This week','report-today','','text-btn')}
          ${iconBtn('Next focus week','report-next','chevron')}
        </div>
      </div>
      <div class="report-layout">
        <div><div class="focus-total"><strong>${totals.total} min</strong> in ${plural(totals.count,'session')}</div>
          <div class="study-bars" role="group" aria-label="Minutes per day">${bars}</div></div>
        <div class="by-course"><h3>Focus by subject</h3>${totals.subjects.map(([id,n])=>{
          const s=app.subject(id);
          return `<div><span>${esc(s?.name||'Personal')}</span><strong>${n} min</strong>${progress(n/totals.total*100,s?.color)}</div>`;
        }).join('')||'<p class="muted">Finish a focus session to see your time here. Breaks are excluded.</p>'}</div>
      </div>
    </section>`;
  }

  // Planning a topic creates an ordinary task, leaving roadmap checkboxes independent.
  function indexTasks() {
    topicTasks=new Map(app.state.tasks.filter(t=>t.roadmapRef && t.status!=='done').map(t=>[t.roadmapRef,t.id]));
  }
  function planButton(key,title,phase) {
    const ref=JSON.stringify([app.track,key]), id=topicTasks.get(ref);
    const label=id?'Open task':'Plan';
    return btn(label,'plan-topic',id?'tasks':'plus','text-btn plan-button',
      `data-ref="${esc(ref)}" data-title="${esc(title)}" data-phase="${esc(phase)}" aria-label="${id?'Open task for':'Plan'} ${esc(title)}"`);
  }
  function planTopic(el) {
    rememberLearningOpen();
    const {ref,title,phase}=el.dataset;
    const id=topicTasks.get(ref);
    if(id) {taskForm(id);return;}
    const track=(learningTracks[app.track]||customRoadmap())?.title || 'Roadmap';
    const note=[track,phase,title].filter(Boolean).join(' · ');
    taskForm(undefined,'todo',{title:title.slice(0,180),due:'',week:weekStart(),note,roadmapRef:ref,subject:''});
  }

  function switchDay(next,action) {
    if(next && (next<'1000-01-01'||next>'9998-12-31'||!/^\d{4}-\d{2}-\d{2}$/.test(next))) return;
    day=next;
    render();
    const target=action==='agenda-day'?'[data-action="agenda-day"][aria-pressed="true"]':
      action==='agenda-filter'?'[data-action="agenda-filter"][aria-pressed="true"]':
      action==='agenda-date'?'#agenda-date':'[data-action="'+action+'"]';
    document.querySelector(target)?.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]'), a=el?.dataset.action;
    if(!a) return;
    if(a==='agenda-day') switchDay(el.dataset.day,a);
    if(a==='agenda-today') switchDay('',a);
    if(a==='agenda-prev-week'||a==='agenda-next-week') switchDay(addDays(selectedDay(),a==='agenda-prev-week'?-7:7),a);
    if(a==='agenda-prev-month'||a==='agenda-next-month') switchDay(shiftMonth(selectedDay(),a==='agenda-prev-month'?-1:1),a);
    if(a==='agenda-filter'||a==='agenda-clear') {filter=el.dataset.kind||'all';switchDay(day,'agenda-filter');}
    if(a==='agenda-add') addDialog();
    if(a==='agenda-create') onDate(el.dataset.kind);
    if(a==='agenda-export') downloadMonth();
    if(a==='plan-topic') planTopic(el);
    if(a==='report-prev'||a==='report-next'||a==='report-today') {
      focusWeek=a==='report-today'?'':addDays(focusWeek||localDate(),a==='report-prev'?-7:7);
      render();
      document.querySelector('[data-action="'+a+'"]')?.focus({preventScroll:true});
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='agenda-date' && e.target.value && e.target.validity.valid) switchDay(e.target.value,'agenda-date');
  });
  // Same-page navigation also needs to dismiss the small-screen drawer.
  document.addEventListener('click', e=>{
    const link=e.target.closest('.sidebar a');
    if(link && app.mobileOpen && link.hash==='#'+app.nav) app.closeMenu();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && app.mobileOpen && !document.querySelector('#modal').open) app.closeMenu();
  });

  return {shell,overview,calendar,focusReport,indexTasks,planButton,timeLabel};
}
