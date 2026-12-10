// =========================================================
// מרחב העבודה של שלב
//   כותרת השלב וניווט בין השלבים
//   התבניות של השלב: יצירת עותק אישי, והמשך עבודה בעותק
//   המרחב החופשי: פתקים, טקסט, קישורים ותמונות
//   משוב עמיתים על השלב או על התוצר (הקוד עצמו ב-feedback.js)
//
// לדף שני מצבים, לפי הכתובת:
//   stage.html?stage=3                 מרחב העבודה של שלב 3
//   stage.html?stage=3&artifact=a-...  עבודה בתוך תוצר (עותק של תבנית)
// =========================================================

let state = Store.load();
let project = Store.getMyProject(state);
const library = Library.load();   // ספריית התבניות של המנחה (template-library.js)

const params = new URLSearchParams(location.search);

// התוצר שפתוח (אם יש). מוודאים שהוא שייך לפרויקט הזה.
const openArtifact = (() => {
  const found = Store.getArtifact(state, params.get('artifact'));
  return found && found.projectId === project.id ? found : null;
})();

// איזה שלב פתוח? של התוצר הפתוח, או לפי הכתובת. אם המספר לא תקין, שלב 1.
const requested = openArtifact ? openArtifact.stage : Number(params.get('stage'));
const stage = STAGES.find((s) => s.id === requested) || STAGES[0];

const headBox      = document.getElementById('stage-head');
const templatesBox = document.getElementById('stage-templates');
const spaceBox     = document.getElementById('free-space');
const templateBox  = document.getElementById('template-view');
const feedbackBox  = document.getElementById('feedback-panel');

// מה פתוח כרגע במרחב החופשי: טופס הוספה (לפי סוג), או עריכה של פריט קיים
let addingType = null;
let editingId = null;

// סוגי הפריטים במרחב החופשי
const ITEM_TYPES = {
  note:  { label: 'פתק',   icon: '🟨' },
  text:  { label: 'טקסט',  icon: '📝' },
  link:  { label: 'קישור', icon: '🔗' },
  image: { label: 'תמונה', icon: '🖼️' },
};

// שמירה בדפדפן. אם נכשלה, מציגים הודעה ומחזירים false.
function persist() {
  if (Store.save(state)) return true;
  showToast('⚠️ הזיכרון של הדפדפן מלא, והשינוי לא נשמר. אפשר למחוק תמונות גדולות ולנסות שוב.');
  return false;
}

// ---------- כותרת השלב וניווט ----------

function renderHead() {
  const isCurrent = stage.id === project.currentStage;
  document.title = `שלב ${stage.id}: ${stage.name} | סטודיו רעיונות`;

  headBox.innerHTML = `
    <div class="stage-title-row">
      <span class="step-num ${isCurrent ? 'is-current' : ''}">${stage.id}</span>
      <div>
        <span class="stage-of">שלב ${stage.id} מתוך ${STAGES.length}</span>
        ${isCurrent ? '<span class="step-badge">השלב הנוכחי</span>' : ''}
        <h1>${UI.escape(stage.name)}</h1>
        <p>${UI.escape(stage.description)}</p>
      </div>
    </div>

    <nav class="stage-nav" aria-label="מעבר בין שלבים">
      <ol>
        ${STAGES.map((s) => `
          <li>
            <a href="stage.html?stage=${s.id}"
               class="${s.id === stage.id ? 'is-here' : ''} ${s.id === project.currentStage ? 'is-current' : ''}"
               title="${UI.escape(s.name)}" aria-label="שלב ${s.id}: ${UI.escape(s.name)}"
               ${s.id === stage.id ? 'aria-current="page"' : ''}>${s.id}</a>
          </li>`).join('')}
      </ol>
    </nav>
  `;
}

// ---------- התבניות של השלב ----------

// כתובת לפתיחת תוצר
function artifactUrl(artifact) {
  return `stage.html?stage=${artifact.stage}&artifact=${artifact.id}`;
}

