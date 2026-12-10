// =========================================================
// טפסי ההגדרות של הרכיבים בעורך התבניות
//
// לכל סוג רכיב (type) מוגדרים כאן:
//   label, icon   השם והסמל שמוצגים בעורך
//   about         הסבר קצר: מה הסטודנטים עושים ברכיב הזה
//   create()      רכיב חדש מהסוג הזה, עם תוכן התחלתי
//   extra         שדות טקסט נוספים, מעבר לכותרת ולהנחיה
//   settingsHtml  הגדרות מיוחדות לסוג (אזורים, צירים, שורות, עמודות, שדות, שאלות)
//
// לכל פריט בתוך רכיב (אזור, שדה, שורה, עמודה) יש מזהה קבוע שנוצר פעם אחת
// ולא משתנה כשמשנים כותרת. כך התוכן של הסטודנטים נשאר מחובר לפריט הנכון.
//
// הקוד שמגיב להקלדה ולחיצות בעורך נמצא ב-template-editor.js.
// =========================================================

// מיקום כל אחד מארבעת אזורי המטריצה (לפי הסדר, מימין לשמאל ומלמעלה למטה)
const MATRIX_POSITIONS = ['למעלה מימין', 'למעלה משמאל', 'למטה מימין', 'למטה משמאל'];

// פריטים חדשים ברשימות שבתוך רכיב, ומגבלות הכמות שלהם
const SUB_LISTS = {
  fields:  { min: 1, max: 8,  create: (n) => ({ id: Store.newId('f'), label: `שדה ${n}`, placeholder: '' }) },
  rows:    { min: 1, max: 6,  create: (n) => ({ id: Store.newId('r'), title: `שורה ${n}`, subtitle: '' }) },
  columns: { min: 1, max: 8,  create: (n) => ({ id: Store.newId('col'), title: `עמודה ${n}`, placeholder: '' }) },
  items:   { min: 0, max: 12, create: () => '' },
};

const COMPONENT_TYPES = {
  freeText: {
    label: 'כתיבה חופשית',
    icon: '📝',
    about: 'שדה כתיבה אחד, לטקסט חופשי.',
    create: () => ({ type: 'freeText', title: 'כתיבה חופשית', prompt: '', placeholder: '' }),
    extra: [{ prop: 'placeholder', label: 'טקסט עזר בשדה הריק', hint: 'למשל: "הבעיה היא ש..."' }],
  },
  notes: {
    label: 'לוח פתקים',
    icon: '🟨',
    about: 'הסטודנטים מוסיפים, עורכים ומוחקים פתקים.',
    create: () => ({ type: 'notes', title: 'לוח פתקים', prompt: '' }),
    extra: [{ prop: 'notePlaceholder', label: 'טקסט עזר בפתק ריק', hint: 'לא חובה' }],
    settingsHtml: notesSettingsHtml,
  },
  matrix: {
    label: 'מטריצה',
    icon: '▦',
    about: 'ארבעה אזורים, עם פתקים בכל אזור. אפשר להוסיף צירים ולאפשר העברת פתקים.',
    create: () => ({
      type: 'matrix', title: 'מטריצה', prompt: '', movable: true,
      areas: [1, 2, 3, 4].map((n) => ({ id: Store.newId('area'), title: `אזור ${n}`, subtitle: '' })),
    }),
    extra: [{ prop: 'notePlaceholder', label: 'טקסט עזר בפתק ריק', hint: 'לא חובה' }],
    settingsHtml: matrixSettingsHtml,
  },
  table: {
    label: 'טבלת עבודה',
    icon: '▤',
    about: 'שורות ועמודות, עם פתקים בכל תא.',
    create: () => ({
      type: 'table', title: 'טבלת עבודה', prompt: '', columnTitles: 'fixed', painPoints: false,
      columns: [1, 2, 3].map((n) => SUB_LISTS.columns.create(n)),
      rows: [1, 2].map((n) => SUB_LISTS.rows.create(n)),
    }),
    extra: [{ prop: 'notePlaceholder', label: 'טקסט עזר בפתק ריק', hint: 'לא חובה' }],
    settingsHtml: tableSettingsHtml,
  },
  fields: {
    label: 'שדות למילוי',
    icon: '🔤',
    about: 'שדות קצרים עם כותרת, למשל שם הפרסונה או קהל היעד.',
    create: () => ({ type: 'fields', title: 'שדות למילוי', prompt: '', fields: [SUB_LISTS.fields.create(1)] }),
    settingsHtml: fieldsSettingsHtml,
  },
  image: {
    label: 'תמונה או סקיצה',
    icon: '🖼️',
    about: 'הסטודנטים מעלים תמונה או סקיצה (למשל צילום של סקיצה על נייר), וכותבים הסבר.',
    create: () => ({ type: 'image', title: 'סקיצה', prompt: '', captionPlaceholder: '' }),
    extra: [{ prop: 'captionPlaceholder', label: 'טקסט עזר בשדה ההסבר', hint: 'למשל: "מה רואים בסקיצה?"' }],
  },
  guide: {
    label: 'הנחיות ושאלות מנחות',
    icon: '💡',
    about: 'הנחיות, שאלות לחשיבה ודגשים בתוך התבנית. לקריאה בלבד: הסטודנטים לא כותבים בו.',
    create: () => ({ type: 'guide', title: 'לפני שמתחילים', text: '', items: [''] }),
    noPrompt: true,
    settingsHtml: guideSettingsHtml,
  },
};

