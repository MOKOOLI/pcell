import clinicaltrials, pubmed, rss, translate
for m in (clinicaltrials, pubmed, rss, translate):
    try:
        m.run()
    except Exception as e:
        print(m.__name__, "failed:", e)
