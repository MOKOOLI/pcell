import clinicaltrials, europepmc, fda, pubmed, rss, translate

# A provider outage must never block the other independent data sources.
for module in (clinicaltrials, pubmed, europepmc, fda, rss, translate):
    try:
        module.run()
    except Exception as exc:
        print(f"{module.__name__} failed: {type(exc).__name__}: {exc}")