// ---------- חלקי טופס משותפים ----------

// כפתורי ↑ ↓ × לפריט ברשימה שבתוך רכיב
function subToolsHtml(def, list, index, label) {
  const spec = SUB_LISTS[list];
  const total = def[list].length;
  const ids = `data-comp="${def.id}" data-sub="${list}" data-idx="${index}"`;
  return `
    <button type="button" class="ed-icon-btn" data-act="sub-up" ${ids} ${index === 0 ? 'disabled' : ''} aria-label="הזזת ${label} למעלה">↑</button>
    <button type="button" class="ed-icon-btn" data-act="sub-down" ${ids} ${index === total - 1 ? 'disabled' : ''} aria-label="הזזת ${label} למטה">↓</button>
    <button type="button" class="ed-icon-btn is-danger" data-act="sub-del" ${ids} ${total <= spec.min ? 'disabled' : ''} aria-label="מחיקת ${label}">×</button>`;
}

// כפתור "+ הוספה" לרשימה שבתוך רכיב
function subAddHtml(def, list, label) {
  const full = def[list].length >= SUB_LISTS[list].max;
  return `<button type="button" class="ed-text-btn" data-act="sub-add" data-comp="${def.id}" data-sub="${list}" ${full ? 'disabled' : ''}>
    + ${label}${full ? ` (עד ${SUB_LISTS[list].max})` : ''}</button>`;
}

// שדה טקסט של פריט ברשימה
function subInput(def, list, index, prop, value, label, placeholder = '') {
  return `<input data-comp="${def.id}" data-sub="${list}" data-idx="${index}" data-prop="${prop}"
                 value="${UI.escape(value || '')}" aria-label="${UI.escape(label)}" placeholder="${UI.escape(placeholder)}">`;
}

// תיבת סימון להגדרה של כן/לא
function flagHtml(def, flag, label, checked) {
  return `
    <label class="ed-check">
      <input type="checkbox" data-comp="${def.id}" data-flag="${flag}" ${checked ? 'checked' : ''}>
      ${UI.escape(label)}
    </label>`;
}

// ---------- לוח פתקים ----------

// צבע הפתקים: צהוב (ברירת המחדל) או ורוד
function notesSettingsHtml(def) {
  const pink = def.noteColor === 'pink';
  return `
    <div class="ed-settings">
      <span class="ed-label">צבע הפתקים</span>
      <div class="ed-radio ed-radio-row" role="radiogroup" aria-label="צבע הפתקים">
        <label><input type="radio" name="notecolor-${def.id}" data-comp="${def.id}" data-notecolor="" ${pink ? '' : 'checked'}>
          <span class="ed-swatch" aria-hidden="true"></span> צהוב</label>
        <label><input type="radio" name="notecolor-${def.id}" data-comp="${def.id}" data-notecolor="pink" ${pink ? 'checked' : ''}>
          <span class="ed-swatch ed-swatch--pink" aria-hidden="true"></span> ורוד</label>
      </div>
    </div>`;
}

// ---------- מטריצה ----------

