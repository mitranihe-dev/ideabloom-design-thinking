// =========================================================
// עורך התבניות (ממשק המנחה)
//   עריכה: פרטי התבנית, הנחיות ושאלות מנחות, והרכיבים (הוספה, הסרה, שכפול, סדר)
//   תצוגה מקדימה: התבנית כפי שהסטודנטים יראו אותה. אפשר להתנסות, ושום דבר לא נשמר.
//   פרסום: הטיוטה הופכת לגרסה חדשה וקבועה, וזמינה לסטודנטים.
//
// כל עריכה נשמרת אוטומטית בטיוטה (record.draft) בספרייה.
// הסטודנטים רואים רק גרסאות שפורסמו, ותוצרים קיימים שומרים את הגרסה שבה נוצרו.
// טפסי ההגדרות של כל סוג רכיב נמצאים ב-component-editors.js.
// =========================================================

let library = Library.load();
const state = Store.load();     // רק כדי לספור כמה תוצרים נוצרו מכל גרסה
const templateId = new URLSearchParams(location.search).get('id');
let record = Library.find(library, templateId);

const headBox = document.getElementById('ed-head');
const barBox  = document.getElementById('ed-bar');
const mainBox = document.getElementById('ed-main');
const sideBox = document.getElementById('ed-side');

let mode = 'edit';          // 'edit' = עריכה · 'preview' = תצוגה מקדימה
let previewArtifact = null; // התוצר הזמני של התצוגה המקדימה (לא נשמר בשום מקום)
let previewPoster = false;  // בתבנית פוסטר: התצוגה המקדימה במצב הצגה (סבב 7ג)

// תצוגה קומפקטית (סבב 7ב): הרכיבים סגורים כברירת מחדל.
// אלה רק מצבי תצוגה בזמן העריכה. הם לא נשמרים בתבנית ולא משפיעים על הסטודנטים.
const openComps = new Set();  // מזהי הרכיבים שפתוחים לעריכה
let movingComp = null;        // הרכיב שחלונית "העברה ל…" שלו פתוחה

const STATUS_LABELS = {
  planned: 'בתכנון',
  draft: 'טיוטה',
  ready: 'זמינה',
  changed: 'זמינה · יש שינויים שלא פורסמו',
};

// הטיוטה שעורכים. להנחיות תמיד יש מבנה, גם אם הן ריקות.
function draft() {
  if (!record.draft.guidance) record.draft.guidance = { intro: '', questions: [] };
  return record.draft;
}

function findComp(id) {
  return draft().components.find((c) => c.id === id);
}

// ---------- שמירה אוטומטית של הטיוטה ----------

let saveTimer = null;

function setSaveStatus(mode) {
  const box = document.getElementById('save-status');
  if (!box) return;
  const texts = { saving: 'שומר…', saved: '✓ הטיוטה נשמרה', error: '⚠️ לא נשמר' };
  box.textContent = texts[mode];
  box.dataset.mode = mode;
}

function saveNow() {
  saveTimer = null;
  const ok = Library.save(library);
  setSaveStatus(ok ? 'saved' : 'error');
  if (!ok) showToast('⚠️ השמירה בדפדפן לא הצליחה.');
  refreshStatus();
  return ok;
}

