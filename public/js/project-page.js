// =========================================================
// מסך הפרויקט: מפעיל את שלושת האזורים
//   א. פרטי הפרויקט (תצוגה + עריכה)
//   ב. משוב עמיתים והתייעצות (הקוד עצמו ב-feedback.js)
//   ג. מסע הפרויקט שלנו (6 כרטיסיות)
// =========================================================

let state = Store.load();
let project = Store.getMyProject(state);
const library = Library.load();   // ספריית התבניות של המנחה (template-library.js)

const detailsBox  = document.getElementById('project-details');
const feedbackBox = document.getElementById('feedback-panel');
const journeyBox  = document.getElementById('journey-cards');

// ---------- א. פרטי הפרויקט: תצוגה ----------

function renderDetails() {
  const members = project.ownerIds.map((id) => Store.getUser(state, id));
  const stage = STAGES.find((s) => s.id === project.currentStage);

  detailsBox.innerHTML = `
    <div class="details-top">
      <span class="current-chip">השלב הנוכחי: ${stage.id}. ${UI.escape(stage.name)}</span>
      ${Store.canEdit(state, project)
        ? '<button class="btn btn-outline btn-compact" id="edit-btn">✏️ עריכת פרטי הפרויקט</button>'
        : ''}
    </div>

    <h1 class="project-name">${UI.escape(project.name)}</h1>
    <p class="project-desc">${UI.escape(project.description)}</p>

    <div class="challenge-box">
      <span class="label">האתגר שלנו</span>
      <p>${UI.escape(project.challenge)}</p>
    </div>

    <div class="team">
      <span class="label">${members.length > 1 ? 'הצוות' : 'בעלת/בעל הפרויקט'}</span>
      <ul class="team-list">
        ${members.map((user) => `
          <li><span class="author-avatar a1" aria-hidden="true">${UI.escape(UI.initial(user.name))}</span>${UI.escape(user.name)}</li>
        `).join('')}
      </ul>
    </div>
  `;

  const editButton = document.getElementById('edit-btn');
  if (editButton) editButton.addEventListener('click', renderEditForm);
}

// ---------- א. פרטי הפרויקט: עריכה ----------

function renderEditForm() {
  const [first, second] = project.ownerIds.map((id) => Store.getUser(state, id));

  detailsBox.innerHTML = `
    <form class="edit-form" id="edit-form" novalidate>
      <h2>עריכת פרטי הפרויקט</h2>

      <label>שם הפרויקט
        <input name="name" required value="${UI.escape(project.name)}">
      </label>

      <label>תיאור קצר
        <textarea name="description" rows="3">${UI.escape(project.description)}</textarea>
      </label>

      <label>האתגר המרכזי שהפרויקט מבקש לפתור
        <textarea name="challenge" rows="3">${UI.escape(project.challenge)}</textarea>
      </label>

      <div class="form-row">
        <label>חברת/חבר צוות
          <input name="member1" required value="${UI.escape(first.name)}">
        </label>
        <label>חברת/חבר צוות נוסף <small>(בפרויקט זוגי)</small>
          <input name="member2" value="${second ? UI.escape(second.name) : ''}">
        </label>
      </div>

      <label>השלב הנוכחי שלנו
        <select name="currentStage">
          ${STAGES.map((s) => `
            <option value="${s.id}" ${s.id === project.currentStage ? 'selected' : ''}>${s.id}. ${UI.escape(s.name)}</option>
          `).join('')}
        </select>
      </label>

      <p class="form-error" id="form-error" role="alert"></p>

      <div class="form-actions">
        <button type="submit" class="btn btn-template">שמירה</button>
        <button type="button" class="btn btn-outline" id="cancel-btn">ביטול</button>
      </div>
    </form>
  `;

  document.getElementById('cancel-btn').addEventListener('click', renderDetails);
  document.getElementById('edit-form').addEventListener('submit', saveDetails);
  detailsBox.querySelector('input[name="name"]').focus();
}