function matrixSettingsHtml(def) {
  const axes = def.axes;
  const axisInput = (side, label, placeholder) => `
    <label>${label}
      <input data-comp="${def.id}" data-axis="${side}" value="${UI.escape(axes[side] || '')}" placeholder="${placeholder}">
    </label>`;

  return `
    <div class="ed-settings">
      <span class="ed-label">ארבעת האזורים <small>(כך הם יופיעו לסטודנטים)</small></span>
      <div class="ed-matrix">
        ${def.areas.map((area, i) => `
          <div class="ed-matrix-area">
            <span class="ed-pos">${MATRIX_POSITIONS[i] || `אזור ${i + 1}`}</span>
            ${subInput(def, 'areas', i, 'title', area.title, `כותרת האזור ${MATRIX_POSITIONS[i]}`, 'כותרת האזור')}
            ${subInput(def, 'areas', i, 'subtitle', area.subtitle, `הסבר לאזור ${MATRIX_POSITIONS[i]}`, 'הסבר קצר (לא חובה)')}
          </div>`).join('')}
      </div>

      ${flagHtml(def, 'useAxes', 'להוסיף צירים (למשל: ערך גבוה ונמוך, מאמץ נמוך וגבוה)', Boolean(axes))}
      ${axes ? `
        <div class="ed-axes">
          ${axisInput('top', 'ציר אנכי: למעלה', 'למשל: ערך גבוה')}
          ${axisInput('bottom', 'ציר אנכי: למטה', 'למשל: ערך נמוך')}
          ${axisInput('start', 'ציר אופקי: ימין', 'למשל: מאמץ נמוך')}
          ${axisInput('end', 'ציר אופקי: שמאל', 'למשל: מאמץ גבוה')}
        </div>
        <p class="ed-hint">מטריצה עם צירים נשארת 2×2 גם בטלפון, כי המיקום הוא חלק מהמשמעות.</p>` : ''}

      ${flagHtml(def, 'movable', 'הסטודנטים יכולים להעביר פתקים בין האזורים (כפתור "⇄ העברה", ובמחשב גם גרירה)', def.movable)}
      ${def.center ? `<p class="ed-hint">במרכז המטריצה מוצג שדה מרכיב אחר ("${UI.escape(def.center.fallback || '')}"). ההגדרה הזו נשמרת כמו שהיא.</p>` : ''}
    </div>`;
}

// ---------- טבלת עבודה ----------

function tableSettingsHtml(def) {
  const fixed = def.columnTitles === 'fixed';
  return `
    <div class="ed-settings">
      <span class="ed-label">כותרות העמודות</span>
      <div class="ed-radio" role="radiogroup" aria-label="מי כותב את כותרות העמודות">
        <label><input type="radio" name="coltitles-${def.id}" data-comp="${def.id}" data-coltitles="fixed" ${fixed ? 'checked' : ''}>
          הכותרות קבועות בתבנית</label>
        <label><input type="radio" name="coltitles-${def.id}" data-comp="${def.id}" data-coltitles="students" ${fixed ? '' : 'checked'}>
          הסטודנטים כותבים את הכותרות (כמו שלבי מסע הלקוח)</label>
      </div>

      <span class="ed-label">עמודות <small>(${fixed ? 'הכותרת שתופיע' : 'טקסט עזר בכותרת הריקה'})</small></span>
      <ol class="ed-sublist">
        ${def.columns.map((col, i) => `
          <li>
            ${fixed
              ? subInput(def, 'columns', i, 'title', col.title, `כותרת עמודה ${i + 1}`, `עמודה ${i + 1}`)
              : subInput(def, 'columns', i, 'placeholder', col.placeholder, `טקסט עזר בעמודה ${i + 1}`, `שלב ${i + 1}`)}
            ${subToolsHtml(def, 'columns', i, `עמודה ${i + 1}`)}
          </li>`).join('')}
      </ol>
      ${subAddHtml(def, 'columns', 'עמודה')}

      <span class="ed-label">שורות <small>(כותרת והסבר קצר)</small></span>
      <ol class="ed-sublist">
        ${def.rows.map((row, i) => `
          <li>
            <div class="ed-pair">
              ${subInput(def, 'rows', i, 'title', row.title, `כותרת שורה ${i + 1}`, 'כותרת השורה')}
              ${subInput(def, 'rows', i, 'subtitle', row.subtitle, `הסבר לשורה ${i + 1}`, 'הסבר קצר (לא חובה)')}
              <label class="ed-check ed-check-small">
                <input type="checkbox" data-comp="${def.id}" data-rowtall="${i}" ${row.tall ? 'checked' : ''}>
                שורה גבוהה ומרווחת
              </label>
            </div>
            ${subToolsHtml(def, 'rows', i, `שורה ${i + 1}`)}
          </li>`).join('')}
      </ol>
      ${subAddHtml(def, 'rows', 'שורה')}

      ${flagHtml(def, 'painPoints', 'אפשר לסמן פתק כנקודת כאב או חסם (⚡)', def.painPoints)}
    </div>`;
}