// שורה אחת ברשימת התבניות. template = התבנית, artifact = העותק של הפרויקט (אם נוצר).
// צוות הפרויקט רואה "העותק שלנו", וסטודנטים עמיתים רואים "העותק של הפרויקט".
function toolItemHtml(template, artifact, canEdit) {
  let status = '';
  let action;

  if (artifact) {
    // אם התבנית הועברה לשלב אחר, העותק נשאר בשלב שבו נוצר, ומציינים איפה הוא
    const where = artifact.stage !== stage.id ? ` · נמצא בשלב ${artifact.stage}` : '';
    status = `<span class="tpl-saved">✓ ${canEdit ? 'העותק שלנו' : 'העותק של הפרויקט'}${where} · עודכן ${UI.formatDate(artifact.updatedAt)}</span>`;
    action = `<a class="btn btn-template btn-compact" href="${artifactUrl(artifact)}">המשך עבודה</a>`;
  } else if (template.status === 'ready') {
    action = canEdit
      ? `<button class="btn btn-template btn-compact" data-create="${template.id}">יצירת עותק לפרויקט</button>`
      : '<span class="tpl-soon">עוד לא נוצר עותק</span>';
  } else {
    action = `<button class="btn btn-outline btn-compact" data-soon="התבנית ${UI.escape(template.name)}">בקרוב</button>`;
  }

  return `
    <li class="tpl-item ${artifact ? 'has-copy' : ''}">
      <span class="tpl-sheet" aria-hidden="true"><i></i><i></i><i></i></span>
      <div class="tpl-info">
        <h3>${UI.escape(template.name)}</h3>
        <p>${UI.escape(template.description)}</p>
        ${status}
        ${template.guidance ? `
          <details class="tpl-guidance">
            <summary>💡 הנחיות ושאלות מנחות</summary>
            ${TemplateRenderer.guidanceHtml(template)}
          </details>` : ''}
      </div>
      ${action}
    </li>`;
}

function renderTemplates() {
  const canEdit = Store.canEdit(state, project);
  // התבניות של השלב מתוך ספריית המנחה: לפי הסדר שלה, בלי תבניות מוסתרות
  const tools = Library.forStage(library, stage.id);
  const toolIds = tools.map((t) => t.id);

  // תוצרים בשלב הזה שהתבנית שלהם כבר לא מוצגת בו: התבנית הוסתרה, או הועברה לשלב אחר.
  // הם לא נעלמים: נשארים בשלב שבו נוצרו, ומוצגים לפי המבנה ששמור בהם.
  const others = state.artifacts.filter((a) =>
    a.projectId === project.id && a.stage === stage.id && !toolIds.includes(a.templateId));

  templatesBox.innerHTML = `
    <div class="panel-head">
      <h2>התבניות של השלב</h2>
      <p>נקודת מוצא לעבודה: יוצרים עותק, מתאימים אותו לפרויקט שלכם, וחוזרים אליו בכל זמן.</p>
    </div>
    <ul class="tpl-list">
      ${tools.map((t) => toolItemHtml(t, Store.findArtifact(state, project.id, t.id), canEdit)).join('')}
      ${others.map((a) => toolItemHtml(a.templateSnapshot, a, canEdit)).join('')}
    </ul>
  `;
  UI.bindSoon(templatesBox);
}

// "יצירת עותק משלי": יוצרים תוצר מהתבנית, שומרים, ופותחים אותו
templatesBox.addEventListener('click', (event) => {
  const button = event.target.closest('[data-create]');
  if (!button) return;

  // יוצרים עותק תמיד מהגרסה האחרונה שפורסמה בספרייה
  const record = Library.find(library, button.dataset.create);
  if (!record || record.hidden || !Library.latest(record)) return;
  const template = Library.studentTemplate(record);
  const existing = Store.findArtifact(state, project.id, template.id);
  if (existing) { location.href = artifactUrl(existing); return; }

  const artifact = Store.createArtifact(state, project.id, template);
  if (!persist()) {
    state.artifacts = state.artifacts.filter((a) => a.id !== artifact.id);
    return;
  }
  location.href = artifactUrl(artifact);
});

// ---------- עבודה בתוך תוצר ----------

let saveTimer = null;

