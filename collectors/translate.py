from deep_translator import GoogleTranslator
from common import conn

def tr(t):
    return GoogleTranslator(source="en", target="fa").translate(t[:4500]) if t else None

def run(limit=60):
    with conn() as c, c.cursor() as cur:
        cur.execute("SELECT id,title_en,summary_en FROM news_items WHERE NOT is_translated ORDER BY published_at DESC NULLS LAST LIMIT %s", (limit,))
        n = 0
        for i, t, s in cur.fetchall():
            try:
                cur.execute("UPDATE news_items SET title_fa=%s, summary_fa=%s, is_translated=TRUE WHERE id=%s", (tr(t), tr(s), i))
                c.commit(); n += 1
            except Exception as ex:
                print("translate fail", i, ex)
    print("translated:", n)