// ---------- שדות למילוי ----------

function fieldsSettingsHtml(def) {
  return `
    <div class="ed-settings">
      <span class="ed-label">השדות <small>(כותרת השדה, וטקסט עזר בשדה הריק)</small></span>
      <ol class="ed-sublist">
        ${def.fields.map((field, i) => `
          <li>
            <div class="ed-pair">
              ${subInput(def, 'fields', i, 'label', field.label, `כותרת שדה ${i + 1}`, 'כותרת השדה')}
              ${subInput(def, 'fields', i, 'placeholder', field.placeholder, `טקסט עזר בשדה ${i + 1}`, 'טקסט עזר (לא חובה)')}
            </div>
            ${subToolsHtml(def, 'fields', i, `שדה ${i + 1}`)}
          </li>`).join('')}
      </ol>
      ${subAddHtml(def, 'fields', 'שדה')}
    </div>`;
}

// ---------- הנחיות ושאלות מנחות בתוך הקנבס ----------

function guideSettingsHtml(def) {
  return `
    <div class="ed-settings">
      <label>הנחיה
        <textarea data-comp="${def.id}" data-prop="text" rows="3">${UI.escape(def.text || '')}</textarea>
      </label>
      <span class="ed-label">שאלות או דגשים <small>(שורות ריקות לא יוצגו)</small></span>
      <ol class="ed-sublist">
        ${def.items.map((item, i) => `
          <li>
            ${subInput(def, 'items', i, '', item, `שאלה או דגש ${i + 1}`, 'שאלה לחשיבה או דגש')}
            ${subToolsHtml(def, 'items', i, `שאלה ${i + 1}`)}
          </li>`).join('')}
      </ol>
      ${subAddHtml(def, 'items', 'שאלה או דגש')}
    </div>`;
}

// ---------- ממשק לעורך ----------

