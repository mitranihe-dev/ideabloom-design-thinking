// =========================================================
// פריסת הרכיבים בתבנית: שורות, וארבע פריסות לכל שורה
//
// בהגדרת התבנית אפשר לשמור רשימת שורות (rows). כל שורה:
//   { id, layout, components: [מזהה רכיב, מזהה רכיב] }
//   מקום ריק בשורה נשמר כ-null.
//
// ארבע הפריסות (מימין לשמאל):
//   'full'         רכיב אחד ברוחב מלא
//   'half'         שני רכיבים ברוחב שווה
//   'wide-narrow'  רחב מימין, צר משמאל (2:1)
//   'narrow-wide'  צר מימין, רחב משמאל (1:2)
// בטלפון כל הרכיבים מסתדרים בטור אחד, לפי סדר השורות ומימין לשמאל.
//
// תבנית בלי rows (כמו כל התבניות והתוצרים שנוצרו לפני הפריסות)
// מוצגת כמו קודם: כל רכיב בשורה משלו, ברוחב מלא.
// =========================================================

const LAYOUTS = {
  'full':        { label: 'רכיב אחד ברוחב מלא',  slots: 1, names: ['רוחב מלא'] },
  'half':        { label: 'שני רכיבים שווים',     slots: 2, names: ['ימין', 'שמאל'] },
  'wide-narrow': { label: 'רחב מימין, צר משמאל',  slots: 2, names: ['ימין (רחב)', 'שמאל (צר)'] },
  'narrow-wide': { label: 'צר מימין, רחב משמאל',  slots: 2, names: ['ימין (צר)', 'שמאל (רחב)'] },
};

const Layout = {

  // השורות של התבנית. אם אין, כל רכיב בשורה משלו.
  // רכיב שלא מופיע באף שורה (למשל אחרי עריכה ידנית) נוסף בסוף, ברוחב מלא.
  rowsOf(template) {
    const components = template.components || [];
    const ids = components.map((c) => c.id);
    const rows = (template.rows || [])
      .filter((row) => LAYOUTS[row.layout])
      .map((row) => {
        const slots = LAYOUTS[row.layout].slots;
        const list = (row.components || []).slice(0, slots).map((id) => (ids.includes(id) ? id : null));
        while (list.length < slots) list.push(null);
        return { id: row.id, layout: row.layout, components: list };
      });
    const placed = rows.flatMap((row) => row.components).filter(Boolean);
    components.forEach((c) => {
      if (!placed.includes(c.id)) rows.push({ id: `row-${c.id}`, layout: 'full', components: [c.id] });
    });
    return rows;
  },

  // סדר הקריאה של הרכיבים (גם הסדר בטלפון)
  readingOrder(rows) {
    return rows.flatMap((row) => row.components).filter(Boolean);
  },

  // מסדר את התבנית לשמירה:
  //   שורות ריקות נמחקות, והרשימה components מסודרת לפי סדר הקריאה.
  //   אם כל השורות הן "רכיב אחד ברוחב מלא", לא שומרים rows בכלל
  //   (כך תבנית בלי פריסות נשארת זהה לתבניות הישנות).
  normalize(template) {
    const rows = Layout.rowsOf(template).filter((row) => row.components.some(Boolean));
    const byId = Object.fromEntries((template.components || []).map((c) => [c.id, c]));
    template.components = Layout.readingOrder(rows).map((id) => byId[id]);
    const allFull = rows.every((row) => row.layout === 'full');
    if (allFull) delete template.rows;
    else template.rows = rows;
    return template;
  },
};