// חצי שנייה אחרי שמפסיקים להקליד
function scheduleSave() {
  record.updatedAt = Store.now();
  setSaveStatus('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
}

window.addEventListener('pagehide', () => {
  if (saveTimer) { clearTimeout(saveTimer); saveNow(); }
});

// הסטטוס וכפתורי הפרסום משתנים תוך כדי עריכה, בלי לבנות את הטופס מחדש
function refreshStatus() {
  const badge = document.getElementById('ed-status');
  if (badge) {
    const status = Library.statusOf(record);
    badge.className = `status-badge status-${status}`;
    badge.textContent = STATUS_LABELS[status];
  }
  renderBar();
}

// ---------- כותרת ----------

// מאיפה התבנית הגיעה: חדשה, או שכפול של תבנית אחרת
function originText() {
  if (record.origin.type === 'new') return ' · תבנית חדשה';
  if (record.origin.type === 'duplicate') {
    const source = Library.find(library, record.origin.from);
    return ` · שוכפלה מ"${UI.escape(source ? Library.displayName(source) : 'תבנית אחרת')}"`;
  }
  return '';
}

function renderHead() {
  const status = Library.statusOf(record);
  const name = record.draft.name || 'תבנית בלי שם';
  document.title = `${name} · עורך התבניות | סטודיו רעיונות`;

  headBox.innerHTML = `
    <div>
      <span class="tv-kicker">עורך התבניות · שלב ${record.stage}${originText()}</span>
      <h1 id="ed-title">${UI.escape(name)}</h1>
      <div class="lib-badges">
        <span id="ed-status" class="status-badge status-${status}">${STATUS_LABELS[status]}</span>
        ${record.hidden ? '<span class="status-badge status-hidden">מוסתרת</span>' : ''}
      </div>
    </div>
    <span class="save-status" id="save-status" role="status" data-mode="saved">✓ הטיוטה נשמרה</span>
  `;
}

// ---------- מעבר בין עריכה לתצוגה מקדימה, ופרסום ----------

function renderBar() {
  const latest = Library.latest(record);
  const nextVersion = latest ? latest.version + 1 : 1;
  const problems = Library.publishProblems(record);
  const changed = Library.hasUnpublishedChanges(record);

  barBox.innerHTML = `
    <div class="ed-tabs" role="group" aria-label="מצב תצוגה">
      <button data-mode="edit" aria-pressed="${mode === 'edit'}">✏️ עריכה</button>
      <button data-mode="preview" aria-pressed="${mode === 'preview'}">👁 תצוגה מקדימה</button>
    </div>
    <div class="ed-publish">
      ${changed ? '<button class="btn btn-outline btn-compact" data-act="discard">ביטול השינויים בטיוטה</button>' : ''}
      <button class="btn btn-template btn-compact" data-act="publish" ${problems.length ? 'aria-disabled="true"' : ''}>
        פרסום גרסה ${nextVersion}
      </button>
    </div>
    <p class="ed-bar-note">
      ${latest
        ? changed
          ? `הסטודנטים רואים עכשיו את גרסה ${latest.version}. השינויים שלך נשמרים כטיוטה, ויגיעו אליהם רק אחרי הפרסום.`
          : `הסטודנטים רואים את גרסה ${latest.version}. כל שינוי יישמר כטיוטה עד הפרסום.`
        : record.origin.type === 'built-in'
          ? 'התבנית עוד לא פורסמה. הסטודנטים רואים אותה עם הכפתור "בקרוב". השינויים נשמרים כטיוטה.'
          : 'התבנית עוד לא פורסמה, והסטודנטים לא רואים אותה. השינויים נשמרים כטיוטה.'}
    </p>
  `;
}

barBox.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-mode]');
  if (tab && tab.dataset.mode !== mode) {
    if (saveTimer) { clearTimeout(saveTimer); saveNow(); }
    mode = tab.dataset.mode;
    renderBar();
    renderMain();
    window.scrollTo({ top: 0 });
    return;
  }

  const action = event.target.closest('[data-act]');
  if (!action) return;
  if (action.dataset.act === 'publish') publish();
  if (action.dataset.act === 'discard') discard();
});

function publish() {
  if (saveTimer) { clearTimeout(saveTimer); saveNow(); }
  const problems = Library.publishProblems(record);
  if (problems.length) { showToast(`אי אפשר לפרסם עדיין: ${problems.join(' ')}`); return; }

  const latest = Library.latest(record);
  const nextVersion = latest ? latest.version + 1 : 1;
  const existing = state.artifacts.filter((a) => a.templateId === record.id).length;
  const ok = confirm(
    `לפרסם את גרסה ${nextVersion} של "${record.draft.name}"?\n\n`
    + 'מעכשיו, סטודנטים שייצרו עותק חדש יקבלו את הגרסה הזו.\n'
    + (existing
      ? (existing === 1
        ? 'העותק שכבר נוצר ימשיך לעבוד בגרסה שבה נוצר, עם כל התוכן והמשובים.'
        : `${existing} העותקים שכבר נוצרו ימשיכו לעבוד בגרסה שבה נוצרו, עם כל התוכן והמשובים.`)
      : 'עוד לא נוצרו עותקים מהתבנית הזו.')
    + '\n\nזה לא פרסום האתר: השינוי נשמר רק בדפדפן הזה.');
  if (!ok) return;

  const entry = Library.publish(library, record.id);
  if (!Library.save(library)) {
    showToast('⚠️ השמירה בדפדפן לא הצליחה, והפרסום בוטל.');
    library = Library.load();
    record = Library.find(library, templateId);
  } else {
    showToast(`✓ גרסה ${entry.version} פורסמה${record.hidden ? '. שימו לב: התבנית מוסתרת, ולכן הסטודנטים עוד לא רואים אותה.' : ' וזמינה לסטודנטים'}`);
  }
  renderAll();
}

function discard() {
  const latest = Library.latest(record);
  if (!confirm(`לבטל את כל השינויים בטיוטה ולחזור לגרסה ${latest.version} שפורסמה?\n\nאי אפשר לבטל את הפעולה הזו.`)) return;
  Library.discardDraft(library, record.id);
  if (Library.save(library)) showToast(`✓ הטיוטה חזרה לגרסה ${latest.version}`);
  previewArtifact = null;
  renderAll();
}

// ---------- מצב עריכה ----------

function questionsHtml(questions) {
  return questions.map((q, i) => `
    <li class="ed-q">
      <input data-q="${i}" value="${UI.escape(q)}" aria-label="שאלה מנחה ${i + 1}" placeholder="שאלה מנחה">
      <button class="ed-icon-btn" data-act="q-up" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="הזזת שאלה ${i + 1} למעלה">↑</button>
      <button class="ed-icon-btn" data-act="q-down" data-i="${i}" ${i === questions.length - 1 ? 'disabled' : ''} aria-label="הזזת שאלה ${i + 1} למטה">↓</button>
      <button class="ed-icon-btn is-danger" data-act="q-del" data-i="${i}" aria-label="מחיקת שאלה ${i + 1}">×</button>
    </li>`).join('');
}