// מצב השמירה שמוצג למעלה בתבנית
function setSaveStatus(mode) {
  const box = document.getElementById('save-status');
  if (!box) return;
  const texts = { saving: 'שומר…', saved: '✓ כל השינויים נשמרו', error: '⚠️ לא נשמר' };
  box.textContent = texts[mode];
  box.dataset.mode = mode;
}

function saveNow() {
  saveTimer = null;
  setSaveStatus(persist() ? 'saved' : 'error');
}

// שמירה אוטומטית: חצי שנייה אחרי שמפסיקים להקליד
function scheduleSave() {
  openArtifact.updatedAt = Store.now();
  setSaveStatus('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 500);
}

// אם יוצאים מהדף לפני שהשמירה האוטומטית הספיקה לפעול, שומרים מיד
window.addEventListener('pagehide', () => {
  if (saveTimer) { clearTimeout(saveTimer); saveNow(); }
});

// פוסטר (סבב 7ג): מצב עבודה או מצב הצגה, מאותו תוכן.
// סטודנטים עמיתים רואים קודם את מצב ההצגה. צוות הפרויקט מתחיל במצב עבודה.
let posterMode = null;   // 'work' | 'present'

function renderTemplateView() {
  const template = openArtifact.templateSnapshot;   // המבנה ששמור בתוך התוצר
  const isPoster = PosterView.supports(template);
  if (isPoster && !posterMode) posterMode = Store.canEdit(state, project) ? 'work' : 'present';
  const presenting = isPoster && posterMode === 'present';
  const author = Store.getUser(state, openArtifact.createdBy);
  document.title = `${template.name} · שלב ${stage.id} | סטודיו רעיונות`;

  templateBox.innerHTML = `
    <div class="tv-head">
      <div>
        <span class="tv-kicker">${Store.canEdit(state, project) ? 'העותק שלנו' : 'העותק של הפרויקט'}</span>
        <h2>${UI.escape(template.name)}</h2>
        <p>${UI.escape(template.description)}</p>
      </div>
      <span class="save-status" id="save-status" role="status" data-mode="saved">✓ כל השינויים נשמרו</span>
    </div>

    ${isPoster ? `
      <div class="poster-modes" role="group" aria-label="תצוגת הפוסטר">
        <button data-poster-mode="work" aria-pressed="${!presenting}">✏️ מצב עבודה</button>
        <button data-poster-mode="present" aria-pressed="${presenting}">🖼 מצב הצגה</button>
      </div>` : ''}

    ${template.guidance && !presenting ? `
      <button class="guidance-toggle" id="guidance-toggle" aria-expanded="false" aria-controls="tv-guidance">
        💡 הנחיות ושאלות מנחות
      </button>
      <div id="tv-guidance" class="tv-guidance" hidden>${TemplateRenderer.guidanceHtml(template)}</div>` : ''}

    <div class="tv-body" id="tv-body"></div>

    <p class="tv-meta">
      נוצר ב-${UI.formatDate(openArtifact.createdAt)}${author ? ` על ידי ${UI.escape(author.name)}` : ''},
      מתבנית "${UI.escape(template.name)}" (גרסה ${openArtifact.templateVersion}).
      השינויים נשמרים אוטומטית.
    </p>
  `;

  const toggle = document.getElementById('guidance-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const panel = document.getElementById('tv-guidance');
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
    });
  }

  templateBox.querySelectorAll('[data-poster-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      if (posterMode === button.dataset.posterMode) return;
      // לפני מעבר, שומרים מיד את מה שהוקלד
      if (saveTimer) { clearTimeout(saveTimer); saveNow(); }
      posterMode = button.dataset.posterMode;
      renderTemplateView();
      templateBox.querySelector(`[data-poster-mode="${posterMode}"]`).focus();
    });
  });

  if (presenting) {
    PosterView.mount(document.getElementById('tv-body'), template, openArtifact.content, PosterView.infoFor(state, project));
    return;
  }

  TemplateRenderer.mount(document.getElementById('tv-body'), openArtifact, {
    canEdit: Store.canEdit(state, project),
    userId: state.session.userId,
    onChange: scheduleSave,
    // שמירה מיידית (אחרי העלאת תמונה). מחזיר האם הצליחה, בלי הודעה כפולה.
    trySave: () => {
      clearTimeout(saveTimer);
      saveTimer = null;
      openArtifact.updatedAt = Store.now();
      const ok = Store.save(state);
      setSaveStatus(ok ? 'saved' : 'error');
      return ok;
    },
  });
}

