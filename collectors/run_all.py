import clinicaltrials, europepmc, fda, pubmed, rss, translate, uspto, trial_monitor

# A provider outage must never block independent sources.
for module in (clinicaltrials, pubmed, europepmc, fda, rss, uspto, translate, trial_monitor):
    try:
        module.run()
    except Exception as exc:
        print(f"{module.__name__} failed: {type(exc).__name__}: {exc}")