function renderEdit() {
  const d = draft();
  const comps = d.components;

  mainBox.innerHTML = `
    <section class="panel edit-form ed-section" aria-labelledby="ed-s1">
      <h2 id="ed-s1">פרטי התבנית</h2>
      <label>שם התבנית
        <input data-field="name" value="${UI.escape(d.name)}" required>
      </label>
      <label>תיאור קצר <small>(מופיע לסטודנטים ברשימת התבניות)</small>
        <textarea data-field="description" rows="2">${UI.escape(d.description)}</textarea>
      </label>
      <label>שלב בקורס
        <select data-stage>
          ${STAGES.map((s) => `<option value="${s.id}" ${s.id === record.stage ? 'selected' : ''}>${s.id}. ${UI.escape(s.name)}</option>`).join('')}
        </select>
      </label>
      <p class="ed-hint">שינוי השלב נכנס לתוקף מיד, כמו בספרייה. עותקים שכבר נוצרו נשארים בשלב שבו נוצרו.</p>
    </section>

    <section class="panel edit-form ed-section" aria-labelledby="ed-s2">
      <h2 id="ed-s2">💡 הנחיות ושאלות מנחות</h2>
      <p class="ed-hint">נפתחות לסטודנטים בכפתור "הנחיות ושאלות מנחות", ליד התבנית.</p>
      <label>פתיח
        <textarea data-guidance="intro" rows="3">${UI.escape(d.guidance.intro || '')}</textarea>
      </label>
      <span class="ed-label">שאלות מנחות</span>
      <ol class="ed-questions">${questionsHtml(d.guidance.questions)}</ol>
      <button class="ed-text-btn" data-act="q-add">+ שאלה מנחה</button>
    </section>

    <section class="panel edit-form ed-section" aria-labelledby="ed-s3">
      <h2 id="ed-s3">רכיבי התבנית ופריסה</h2>
      <p class="ed-hint">
        הרכיבים מסודרים בשורות. לכל שורה בוחרים פריסה: רכיב אחד ברוחב מלא, או שני רכיבים זה לצד זה.
        בטלפון כל הרכיבים יופיעו זה מתחת לזה, לפי המספרים.
      </p>
      ${comps.length ? `
        <div class="ed-expand-all">
          <span>${comps.length} רכיבים. לוחצים על רכיב כדי לפתוח אותו לעריכה.</span>
          <button class="ed-text-btn" data-act="comps-open-all">פתיחת הכל</button>
          <button class="ed-text-btn" data-act="comps-close-all">סגירת הכל</button>
        </div>
        ${rowsHtml()}` : '<p class="tc-empty">עוד אין רכיבים. בוחרים רכיב להוספה:</p>'}
      <div class="ed-add">
        <span class="ed-label">הוספת רכיב בשורה חדשה</span>
        <div class="ed-add-grid">${ComponentEditors.addMenuHtml()}</div>
      </div>
    </section>
  `;
}

// ---------- שורות ופריסה (template-layout.js) ----------

// כל המקומות בתבנית, לפי סדר הקריאה: { row, slot, id } (id = null במקום פנוי)
function slotsOf(rowsList) {
  return rowsList.flatMap((row, r) => row.components.map((id, s) => ({ r, s, id })));
}

function rowsHtml() {
  const rowsList = Layout.rowsOf(draft());
  const order = Layout.readingOrder(rowsList);
  const slots = slotsOf(rowsList);
  const byId = Object.fromEntries(draft().components.map((c) => [c.id, c]));

  return `<ol class="ed-rows">${rowsList.map((row, r) => {
    const split = LAYOUTS[row.layout].slots === 2;
    return `
      <li class="ed-row" id="ed-row-${r}">
        <div class="ed-row-head">
          <span class="ed-row-title">שורה ${r + 1}</span>
          ${ComponentEditors.layoutPickerHtml(row, r)}
          <div class="ed-row-tools">
            <button class="ed-icon-btn" data-act="row-up" data-row="${r}" ${r === 0 ? 'disabled' : ''} aria-label="הזזת שורה ${r + 1} למעלה">↑</button>
            <button class="ed-icon-btn" data-act="row-down" data-row="${r}" ${r === rowsList.length - 1 ? 'disabled' : ''} aria-label="הזזת שורה ${r + 1} למטה">↓</button>
          </div>
        </div>
        <div class="ed-row-slots ed-row-slots--${row.layout}">
          ${row.components.map((id, s) => {
            const p = slots.findIndex((x) => x.r === r && x.s === s);
            return `
              <div class="ed-slot">
                ${split ? `<span class="ed-slot-name">${LAYOUTS[row.layout].names[s]}</span>` : ''}
                ${id
                  ? ComponentEditors.cardHtml(byId[id], {
                      num: order.indexOf(id) + 1, canUp: p > 0, canDown: p < slots.length - 1,
                      open: openComps.has(id),
                      canMove: moveTargets(rowsList, id).length > 0,
                      moveHtml: movingComp === id ? moveHtml(rowsList, id) : '',
                    })
                  : ComponentEditors.emptySlotHtml(`${r}:${s}`, LAYOUTS[row.layout].names[s])}
              </div>`;
          }).join('')}
        </div>
      </li>`;
  }).join('')}</ol>`;
}

