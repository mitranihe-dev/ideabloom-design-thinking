// =========================================================
// הרכיבים הרב-שימושיים של התבניות
//
// כל רכיב יודע שני דברים:
//   empty()                  איך נראה תוכן ריק של הרכיב
//   render(def, data, ctx)   איך מציגים אותו (מחזיר HTML)
//     def  = הגדרת הרכיב מתוך התבנית (כותרת, הנחיה, אזורים...)
//     data = מה שהסטודנטים כתבו ברכיב הזה
//     ctx  = { canEdit, content, openMoveNote } : האם מותר לערוך, כל התוכן של התוצר,
//            ואיזה פתק פתוח כרגע לתפריט "העברה ל…"
//
// הקוד שמגיב להקלדה, ללחיצות ולגרירה נמצא ב-template-renderer.js.
// רכיב התמונה (image) משמש לסקיצות ולתמונות, למשל בפוסטר הפרויקט וב-Sketch Wireframe.
// =========================================================

// כותרת והנחיה קצרה, משותפות לכל הרכיבים
function componentHeadHtml(def) {
  if (!def.title && !def.prompt) return '';
  return `
    <div class="tc-head">
      ${def.title ? `<h3>${UI.escape(def.title)}</h3>` : ''}
      ${def.prompt ? `<p>${UI.escape(def.prompt)}</p>` : ''}
    </div>`;
}

// פתק אחד.
// opts.pain        אפשר לסמן את הפתק כנקודת כאב או חסם
// opts.moveTargets אזורים שאפשר להעביר אליהם את הפתק (מטריצה עם movable)
// opts.placeholder טקסט עזר בפתק ריק
// opts.color       צבע הפתקים: 'pink' = ורוד. בלי ערך = צהוב (ברירת המחדל)
function noteHtml(compId, areaId, note, ctx, opts) {
  const ids = `data-comp="${compId}" ${areaId ? `data-area="${areaId}"` : ''} data-note="${note.id}"`;
  const canMove = ctx.canEdit && opts.moveTargets && opts.moveTargets.length;
  const menuOpen = canMove && ctx.openMoveNote === note.id;
  const hasTools = ctx.canEdit && (opts.pain || canMove);

  return `
    <li class="tc-note ${note.pain ? 'is-pain' : ''}">
      ${note.pain ? '<span class="tc-pain-tag">⚡ נקודת כאב</span>' : ''}
      <textarea data-role="note" ${ids} rows="2" aria-label="${note.pain ? 'פתק, מסומן כנקודת כאב' : 'פתק'}"
                placeholder="${UI.escape(opts.placeholder || '')}" ${ctx.canEdit ? '' : 'readonly'}>${UI.escape(note.text)}</textarea>
      ${ctx.canEdit ? `<button class="tc-note-del" data-role="del-note" ${ids} aria-label="מחיקת הפתק">×</button>` : ''}

      ${hasTools ? `
        <div class="tc-note-tools">
          ${opts.pain ? `
            <button data-role="toggle-pain" ${ids} aria-pressed="${note.pain ? 'true' : 'false'}"
                    title="סימון כנקודת כאב או חסם">⚡ ${note.pain ? 'נקודת כאב' : 'כאב?'}</button>` : ''}
          ${canMove ? `
            <button data-role="move-open" ${ids} aria-expanded="${menuOpen}" title="העברה לאזור אחר">⇄ העברה</button>
            <span class="tc-drag" draggable="true" data-role="drag" ${ids} title="גרירה לאזור אחר" aria-hidden="true">⠿</span>` : ''}
        </div>` : ''}

      ${menuOpen ? `
        <div class="tc-move-menu" role="group" aria-label="העברה לאזור">
          <span>העברה ל:</span>
          ${opts.moveTargets.map((target) => `
            <button data-role="move-to" ${ids} data-target="${target.id}">${UI.escape(target.title)}</button>`).join('')}
        </div>` : ''}
    </li>`;
}

// לוח פתקים. משמש את רכיב הפתקים, כל אזור במטריצה, וכל תא בטבלה (areaId).
function notesBoardHtml(compId, areaId, notes, ctx, opts = {}) {
  const area = areaId ? `data-area="${areaId}"` : '';
  return `
    <ul class="tc-notes ${opts.color === 'pink' ? 'tc-notes--pink' : ''}">
      ${notes.map((note) => noteHtml(compId, areaId, note, ctx, opts)).join('')}
    </ul>
    ${ctx.canEdit ? `<button class="tc-add-note" data-role="add-note" data-comp="${compId}" ${area}>+ פתק</button>` : ''}
    ${!ctx.canEdit && !notes.length ? '<p class="tc-empty">עוד אין פתקים</p>' : ''}`;
}

