// =========================================================
// מנגנון משוב העמיתים
//
// מנגנון אחד שעובד בשלוש רמות (target.level):
//   'project'  = על הפרויקט כולו
//   'stage'    = על שלב מסוים (target.stage)
//   'artifact' = על תוצר מסוים (target.artifactId)
//
// מה אפשר לעשות:
//   בעלי הפרויקט: לבקש משוב עם שאלה אחת או כמה שאלות, ולהגיב למשובים.
//   עמיתים: לתת משוב על בקשה (לבחור לאילו שאלות להתייחס ולענות על כל אחת בנפרד),
//           לתת משוב כללי ביוזמתם, ולהמשיך את השיח בתגובות.
//
// מבנה הנתונים מתואר ב-data/demo-project.js. ההנחיות ב-data/feedback-guide.js.
// =========================================================

const Feedback = {

  // ---------- עזרים ----------

  // כל שיחות המשוב של פרויקט. אפשר לסנן לפי רמה, שלב ותוצר.
  threadsFor(state, projectId, filter = {}) {
    return state.feedbackThreads.filter((thread) =>
      thread.projectId === projectId &&
      (!filter.level || thread.target.level === filter.level) &&
      (!filter.stage || thread.target.stage === filter.stage) &&
      (!filter.artifactId || thread.target.artifactId === filter.artifactId)
    );
  },

  // מה השיחה מתייחסת אליו, במילים
  contextLabel(state, target) {
    if (target.level === 'stage') {
      const stage = STAGES.find((s) => s.id === target.stage);
      return `על שלב ${target.stage}: ${stage ? stage.name : ''}`;
    }
    if (target.level === 'artifact') {
      const artifact = state.artifacts.find((a) => a.id === target.artifactId);
      return `על התוצר: ${artifact ? artifact.templateSnapshot.name : ''}`;
    }
    return 'על הפרויקט כולו';
  },

  // קישור למקום שהשיחה מתייחסת אליו (שלב או תוצר)
  contextHref(state, target) {
    if (target.level === 'stage') return `stage.html?stage=${target.stage}`;
    if (target.level === 'artifact') {
      const artifact = state.artifacts.find((a) => a.id === target.artifactId);
      if (artifact) return `stage.html?stage=${artifact.stage}&artifact=${artifact.id}`;
    }
    return null;
  },

  contextHtml(state, target) {
    const label = UI.escape(Feedback.contextLabel(state, target));
    const href = Feedback.contextHref(state, target);
    return href
      ? `<a class="fb-context" href="${href}">${label} ←</a>`
      : `<span class="fb-context">${label}</span>`;
  },

  // שורת "מי כתב ומתי"
  byline(state, authorId, date) {
    const user = Store.getUser(state, authorId);
    const name = user ? user.name : 'משתתף/ת';
    return `
      <span class="fb-author">
        <span class="fb-avatar" aria-hidden="true">${UI.escape(UI.initial(name))}</span>
        ${UI.escape(name)}
      </span>
      <span class="fb-date">${UI.formatDateTime(date)}</span>`;
  },

  // האם הכותב הוא מבעלי הפרויקט? (לתגית "תגובת בעלי הפרויקט")
  isOwnerOf(project, userId) {
    return project.ownerIds.includes(userId);
  },

  // ---------- טפסים ----------

  requestFormHtml(contextLabel) {
    return `
      <form class="fb-form" data-form="request" novalidate>
        <h4>בקשת משוב ${UI.escape(contextLabel)}</h4>
        <p class="fb-hint">על מה תרצו לשמוע? שאלה ממוקדת מקבלת משוב ממוקד.</p>
        <ol class="fb-q-inputs">
          ${Feedback.questionInputHtml()}
        </ol>
        <button type="button" class="fb-link" data-fb="add-q">+ שאלה נוספת</button>
        <details class="fb-tips">
          <summary>💡 איך מבקשים משוב טוב?</summary>
          <ul>${FEEDBACK_GUIDE.forAsking.map((t) => `<li>${UI.escape(t)}</li>`).join('')}</ul>
        </details>
        <p class="form-error" role="alert"></p>
        <div class="form-actions">
          <button type="submit" class="btn btn-template btn-compact">שליחת הבקשה</button>
          <button type="button" class="btn btn-outline btn-compact" data-fb="cancel">ביטול</button>
        </div>
      </form>`;
  },

  questionInputHtml() {
    return `
      <li>
        <textarea name="question" rows="2" aria-label="שאלה" placeholder="למשל: האם הפרסונה מרגישה אמינה?"></textarea>
        <button type="button" class="fb-q-remove" data-fb="remove-q" aria-label="הסרת השאלה">×</button>
      </li>`;
  },

  // משוב על בקשה: בוחרים לאילו שאלות להתייחס, ועונים על כל אחת בנפרד
  feedbackFormHtml(thread) {
    return `
      <form class="fb-form" data-form="feedback" data-thread="${thread.id}" novalidate>
        <h4>המשוב שלי</h4>
        <p class="fb-hint">בחרו לאילו שאלות להתייחס. אפשר לענות על אחת, על כמה או על כולן.</p>
        ${thread.request.questions.map((q, i) => `
          <div class="fb-pick">
            <label>
              <input type="checkbox" name="pick" value="${q.id}">
              <span><strong>שאלה ${i + 1}:</strong> ${UI.escape(q.text)}</span>
            </label>
            <textarea name="answer-${q.id}" rows="3" hidden aria-label="התשובה שלי לשאלה ${i + 1}"
                      placeholder="התשובה שלי…"></textarea>
          </div>`).join('')}
        <label class="fb-general-label">הערה כללית <small>(לא חובה)</small>
          <textarea name="general" rows="2"></textarea>
        </label>
        ${Feedback.tipsHtml()}
        <p class="form-error" role="alert"></p>
        <div class="form-actions">
          <button type="submit" class="btn btn-template btn-compact">שליחת המשוב</button>
          <button type="button" class="btn btn-outline btn-compact" data-fb="cancel">ביטול</button>
        </div>
      </form>`;
  },

  // משוב כללי, בלי בקשה
  generalFormHtml(contextLabel) {
    return `
      <form class="fb-form" data-form="general" novalidate>
        <h4>משוב ${UI.escape(contextLabel)}</h4>
        <textarea name="general" rows="4" aria-label="המשוב שלי" placeholder="המשוב שלי…"></textarea>
        ${Feedback.tipsHtml()}
        <p class="form-error" role="alert"></p>
        <div class="form-actions">
          <button type="submit" class="btn btn-template btn-compact">שליחת המשוב</button>
          <button type="button" class="btn btn-outline btn-compact" data-fb="cancel">ביטול</button>
        </div>
      </form>`;
  },

  replyFormHtml(threadId, entryId) {
    return `
      <form class="fb-reply-form" data-form="reply" data-thread="${threadId}" data-entry="${entryId}" novalidate>
        <textarea name="text" rows="2" aria-label="התגובה שלי" placeholder="התגובה שלי…"></textarea>
        <p class="form-error" role="alert"></p>
        <div class="form-actions">
          <button type="submit" class="btn btn-template btn-compact">שליחה</button>
          <button type="button" class="btn btn-outline btn-compact" data-fb="cancel">ביטול</button>
        </div>
      </form>`;
  },

  // שאלות מנחות בתוך טופס המשוב
  tipsHtml() {
    return `
      <details class="fb-tips">
        <summary>💡 שאלות שיכולות לעזור</summary>
        <ul>${FEEDBACK_GUIDE.questions.map((q) => `<li>${UI.escape(q)}</li>`).join('')}</ul>
      </details>`;
  },

  // ההנחיות המלאות למשוב אפקטיבי
  guideHtml() {
    return `
      <div class="fb-guide">
        <p>${UI.escape(FEEDBACK_GUIDE.intro)}</p>
        <h5>כשנותנים משוב</h5>
        <ul>${FEEDBACK_GUIDE.principles.map((t) => `<li>${UI.escape(t)}</li>`).join('')}</ul>
        <h5>שאלות מנחות</h5>
        <ul>${FEEDBACK_GUIDE.questions.map((t) => `<li>${UI.escape(t)}</li>`).join('')}</ul>
        <h5>כשמבקשים משוב</h5>
        <ul>${FEEDBACK_GUIDE.forAsking.map((t) => `<li>${UI.escape(t)}</li>`).join('')}</ul>
      </div>`;
  },

  // ---------- הצגת שיחה ----------

  // משוב אחד של עמית: תשובות לשאלות, הערה כללית, ותגובות מתחתיו
  entryHtml(fb, thread, entry) {
    const { state, project, ui } = fb;
    const questions = thread.request ? thread.request.questions : [];
    const replies = entry.replies || [];

    return `
      <li class="fb-entry">
        <div class="fb-meta">${Feedback.byline(state, entry.authorId, entry.createdAt)}</div>
        ${(entry.answers || []).map((answer) => {
          const index = questions.findIndex((q) => q.id === answer.questionId);
          return `
            <div class="fb-answer">
              <span class="fb-q-ref">${index >= 0 ? `לשאלה ${index + 1}` : 'לשאלה'}</span>
              <p>${UI.escape(answer.text)}</p>
            </div>`;
        }).join('')}
        ${entry.general ? `
          <div class="fb-answer">
            ${(entry.answers || []).length ? '<span class="fb-q-ref">הערה כללית</span>' : ''}
            <p>${UI.escape(entry.general)}</p>
          </div>` : ''}

        ${replies.length ? `
          <ul class="fb-replies">
            ${replies.map((reply) => {
              const byOwner = Feedback.isOwnerOf(project, reply.authorId);
              return `
                <li class="fb-reply ${byOwner ? 'is-owner' : ''}">
                  <div class="fb-meta">
                    ${Feedback.byline(state, reply.authorId, reply.createdAt)}
                    ${byOwner ? '<span class="fb-kind">צוות הפרויקט</span>' : ''}
                  </div>
                  <p>${UI.escape(reply.text)}</p>
                </li>`;
            }).join('')}
          </ul>` : ''}

        ${ui.replyTo === entry.id
          ? Feedback.replyFormHtml(thread.id, entry.id)
          : `<button class="fb-link" data-fb="reply" data-thread="${thread.id}" data-entry="${entry.id}">↩ להגיב</button>`}
      </li>`;
  },

  // בקשת משוב, או משוב כללי, עם השיחה שלה
  threadHtml(fb, thread) {
    const { state, ui } = fb;
    const isPeer = fb.state.session.viewAs === 'peer';
    const open = ui.openThreads.has(thread.id);
    const count = thread.entries.length;

    // משוב כללי (בלי בקשה): המשוב עצמו הוא תוכן השיחה
    if (!thread.request) {
      return `
        <li class="fb-request">
          ${Feedback.contextHtml(state, thread.target)}
          <ul class="fb-entries">${thread.entries.map((e) => Feedback.entryHtml(fb, thread, e)).join('')}</ul>
        </li>`;
    }

    return `
      <li class="fb-request">
        ${Feedback.contextHtml(state, thread.target)}
        <ol class="fb-questions">
          ${thread.request.questions.map((q) => `<li>${UI.escape(q.text)}</li>`).join('')}
        </ol>
        <div class="fb-meta">${Feedback.byline(state, thread.request.authorId, thread.request.createdAt)}</div>

        ${isPeer && ui.feedbackFor !== thread.id
          ? `<button class="btn btn-yellow btn-compact fb-give" data-fb="give" data-thread="${thread.id}">לתת משוב על הבקשה</button>`
          : ''}
        ${ui.feedbackFor === thread.id ? Feedback.feedbackFormHtml(thread) : ''}

        ${count ? `
          <button class="fb-thread-toggle" data-fb="toggle-thread" data-thread="${thread.id}" aria-expanded="${open}">
            💬 ${count} ${count === 1 ? 'משוב' : 'משובים'} · ${open ? 'להסתרת השיחה' : 'לצפייה בשיחה'}
          </button>
          ${open ? `<ul class="fb-entries">${thread.entries.map((e) => Feedback.entryHtml(fb, thread, e)).join('')}</ul>` : ''}
        ` : '<p class="fb-none">עוד אין משובים על הבקשה הזו.</p>'}
      </li>`;
  },

  // ---------- האזור המלא ----------

  // מציג את אזור המשוב. משמש את מסך הפרויקט, את מרחב העבודה של שלב ואת התוצר.
  // options.filter     אילו שיחות להציג (למשל { level: 'stage', stage: 2 }). בלי סינון: הכל.
  // options.target     למה מתייחסות בקשות ומשובים חדשים (למשל { level: 'stage', stage: 2 })
  // options.askLabel   הטקסט על כפתור בקשת המשוב
  // options.showRecent להציג גם "משובים שהתקבלו לאחרונה" (במסך הפרויקט)
  renderPanel(container, state, project, options = {}) {
    const previousUi = container._fb ? container._fb.ui : null;
    container._fb = {
      state,
      project,
      options: { target: { level: 'project' }, askLabel: '+ בקשת משוב', ...options },
      ui: previousUi || { form: null, feedbackFor: null, replyTo: null, openThreads: new Set(), guideOpen: false },
    };
    if (!container.dataset.fbBound) {
      Feedback.bind(container);
      container.dataset.fbBound = 'true';
    }
    Feedback.draw(container);
  },

  draw(container) {
    const fb = container._fb;
    const { state, project, options, ui } = fb;
    const threads = Feedback.threadsFor(state, project.id, options.filter);
    const requests = threads.filter((t) => t.request && t.status === 'open');
    const general = threads.filter((t) => !t.request);
    const isPeer = state.session.viewAs === 'peer';
    const canAsk = Store.canEdit(state, project);
    const targetLabel = Feedback.contextLabel(state, options.target);

    // המשובים האחרונים שהתקבלו, מכל הרמות, מהחדש לישן
    const recent = threads
      .flatMap((thread) => thread.entries.map((entry) => ({ entry, thread })))
      .sort((a, b) => b.entry.createdAt.localeCompare(a.entry.createdAt))
      .slice(0, 3);

    container.innerHTML = `
      <div class="fb-head">
        <h2>משוב עמיתים והתייעצות</h2>
        <p>כל רעיון התחיל כסקיצה. משוב עוזר לו לצמוח.</p>
      </div>

      <div class="fb-actions">
        ${canAsk ? `<button class="btn btn-yellow btn-compact" data-fb="open-request">${UI.escape(options.askLabel)}</button>` : ''}
        ${isPeer ? '<button class="btn btn-yellow btn-compact" data-fb="open-general">לתת משוב</button>' : ''}
      </div>

      ${ui.form === 'request' ? Feedback.requestFormHtml(targetLabel) : ''}
      ${ui.form === 'general' ? Feedback.generalFormHtml(targetLabel) : ''}

      <button class="fb-guide-link" data-fb="toggle-guide" aria-expanded="${ui.guideOpen}">
        💡 הנחיות ושאלות מנחות למשוב אפקטיבי
      </button>
      ${ui.guideOpen ? Feedback.guideHtml() : ''}

      <h3 class="fb-subtitle">בקשות משוב פתוחות <span class="count">${requests.length}</span></h3>
      ${requests.length
        ? `<ul class="fb-requests">${requests.map((t) => Feedback.threadHtml(fb, t)).join('')}</ul>`
        : `<p class="fb-empty">${canAsk
            ? 'אין כרגע בקשות פתוחות. רוצים לשמוע מה אחרים חושבים? אפשר לבקש משוב בכל שלב.'
            : 'אין כרגע בקשות פתוחות. אפשר לתת משוב גם ביוזמתכם.'}</p>`}

      ${general.length ? `
        <h3 class="fb-subtitle">משובים נוספים</h3>
        <ul class="fb-requests">${general.map((t) => Feedback.threadHtml(fb, t)).join('')}</ul>` : ''}

      ${options.showRecent ? `
        <h3 class="fb-subtitle">משובים שהתקבלו לאחרונה</h3>
        ${recent.length
          ? `<ul class="fb-received">${recent.map(({ entry, thread }) => `
              <li>
                ${Feedback.contextHtml(state, thread.target)}
                <p>${UI.escape((entry.answers && entry.answers[0] ? entry.answers[0].text : entry.general) || '')}</p>
                <div class="fb-meta">${Feedback.byline(state, entry.authorId, entry.createdAt)}</div>
              </li>`).join('')}</ul>`
          : '<p class="fb-empty">עוד לא התקבלו משובים.</p>'}` : ''}
    `;
  },

  // ---------- פעולות ----------

  // שמירה. אם נכשלה, מבטלים את השינוי (undo) ומציגים הודעה.
  persist(state, undo) {
    if (Store.save(state)) return true;
    undo();
    showToast('⚠️ השמירה בדפדפן לא הצליחה, והמשוב לא נשמר.');
    return false;
  },

  // הפעולות מוגדרות פעם אחת לכל אזור משוב, ועובדות גם אחרי שהתוכן מתחלף
  bind(container) {
    const closeForms = (ui) => { ui.form = null; ui.feedbackFor = null; ui.replyTo = null; };

    container.addEventListener('click', (event) => {
      const button = event.target.closest('[data-fb]');
      if (!button) return;
      const { ui } = container._fb;
      const action = button.dataset.fb;

      if (action === 'add-q') {
        const list = container.querySelector('.fb-q-inputs');
        list.insertAdjacentHTML('beforeend', Feedback.questionInputHtml());
        list.lastElementChild.querySelector('textarea').focus();
        return;
      }
      if (action === 'remove-q') {
        const list = button.closest('.fb-q-inputs');
        if (list.children.length > 1) button.closest('li').remove();
        else list.querySelector('textarea').value = '';
        return;
      }

      if (action === 'toggle-guide') ui.guideOpen = !ui.guideOpen;
      if (action === 'open-request') { closeForms(ui); ui.form = 'request'; }
      if (action === 'open-general') { closeForms(ui); ui.form = 'general'; }
      if (action === 'cancel') closeForms(ui);
      if (action === 'give') { closeForms(ui); ui.feedbackFor = button.dataset.thread; }
      if (action === 'reply') {
        closeForms(ui);
        ui.replyTo = button.dataset.entry;
        ui.openThreads.add(button.dataset.thread);
      }
      if (action === 'toggle-thread') {
        const id = button.dataset.thread;
        if (ui.openThreads.has(id)) ui.openThreads.delete(id); else ui.openThreads.add(id);
      }

      Feedback.draw(container);
      const field = container.querySelector('.fb-form textarea, .fb-reply-form textarea');
      if (field && ['open-request', 'open-general', 'reply'].includes(action)) field.focus();
      if (action === 'give') container.querySelector('.fb-form').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });

    // סימון שאלה בטופס המשוב פותח את תיבת התשובה שלה
    container.addEventListener('change', (event) => {
      const box = event.target;
      if (box.name !== 'pick') return;
      const answer = box.form.elements[`answer-${box.value}`];
      answer.hidden = !box.checked;
      if (box.checked) answer.focus();
    });

    container.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = event.target;
      const { state, project, options, ui } = container._fb;
      const userId = state.session.userId;
      const error = (text) => { form.querySelector('.form-error').textContent = text; };
      let message = '';

      // בקשת משוב חדשה, עם שאלה אחת או יותר
      if (form.dataset.form === 'request') {
        const questions = [...form.querySelectorAll('textarea[name="question"]')]
          .map((box) => box.value.trim())
          .filter(Boolean);
        if (!questions.length) { error('צריך לכתוב לפחות שאלה אחת.'); return; }
        const thread = {
          id: Store.newId('f'),
          projectId: project.id,
          target: Store.copy(options.target),
          status: 'open',
          request: {
            authorId: userId,
            createdAt: Store.now(),
            questions: questions.map((text) => ({ id: Store.newId('q'), text })),
          },
          entries: [],
        };
        state.feedbackThreads.push(thread);
        if (!Feedback.persist(state, () => state.feedbackThreads.pop())) return;
        message = '✓ בקשת המשוב נשלחה';
      }

      // משוב כללי, בלי בקשה
      if (form.dataset.form === 'general') {
        const text = form.elements.general.value.trim();
        if (!text) { error('צריך לכתוב משהו לפני השליחה.'); return; }
        state.feedbackThreads.push({
          id: Store.newId('f'),
          projectId: project.id,
          target: Store.copy(options.target),
          status: 'open',
          request: null,
          entries: [{ id: Store.newId('fe'), authorId: userId, createdAt: Store.now(), answers: [], general: text, replies: [] }],
        });
        if (!Feedback.persist(state, () => state.feedbackThreads.pop())) return;
        message = '✓ המשוב נשלח. תודה!';
      }

      // משוב על בקשה: תשובה לכל שאלה שנבחרה
      if (form.dataset.form === 'feedback') {
        const thread = state.feedbackThreads.find((t) => t.id === form.dataset.thread);
        const answers = [...form.querySelectorAll('input[name="pick"]:checked')]
          .map((box) => ({ questionId: box.value, text: form.elements[`answer-${box.value}`].value.trim() }))
          .filter((answer) => answer.text);
        const general = form.elements.general.value.trim();
        if (!answers.length && !general) {
          error('בחרו לפחות שאלה אחת וכתבו תשובה, או כתבו הערה כללית.');
          return;
        }
        thread.entries.push({ id: Store.newId('fe'), authorId: userId, createdAt: Store.now(), answers, general, replies: [] });
        if (!Feedback.persist(state, () => thread.entries.pop())) return;
        ui.openThreads.add(thread.id);
        message = '✓ המשוב נשלח. תודה!';
      }

      // תגובה מתחת למשוב (בעלי הפרויקט או עמיתים), להמשך השיח
      if (form.dataset.form === 'reply') {
        const text = form.elements.text.value.trim();
        if (!text) { error('צריך לכתוב תגובה לפני השליחה.'); return; }
        const thread = state.feedbackThreads.find((t) => t.id === form.dataset.thread);
        const entry = thread.entries.find((e) => e.id === form.dataset.entry);
        entry.replies = entry.replies || [];
        entry.replies.push({ id: Store.newId('fr'), authorId: userId, text, createdAt: Store.now() });
        if (!Feedback.persist(state, () => entry.replies.pop())) return;
        message = '✓ התגובה נשלחה';
      }

      closeForms(ui);
      Feedback.draw(container);
      showToast(message);
      if (options.onChange) options.onChange();
    });
  },
};
