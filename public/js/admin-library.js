// =========================================================
// מסך ספריית הכלים והתבניות (ממשק המנחה)
//   כל התבניות לפי ששת השלבים, עם סטטוס, גרסה ומספר תוצרים
//   שינוי סדר בשלב (↑ ↓), שינוי שיוך לשלב, הסתרה והחזרה לשימוש
//   החזרת הספרייה למצב ההתחלתי
// הלוגיקה של הספרייה נמצאת ב-template-library.js.
// "עריכה" פותחת את עורך התבניות (template-editor.html).
// "שכפול" ו"+ תבנית חדשה" יוצרים תבנית חדשה ופותחים אותה בעורך.
// =========================================================

let library = Library.load();
const state = Store.load();     // רק כדי לספור כמה תוצרים כבר נוצרו מכל תבנית

const libraryBox = document.getElementById('library');
const legendBox = document.getElementById('legend');

// שמות הסטטוסים והסבר קצר לכל אחד (מוצגים בתגיות ובמקרא)
const STATUS_INFO = {
  planned: { label: 'בתכנון', text: 'יש רק שם ותיאור. הסטודנטים רואים את התבנית עם הכפתור "בקרוב".' },
  draft:   { label: 'טיוטה', text: 'עוד לא פורסמה. תבנית מהרשימה המקורית מופיעה לסטודנטים עם "בקרוב". תבנית חדשה או משוכפלת לא מופיעה להם עד הפרסום הראשון.' },
  ready:   { label: 'זמינה', text: 'פורסמה. הסטודנטים יכולים ליצור ממנה עותק במרחב העבודה של השלב.' },
  changed: { label: 'זמינה · יש שינויים שלא פורסמו', text: 'הסטודנטים רואים את הגרסה האחרונה שפורסמה, ולא את השינויים החדשים.' },
  hidden:  { label: 'מוסתרת', text: 'לא מופיעה לסטודנטים ליצירת עותק חדש. תוצרים שכבר נוצרו ממנה נשארים במקומם, עם המשובים עליהם.' },
};

// שמירה. אם נכשלה, מציגים הודעה וטוענים מחדש את מה ששמור.
function persist(message) {
  if (Library.save(library)) {
    if (message) showToast(message);
    return true;
  }
  showToast('⚠️ השמירה בדפדפן לא הצליחה, והשינוי בוטל.');
  library = Library.load();
  return false;
}

// כמה תוצרים כבר נוצרו מהתבנית (בכל הפרויקטים)
function artifactCount(templateId) {
  return state.artifacts.filter((a) => a.templateId === templateId).length;
}

// ---------- מקרא הסטטוסים ----------

function renderLegend() {
  legendBox.innerHTML = `
    <summary>💡 מה פירוש הסטטוסים?</summary>
    <dl class="status-legend">
      ${Object.entries(STATUS_INFO).map(([key, info]) => `
        <div>
          <dt><span class="status-badge status-${key}">${info.label}</span></dt>
          <dd>${info.text}</dd>
        </div>`).join('')}
    </dl>
    <p class="legend-note">שינוי סדר, שיוך לשלב והסתרה נכנסים לתוקף מיד. תוצרים שסטודנטים כבר יצרו לא משתנים ולא נמחקים, ונשארים במרחב העבודה של השלב שבו נוצרו.</p>
  `;
}

// ---------- שורה של תבנית אחת ----------

