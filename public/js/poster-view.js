// =========================================================
// תצוגת הצגה של פוסטר (סבב 7ג)
//
// מציגה עותק של תבנית כפוסטר מעוצב, מאותו תוכן שממלאים במצב עבודה.
// המבנה נלקח מהתבנית עצמה (ההגדרה poster בתבנית, ב-data/templates.js):
//   poster.center  מזהה הרכיב שבמרכז (קהל היעד)
//   poster.around  מזהי הרכיבים שסביבו, לפי הסדר: למעלה, ימין, שמאל, למטה משמאל, למטה מימין
// כך שינוי בעורך התבניות מגיע לפוסטר בלי לשנות קוד:
//   - כותרות והנחיות נלקחות מהתבנית.
//   - רכיב שהוסר מהתבנית פשוט לא מוצג, והפוסטר מסתדר מחדש.
//   - רכיב שנוסף בעורך מוצג אוטומטית מתחת לפוסטר.
//   - רכיב תמונה מוצג ככפתור שפותח את התמונה בהגדלה.
//   - רכיב הנחיות לא מוצג בפוסטר.
// הטקסט לא מוקטן ולא נחתך: פוסטר עם הרבה טקסט פשוט נעשה ארוך יותר.
// =========================================================

const PosterView = {

  // האם לתבנית יש תצוגת הצגה?
  supports(template) {
    return Boolean(template && template.poster);
  },

  // סמל קטן לכל מקום סביב המרכז (לפי המקום, לא לפי הרכיב, כדי שכותרות יהיו גמישות)
  ICONS: ['⚡', '💡', '🚀', '🧩', '🏅'],

  // סידור המקומות סביב המרכז, לפי מספר הרכיבים (בעברית, העמודה הראשונה היא הימנית).
  // c = המרכז, p0…p4 = הרכיבים לפי הסדר שבתבנית
  AREAS: {
    0: "'c c c c'",
    1: "'c c p0 p0'",
    2: "'p0 c c p1'",
    3: "'. p0 p0 .' 'p1 c c p2'",
    4: "'p0 c c p1' 'p3 p3 p2 p2'",
    5: "'. p0 p0 .' 'p1 c c p2' 'p4 p4 p3 p3'",
  },

  // ---------- תוכן של רכיב, לקריאה בלבד ----------

  // טקסט: כמה שורות = רשימה, שורה אחת = פסקה
  textHtml(text) {
    const lines = (text || '').split('\n').map((line) => line.replace(/^\s*[•\-*]\s*/, '').trim()).filter(Boolean);
    if (!lines.length) return '';
    if (lines.length === 1) return `<p>${UI.escape(lines[0])}</p>`;
    return `<ul>${lines.map((line) => `<li>${UI.escape(line)}</li>`).join('')}</ul>`;
  },

  notesHtml(notes) {
    const texts = (notes || []).map((n) => (n.text || '').trim()).filter(Boolean);
    return texts.length ? `<ul>${texts.map((t) => `<li>${UI.escape(t)}</li>`).join('')}</ul>` : '';
  },

  // התוכן של רכיב אחד (כל סוג רכיב), או '' אם עוד לא נכתב כלום
  bodyHtml(def, data) {
    if (!data) return '';
    switch (def.type) {
      case 'freeText':
        return PosterView.textHtml(data.text);
      case 'notes':
        return PosterView.notesHtml(data.notes);
      case 'fields': {
        const rows = (def.fields || [])
          .filter((f) => (data.values || {})[f.id])
          .map((f) => `<li><strong>${UI.escape(f.label)}:</strong> ${UI.escape(data.values[f.id])}</li>`);
        return rows.length ? `<ul class="poster-plain">${rows.join('')}</ul>` : '';
      }
      case 'matrix':
      case 'table': {
        // אזורים או תאים: הכותרת, ומתחתיה הפתקים שבו
        const places = def.type === 'matrix'
          ? (def.areas || []).map((a) => ({ title: a.title, notes: ((data.areas || {})[a.id] || {}).notes }))
          : (def.columns || []).flatMap((c) => (def.rows || []).map((r) => {
            // כותרת עמודה: קבועה בתבנית, או מה שהסטודנטים כתבו
            const colTitle = def.columnTitles === 'fixed' ? c.title : ((data.columns || {})[c.id] || c.title);
            return {
              title: [colTitle, r.title].filter(Boolean).join(' · '),
              notes: ((data.cells || {})[`${c.id}__${r.id}`] || {}).notes,
            };
          }));
        const parts = places
          .map((p) => ({ title: p.title, html: PosterView.notesHtml(p.notes) }))
          .filter((p) => p.html)
          .map((p) => `<div class="poster-sub"><strong>${UI.escape(p.title || '')}</strong>${p.html}</div>`);
        return parts.join('');
      }
      default:
        return '';
    }
  },

  // ---------- בניית הפוסטר ----------

  // template = מבנה התבנית (ששמור בעותק) · content = התוכן · info = { name, team }
  html(template, content, info) {
    const byId = Object.fromEntries(template.components.map((c) => [c.id, c]));
    const dataOf = (def) => content[def.id];
    const empty = '<p class="poster-empty">עוד לא נכתב</p>';

    // מה במרכז, מה סביבו, ומה מתחת (כל השאר, לפי סדר הקריאה של התבנית)
    const center = byId[template.poster.center] && byId[template.poster.center].type !== 'image'
      ? byId[template.poster.center] : null;
    const around = (template.poster.around || []).map((id) => byId[id])
      .filter((def) => def && def.type !== 'image' && def.type !== 'guide').slice(0, 5);
    const placed = new Set([center, ...around].filter(Boolean).map((d) => d.id));
    const ordered = Layout.readingOrder(Layout.rowsOf(template)).map((id) => byId[id]).filter(Boolean);
    const images = ordered.filter((def) => def.type === 'image' && dataOf(def) && dataOf(def).image);
    const more = ordered.filter((def) => !placed.has(def.id) && def.type !== 'guide' && def.type !== 'image');

    const card = (def, area, icon) => `
      <section class="poster-card" style="grid-area: ${area}">
        <h3>${icon ? `<span class="poster-icon" aria-hidden="true">${icon}</span>` : ''}${UI.escape(def.title || '')}</h3>
        <div class="poster-text">${PosterView.bodyHtml(def, dataOf(def)) || empty}</div>
      </section>`;

    const map = center || around.length ? `
      <div class="poster-map ${center ? '' : 'no-center'}"
           style="--poster-areas: ${center ? PosterView.AREAS[around.length] : 'none'}">
        ${center ? `
          <section class="poster-center" style="grid-area: c">
            <div class="poster-circle">
              <h3><span class="poster-icon" aria-hidden="true">👥</span>${UI.escape(center.title || '')}</h3>
              <div class="poster-text">${PosterView.bodyHtml(center, dataOf(center)) || empty}</div>
            </div>
          </section>` : ''}
        ${around.map((def, i) => card(def, center ? `p${i}` : 'auto', PosterView.ICONS[i])).join('')}
      </div>` : '';

    return `
      <article class="poster" aria-label="פוסטר הפרויקט">
        <header class="poster-head">
          <h2 class="poster-title">${UI.escape(info.name || 'שם הפרויקט')}</h2>
          ${info.team ? `<p class="poster-team">${UI.escape(info.team)}</p>` : ''}
        </header>
        ${map}
        ${more.length ? `
          <div class="poster-more">${more.map((def) => card(def, 'auto', '')).join('')}</div>` : ''}
        ${images.length ? `
          <div class="poster-print-images">
            ${images.map((def) => `
              <figure><img src="${dataOf(def).image}" alt="${UI.escape(def.title || 'המחשה חזותית')}">
                ${dataOf(def).caption ? `<figcaption>${UI.escape(dataOf(def).caption)}</figcaption>` : ''}</figure>`).join('')}
          </div>` : ''}
      </article>`;
  },

  // מציג את הפוסטר בתוך container, עם סרגל כלים: המחשה חזותית, מסך מלא, הדפסה.
  mount(container, template, content, info) {
    const byId = Object.fromEntries(template.components.map((c) => [c.id, c]));
    const images = Layout.readingOrder(Layout.rowsOf(template)).map((id) => byId[id])
      .filter((def) => def && def.type === 'image' && content[def.id] && content[def.id].image);
    const canFullscreen = Boolean(document.fullscreenEnabled && container.requestFullscreen);

    container.innerHTML = `
      <div class="poster-stage">
        <div class="poster-tools">
          ${images.map((def, i) => `
            <button class="btn btn-outline btn-compact" data-poster-zoom="${i}">🖼 ${UI.escape(def.title || 'המחשה חזותית')}</button>`).join('')}
          ${canFullscreen ? '<button class="btn btn-outline btn-compact" data-poster-full>⛶ מסך מלא</button>' : ''}
          <button class="btn btn-outline btn-compact" data-poster-print>🖨 הדפסה / שמירה כ-PDF</button>
        </div>
        ${PosterView.html(template, content, info)}
        <div class="poster-zoom" role="dialog" aria-modal="true" aria-label="המחשה חזותית בהגדלה" hidden>
          <button class="poster-zoom-close" data-poster-zoom-close aria-label="סגירת ההגדלה">✕</button>
          <figure><img alt=""><figcaption></figcaption></figure>
        </div>
      </div>`;

    const stageEl = container.querySelector('.poster-stage');
    const zoom = container.querySelector('.poster-zoom');
    const fullBtn = container.querySelector('[data-poster-full]');

    function openZoom(i) {
      const def = images[i];
      const data = content[def.id];
      zoom.querySelector('img').src = data.image;
      zoom.querySelector('img').alt = def.title || 'המחשה חזותית';
      zoom.querySelector('figcaption').textContent = data.caption || '';
      zoom.hidden = false;
      zoom.querySelector('[data-poster-zoom-close]').focus();
    }
    function closeZoom() {
      if (zoom.hidden) return;
      zoom.hidden = true;
      const back = container.querySelector('[data-poster-zoom]');
      if (back) back.focus();
    }

    container.onclick = (event) => {
      const z = event.target.closest('[data-poster-zoom]');
      if (z) { openZoom(Number(z.dataset.posterZoom)); return; }
      if (event.target.closest('[data-poster-zoom-close]') || event.target === zoom) { closeZoom(); return; }
      if (event.target.closest('[data-poster-full]')) {
        if (document.fullscreenElement) document.exitFullscreen();
        else stageEl.requestFullscreen().catch(() => showToast('לא הצלחנו לעבור למסך מלא בדפדפן הזה.'));
        return;
      }
      if (event.target.closest('[data-poster-print]')) window.print();
    };
    zoom.onkeydown = (event) => { if (event.key === 'Escape') { event.stopPropagation(); closeZoom(); } };

    // הדפסה: מעתיקים את הפוסטר לתחתית הדף, ומדפיסים רק אותו (ראו poster.css).
    // עובד גם בכפתור וגם ב-Cmd+P, כל עוד מצב ההצגה פתוח.
    if (!PosterView.printReady) {
      PosterView.printReady = true;
      window.addEventListener('beforeprint', () => {
        const poster = document.querySelector('.poster-stage .poster');
        if (!poster) return;
        const root = document.createElement('div');
        root.className = 'poster-print-root';
        root.appendChild(poster.cloneNode(true));
        document.body.appendChild(root);
        document.body.classList.add('is-printing-poster');
      });
      window.addEventListener('afterprint', () => {
        document.querySelectorAll('.poster-print-root').forEach((el) => el.remove());
        document.body.classList.remove('is-printing-poster');
      });
    }

    // כיתוב כפתור המסך המלא מתעדכן גם כשיוצאים ב-Esc
    if (fullBtn) {
      document.addEventListener('fullscreenchange', () => {
        fullBtn.textContent = document.fullscreenElement === stageEl ? '✕ יציאה ממסך מלא' : '⛶ מסך מלא';
      });
    }
  },

  // שם הפרויקט ושמות הצוות, מפרטי הפרויקט
  infoFor(state, project) {
    if (!project) return { name: '', team: '' };
    const names = project.ownerIds.map((id) => Store.getUser(state, id)).filter(Boolean).map((u) => u.name);
    return { name: project.name, team: names.join(' · ') };
  },
};