const Components = {

  // ---------- אזור כתיבה חופשית ----------
  freeText: {
    empty: () => ({ text: '' }),
    render(def, data, ctx) {
      return `
        ${componentHeadHtml(def)}
        <textarea class="tc-freetext" data-role="text" data-comp="${def.id}" rows="5"
                  placeholder="${UI.escape(def.placeholder || '')}" aria-label="${UI.escape(def.title || 'טקסט חופשי')}"
                  ${ctx.canEdit ? '' : 'readonly'}>${UI.escape(data.text)}</textarea>`;
    },
  },

  // ---------- לוח פתקים ----------
  // def.noteColor  'pink' = פתקים ורודים (למשל How בשלוש שאלות הזהב). בלי ערך = צהובים.
  notes: {
    empty: () => ({ notes: [] }),
    render(def, data, ctx) {
      return `
        ${componentHeadHtml(def)}
        <div class="tc-board">${notesBoardHtml(def.id, null, data.notes, ctx, { placeholder: def.notePlaceholder, color: def.noteColor })}</div>`;
    },
  },

  // ---------- שאלות מנחות ושדות למילוי ----------
  fields: {
    empty: () => ({ values: {} }),
    render(def, data, ctx) {
      return `
        ${componentHeadHtml(def)}
        <div class="tc-fields">
          ${def.fields.map((field) => `
            <label>${UI.escape(field.label)}
              <input data-role="field" data-comp="${def.id}" data-field="${field.id}"
                     placeholder="${UI.escape(field.placeholder || '')}"
                     value="${UI.escape(data.values[field.id] || '')}" ${ctx.canEdit ? '' : 'readonly'}>
            </label>`).join('')}
        </div>`;
    },
  },

  // ---------- מטריצה מחולקת לאזורים, עם פתקים בכל אזור ----------
  // def.center  שדה מרכיב אחר שמוצג במרכז (כמו שם הפרסונה)
  // def.axes    תוויות לצירים: { top, bottom, start, end }
  // def.movable אפשר להעביר פתקים בין האזורים
  matrix: {
    empty: () => ({ areas: {} }),
    render(def, data, ctx) {
      // מה מוצג במרכז המטריצה (למשל שם הפרסונה, מתוך רכיב אחר)
      let center = '';
      if (def.center) {
        const source = ctx.content[def.center.component];
        const value = source && source.values ? source.values[def.center.field] : '';
        center = `
          <div class="tc-center" aria-hidden="true">
            <svg><use href="#flower" /></svg>
            <span data-center="${def.center.component}.${def.center.field}"
                  data-fallback="${UI.escape(def.center.fallback || '')}">${UI.escape(value || def.center.fallback || '')}</span>
          </div>`;
      }

      const grid = `
        <div class="tc-matrix ${def.center ? 'has-center' : ''} ${def.axes ? 'keep-grid' : ''}">
          ${def.areas.map((area) => {
            const notes = (data.areas[area.id] || { notes: [] }).notes;
            const opts = {
              placeholder: def.notePlaceholder,
              moveTargets: def.movable ? def.areas.filter((a) => a.id !== area.id) : null,
            };
            return `
              <section class="tc-area" aria-label="${UI.escape(area.title)}"
                       ${def.movable ? `data-drop-comp="${def.id}" data-drop-area="${area.id}"` : ''}>
                <h4>${UI.escape(area.title)}${area.subtitle ? ` <small>${UI.escape(area.subtitle)}</small>` : ''}</h4>
                ${notesBoardHtml(def.id, area.id, notes, ctx, opts)}
              </section>`;
          }).join('')}
          ${center}
        </div>`;

      if (!def.axes) return `${componentHeadHtml(def)}${grid}`;

      // מטריצה עם צירים: ציר אנכי בצד, ציר אופקי מתחת
      return `
        ${componentHeadHtml(def)}
        <div class="tc-axes">
          <div class="tc-axis-y" aria-hidden="true">
            <span>▲ ${UI.escape(def.axes.top)}</span>
            <i></i>
            <span>${UI.escape(def.axes.bottom)} ▼</span>
          </div>
          ${grid}
          <div class="tc-axis-x" aria-hidden="true">
            <span>${UI.escape(def.axes.start)}</span>
            <i></i>
            <span>${UI.escape(def.axes.end)}</span>
          </div>
        </div>`;
    },
  },

  // ---------- טבלת עבודה: עמודות ושורות, עם פתקים בכל תא ----------
  // def.columns     [{ id, title, placeholder }]
  // def.columnTitles 'students' (ברירת מחדל) = הסטודנטים כותבים את כותרות העמודות
  //                  'fixed' = הכותרות קבועות, כפי שהוגדרו בתבנית (בלי עיגול מספר, כי הכותרת עצמה מזהה את העמודה)
  // def.rows        [{ id, title, subtitle, tall }]
  //                  tall: true = שורה גבוהה ומרווחת (למשל Does במסע הלקוח)
  // def.painPoints  אפשר לסמן פתקים כנקודות כאב
  // התוכן: columns = הכותרות שהסטודנטים כתבו, cells = הפתקים בכל תא
  table: {
    empty: () => ({ columns: {}, cells: {} }),
    render(def, data, ctx) {
      const opts = { pain: def.painPoints, placeholder: def.notePlaceholder };

      // הסדר בקוד הוא עמודה אחרי עמודה, כדי שבטלפון כל שלב יוצג ככרטיס אחד
      const rowLabels = def.rows.map((row) => `
        <div class="tt-row-label ${row.tall ? 'is-tall' : ''}">
          <strong>${UI.escape(row.title)}</strong>
          ${row.subtitle ? `<small>${UI.escape(row.subtitle)}</small>` : ''}
        </div>`).join('');

      const fixed = def.columnTitles === 'fixed';
      const columns = def.columns.map((col, index) => {
        const title = data.columns[col.id] !== undefined ? data.columns[col.id] : (col.title || '');
        return `
          <div class="tt-col-head">
            ${fixed ? '' : `<span class="tt-col-num">${index + 1}</span>`}
            ${fixed
              ? `<span class="tt-col-title">${UI.escape(col.title || `עמודה ${index + 1}`)}</span>`
              : `<input data-role="col-title" data-comp="${def.id}" data-col="${col.id}"
                   value="${UI.escape(title)}" placeholder="${UI.escape(col.placeholder || `שלב ${index + 1}`)}"
                   aria-label="כותרת עמודה ${index + 1}" ${ctx.canEdit ? '' : 'readonly'}>`}
          </div>
          ${def.rows.map((row) => {
            const cellId = `${col.id}__${row.id}`;
            const notes = (data.cells[cellId] || { notes: [] }).notes;
            return `
              <div class="tt-cell ${row.tall ? 'is-tall' : ''}">
                <span class="tt-cell-label">${UI.escape(row.title)}${row.subtitle ? ` · ${UI.escape(row.subtitle)}` : ''}</span>
                ${notesBoardHtml(def.id, cellId, notes, ctx, opts)}
              </div>`;
          }).join('')}`;
      }).join('');

      return `
        ${componentHeadHtml(def)}
        <div class="tt-scroll">
          <div class="tt-grid" style="--tt-cols: ${def.columns.length}; --tt-rows: ${def.rows.length + 1}">
            <div class="tt-corner"></div>
            ${rowLabels}
            ${columns}
          </div>
        </div>`;
    },
  },

  // ---------- הנחיות ושאלות מנחות בתוך הקנבס ----------
  // רכיב לתצוגה בלבד: הסטודנטים קוראים, ולא כותבים בו.
  // def.text  פסקת הנחיה · def.items  רשימת שאלות או דגשים
  guide: {
    empty: () => ({}),
    render(def) {
      const items = (def.items || []).filter((item) => item.trim());
      return `
        <div class="tc-guide">
          <span class="tc-guide-icon" aria-hidden="true">💡</span>
          <div>
            ${def.title ? `<h3>${UI.escape(def.title)}</h3>` : ''}
            ${def.text ? `<p>${UI.escape(def.text)}</p>` : ''}
            ${items.length ? `<ul>${items.map((item) => `<li>${UI.escape(item)}</li>`).join('')}</ul>` : ''}
          </div>
        </div>`;
    },
  },

  // ---------- תמונה או סקיצה, עם הסבר ----------
  // def.captionPlaceholder  טקסט עזר בשדה ההסבר
  // התוכן: image = התמונה (מוקטנת אוטומטית), caption = ההסבר
  image: {
    empty: () => ({ image: null, caption: '' }),
    render(def, data, ctx) {
      const label = UI.escape(def.title || 'תמונה או סקיצה');
      const picker = (text) => `
        <label class="tc-image-pick">
          <input type="file" accept="image/*" data-role="image-file" data-comp="${def.id}" aria-label="${label}: ${text}">
          <span>${text}</span>
        </label>`;

      return `
        ${componentHeadHtml(def)}
        <div class="tc-image">
          ${data.image
            ? `<img src="${data.image}" alt="${label}">`
            : `<div class="tc-image-empty">
                 <span aria-hidden="true">🖼️</span>
                 ${ctx.canEdit ? picker('+ העלאת תמונה או סקיצה') : '<p class="tc-empty">עוד לא הועלתה תמונה</p>'}
                 ${ctx.canEdit ? '<small>אפשר לצלם סקיצה על נייר ולהעלות אותה. התמונה מוקטנת אוטומטית.</small>' : ''}
               </div>`}
          ${data.image && ctx.canEdit ? `
            <div class="tc-image-tools">
              ${picker('החלפת התמונה')}
              <button class="tc-image-del" data-role="image-del" data-comp="${def.id}">הסרת התמונה</button>
            </div>` : ''}
          <textarea class="tc-caption" data-role="image-caption" data-comp="${def.id}" rows="2"
                    placeholder="${UI.escape(def.captionPlaceholder || 'מה רואים כאן? הסבר קצר')}"
                    aria-label="הסבר לתמונה" ${ctx.canEdit ? '' : 'readonly'}>${UI.escape(data.caption)}</textarea>
        </div>`;
    },
  },
};