function rowHtml(record, index, total) {
  const status = Library.statusOf(record);
  const latest = Library.latest(record);
  const content = latest ? latest.definition : record.draft;
  const count = artifactCount(record.id);
  const name = UI.escape(Library.displayName(record));

  const source = record.origin.from && Library.find(library, record.origin.from);
  const meta = [
    record.origin.type === 'new' ? 'תבנית חדשה' : '',
    record.origin.type === 'duplicate' ? `שוכפלה מ"${source ? UI.escape(Library.displayName(source)) : 'תבנית אחרת'}"` : '',
    latest ? `גרסה ${latest.version}` : '',
    record.draft.components.length === 1 ? 'רכיב אחד' : record.draft.components.length ? `${record.draft.components.length} רכיבים` : '',
    count ? `${count === 1 ? 'תוצר אחד' : `${count} תוצרים`} של סטודנטים` : '',
  ].filter(Boolean);

  return `
    <li class="lib-item ${record.hidden ? 'is-hidden' : ''}">
      <div class="lib-order" role="group" aria-label="סדר הופעה של ${name}">
        <button data-move="-1" data-id="${record.id}" ${index === 0 ? 'disabled' : ''}
                aria-label="הזזת ${name} למעלה" title="למעלה">↑</button>
        <button data-move="1" data-id="${record.id}" ${index === total - 1 ? 'disabled' : ''}
                aria-label="הזזת ${name} למטה" title="למטה">↓</button>
      </div>

      <span class="tpl-sheet" aria-hidden="true"><i></i><i></i><i></i></span>

      <div class="lib-info">
        <h3>${name}</h3>
        <p>${UI.escape(content.description)}</p>
        <div class="lib-badges">
          <span class="status-badge status-${status}">${STATUS_INFO[status].label}</span>
          ${record.hidden ? `<span class="status-badge status-hidden">${STATUS_INFO.hidden.label}</span>` : ''}
          ${meta.map((m) => `<span class="lib-meta">${m}</span>`).join('')}
        </div>
        ${record.builtInUpdate ? `
          <div class="lib-update" role="note">
            <p><strong>🔄 יש עדכון מתבנית המקור.</strong>
              כי כבר ערכת או פרסמת את התבנית הזו, העדכון לא נכנס אוטומטית. הסטודנטים ממשיכים לראות את מה שפורסם.</p>
            <div class="lib-update-actions">
              <button class="btn btn-template btn-compact" data-update-apply="${record.id}">טעינת העדכון לטיוטה</button>
              <button class="btn btn-outline btn-compact" data-update-dismiss="${record.id}">להשאיר כמו שהיא</button>
            </div>
          </div>` : ''}
      </div>

      <div class="lib-actions">
        <label class="lib-stage">שלב
          <select data-stage-of="${record.id}" aria-label="השלב של ${name}">
            ${STAGES.map((s) => `
              <option value="${s.id}" ${s.id === record.stage ? 'selected' : ''}>${s.id}. ${UI.escape(s.name)}</option>`).join('')}
          </select>
        </label>
        <a class="btn btn-outline btn-compact" href="template-editor.html?id=${encodeURIComponent(record.id)}">עריכה</a>
        <button class="btn btn-outline btn-compact" data-dup="${record.id}">שכפול</button>
        <button class="btn btn-outline btn-compact lib-hide" data-hide="${record.id}">
          ${record.hidden ? 'החזרה לשימוש' : 'הסתרה'}
        </button>
      </div>
    </li>`;
}

// ---------- ששת השלבים ----------

function render() {
  libraryBox.innerHTML = STAGES.map((stage) => {
    const records = Library.inStage(library, stage.id);
    const available = records.filter((r) => Library.visibleToStudents(r) && Library.latest(r)).length;

    return `
      <section class="panel lib-stage-panel" aria-labelledby="lib-stage-${stage.id}">
        <div class="lib-stage-head">
          <span class="step-num">${stage.id}</span>
          <div>
            <h2 id="lib-stage-${stage.id}">${UI.escape(stage.name)}</h2>
            <p>${records.length === 1 ? 'כלי אחד' : `${records.length} כלים`} · ${available === 0 ? 'עוד אין כלים זמינים' : available === 1 ? 'כלי אחד זמין' : `${available} זמינים`} לסטודנטים</p>
          </div>
        </div>
        ${records.length ? `
          <ul class="lib-list">
            ${records.map((r, i) => rowHtml(r, i, records.length)).join('')}
          </ul>` : '<p class="tc-empty">עוד אין כלים בשלב הזה.</p>'}
      </section>`;
  }).join('');

  UI.bindSoon(libraryBox);
}

// ---------- פעולות ----------

