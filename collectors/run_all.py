import clinicaltrials, europepmc, patents, pubmed, rss, translate

# Isolate source failures so one upstream outage does not stop all ingestion.
for module in (clinicaltrials, europepmc, patents, pubmed, rss, translate):
    try:
        module.run()
    except Exception as exc:
        print(f"{module.__name__} failed: {type(exc).__name__}: {exc}")
