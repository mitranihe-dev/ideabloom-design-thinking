// =========================================================
// כלי עזר קטנים לתצוגה, שמשותפים לכל המסכים החדשים
// =========================================================

const UI = {

  // הופך טקסט שהמשתמשים כתבו לטקסט בטוח להצגה בדף,
  // כך שסימנים כמו < או > יוצגו כמו שהם ולא ייקראו כקוד
  escape(text) {
    const div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
  },

  // תאריך בפורמט ישראלי, למשל "18.11.2026"
  formatDate(isoDate) {
    return new Date(isoDate).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric' });
  },

  // תאריך ושעה, למשל "18.11.2026, 09:15"
  formatDateTime(isoDate) {
    const date = new Date(isoDate);
    const time = date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
    return `${UI.formatDate(isoDate)}, ${time}`;
  },

  // מתג "צפייה בתור" בפס גרסת ההדגמה: בעלת הפרויקט או עמית.
  // המעבר נשמר, והדף נטען מחדש בנקודת המבט החדשה.
  mountViewSwitch(state) {
    const box = document.getElementById('view-switch');
    if (!box) return;
    const owner = Store.getUser(state, state.session.ownerUserId);
    const peer = Store.getUser(state, state.session.peerUserId);
    const mode = state.session.viewAs;

    box.innerHTML = `
      <span>צפייה בתור:</span>
      <button data-view="owner" aria-pressed="${mode === 'owner'}">בעלת הפרויקט (${UI.escape(owner.name)})</button>
      <button data-view="peer" aria-pressed="${mode === 'peer'}">עמית (${UI.escape(peer.name)})</button>
    `;
    box.addEventListener('click', (event) => {
      const button = event.target.closest('[data-view]');
      if (!button || button.dataset.view === state.session.viewAs) return;
      Store.setViewAs(state, button.dataset.view);
      Store.save(state);
      location.reload();
    });

    // העיגול בפינה מציג את האות הראשונה של מי שצופה עכשיו
    const current = Store.getUser(state, state.session.userId);
    const avatar = document.querySelector('.site-header .avatar');
    if (avatar && current) avatar.textContent = UI.initial(current.name);

    document.body.classList.toggle('viewing-as-peer', mode === 'peer');
  },

  // האות הראשונה של השם, לעיגול השם
  initial(name) {
    return (name || '?').trim().charAt(0);
  },

  // כפתורים עם data-soon שנוצרו מתוך הקוד (אחרי טעינת הדף) מקבלים כאן
  // את אותה הודעת "יהיה זמין בקרוב". הפונקציה showToast מגיעה מ-script.js.
  bindSoon(container) {
    container.querySelectorAll('[data-soon]').forEach((button) => {
      button.addEventListener('click', () => {
        showToast(`✨ "${button.dataset.soon}" יהיה זמין בקרוב. אנחנו עדיין בונים את הסטודיו!`);
      });
    });
  },
};