const ComponentEditors = {

  // רכיב חדש מהסוג שנבחר, עם מזהה קבוע חדש
  create(type) {
    return { id: Store.newId('c'), ...COMPONENT_TYPES[type].create() };
  },

  // עותק של רכיב, עם מזהה חדש
  duplicate(def) {
    const copy = Store.copy(def);
    copy.id = Store.newId('c');
    copy.title = def.title ? `${def.title} (עותק)` : '';
    return copy;
  },

  // פריט חדש ברשימה שבתוך רכיב (שדה, שורה, עמודה, שאלה)
  createSub(list, def) {
    return SUB_LISTS[list].create(def[list].length + 1);
  },

  canAddSub(list, def) {
    return def[list].length < SUB_LISTS[list].max;
  },

  canRemoveSub(list, def) {
    return def[list].length > SUB_LISTS[list].min;
  },

  // בחירת פריסה לשורה: ארבעה כפתורים עם ציור קטן של הפריסה
  layoutPickerHtml(row, rowIndex) {
    return `
      <div class="ed-layouts" role="group" aria-label="פריסת שורה ${rowIndex + 1}">
        ${Object.entries(LAYOUTS).map(([key, info]) => `
          <button type="button" class="ed-lay-btn" data-act="row-layout" data-row="${rowIndex}" data-layout="${key}"
                  aria-pressed="${row.layout === key}" aria-label="${info.label}" title="${info.label}">
            <span class="ed-lay ed-lay--${key}" aria-hidden="true"><i></i>${info.slots === 2 ? '<i></i>' : ''}</span>
          </button>`).join('')}
        <span class="ed-lay-name">${LAYOUTS[row.layout].label}</span>
      </div>`;
  },

  // מקום פנוי בשורה: מסגרת מקווקוות עם כפתור לכל סוג רכיב
  emptySlotHtml(slotKey, placeName) {
    return `
      <div class="ed-slot-empty">
        <strong>מקום פנוי · ${UI.escape(placeName)}</strong>
        <span>איזה רכיב יופיע כאן?</span>
        <div class="ed-slot-types">
          ${Object.entries(COMPONENT_TYPES).map(([type, info]) => `
            <button type="button" class="ed-slot-type" data-add-slot="${slotKey}" data-type="${type}">
              <span aria-hidden="true">${info.icon}</span> ${UI.escape(info.label)}
            </button>`).join('')}
        </div>
      </div>`;
  },

  // כרטיס העריכה של רכיב אחד.
  // pos = { num: מספר הרכיב בסדר הקריאה, canUp, canDown: האם אפשר להזיז למקום הקודם או הבא }
  // כרטיס רכיב בעורך (סבב 7ב: תצוגה קומפקטית).
  // השורה העליונה תמיד גלויה: מספר, סוג, כותרת, וכפתורי הזזה, העברה, שכפול והסרה.
  // גוף הכרטיס (כותרת, הנחיה והגדרות) נפתח ונסגר בלחיצה על השורה העליונה.
  // pos = { num, canUp, canDown, open, canMove, moveHtml }
  cardHtml(def, pos) {
    const info = COMPONENT_TYPES[def.type] || { label: def.type, icon: '•', about: '' };
    const attrs = (prop) => `data-comp="${def.id}" data-prop="${prop}"`;
    const title = UI.escape(def.title || info.label);

    return `
      <div class="ed-comp ed-comp-${def.type} ${pos.open ? 'is-open' : ''}" id="edc-${def.id}">
        <div class="ed-comp-head">
          <button type="button" class="ed-comp-toggle" data-act="comp-toggle" data-comp="${def.id}"
                  aria-expanded="${pos.open ? 'true' : 'false'}" aria-controls="edc-body-${def.id}"
                  title="${pos.open ? 'סגירת הרכיב' : 'פתיחת הרכיב לעריכה'}">
            <span class="ed-comp-num">${pos.num}</span>
            <span class="ed-comp-names">
              <span class="ed-comp-type"><span aria-hidden="true">${info.icon}</span> ${UI.escape(info.label)}</span>
              <span class="ed-comp-title">${def.title ? title : '<em>(בלי כותרת)</em>'}</span>
            </span>
            <span class="ed-comp-chevron" aria-hidden="true">${pos.open ? '▴' : '▾'}</span>
          </button>
          <div class="ed-comp-tools">
            <button class="ed-icon-btn" data-act="comp-up" data-comp="${def.id}" ${pos.canUp ? '' : 'disabled'}
                    aria-label="הזזת ${title} למקום הקודם" title="למקום הקודם">↑</button>
            <button class="ed-icon-btn" data-act="comp-down" data-comp="${def.id}" ${pos.canDown ? '' : 'disabled'}
                    aria-label="הזזת ${title} למקום הבא" title="למקום הבא">↓</button>
            <button class="ed-text-btn" data-act="comp-move-open" data-comp="${def.id}" ${pos.canMove ? '' : 'disabled title="אין עוד מקום בתבנית"'}
                    aria-expanded="${pos.moveHtml ? 'true' : 'false'}">העברה ל…</button>
            <button class="ed-text-btn" data-act="comp-dup" data-comp="${def.id}">שכפול</button>
            <button class="ed-text-btn is-danger" data-act="comp-del" data-comp="${def.id}">הסרה</button>
          </div>
        </div>
        ${pos.moveHtml || ''}

        <div class="ed-comp-body" id="edc-body-${def.id}" ${pos.open ? '' : 'hidden'}>
          <p class="ed-comp-about">${UI.escape(info.about)}</p>

          <label>כותרת
            <input ${attrs('title')} value="${UI.escape(def.title || '')}" placeholder="למשל: ${UI.escape(info.label)}">
          </label>
          ${info.noPrompt ? '' : `
            <label>הנחיה לסטודנטים <small>(מופיעה מתחת לכותרת)</small>
              <textarea ${attrs('prompt')} rows="2">${UI.escape(def.prompt || '')}</textarea>
            </label>`}
          ${info.settingsHtml ? info.settingsHtml(def) : ''}
          ${(info.extra || []).map((field) => `
            <label>${UI.escape(field.label)} ${field.hint ? `<small>(${UI.escape(field.hint)})</small>` : ''}
              <input ${attrs(field.prop)} value="${UI.escape(def[field.prop] || '')}">
            </label>`).join('')}
        </div>
      </div>`;
  },

  // כפתורי "הוספת רכיב"
  addMenuHtml() {
    return Object.entries(COMPONENT_TYPES).map(([type, info]) => `
      <button class="ed-add-btn" data-act="comp-add" data-type="${type}">
        <span aria-hidden="true">${info.icon}</span>
        <strong>+ ${UI.escape(info.label)}</strong>
        <small>${UI.escape(info.about)}</small>
      </button>`).join('');
  },
};
