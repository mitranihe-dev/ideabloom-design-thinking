# שרת מקומי לצפייה באפליקציה (IdeaBloom | סטודיו רעיונות)
# מציג את התיקייה public, בדיוק כמו python3 -m http.server,
# ובנוסף אומר לדפדפן לבדוק בכל טעינה אם יש גרסה חדשה של הקובץ (Cache-Control: no-cache),
# כמו שמוגדר ב-firebase.json לאתר החי. כך לא מוצגים דפים וקבצים ישנים.
# הקובץ לא נמצא בתוך public, ולכן לא מתפרסם ב-Firebase.
# הפעלה: python3 local-server.py   (פורט אחר: python3 local-server.py 5501)

import functools
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5500
PUBLIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


handler = functools.partial(NoCacheHandler, directory=PUBLIC)
http.server.ThreadingHTTPServer.allow_reuse_address = True
with http.server.ThreadingHTTPServer(("", PORT), handler) as server:
    print(f"Serving {PUBLIC} on http://localhost:{PORT} (Cache-Control: no-cache)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
