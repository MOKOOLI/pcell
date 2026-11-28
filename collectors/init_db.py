from common import conn
with conn() as c, c.cursor() as cur:
    cur.execute(open("../db/schema.sql", encoding="utf-8").read())
print("schema ready")