// שומר את השורות בטיוטה: שורות ריקות נמחקות, והרכיבים מסודרים לפי סדר הקריאה.
// רכיב שכבר לא נמצא באף שורה יוצא מהטיוטה. newDefs = רכיבים חדשים שנוספו עכשיו.
function commitRows(rowsList, newDefs = []) {
  const d = draft();
  const byId = Object.fromEntries([...d.components, ...newDefs].map((c) => [c.id, c]));
  d.rows = rowsList.filter((row) => row.components.some(Boolean));
  d.components = Layout.readingOrder(d.rows).map((id) => byId[id]);
}

// מיקום של רכיב בשורות
function locate(rowsList, compId) {
  const r = rowsList.findIndex((row) => row.components.includes(compId));
  return { r, s: rowsList[r].components.indexOf(compId) };
}

function newRow(layout, components) {
  return { id: Store.newId('row'), layout, components };
}

// ---------- "העברה ל…" (סבב 7ב) ----------
// היעדים: תחילת התבנית, כל מקום בכל שורה, שורה חדשה מתחת לכל שורה, וסוף התבנית.
// העברה למקום תפוס לא מוחקת ולא דורסת: שני הרכיבים מחליפים מקומות.

function compLabel(id) {
  const c = findComp(id);
  const text = (c && (c.title || COMPONENT_TYPES[c.type].label)) || '';
  return text.length > 32 ? `${text.slice(0, 30)}…` : text;
}

// רשימת היעדים לרכיב. value: 'start' · 'end' · 'slot:r:s' · 'after:r'
function moveTargets(rowsList, compId) {
  const from = locate(rowsList, compId);
  const last = rowsList.length - 1;
  // רכיב שלבד בשורה ברוחב מלא: העברה לשורה חדשה צמודה אליו לא משנה כלום, ולכן לא מוצעת
  const alone = rowsList[from.r].layout === 'full';
  const groups = [];

  if (!(alone && from.r === 0)) groups.push({ options: [{ value: 'start', label: 'תחילת התבנית (שורה חדשה למעלה)' }] });

  rowsList.forEach((row, r) => {
    const options = [];
    row.components.forEach((id, s) => {
      if (r === from.r && s === from.s) return;
      const place = LAYOUTS[row.layout].slots === 2 ? ` · ${LAYOUTS[row.layout].names[s]}` : '';
      options.push(id
        ? { value: `slot:${r}:${s}`, label: `במקום "${compLabel(id)}"${place} (יחליפו מקומות)` }
        : { value: `slot:${r}:${s}`, label: `המקום הפנוי${place}` });
    });
    if (r < last && !(alone && (r === from.r || r === from.r - 1))) {
      options.push({ value: `after:${r}`, label: `שורה חדשה מתחת לשורה ${r + 1}` });
    }
    if (options.length) groups.push({ label: `שורה ${r + 1}`, options });
  });

  if (!(alone && from.r === last)) groups.push({ options: [{ value: 'end', label: 'סוף התבנית (שורה חדשה למטה)' }] });
  return groups;
}

function moveHtml(rowsList, compId) {
  const option = (o) => `<option value="${o.value}">${UI.escape(o.label)}</option>`;
  return `
    <div class="ed-move" role="group" aria-label="העברת הרכיב">
      <label>לאן להעביר את "${UI.escape(compLabel(compId))}"?
        <select data-move-dest="${compId}">
          ${moveTargets(rowsList, compId).map((g) => g.label
            ? `<optgroup label="${UI.escape(g.label)}">${g.options.map(option).join('')}</optgroup>`
            : g.options.map(option).join('')).join('')}
        </select>
      </label>
      <div class="ed-move-actions">
        <button class="btn btn-template btn-compact" data-act="comp-move-go" data-comp="${compId}">העברה</button>
        <button class="ed-text-btn" data-act="comp-move-cancel">ביטול</button>
      </div>
      <p class="ed-move-note">העברה למקום תפוס לא מוחקת רכיב: שני הרכיבים מחליפים מקומות.</p>
    </div>`;
}

// מבצע את ההעברה בשורות. מחזיר את מזהה הרכיב שהוחלף איתו (אם היה כזה)
function moveComp(rowsList, compId, dest) {
  const from = locate(rowsList, compId);
  if (dest.startsWith('slot:')) {
    const [r, s] = dest.split(':').slice(1).map(Number);
    const other = rowsList[r].components[s];
    rowsList[r].components[s] = compId;
    rowsList[from.r].components[from.s] = other || null;
    return other || null;
  }
  // שורה חדשה: המקום הקודם מתפנה (שורה שנשארה ריקה נמחקת ב-commitRows)
  rowsList[from.r].components[from.s] = null;
  const at = dest === 'start' ? 0 : dest === 'end' ? rowsList.length : Number(dest.split(':')[1]) + 1;
  rowsList.splice(at, 0, newRow('full', [compId]));
  return null;
}