// ---------- המרחב החופשי: טפסים ----------

// השדות של כל סוג פריט. item = פריט קיים (בעריכה), או ריק (בהוספה).
function fieldsHtml(type, item = {}) {
  const v = (field) => UI.escape(item[field] || '');

  if (type === 'note') {
    return `<label>מה כתוב על הפתק?
              <textarea name="text" rows="3" required>${v('text')}</textarea></label>`;
  }
  if (type === 'text') {
    return `<label>כותרת <small>(לא חובה)</small>
              <input name="title" value="${v('title')}"></label>
            <label>הטקסט
              <textarea name="text" rows="6" required>${v('text')}</textarea></label>`;
  }
  if (type === 'link') {
    return `<label>כתובת הקישור
              <input name="url" type="url" dir="ltr" placeholder="https://" required value="${v('url')}"></label>
            <label>שם לקישור <small>(לא חובה)</small>
              <input name="title" value="${v('title')}"></label>`;
  }
  // תמונה: בהוספה בוחרים קובץ, בעריכה משנים רק את הכיתוב
  return `${item.image
              ? `<img class="ws-form-preview" src="${item.image}" alt="">`
              : `<label>בחירת תמונה או סקיצה
                   <input name="file" type="file" accept="image/*" required></label>
                 <small class="hint">בגרסת ההדגמה אפשר להעלות תמונות בלבד. מסמכים מוסיפים כקישור.</small>`}
          <label>כיתוב <small>(לא חובה)</small>
            <input name="caption" value="${v('caption')}"></label>`;
}

function formHtml(type, item) {
  const isEdit = Boolean(item);
  return `
    <form class="ws-form" data-type="${type}" ${isEdit ? `data-id="${item.id}"` : ''} novalidate>
      <h3>${isEdit ? 'עריכת' : 'הוספת'} ${ITEM_TYPES[type].label}</h3>
      ${fieldsHtml(type, item)}
      <p class="form-error" role="alert"></p>
      <div class="form-actions">
        <button type="submit" class="btn btn-template btn-compact">${isEdit ? 'שמירה' : 'הוספה'}</button>
        <button type="button" class="btn btn-outline btn-compact" data-cancel>ביטול</button>
      </div>
    </form>`;
}

// ---------- המרחב החופשי: פריטים ----------

function itemContentHtml(item) {
  if (item.type === 'note') {
    return `<p class="ws-body">${UI.escape(item.text)}</p>`;
  }
  if (item.type === 'text') {
    return `${item.title ? `<h4>${UI.escape(item.title)}</h4>` : ''}
            <p class="ws-body">${UI.escape(item.text)}</p>`;
  }
  if (item.type === 'link') {
    return `<a class="ws-link-a" href="${UI.escape(item.url)}" target="_blank" rel="noopener noreferrer">
              <span aria-hidden="true">🔗</span>
              <span>
                <strong>${UI.escape(item.title || item.url)}</strong>
                <small dir="ltr">${UI.escape(item.url)}</small>
              </span>
            </a>`;
  }
  return `<figure>
            <img src="${item.image}" alt="${UI.escape(item.caption || 'תמונה במרחב העבודה')}">
            ${item.caption ? `<figcaption>${UI.escape(item.caption)}</figcaption>` : ''}
          </figure>`;
}

function itemHtml(item, canEdit) {
  if (item.id === editingId) {
    return `<li class="ws-item ws-editing">${formHtml(item.type, item)}</li>`;
  }
  const author = Store.getUser(state, item.createdBy);
  return `
    <li class="ws-item ws-${item.type}">
      ${itemContentHtml(item)}
      <div class="ws-foot">
        <span>${UI.escape(author ? author.name : '')} · ${UI.formatDate(item.updatedAt)}</span>
        ${canEdit ? `
          <span class="ws-actions">
            <button data-edit="${item.id}" aria-label="עריכה">✏️</button>
            <button data-delete="${item.id}" aria-label="מחיקה">🗑️</button>
          </span>` : ''}
      </div>
    </li>`;
}