// שינוי סדר והסתרה
libraryBox.addEventListener('click', (event) => {
  const moveButton = event.target.closest('[data-move]');
  if (moveButton) {
    const id = moveButton.dataset.id;
    const direction = Number(moveButton.dataset.move);
    if (!Library.move(library, id, direction) || !persist()) return;
    render();
    // הפוקוס נשאר על אותו כפתור, כדי שאפשר יהיה להמשיך להזיז במקלדת
    const again = libraryBox.querySelector(`[data-move="${direction}"][data-id="${id}"]:not([disabled])`)
      || libraryBox.querySelector(`[data-move][data-id="${id}"]:not([disabled])`);
    if (again) again.focus();
    return;
  }

  const dupButton = event.target.closest('[data-dup]');
  if (dupButton) {
    const copy = Library.duplicate(library, dupButton.dataset.dup);
    if (persist()) location.href = `template-editor.html?id=${encodeURIComponent(copy.id)}`;
    return;
  }

  // עדכון מתבנית המקור, לתבנית שהמנחה כבר ערכה (ראו syncBuiltIns ב-template-library.js)
  const applyButton = event.target.closest('[data-update-apply]');
  if (applyButton) {
    const id = applyButton.dataset.updateApply;
    const name = Library.displayName(Library.find(library, id));
    const ok = confirm(
      `לטעון את העדכון מתבנית המקור לטיוטה של "${name}"?\n\n`
      + 'הטיוטה הנוכחית תוחלף בתוכן המעודכן. גרסאות שכבר פורסמו לא משתנות, '
      + 'והסטודנטים ימשיכו לראות את הגרסה האחרונה שפורסמה עד שתתפרסם גרסה חדשה בעורך.\n\n'
      + 'תוצרים שסטודנטים כבר יצרו לא ייפגעו.');
    if (!ok) return;
    Library.applyBuiltInUpdate(library, id);
    if (persist(`✓ העדכון נטען לטיוטה של "${name}". אפשר לבדוק ולפרסם בעורך.`)) render();
    return;
  }

  const dismissButton = event.target.closest('[data-update-dismiss]');
  if (dismissButton) {
    const id = dismissButton.dataset.updateDismiss;
    const name = Library.displayName(Library.find(library, id));
    Library.dismissBuiltInUpdate(library, id);
    if (persist(`"${name}" נשארת כמו שהיא, בלי העדכון`)) render();
    return;
  }

  const hideButton = event.target.closest('[data-hide]');
  if (hideButton) {
    const record = Library.find(library, hideButton.dataset.hide);
    const name = Library.displayName(record);
    Library.setHidden(library, record.id, !record.hidden);
    if (persist(record.hidden
      ? `"${name}" הוסתרה. תוצרים שכבר נוצרו ממנה נשארים במקומם.`
      : `"${name}" חזרה לשימוש`)) render();
  }
});

// שינוי השיוך לשלב
libraryBox.addEventListener('change', (event) => {
  const select = event.target.closest('[data-stage-of]');
  if (!select) return;
  const record = Library.find(library, select.dataset.stageOf);
  const stageId = Number(select.value);
  if (!Library.setStage(library, record.id, stageId)) return;
  if (persist(`"${Library.displayName(record)}" עברה לשלב ${stageId}. תוצרים שכבר נוצרו נשארים בשלב שבו נוצרו.`)) {
    render();
    // גוללים לתבנית במקום החדש, כדי שיהיה ברור לאן עברה
    const moved = libraryBox.querySelector(`[data-stage-of="${record.id}"]`);
    if (moved) {
      const row = moved.closest('.lib-item');
      row.classList.add('just-moved');
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  } else {
    render();
  }
});

// החזרת הספרייה למצב ההתחלתי, עם אזהרה ובקשת אישור
document.getElementById('reset-library').addEventListener('click', () => {
  const ok = confirm(
    'להחזיר את הספרייה למצב ההתחלתי?\n\n'
    + 'כל השינויים שעשית בספרייה יימחקו: סדר התבניות, השיוך לשלבים, הסתרות, '
    + 'וגם תבניות שערכת או יצרת.\n\n'
    + 'תוצרים שסטודנטים כבר יצרו לא ייפגעו, וימשיכו להופיע עם המשובים עליהם.\n\n'
    + 'אי אפשר לבטל את הפעולה הזו.');
  if (!ok) return;
  library = Library.reset();
  render();
  showToast('✓ הספרייה חזרה למצב ההתחלתי');
});

// ---------- תבנית חדשה ----------

const newForm = document.getElementById('new-template');

document.getElementById('new-template-open').addEventListener('click', () => {
  newForm.hidden = !newForm.hidden;
  if (!newForm.hidden) newForm.querySelector('[name="name"]').focus();
});

newForm.querySelector('[name="stage"]').innerHTML = STAGES.map((s) =>
  `<option value="${s.id}">${s.id}. ${UI.escape(s.name)}</option>`).join('');

newForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = newForm.name.value.trim();
  if (!name) {
    newForm.querySelector('.form-error').textContent = 'צריך לתת לתבנית שם.';
    newForm.name.focus();
    return;
  }
  const record = Library.createNew(library, name, Number(newForm.stage.value));
  if (persist()) location.href = `template-editor.html?id=${encodeURIComponent(record.id)}`;
});

newForm.querySelector('[data-act="cancel"]').addEventListener('click', () => {
  newForm.hidden = true;
  newForm.reset();
  newForm.querySelector('.form-error').textContent = '';
});

renderLegend();
render();