// הוספת רכיב במקום פנוי בשורה: לחיצה על אחד מסוגי הרכיבים שבמקום הפנוי
mainBox.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add-slot]');
  if (!button || mode !== 'edit') return;
  const [r, s] = button.dataset.addSlot.split(':').map(Number);
  const rowsList = Layout.rowsOf(draft());
  const comp = ComponentEditors.create(button.dataset.type);
  rowsList[r].components[s] = comp.id;
  commitRows(rowsList, [comp]);
  openComps.add(comp.id);
  rerender(`[data-comp="${comp.id}"][data-prop="title"]`);
  highlight(comp.id);
});

// הקלדה: מעדכנים את הטיוטה מיד, בלי לבנות את הטופס מחדש
mainBox.addEventListener('input', (event) => {
  if (mode !== 'edit') return;
  const el = event.target;
  const d = draft();

  if (el.dataset.field) {
    d[el.dataset.field] = el.value;
    if (el.dataset.field === 'name') {
      document.getElementById('ed-title').textContent = el.value || 'תבנית בלי שם';
    }
  } else if (el.dataset.guidance) {
    d.guidance.intro = el.value;
  } else if (el.dataset.q !== undefined) {
    d.guidance.questions[Number(el.dataset.q)] = el.value;
  } else if (el.dataset.sub) {
    // פריט ברשימה שבתוך רכיב: אזור, שדה, שורה, עמודה, או שאלה (טקסט פשוט)
    const list = findComp(el.dataset.comp)[el.dataset.sub];
    const idx = Number(el.dataset.idx);
    if (el.dataset.sub === 'items') list[idx] = el.value;
    else list[idx][el.dataset.prop] = el.value;
  } else if (el.dataset.axis) {
    findComp(el.dataset.comp).axes[el.dataset.axis] = el.value;
  } else if (el.dataset.flag || el.dataset.coltitles || el.dataset.notecolor !== undefined || el.dataset.rowtall !== undefined) {
    return;   // תיבות סימון ובחירות מטופלות באירוע change
  } else if (el.dataset.comp && el.dataset.prop) {
    findComp(el.dataset.comp)[el.dataset.prop] = el.value;
    if (el.dataset.prop === 'title') {
      // הכותרת בשורה העליונה של הכרטיס מתעדכנת תוך כדי הקלדה
      const head = document.querySelector(`#edc-${el.dataset.comp} .ed-comp-title`);
      if (head) head.innerHTML = el.value ? UI.escape(el.value) : '<em>(בלי כותרת)</em>';
    }
  } else {
    return;
  }
  scheduleSave();
});

const removedAxes = {};

// הגדרות כן/לא ברכיבים (צירים, העברת פתקים, נקודות כאב) ומי כותב את כותרות העמודות
mainBox.addEventListener('change', (event) => {
  const el = event.target;
  if (!el.dataset.comp || !(el.dataset.flag || el.dataset.coltitles)) return;
  const comp = findComp(el.dataset.comp);

  if (el.dataset.coltitles) {
    comp.columnTitles = el.dataset.coltitles;
  } else if (el.dataset.flag === 'useAxes') {
    // כשמבטלים צירים, זוכרים את התוויות (עד שסוגרים את הדף), כדי שיחזרו אם מסמנים שוב
    if (el.checked) comp.axes = removedAxes[comp.id] || { top: '', bottom: '', start: '', end: '' };
    else { removedAxes[comp.id] = comp.axes; delete comp.axes; }
  } else {
    comp[el.dataset.flag] = el.checked;
  }
  rerender(`[data-comp="${comp.id}"][data-flag="${el.dataset.flag}"], [data-comp="${comp.id}"][data-coltitles="${el.dataset.coltitles}"]`);
});

// צבע הפתקים בלוח פתקים, ושורה גבוהה בטבלה.
// ערך ברירת המחדל (צהוב, שורה רגילה) לא נשמר בכלל, כדי שתבניות קיימות לא יסומנו כ"יש שינויים".
mainBox.addEventListener('change', (event) => {
  const el = event.target;
  if (!el.dataset.comp) return;
  if (el.dataset.notecolor !== undefined) {
    const comp = findComp(el.dataset.comp);
    if (el.dataset.notecolor) comp.noteColor = el.dataset.notecolor;
    else delete comp.noteColor;
  } else if (el.dataset.rowtall !== undefined) {
    const row = findComp(el.dataset.comp).rows[Number(el.dataset.rowtall)];
    if (el.checked) row.tall = true;
    else delete row.tall;
  } else {
    return;
  }
  scheduleSave();
});

// שינוי שלב: נכנס לתוקף מיד
mainBox.addEventListener('change', (event) => {
  const select = event.target.closest('[data-stage]');
  if (!select) return;
  Library.setStage(library, record.id, Number(select.value));
  if (saveNow()) showToast(`✓ התבנית עברה לשלב ${select.value}`);
  renderHead();
});

// מזיז פריט ברשימה צעד אחד למעלה (-1) או למטה (+1)
function moveInList(list, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= list.length) return false;
  [list[index], list[target]] = [list[target], list[index]];
  return true;
}

