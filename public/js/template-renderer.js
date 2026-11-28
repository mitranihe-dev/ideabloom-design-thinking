// =========================================================
// מנוע התבניות
//
// מקבל תוצר (עותק אישי של תבנית) ומציג אותו לפי המבנה ששמור *בתוך התוצר*
// (artifact.templateSnapshot), ולא לפי תבנית המקור. כך שינוי עתידי
// בתבנית המקור לא משנה ולא מוחק תוצרים קיימים.
//
// כאן נמצא גם הקוד שמגיב להקלדה ולחיצות בתוך התבנית ומעדכן את התוכן.
// השמירה עצמה קורית בקוד של המסך (onChange).
// =========================================================

const TemplateRenderer = {

  // ---------- הנחיות ושאלות מנחות ----------
  guidanceHtml(template) {
    const g = template.guidance;
    if (!g) return '';
    return `
      <div class="guidance">
        ${g.intro ? `<p>${UI.escape(g.intro)}</p>` : ''}
        ${g.questions && g.questions.length ? `
          <ul>${g.questions.map((q) => `<li>${UI.escape(q)}</li>`).join('')}</ul>` : ''}
      </div>`;
  },

  // ---------- גישה לתוכן ----------

  // התוכן של רכיב אחד. אם עוד אין, יוצר תוכן ריק.
  dataFor(artifact, def) {
    if (!artifact.content[def.id]) artifact.content[def.id] = Components[def.type].empty();
    return artifact.content[def.id];
  },

  // רשימת הפתקים של רכיב פתקים, של אזור במטריצה, או של תא בטבלה
  notesList(artifact, compId, areaId) {
    const def = artifact.templateSnapshot.components.find((c) => c.id === compId);
    const data = TemplateRenderer.dataFor(artifact, def);
    if (!areaId) return data.notes;
    const places = def.type === 'table' ? data.cells : data.areas;
    if (!places[areaId]) places[areaId] = { notes: [] };
    return places[areaId].notes;
  },

  // מעביר פתק מאזור לאזור (באותו רכיב)
  moveNote(artifact, compId, fromArea, noteId, toArea) {
    if (fromArea === toArea) return false;
    const from = TemplateRenderer.notesList(artifact, compId, fromArea);
    const note = from.find((n) => n.id === noteId);
    if (!note) return false;
    from.splice(from.indexOf(note), 1);
    note.updatedAt = Store.now();
    TemplateRenderer.notesList(artifact, compId, toArea).push(note);
    return true;
  },

  // ---------- הצגה ----------

  // מציג את התוצר בתוך container.
  // options = { canEdit, userId, onChange, trySave }
  //   onChange  נקרא אחרי כל שינוי בתוכן
  //   trySave   (לא חובה) שומר מיד ומחזיר האם הצליח. משמש אחרי העלאת תמונה,
  //             כדי שתמונה שלא נכנסה לזיכרון לא תחסום את שמירת שאר העבודה.
  mount(container, artifact, options) {
    // openMoveNote = הפתק שתפריט "העברה ל…" שלו פתוח כרגע
    const ctx = { canEdit: options.canEdit, content: artifact.content, openMoveNote: null };

    // גובה תיבת טקסט מתאים את עצמו לתוכן
    const fit = (box) => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; };

    // רכיב אחד
    function sectionHtml(def) {
      const component = Components[def.type];
      if (!component) {
        return `<section class="tc"><p class="tc-empty">החלק "${UI.escape(def.title || def.id)}" עוד לא נתמך בגרסה הזו.</p></section>`;
      }
      return `<section class="tc tc-type-${def.type}">${component.render(def, TemplateRenderer.dataFor(artifact, def), ctx)}</section>`;
    }

    function render(focusNoteId) {
      // הרכיבים מוצגים בשורות, לפי הפריסה שבתבנית (template-layout.js).
      // תבנית בלי פריסה: כל רכיב בשורה משלו, ברוחב מלא.
      const template = artifact.templateSnapshot;
      const byId = Object.fromEntries(template.components.map((c) => [c.id, c]));
      container.innerHTML = Layout.rowsOf(template).map((row) => `
        <div class="tc-row tc-row--${row.layout}">
          ${row.components.map((id) => (id ? sectionHtml(byId[id]) : '<div class="tc-slot-empty" aria-hidden="true"></div>')).join('')}
        </div>`).join('');

      container.querySelectorAll('textarea').forEach(fit);
      if (focusNoteId) {
        const box = container.querySelector(`[data-note="${focusNoteId}"][data-role="note"]`);
        if (box) box.focus();
      }
    }

    function findNote(el) {
      const list = TemplateRenderer.notesList(artifact, el.dataset.comp, el.dataset.area);
      return { list, note: list.find((n) => n.id === el.dataset.note) };
    }

    // הקלדה: מעדכנים את התוכן מיד (בלי לבנות את התבנית מחדש)
    container.addEventListener('input', (event) => {
      const el = event.target;
      const role = el.dataset.role;
      if (!role || !options.canEdit) return;

      if (role === 'text') {
        artifact.content[el.dataset.comp].text = el.value;
      } else if (role === 'field') {
        artifact.content[el.dataset.comp].values[el.dataset.field] = el.value;
        // אם השדה מוצג גם במרכז מטריצה (כמו שם הפרסונה), מעדכנים גם שם
        container.querySelectorAll(`[data-center="${el.dataset.comp}.${el.dataset.field}"]`).forEach((span) => {
          span.textContent = el.value.trim() || span.dataset.fallback;
        });
      } else if (role === 'note') {
        const { note } = findNote(el);
        note.text = el.value;
        note.updatedAt = Store.now();
      } else if (role === 'col-title') {
        artifact.content[el.dataset.comp].columns[el.dataset.col] = el.value;
      } else if (role === 'image-caption') {
        artifact.content[el.dataset.comp].caption = el.value;
      } else {
        return;
      }
      if (el.tagName === 'TEXTAREA') fit(el);
      options.onChange();
    });

    // לחיצות: הוספה ומחיקה של פתקים
    container.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-role]');
      if (!button || !options.canEdit) return;

      if (button.dataset.role === 'add-note') {
        const list = TemplateRenderer.notesList(artifact, button.dataset.comp, button.dataset.area);
        const note = {
          id: Store.newId('note'),
          text: '',
          refs: [],          // לשימוש עתידי: הפניות לפריטים בתוצרים אחרים
          createdBy: options.userId,
          createdAt: Store.now(),
          updatedAt: Store.now(),
        };
        list.push(note);
        render(note.id);
        options.onChange();
      }

      if (button.dataset.role === 'del-note') {
        const { list, note } = findNote(button);
        if (note.text.trim() && !confirm('למחוק את הפתק?')) return;
        list.splice(list.indexOf(note), 1);
        render();
        options.onChange();
      }

      // הסרת תמונה
      if (button.dataset.role === 'image-del') {
        if (!confirm('להסיר את התמונה? ההסבר יישאר.')) return;
        artifact.content[button.dataset.comp].image = null;
        render();
        options.onChange();
      }

      // סימון או ביטול סימון של נקודת כאב
      if (button.dataset.role === 'toggle-pain') {
        const { note } = findNote(button);
        note.pain = !note.pain;
        note.updatedAt = Store.now();
        render();
        options.onChange();
      }

      // פתיחה וסגירה של תפריט "העברה ל…"
      if (button.dataset.role === 'move-open') {
        ctx.openMoveNote = ctx.openMoveNote === button.dataset.note ? null : button.dataset.note;
        render();
      }

      // העברה לאזור שנבחר בתפריט
      if (button.dataset.role === 'move-to') {
        ctx.openMoveNote = null;
        const moved = TemplateRenderer.moveNote(artifact, button.dataset.comp, button.dataset.area,
          button.dataset.note, button.dataset.target);
        render();
        if (moved) {
          options.onChange();
          // הדגשה קצרה של הפתק במקום החדש
          const box = container.querySelector(`[data-role="note"][data-note="${button.dataset.note}"]`);
          if (box) {
            box.closest('.tc-note').classList.add('just-moved');
            box.closest('.tc-note').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }
      }
    });

    // ---------- העלאת תמונה או סקיצה ----------
    // התמונה מוקטנת לפני השמירה (UI.shrinkImage), כדי שתיכנס בזיכרון של הדפדפן
    container.addEventListener('change', async (event) => {
      const input = event.target;
      if (input.dataset.role !== 'image-file' || !options.canEdit || !input.files.length) return;
      const file = input.files[0];
      if (!file.type.startsWith('image/')) {
        showToast('אפשר להעלות כאן רק תמונה. מסמכים מוסיפים כקישור במרחב החופשי.');
        return;
      }
      const data = artifact.content[input.dataset.comp];
      const previous = data.image;
      try {
        data.image = await UI.shrinkImage(file);
      } catch (error) {
        showToast('⚠️ לא הצלחנו לקרוא את התמונה. אפשר לנסות קובץ אחר.');
        return;
      }
      // אם הזיכרון של הדפדפן מלא, מחזירים את המצב הקודם, כדי ששאר העבודה תמשיך להישמר
      if (options.trySave && !options.trySave()) {
        data.image = previous;
        render();
        options.trySave();
        showToast('⚠️ התמונה לא נשמרה, כי הזיכרון של הדפדפן מלא. אפשר למחוק תמונות אחרות ולנסות שוב.');
        return;
      }
      render();
      options.onChange();
    });

    // ---------- גרירת פתקים בין אזורים (במחשב) ----------
    let dragged = null;

    container.addEventListener('dragstart', (event) => {
      const handle = event.target.closest && event.target.closest('[data-role="drag"]');
      if (!handle || !options.canEdit) return;
      dragged = { comp: handle.dataset.comp, area: handle.dataset.area, note: handle.dataset.note };
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', handle.dataset.note);
      // תמונת הגרירה היא הפתק כולו, ולא רק הידית
      const li = handle.closest('.tc-note');
      event.dataTransfer.setDragImage(li, 20, 20);
      li.classList.add('is-dragging');
    });

    container.addEventListener('dragover', (event) => {
      const area = dragged && event.target.closest('[data-drop-area]');
      if (!area || area.dataset.dropComp !== dragged.comp) return;
      event.preventDefault();   // מאשר לשחרר כאן
      container.querySelectorAll('.is-drop-target').forEach((a) => a !== area && a.classList.remove('is-drop-target'));
      area.classList.add('is-drop-target');
    });

    container.addEventListener('drop', (event) => {
      const area = dragged && event.target.closest('[data-drop-area]');
      if (!area || area.dataset.dropComp !== dragged.comp) return;
      event.preventDefault();
      const moved = TemplateRenderer.moveNote(artifact, dragged.comp, dragged.area, dragged.note, area.dataset.dropArea);
      dragged = null;
      ctx.openMoveNote = null;
      render();
      if (moved) options.onChange();
    });

    container.addEventListener('dragend', () => {
      dragged = null;
      container.querySelectorAll('.is-drop-target, .is-dragging').forEach((el) => {
        el.classList.remove('is-drop-target', 'is-dragging');
      });
    });

    // פתק שנשאר ריק נמחק כשיוצאים ממנו
    container.addEventListener('focusout', (event) => {
      const el = event.target;
      if (el.dataset.role !== 'note' || !options.canEdit) return;
      const { list, note } = findNote(el);
      if (!note || note.text.trim()) return;
      list.splice(list.indexOf(note), 1);
      el.closest('li').remove();   // בלי לבנות מחדש, כדי לא "לבלוע" את הלחיצה הבאה
      options.onChange();
    });

    render();
  },
};