function renderFreeSpace() {
  const canEdit = Store.canEdit(state, project);
  const items = Store.itemsFor(state, project.id, stage.id);

  spaceBox.innerHTML = `
    <div class="panel-head">
      <h2>המרחב החופשי</h2>
      <p>רעיונות, תובנות, סקיצות וקישורים, וכל מה שלא נכנס בתבניות.
        ${stage.id === 4 ? 'כאן אפשר לתעד גם תרגילים שנעשו מחוץ לאפליקציה, כמו Crazy 8 והפתרון הגרוע ביותר. ההנחיות להם נמצאות ב"מרחב לאיסוף רעיונות".' : ''}</p>
    </div>

    ${canEdit ? `
      <div class="ws-toolbar" role="group" aria-label="הוספה למרחב החופשי">
        ${Object.entries(ITEM_TYPES).map(([type, t]) => `
          <button class="ws-add ${addingType === type ? 'is-active' : ''}" data-add="${type}">
            <span aria-hidden="true">${t.icon}</span> + ${t.label}
          </button>`).join('')}
      </div>
      ${addingType ? `<div class="ws-composer">${formHtml(addingType)}</div>` : ''}
    ` : ''}

    ${items.length
      ? `<ul class="ws-board">${items.map((item) => itemHtml(item, canEdit)).join('')}</ul>`
      : `<div class="ws-empty">
           <svg aria-hidden="true"><use href="#flower" /></svg>
           <p>המרחב עוד ריק. כל רעיון התחיל כסקיצה, אפשר להתחיל בפתק אחד.</p>
         </div>`}
  `;

  // מעבירים את הסמן לשדה הראשון של הטופס הפתוח
  const firstField = spaceBox.querySelector('.ws-form input, .ws-form textarea');
  if (firstField) firstField.focus();
}

// ---------- המרחב החופשי: פעולות ----------

// כתובת קישור תקינה. אם חסר https:// מוסיפים אותו. מחזיר null אם הכתובת לא תקינה.
function cleanUrl(raw) {
  let value = raw.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  try {
    const url = new URL(value);
    return url.hostname.includes('.') ? url.href : null;
  } catch (error) {
    return null;
  }
}

// קורא את הטופס ובודק אותו. מחזיר את השדות, או הודעת שגיאה.
async function readForm(form, type, isEdit) {
  const get = (name) => (form.elements[name] ? form.elements[name].value.trim() : '');

  if (type === 'note' || type === 'text') {
    if (!get('text')) return { error: 'צריך לכתוב משהו לפני השמירה.' };
    return type === 'note' ? { text: get('text') } : { title: get('title'), text: get('text') };
  }
  if (type === 'link') {
    const url = cleanUrl(get('url'));
    if (!url) return { error: 'הכתובת לא נראית תקינה. לדוגמה: https://www.example.com' };
    return { url, title: get('title') };
  }
  // תמונה
  if (isEdit) return { caption: get('caption') };
  const file = form.elements.file.files[0];
  if (!file) return { error: 'צריך לבחור תמונה.' };
  if (!file.type.startsWith('image/')) return { error: 'אפשר להעלות רק תמונות. מסמכים מוסיפים כקישור.' };
  try {
    return { image: await UI.shrinkImage(file), caption: get('caption') };
  } catch (error) {
    return { error: 'לא הצלחנו לקרוא את התמונה. אפשר לנסות תמונה אחרת.' };
  }
}

spaceBox.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  if (button.dataset.add) {
    addingType = addingType === button.dataset.add ? null : button.dataset.add;
    editingId = null;
  } else if (button.dataset.edit) {
    editingId = button.dataset.edit;
    addingType = null;
  } else if (button.dataset.delete) {
    if (!confirm('למחוק את הפריט? אי אפשר לבטל את המחיקה.')) return;
    Store.deleteItem(state, button.dataset.delete);
    persist();
    showToast('הפריט נמחק');
  } else if (button.hasAttribute('data-cancel')) {
    addingType = null;
    editingId = null;
  } else {
    return;
  }
  renderFreeSpace();
});