// בונה את הטופס מחדש ומחזיר את הפוקוס לאלמנט המתאים.
// save = false: שינוי בתצוגה בלבד (למשל פתיחת "העברה ל…"), בלי שמירה.
function rerender(focusSelector, save = true) {
  renderEdit();
  if (save) scheduleSave();
  if (focusSelector) {
    const el = mainBox.querySelector(focusSelector);
    if (el) { el.focus(); el.scrollIntoView({ block: 'nearest' }); }
  }
}

// פתיחה וסגירה של רכיב בלי לבנות את הטופס מחדש (כך לא מאבדים מיקום ופוקוס)
function setOpen(compId, open) {
  if (open) openComps.add(compId); else openComps.delete(compId);
  const card = document.getElementById(`edc-${compId}`);
  if (!card) return;
  card.classList.toggle('is-open', open);
  card.querySelector('.ed-comp-body').hidden = !open;
  const toggle = card.querySelector('[data-act="comp-toggle"]');
  toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  toggle.title = open ? 'סגירת הרכיב' : 'פתיחת הרכיב לעריכה';
  toggle.querySelector('.ed-comp-chevron').textContent = open ? '▴' : '▾';
}

mainBox.addEventListener('click', (event) => {
  if (mode !== 'edit') return;
  const button = event.target.closest('[data-act]');
  if (!button || button.disabled) return;
  const d = draft();
  const act = button.dataset.act;
  const i = Number(button.dataset.i);

  // ----- שאלות מנחות -----
  if (act === 'q-add') {
    d.guidance.questions.push('');
    rerender(`[data-q="${d.guidance.questions.length - 1}"]`);
  }
  if (act === 'q-del') {
    if (d.guidance.questions[i].trim() && !confirm('למחוק את השאלה?')) return;
    d.guidance.questions.splice(i, 1);
    rerender('[data-act="q-add"]');
  }
  if (act === 'q-up' || act === 'q-down') {
    const dir = act === 'q-up' ? -1 : 1;
    if (moveInList(d.guidance.questions, i, dir)) rerender(`[data-act="${act}"][data-i="${i + dir}"]:not([disabled])`);
  }

  // ----- פריטים ברשימה שבתוך רכיב (שדות, שורות, עמודות, שאלות) -----
  if (act.startsWith('sub-')) {
    const comp = findComp(button.dataset.comp);
    const list = button.dataset.sub;
    const idx = Number(button.dataset.idx);
    const at = (n) => `[data-comp="${comp.id}"][data-sub="${list}"][data-idx="${n}"]`;

    if (act === 'sub-add' && ComponentEditors.canAddSub(list, comp)) {
      comp[list].push(ComponentEditors.createSub(list, comp));
      rerender(`input${at(comp[list].length - 1)}`);
    }
    if (act === 'sub-del' && ComponentEditors.canRemoveSub(list, comp)) {
      if (!confirm('למחוק את הפריט הזה מהטיוטה?\n\nעותקים שסטודנטים כבר יצרו לא ייפגעו.')) return;
      comp[list].splice(idx, 1);
      rerender(`[data-act="sub-add"][data-comp="${comp.id}"][data-sub="${list}"]`);
    }
    if (act === 'sub-up' || act === 'sub-down') {
      const dir = act === 'sub-up' ? -1 : 1;
      if (moveInList(comp[list], idx, dir)) rerender(`[data-act="${act}"]${at(idx + dir)}:not([disabled])`);
    }
    return;
  }

  // ----- שורות: פריסה וסדר -----
  if (act === 'row-layout') {
    const rowsList = Layout.rowsOf(d);
    const r = Number(button.dataset.row);
    const row = rowsList[r];
    const layout = button.dataset.layout;
    if (row.layout === layout) return;
    const ids = row.components.filter(Boolean);
    if (LAYOUTS[layout].slots === 1) {
      // משורה של שניים לשורה של אחד: הרכיב השני עובר לשורה חדשה מתחת, ולא נמחק
      row.components = [ids[0] || null];
      if (ids[1]) {
        rowsList.splice(r + 1, 0, newRow('full', [ids[1]]));
        showToast('הרכיב השני עבר לשורה חדשה מתחת');
      }
    } else if (row.components.length === 1) {
      row.components = [row.components[0], null];
    }
    row.layout = layout;
    commitRows(rowsList);
    rerender(`[data-act="row-layout"][data-row="${r}"][data-layout="${layout}"]`);
    const empty = row.components.indexOf(null);
    if (empty !== -1) {
      showToast(`השורה מחולקת עכשיו לשני חלקים (${LAYOUTS[layout].label}). אפשר לבחור רכיב למקום הפנוי: ${LAYOUTS[layout].names[empty]}.`);
      const slot = mainBox.querySelector(`[data-add-slot="${r}:${empty}"]`);
      if (slot) slot.closest('.ed-slot-empty').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    return;
  }
  if (act === 'row-up' || act === 'row-down') {
    const rowsList = Layout.rowsOf(d);
    const r = Number(button.dataset.row);
    const dir = act === 'row-up' ? -1 : 1;
    if (moveInList(rowsList, r, dir)) {
      commitRows(rowsList);
      rerender(`[data-act="${act}"][data-row="${r + dir}"]:not([disabled])`);
      const moved = document.getElementById(`ed-row-${r + dir}`);
      if (moved) moved.classList.add('just-moved');
    }
    return;
  }

  // ----- רכיבים -----
  const compId = button.dataset.comp;
  const rowsList = Layout.rowsOf(d);

  // פתיחה וסגירה (רכיב בודד, או כל הרכיבים)
  if (act === 'comp-toggle') { setOpen(compId, !openComps.has(compId)); return; }
  if (act === 'comps-open-all' || act === 'comps-close-all') {
    d.components.forEach((c) => setOpen(c.id, act === 'comps-open-all'));
    return;
  }

  // "העברה ל…": פתיחת החלונית, ביטול, וביצוע
  if (act === 'comp-move-open') {
    movingComp = movingComp === compId ? null : compId;
    rerender(movingComp ? `[data-move-dest="${compId}"]` : `[data-act="comp-move-open"][data-comp="${compId}"]`, false);
    return;
  }
  if (act === 'comp-move-cancel') {
    const id = movingComp;
    movingComp = null;
    rerender(`[data-act="comp-move-open"][data-comp="${id}"]`, false);
    return;
  }
  if (act === 'comp-move-go') {
    const dest = mainBox.querySelector(`[data-move-dest="${compId}"]`).value;
    const other = moveComp(rowsList, compId, dest);
    movingComp = null;
    commitRows(rowsList);
    rerender(`[data-act="comp-toggle"][data-comp="${compId}"]`);
    const card = document.getElementById(`edc-${compId}`);
    if (card) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
    highlight(compId);
    if (other) highlight(other);
    const where = Layout.rowsOf(draft()).findIndex((row) => row.components.includes(compId)) + 1;
    showToast(other
      ? `"${compLabel(compId)}" ו-"${compLabel(other)}" החליפו מקומות`
      : `"${compLabel(compId)}" עבר לשורה ${where}`);
    return;
  }

  // ↑ ↓: הרכיב עובר למקום הקודם או הבא בסדר הקריאה (גם למקום פנוי, וגם בין שורות)
  if (act === 'comp-up' || act === 'comp-down') {
    const slots = slotsOf(rowsList);
    const p = slots.findIndex((x) => x.id === compId);
    const q = p + (act === 'comp-up' ? -1 : 1);
    if (q < 0 || q >= slots.length) return;
    const a = slots[p];
    const b = slots[q];
    rowsList[a.r].components[a.s] = b.id;
    rowsList[b.r].components[b.s] = compId;
    commitRows(rowsList);
    rerender(`[data-act="${act}"][data-comp="${compId}"]:not([disabled])`);
    highlight(compId);
  }
  if (act === 'comp-dup') {
    const copy = ComponentEditors.duplicate(findComp(compId));
    const { r } = locate(rowsList, compId);
    rowsList.splice(r + 1, 0, newRow('full', [copy.id]));
    commitRows(rowsList, [copy]);
    openComps.add(copy.id);
    rerender(`[data-comp="${copy.id}"][data-prop="title"]`);
    highlight(copy.id);
  }
  if (act === 'comp-del') {
    const comp = findComp(compId);
    const label = comp.title || COMPONENT_TYPES[comp.type].label;
    if (!confirm(`להסיר את הרכיב "${label}" מהטיוטה?\n\nעותקים שסטודנטים כבר יצרו לא ייפגעו. עד הפרסום אפשר לבטל את כל השינויים בטיוטה.`)) return;
    const { r, s } = locate(rowsList, compId);
    rowsList[r].components[s] = null;
    commitRows(rowsList);
    openComps.delete(compId);
    if (movingComp === compId) movingComp = null;
    rerender();
    showToast(`הרכיב "${label}" הוסר מהטיוטה`);
  }
  if (act === 'comp-add') {
    const comp = ComponentEditors.create(button.dataset.type);
    rowsList.push(newRow('full', [comp.id]));
    commitRows(rowsList, [comp]);
    openComps.add(comp.id);
    rerender(`[data-comp="${comp.id}"][data-prop="title"]`);
    highlight(comp.id);
  }
});

// הדגשה קצרה של רכיב שנוסף או הוזז
function highlight(compId) {
  const card = document.getElementById(`edc-${compId}`);
  if (card) card.classList.add('just-moved');
}

// ---------- תצוגה מקדימה ----------
// התבנית מוצגת מהטיוטה, עם התוצר הזמני previewArtifact.
// אפשר להתנסות ברכיבים. שום דבר לא נשמר: לא בתבנית ולא בתוצרי הסטודנטים.

function renderPreview() {
  const template = { id: record.id, ...Library.contentOf(record.draft) };
  if (!previewArtifact) previewArtifact = { id: 'preview', content: {} };
  previewArtifact.templateSnapshot = template;

  mainBox.innerHTML = `
    <p class="ed-preview-note">
      👁 <strong>תצוגה מקדימה של הטיוטה.</strong> כך הסטודנטים יראו את התבנית אחרי הפרסום.
      אפשר לכתוב ולהוסיף פתקים כדי להתנסות. שום דבר לא נשמר.
      <button class="ed-text-btn" data-act="preview-clear">ניקוי ההתנסות</button>
    </p>
    <section class="panel template-view">
      <div class="tv-head">
        <div>
          <span class="tv-kicker">העותק שלנו</span>
          <h2>${UI.escape(template.name)}</h2>
          <p>${UI.escape(template.description)}</p>
        </div>
      </div>
      ${PosterView.supports(template) ? `
        <div class="poster-modes" role="group" aria-label="תצוגת הפוסטר">
          <button data-pv-poster="work" aria-pressed="${!previewPoster}">✏️ מצב עבודה</button>
          <button data-pv-poster="present" aria-pressed="${previewPoster}">🖼 מצב הצגה</button>
        </div>` : ''}
      ${template.guidance && !(previewPoster && PosterView.supports(template)) ? `
        <button class="guidance-toggle" id="pv-guidance-toggle" aria-expanded="false" aria-controls="pv-guidance">
          💡 הנחיות ושאלות מנחות
        </button>
        <div id="pv-guidance" class="tv-guidance" hidden>${TemplateRenderer.guidanceHtml(template)}</div>` : ''}
      <div class="tv-body" id="pv-body"></div>
      ${template.components.length ? '' : '<p class="tc-empty">עוד אין רכיבים בתבנית.</p>'}
      <p class="tv-meta">במרחב העבודה, ליד התבנית יופיע גם אזור משוב העמיתים.</p>
    </section>
  `;

  const toggle = document.getElementById('pv-guidance-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const panel = document.getElementById('pv-guidance');
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
    });
  }

  mainBox.querySelectorAll('[data-pv-poster]').forEach((button) => {
    button.addEventListener('click', () => {
      previewPoster = button.dataset.pvPoster === 'present';
      renderPreview();
      mainBox.querySelector(`[data-pv-poster="${button.dataset.pvPoster}"]`).focus();
    });
  });

  if (previewPoster && PosterView.supports(template)) {
    // מצב הצגה: אותו תוכן שכתבו בהתנסות, עם שם הפרויקט והצוות של פרויקט ההדגמה
    PosterView.mount(document.getElementById('pv-body'), template, previewArtifact.content,
      PosterView.infoFor(state, Store.getMyProject(state)));
  } else {
    TemplateRenderer.mount(document.getElementById('pv-body'), previewArtifact, {
      canEdit: true,
      userId: state.session.userId,
      onChange: () => {},     // בתצוגה המקדימה לא שומרים
    });
  }

  mainBox.querySelector('[data-act="preview-clear"]').addEventListener('click', () => {
    previewArtifact = null;
    renderPreview();
  });
}

