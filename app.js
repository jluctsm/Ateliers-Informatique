(() => {
  const KEY = 'confluences-attendance-v1';
  const CODE_KEY = 'confluences-attendance-code-v1';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const today = () => new Date().toISOString().slice(0,10);
  let data = loadData();
  let toastTimer;
  let codeMode = 'verify';
  let pendingProtectedAction = null;

  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
      return { students: Array.isArray(saved.students) ? saved.students : [], sessions: Array.isArray(saved.sessions) ? saved.sessions : [] };
    } catch { return { students: [], sessions: [] }; }
  }
  function persist() { localStorage.setItem(KEY, JSON.stringify(data)); }
  function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function initials(name) { return name.trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toLocaleUpperCase('fr'); }
  function parseDate(s) { const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d,12); }
  function fmtDate(s, opts={weekday:'long',day:'numeric',month:'long',year:'numeric'}) { return new Intl.DateTimeFormat('fr-FR',opts).format(parseDate(s)); }
  function notify(message) { const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2300); }
  async function hashCode(code) {
    if (!crypto.subtle) throw new Error('Votre navigateur ne prend pas en charge la protection par code.');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  }
  function hasPersonalCode() { return Boolean(localStorage.getItem(CODE_KEY)); }
  function openCodeDialog(mode, action=null) {
    codeMode=mode;pendingProtectedAction=action;
    $('#codeDialogTitle').textContent=mode==='verify'?'Entrer le code personnel':mode==='change'?'Changer le code personnel':'Configurer le code personnel';
    $('#codeInputLabel').firstChild.textContent=mode==='change'?'Nouveau code':'Code personnel';
    $('#currentCodeField').hidden=mode!=='change';$('#confirmCodeField').hidden=mode==='verify';
    $('#codeHint').textContent=mode==='verify'?'Entrez votre code personnel pour continuer.':mode==='change'?'Entrez le code actuel puis choisissez un nouveau code de 4 à 6 chiffres.':'Choisissez un code personnel de 4 à 6 chiffres.';
    $('#codeInput').autocomplete=mode==='verify'?'current-password':'new-password';
    $('#currentCodeInput').value='';$('#codeInput').value='';$('#confirmCodeInput').value='';
    $('#codeDialog').showModal();(mode==='change'?$('#currentCodeInput'):$('#codeInput')).focus();
  }
  function requestProtectedAction(action) {
    openCodeDialog(hasPersonalCode()?'verify':'setup',action);
  }
  function finishCodeDialog() {
    const action=pendingProtectedAction;pendingProtectedAction=null;$('#codeDialog').close();if(action)action();
  }
  function closeCodeDialog() {
    pendingProtectedAction=null;$('#codeDialog').close();
  }
  $('#codeSettingsBtn').onclick=()=>openCodeDialog(hasPersonalCode()?'change':'setup');
  $('#closeCodeDialog').onclick=closeCodeDialog;
  $('#cancelCodeDialog').onclick=closeCodeDialog;
  $('#codeDialog').addEventListener('cancel',e=>{e.preventDefault();closeCodeDialog();});
  $('#codeForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const code=$('#codeInput').value.trim(),confirm=$('#confirmCodeInput').value.trim(),current=$('#currentCodeInput').value.trim();
    if(!/^\d{4,6}$/.test(code)){notify('Le code doit contenir 4 à 6 chiffres.');return;}
    try {
      const stored=localStorage.getItem(CODE_KEY);
      if(codeMode==='verify'){
        if(!stored||await hashCode(code)!==stored){notify('Code personnel incorrect.');$('#codeInput').select();return;}
      }else{
        if(codeMode==='change'&&(!/^\d{4,6}$/.test(current)||await hashCode(current)!==stored)){notify('Code actuel incorrect.');$('#currentCodeInput').select();return;}
        if(code!==confirm){notify('Les deux codes ne correspondent pas.');$('#confirmCodeInput').select();return;}
        localStorage.setItem(CODE_KEY,await hashCode(code));
      }
      finishCodeDialog();notify(codeMode==='verify'?'Code personnel confirmé.':'Code personnel enregistré.');
    }catch(error){notify(error instanceof Error?error.message:'Impossible d’enregistrer le code personnel.');}
  });
  function nav(view) { $$('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$$('.view').forEach(v=>v.classList.toggle('active',v.id===view+'View'));if(view==='stats')renderStats(); }
  $$('.nav-link').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.view)));

  function totals(sessions=data.sessions) {
    let present=0, absent=0;
    sessions.forEach(s=>Object.values(s.attendance||{}).forEach(v=>v==='present'?present++:v==='absent'?absent++:null));
    return {present,absent,marked:present+absent};
  }
  function renderHome() {
    const t=totals(), rate=t.marked?Math.round(t.present/t.marked*100):0;
    const cards=[['▤','Séances',data.sessions.length,'au total'],['✓','Présences',t.present,'participations',false],['×','Absences',t.absent,'absences enregistrées',true],['◉','Taux de présence',rate+'%','sur les pointages']];
    $('#summaryCards').innerHTML=cards.map(([icon,label,value,note,red])=>`<div class="metric"><span class="metric-icon ${red?'red':''}">${icon}</span><div><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-label">${note}</div></div></div>`).join('');
    const q=$('#sessionSearch').value.trim().toLocaleLowerCase('fr');
    const sessions=[...data.sessions].sort((a,b)=>b.date.localeCompare(a.date)).filter(s=>!q||s.topic.toLocaleLowerCase('fr').includes(q));
    $('#sessionsList').innerHTML=sessions.map(s=>{
      const a=s.attendance||{},p=Object.values(a).filter(x=>x==='present').length,ab=Object.values(a).filter(x=>x==='absent').length;
      const d=parseDate(s.date);
      return `<article class="session-card"><div class="date-badge"><span class="date-day">${d.getDate()}</span><span class="date-info">${new Intl.DateTimeFormat('fr-FR',{month:'short',year:'numeric'}).format(d)}<br>${new Intl.DateTimeFormat('fr-FR',{weekday:'short'}).format(d)}</span></div><div><div class="session-topic">${esc(s.topic)}</div><div class="session-meta"><span class="present">${p} présent${p>1?'s':''}</span> · <span class="absent">${ab} absent${ab>1?'s':''}</span> · ${Object.keys(a).length} participant${Object.keys(a).length>1?'s':''}</div></div><div class="card-actions"><button class="small-button" data-edit="${esc(s.id)}">Modifier</button><button class="small-button delete" data-delete="${esc(s.id)}">Supprimer</button></div></article>`;
    }).join('');
    $('#emptySessions').hidden=data.sessions.length>0;
    $('#sessionsList').hidden=data.sessions.length===0||sessions.length===0;
    if(data.sessions.length && sessions.length===0){$('#sessionsList').innerHTML='<div class="empty-inline">Aucune séance ne correspond à cette recherche.</div>';$('#sessionsList').hidden=false;}
    $$('[data-edit]').forEach(b=>b.onclick=()=>openSession(b.dataset.edit));
    $$('[data-delete]').forEach(b=>b.onclick=()=>deleteSession(b.dataset.delete));
  }
  $('#sessionSearch').addEventListener('input',renderHome);
  function renderStudents() {
    $('#studentCount').textContent=`${data.students.length} participant${data.students.length>1?'s':''}`;
    $('#emptyStudents').hidden=data.students.length>0;
    $('#studentList').innerHTML=[...data.students].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(s=>`<div class="student-row"><span class="avatar">${esc(initials(s.name))}</span><strong>${esc(s.name)}</strong><button title="Supprimer ${esc(s.name)}" aria-label="Supprimer ${esc(s.name)}" data-remove-student="${esc(s.id)}">×</button></div>`).join('');
    $$('[data-remove-student]').forEach(b=>b.onclick=()=>removeStudent(b.dataset.removeStudent));
  }
  $('#studentForm').addEventListener('submit',e=>{e.preventDefault();const name=$('#studentName').value.trim();if(!name)return;if(data.students.some(s=>s.name.toLocaleLowerCase('fr')===name.toLocaleLowerCase('fr'))){notify('Cet participant est déjà dans la liste.');return;}data.students.push({id:crypto.randomUUID(),name});persist();e.target.reset();renderStudents();notify('Participant ajouté.');});
  function removeStudent(id) {const s=data.students.find(x=>x.id===id);if(!s)return;if(!confirm(`Supprimer ${s.name} de la liste des participants ? Ses présences déjà enregistrées sont conservées.`))return;data.students=data.students.filter(x=>x.id!==id);persist();renderStudents();notify('Participant supprimé de la liste.');}
  $('#sortStudents').onclick=renderStudents;
  function attendanceMarkup(attendance={}) {
    if(!data.students.length)return '';
    return [...data.students].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(s=>{const val=attendance[s.id]||'present';return `<div class="attendance-row" data-row="${esc(s.id)}"><span class="avatar">${esc(initials(s.name))}</span><strong>${esc(s.name)}</strong><div class="attendance-toggle"><button type="button" data-status="present" class="${val==='present'?'selected present':''}">Présent</button><button type="button" data-status="absent" class="${val==='absent'?'selected absent':''}">Absent</button></div></div>`;}).join('');
  }
  function wireAttendance() { $$('.attendance-row').forEach(row=>$$('[data-status]',row).forEach(btn=>btn.onclick=()=>{$$('[data-status]',row).forEach(x=>x.className='');btn.className=`selected ${btn.dataset.status}`;})); }
  function openSession(id=null) {
    if(id)return openSessionDialog(id);
    requestProtectedAction(()=>openSessionDialog());
  }
  function openSessionDialog(id=null) {
    const s=id?data.sessions.find(x=>x.id===id):null;
    $('#sessionId').value=s?.id||'';$('#dialogTitle').textContent=s?'Modifier la séance':'Nouvelle séance';$('#saveSession').textContent=s?'Enregistrer les modifications':'Enregistrer la séance';$('#sessionDate').value=s?.date||today();$('#sessionTopic').value=s?.topic||'';
    $('#attendanceList').innerHTML=attendanceMarkup(s?.attendance||{});$('#attendanceList').hidden=!data.students.length;$('#noRosterHint').hidden=data.students.length>0;
    wireAttendance();$('#sessionDialog').showModal();
  }
  $('#newSessionBtn').onclick=()=>openSession();$('#emptyNewBtn').onclick=()=>openSession();$('#closeDialog').onclick=()=>$('#sessionDialog').close();$('#cancelDialog').onclick=()=>$('#sessionDialog').close();
  $('#allPresent').onclick=()=>setAll('present');$('#allAbsent').onclick=()=>setAll('absent');
  function setAll(status){$$('.attendance-row').forEach(row=>{const b=$(`[data-status="${status}"]`,row);$$('[data-status]',row).forEach(x=>x.className='');b.className=`selected ${status}`;});}
  $('#sessionForm').addEventListener('submit',e=>{e.preventDefault();const attendance={};$$('.attendance-row').forEach(row=>attendance[row.dataset.row]=$('.selected',row)?.dataset.status||'present');const id=$('#sessionId').value;const session={id:id||crypto.randomUUID(),date:$('#sessionDate').value,topic:$('#sessionTopic').value.trim(),attendance};if(id)data.sessions=data.sessions.map(x=>x.id===id?session:x);else data.sessions.push(session);persist();$('#sessionDialog').close();renderHome();renderStats();notify(id?'Séance mise à jour.':'Séance enregistrée.');});
  function deleteSession(id){const s=data.sessions.find(x=>x.id===id);if(!s)return;requestProtectedAction(()=>{if(!confirm(`Supprimer la séance « ${s.topic} » du ${fmtDate(s.date,{day:'numeric',month:'long',year:'numeric'})} ?`))return;data.sessions=data.sessions.filter(x=>x.id!==id);persist();renderHome();renderStats();notify('Séance supprimée.');});}
  function isoWeek(date) {const d=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()));d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const yearStart=new Date(Date.UTC(d.getUTCFullYear(),0,1));return {year:d.getUTCFullYear(),week:Math.ceil((((d-yearStart)/86400000)+1)/7)};}
  function periodKey(date,type){if(type==='year')return `${date.getFullYear()}`;if(type==='month')return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;const w=isoWeek(date);return `${w.year}-S${String(w.week).padStart(2,'0')}`;}
  function periodLabel(key,type){if(type==='year')return key;if(type==='month'){const [y,m]=key.split('-').map(Number);return new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric'}).format(new Date(y,m-1,15));}const [y,w]=key.split('-S').map(Number);const jan4=new Date(y,0,4);const monday=new Date(y,0,4-((jan4.getDay()+6)%7)+(w-1)*7);return `Sem. ${w} · ${new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'}).format(monday)}`;}
  function renderStats(){
    const type=$('#periodType').value,scope=$('#periodScope'),oldScope=scope.value;
    const keys=[...new Set(data.sessions.map(s=>periodKey(parseDate(s.date),type)))].sort();
    scope.innerHTML='<option value="">Toutes les périodes</option>'+keys.map(k=>`<option value="${esc(k)}">${esc(periodLabel(k,type))}</option>`).join('');
    if(keys.includes(oldScope))scope.value=oldScope;
    const selected=scope.value;
    const scopedSessions=data.sessions.filter(s=>!selected||periodKey(parseDate(s.date),type)===selected);
    const groups={};scopedSessions.forEach(s=>{const key=periodKey(parseDate(s.date),type);groups[key]??={key,sessions:0,present:0,absent:0};groups[key].sessions++;Object.values(s.attendance||{}).forEach(v=>{if(v==='present')groups[key].present++;else if(v==='absent')groups[key].absent++;});});
    const rows=Object.values(groups).sort((a,b)=>a.key.localeCompare(b.key));const t=totals(scopedSessions);const rate=t.marked?Math.round(t.present/t.marked*100):0;
    const scopeLabel=selected?periodLabel(selected,type):'Toutes les périodes';$('#printScopeLabel').textContent=`Période : ${scopeLabel}`;
    const content=$('#statsContent');
    if(!rows.length){content.innerHTML=`<div class="stats-cards"><div class="stat-card"><span class="metric-icon">▤</span><div class="stat-card-label">Séances enregistrées</div><div class="stat-card-value">0</div><div class="stat-card-note">${esc(scopeLabel)}</div></div><div class="stat-card"><span class="metric-icon">✓</span><div class="stat-card-label">Présences</div><div class="stat-card-value">0</div><div class="stat-card-note">Participation cumulée</div></div><div class="stat-card"><span class="metric-icon red">×</span><div class="stat-card-label">Absences</div><div class="stat-card-value">0</div><div class="stat-card-note">Aucune absence enregistrée</div></div></div><div class="period-empty panel">Aucune séance enregistrée pour cette période.</div>`;return;}
    const max=Math.max(1,...rows.map(r=>r.present+r.absent)),recent=rows.slice(-10);
    const byStudent=data.students.map(student=>{const presenceDates=[],absenceDates=[];scopedSessions.forEach(session=>{const mark=(session.attendance||{})[student.id];if(mark==='present')presenceDates.push(session.date);else if(mark==='absent')absenceDates.push(session.date);});presenceDates.sort();absenceDates.sort();return {student,presenceDates,absenceDates,present:presenceDates.length,absent:absenceDates.length,total:presenceDates.length+absenceDates.length};}).filter(r=>r.total).sort((a,b)=>a.student.name.localeCompare(b.student.name,'fr'));
    content.innerHTML=`<div class="stats-cards"><div class="stat-card"><span class="metric-icon">▤</span><div class="stat-card-label">Séances enregistrées</div><div class="stat-card-value">${scopedSessions.length}</div><div class="stat-card-note">${esc(scopeLabel)}</div></div><div class="stat-card"><span class="metric-icon">✓</span><div class="stat-card-label">Présences</div><div class="stat-card-value">${t.present}</div><div class="stat-card-note">${rate}% des pointages</div></div><div class="stat-card"><span class="metric-icon red">×</span><div class="stat-card-label">Absences</div><div class="stat-card-value">${t.absent}</div><div class="stat-card-note">${esc(scopeLabel)}</div></div></div><div class="chart-panel"><div class="chart-head"><div><h2>Présences et absences</h2><p>${type==='week'?'Évolution par semaine':type==='month'?'Évolution par mois':'Évolution par année'} · ${rows.length} période${rows.length>1?'s':''}</p></div><div class="legend"><span>Présents</span><span class="absent-key">Absents</span></div></div><div class="chart"><div class="chart-y"><span>${max}</span><span>${Math.round(max/2)}</span><span>0</span></div><div class="chart-scroll">${recent.map(r=>{const total=r.present+r.absent;const h=total?Math.max(3,Math.round(total/max*155)):0;const pr=total?Math.round(r.present/total*h):0;return `<div class="bar-group" title="${esc(periodLabel(r.key,type))} : ${r.present} présents, ${r.absent} absents"><span class="bar-total">${total}</span><div class="bar-stack" style="height:${h}px"><div class="bar-absent" style="height:${h-pr}px"></div><div class="bar-present" style="height:${pr}px"></div></div><span class="bar-label">${esc(type==='week'?r.key.split('-')[1]:type==='month'?r.key.slice(2):r.key)}</span></div>`;}).join('')}</div></div></div><div class="breakdown-panel"><h2>Détail par période</h2><div class="table-wrap"><table><thead><tr><th>Période</th><th>Séances</th><th>Présences</th><th>Absences</th><th>Taux</th></tr></thead><tbody>${[...rows].reverse().map(r=>{const n=r.present+r.absent;return `<tr><td>${esc(periodLabel(r.key,type))}</td><td>${r.sessions}</td><td><span class="pill">${r.present}</span></td><td><span class="pill red">${r.absent}</span></td><td>${n?Math.round(r.present/n*100):0}%</td></tr>`;}).join('')}</tbody></table></div></div><div class="breakdown-panel student-breakdown"><h2>Détail par participant</h2><p class="student-breakdown-note">Bilan pour ${esc(scopeLabel.toLocaleLowerCase('fr'))}.</p>${byStudent.length?`<div class="table-wrap"><table><thead><tr><th>Participant</th><th>Présences · dates</th><th>Absences · dates</th><th>Séances pointées</th><th>Taux de présence</th></tr></thead><tbody>${byStudent.map(r=>`<tr><td><strong>${esc(r.student.name)}</strong></td><td><span class="pill">${r.present}</span><div class="student-dates">${r.presenceDates.map(d=>esc(fmtDate(d,{day:'numeric',month:'short',year:'numeric'}))).join(', ')}</div></td><td><span class="pill red">${r.absent}</span><div class="student-dates">${r.absenceDates.map(d=>esc(fmtDate(d,{day:'numeric',month:'short',year:'numeric'}))).join(', ')}</div></td><td>${r.total}</td><td>${Math.round(r.present/r.total*100)}%</td></tr>`).join('')}</tbody></table></div>`:'<div class="period-empty">Aucun pointage par participant pour le moment.</div>'}</div>`;
  }
  $('#periodType').onchange=renderStats;
  $('#periodScope').onchange=renderStats;
  $('#printStats').onclick=()=>window.print();
  $('#exportBtn').onclick=async()=>{const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),...data},null,2)],{type:'application/json'});const filename=`sauvegarde-ateliers-${today()}.json`;if(window.showSaveFilePicker){try{const handle=await window.showSaveFilePicker({suggestedName:filename,types:[{description:'Sauvegarde des ateliers',accept:{'application/json':['.json']}}]});const writable=await handle.createWritable();await writable.write(blob);await writable.close();notify('Sauvegarde enregistrée.');}catch(error){if(error.name!=='AbortError')notify('Impossible d’enregistrer la sauvegarde.');}return;}const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Téléchargement lancé. Choisissez le dossier dans les réglages du navigateur.');};
  $('#importBtn').onclick=()=>$('#importFile').click();
  $('#importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const saved=JSON.parse(await file.text());if(!Array.isArray(saved.students)||!Array.isArray(saved.sessions))throw Error('format');if(!confirm('Importer cette sauvegarde remplacera la liste des participants et les séances actuelles. Continuer ?'))return;data={students:saved.students,sessions:saved.sessions};persist();render();notify('Sauvegarde importée.');}catch{notify('Fichier de sauvegarde invalide.');}finally{e.target.value='';}};
  function render(){renderHome();renderStudents();renderStats();}
  render();
})();