spaceBox.addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const type = form.dataset.type;
  const itemId = form.dataset.id;
  const result = await readForm(form, type, Boolean(itemId));

  if (result.error) {
    form.querySelector('.form-error').textContent = result.error;
    return;
  }

  if (itemId) {
    // עריכה. אם השמירה נכשלת, מחזירים את הפריט למה שהיה.
    const before = Store.copy(state.workspaceItems.find((i) => i.id === itemId));
    Store.updateItem(state, itemId, result);
    if (!persist()) { Store.updateItem(state, itemId, before); return; }
    editingId = null;
    showToast('✓ נשמר');
  } else {
    // הוספה. אם השמירה נכשלת, מבטלים את ההוספה.
    const item = Store.addItem(state, project.id, stage.id, type, result);
    if (!persist()) { Store.deleteItem(state, item.id); return; }
    addingType = null;
    showToast(`✓ ${ITEM_TYPES[type].label} נוסף למרחב`);
  }
  renderFreeSpace();
});

// ---------- הכל יחד ----------

function renderAll() {
  renderHead();

  if (openArtifact) {
    // עבודה בתוך תוצר: מציגים רק את התבנית ואת המשוב עליה
    templatesBox.hidden = true;
    spaceBox.hidden = true;
    templateBox.hidden = false;
    // תבנית רחבה (עם טבלה, כמו מסע לקוח, או עם שורות של שני רכיבים, כמו פוסטר הפרויקט)
    // מקבלת את כל רוחב המסך, והמשוב יורד מתחתיה
    const snapshot = openArtifact.templateSnapshot;
    const isWide = snapshot.components.some((c) => c.type === 'table')
      || Layout.rowsOf(snapshot).some((row) => row.layout !== 'full');
    document.querySelector('.project-layout').classList.toggle('is-wide', isWide);
    // תבנית עם טבלה (כמו מסע לקוח) צריכה מקום לעמודות: העמוד כולו מתרחב מעבר לרוחב הרגיל
    const hasTable = snapshot.components.some((c) => c.type === 'table');
    document.querySelector('.page-main').classList.toggle('page-main--wide', hasTable);
    renderTemplateView();
    Feedback.renderPanel(feedbackBox, state, project, {
      filter: { level: 'artifact', artifactId: openArtifact.id },
      target: { level: 'artifact', stage: stage.id, artifactId: openArtifact.id },
      askLabel: '+ בקשת משוב על התוצר',
    });
    return;
  }

  renderTemplates();
  renderFreeSpace();
  Feedback.renderPanel(feedbackBox, state, project, {
    filter: { level: 'stage', stage: stage.id },
    target: { level: 'stage', stage: stage.id },
    askLabel: '+ בקשת משוב על השלב',
  });
}

// כפתור "איפוס ההדגמה" בפס העליון
document.getElementById('reset-demo').addEventListener('click', () => {
  if (!confirm('לאפס את ההדגמה? כל מה ששיניתם יימחק, והפרויקט יחזור לנתוני הדוגמה.')) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  Store.reset();
  // אחרי איפוס התוצר הפתוח כבר לא קיים, לכן חוזרים למרחב העבודה של השלב
  location.href = `stage.html?stage=${stage.id}`;
});

// קישור החזרה והתפריט העליון, לפי המצב
const backLink = document.getElementById('back-link');
if (openArtifact) {
  backLink.href = `stage.html?stage=${stage.id}`;
  backLink.textContent = '→ חזרה למרחב העבודה של השלב';
  document.querySelector('.main-nav').innerHTML = `
    <a href="#template-view">התבנית</a>
    <a href="#feedback-panel">משוב</a>`;
} else {
  backLink.href = 'project.html#journey';   // חוזרים ישר לאזור המסע
  if (params.get('artifact')) showToast('התוצר המבוקש לא נמצא, אז פתחנו את מרחב העבודה של השלב.');
}

UI.mountViewSwitch(state);
renderAll();