// ---------- גרסאות שפורסמו ----------

function renderSide() {
  const versions = record.published.slice().reverse();
  const countFor = (version) => state.artifacts
    .filter((a) => a.templateId === record.id && a.templateVersion === version).length;

  sideBox.innerHTML = `
    <section class="panel ed-versions">
      <h2>גרסאות שפורסמו</h2>
      ${versions.length ? `
        <ol>
          ${versions.map((v, i) => {
            const count = countFor(v.version);
            return `
              <li class="${i === 0 ? 'is-latest' : ''}">
                <strong>גרסה ${v.version}</strong>
                ${i === 0 ? '<span class="status-badge status-ready">מה שהסטודנטים רואים</span>' : ''}
                <small>${v.publishedAt ? `פורסמה ב-${UI.formatDateTime(v.publishedAt)}` : 'הגרסה המקורית'}</small>
                <small>${count ? `${count === 1 ? 'עותק אחד' : `${count} עותקים`} של סטודנטים בגרסה הזו` : 'אין עותקים בגרסה הזו'}</small>
              </li>`;
          }).join('')}
        </ol>` : '<p class="tc-empty">עוד לא פורסמה אף גרסה.</p>'}
    </section>

    <section class="panel ed-howto">
      <h2>איך זה עובד?</h2>
      <ol>
        <li><strong>עורכים.</strong> כל שינוי נשמר אוטומטית כטיוטה.</li>
        <li><strong>בודקים בתצוגה מקדימה,</strong> ומתנסים כמו הסטודנטים.</li>
        <li><strong>מפרסמים גרסה.</strong> סטודנטים שייצרו עותק חדש יקבלו אותה.</li>
      </ol>
      <p>עותקים שכבר נוצרו ממשיכים לעבוד בגרסה שבה נוצרו, עם כל התוכן והמשובים.</p>
    </section>
  `;
}

// ---------- הכל יחד ----------

function renderMain() {
  // בתצוגה המקדימה התבנית מקבלת את כל הרוחב, כמו אצל הסטודנטים
  document.querySelector('.ed-layout').classList.toggle('is-preview', mode === 'preview');
  if (mode === 'preview') renderPreview();
  else renderEdit();
}

function renderAll() {
  renderHead();
  renderBar();
  renderMain();
  renderSide();
}

if (!record) {
  headBox.innerHTML = `
    <div>
      <h1>התבנית לא נמצאה</h1>
      <p>אולי הקישור לא מלא. אפשר לחזור לספרייה ולבחור תבנית לעריכה.</p>
      <a class="btn btn-template btn-compact" href="admin.html">לספריית הכלים</a>
    </div>`;
} else {
  renderAll();
}