function saveDetails(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const value = (field) => (form.get(field) || '').trim();

  // שדות חובה
  if (!value('name') || !value('member1')) {
    document.getElementById('form-error').textContent = 'צריך למלא לפחות את שם הפרויקט ושם של חבר/ת צוות אחד/ת.';
    return;
  }

  project.name = value('name');
  project.description = value('description');
  project.challenge = value('challenge');
  project.currentStage = Number(form.get('currentStage'));

  // חבר/ת הצוות הראשון/ה
  Store.getUser(state, project.ownerIds[0]).name = value('member1');

  // חבר/ת צוות נוסף/ת: עדכון, הוספה או הסרה מהפרויקט
  const secondId = project.ownerIds[1];
  if (value('member2')) {
    if (secondId) {
      Store.getUser(state, secondId).name = value('member2');
    } else {
      const newUser = { id: Store.newId('u'), name: value('member2'), cohortId: project.cohortId };
      state.users.push(newUser);
      project.ownerIds.push(newUser.id);
    }
  } else if (secondId) {
    project.ownerIds = [project.ownerIds[0]];
  }

  project.updatedAt = Store.now();

  if (!Store.save(state)) {
    showToast('⚠️ השמירה בדפדפן לא הצליחה. השינויים יוצגו עד שתסגרו את הדף.');
  } else {
    showToast('✓ פרטי הפרויקט נשמרו');
  }
  renderAll();
}

// ---------- ג. מסע הפרויקט שלנו ----------

function renderJourney() {
  journeyBox.innerHTML = STAGES.map((stage) => {
    const isCurrent = stage.id === project.currentStage;
    const tools = Library.forStage(library, stage.id);   // התבניות שהסטודנטים רואים, לפי הסדר
    const outputs = Store.countStageOutputs(state, project.id, stage.id);
    const conversations = Feedback.threadsFor(state, project.id, { level: 'stage', stage: stage.id }).length;

    return `
      <li class="stage-card ${isCurrent ? 'is-current' : ''}">
        <div class="stage-card-head">
          <span class="step-num">${stage.id}</span>
          ${isCurrent ? '<span class="step-badge">השלב הנוכחי</span>' : ''}
        </div>
        <h3>${UI.escape(stage.name)}</h3>

        <ul class="stage-tools" aria-label="תבניות וכלים בשלב">
          ${tools.map((t) => `<li>${UI.escape(t.name)}</li>`).join('')}
        </ul>

        <div class="stage-status">
          <span class="${outputs ? 'has-outputs' : ''}">
            ${outputs === 0 ? 'עוד אין תוצרים' : outputs === 1 ? '✓ תוצר אחד' : `✓ ${outputs} תוצרים`}
          </span>
          ${conversations ? `<span>💬 ${conversations} ${conversations === 1 ? 'שיחת משוב' : 'שיחות משוב'}</span>` : ''}
        </div>

        <a class="btn btn-template btn-compact" href="stage.html?stage=${stage.id}">כניסה למרחב העבודה</a>
      </li>`;
  }).join('');

  UI.bindSoon(journeyBox);
}

// ---------- הכל יחד ----------

function renderAll() {
  renderDetails();
  Feedback.renderPanel(feedbackBox, state, project, {
    target: { level: 'project' },
    showRecent: true,
    onChange: renderJourney,   // מספר שיחות המשוב בכרטיסיות המסע מתעדכן
  });
  renderJourney();
}

// כפתור "איפוס ההדגמה" בפס העליון
document.getElementById('reset-demo').addEventListener('click', () => {
  if (!confirm('לאפס את ההדגמה? כל מה ששיניתם יימחק, והפרויקט יחזור לנתוני הדוגמה.')) return;
  state = Store.reset();
  project = Store.getMyProject(state);
  location.reload();   // טוענים מחדש, כדי שגם מתג "צפייה בתור" יחזור להתחלה
});

UI.mountViewSwitch(state);
renderAll();
