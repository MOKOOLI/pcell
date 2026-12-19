""""Catalog and health checks for the first curated global cell-therapy source set.

A catalogued homepage is not represented as a live feed. Only endpoints that
return parseable RSS/Atom entries are marked connected.
"""
import feedparser
import requests
import json
import os
from io import BytesIO
from zipfile import BadZipFile, ZipFile
from common import conn

def _http_failure_state(status_code):
    # A 429 response proves the endpoint is reachable, but currently rate-limiting us.
    return "reachable" if status_code == 429 else "unreachable"


def _fda_access_challenge(response):
    """Recognize FDA's anti-bot redirect without claiming the data feed is connected."""
    final_url = str(getattr(response, "url", "") or "").casefold()
    body = str(getattr(response, "text", "") or "").casefold()
    return (
        "apology_objects/abuse-detection-apology" in final_url
        or ("abuse detection" in body and "apology" in body)
    )


CREDENTIAL_PROVIDER_MAP = {
    "epo-ops": ("EPO OPS merged ingestion", "EPO OPS OAuth token"),
    "uspto-odp": ("USPTO ODP merged ingestion",),
    "cordis-project-api": ("CORDIS",),
    "fundingdata-api": ("FundingData",),
    "grants-gov-api": ("Grants.gov",),
    "openalex-awards": ("OpenAlex Awards",),
}
CREDENTIAL_ENV_REQUIREMENTS = {
    "epo-ops": (
        ("EPO_OPS_CONSUMER_KEY", "EPO_OPS_CONSUMER_SECRET"),
        "Requires EPO_OPS_CONSUMER_KEY and EPO_OPS_CONSUMER_SECRET; remains catalogued until a credentialed provider run succeeds.",
    ),
    "fundingdata-api": (
        "FUNDINGDATA_API_KEY",
        "Requires FUNDINGDATA_API_KEY; remains catalogued until a successful provider run is recorded.",
    ),
    "uspto-odp": (
        "USPTO_ODP_API_KEY",
        "Requires USPTO_ODP_API_KEY; remains catalogued until a credentialed provider run succeeds.",
    ),
    "openalex": (
        "OPENALEX_API_KEY",
        "Requires a free verified OPENALEX_API_KEY; source is catalogued until a keyed API health check succeeds.",
    ),
    "openalex-awards": (
        "OPENALEX_API_KEY",
        "Requires a free verified OPENALEX_API_KEY; source is catalogued until the key is configured and a real provider run succeeds.",
    ),
}


def _credential_missing_reason(source_key, environ=None):
    requirement = CREDENTIAL_ENV_REQUIREMENTS.get(source_key)
    if not requirement:
        return None
    values = os.environ if environ is None else environ
    required_envs = requirement[0] if isinstance(requirement[0], (tuple, list)) else (requirement[0],)
    missing = [name for name in required_envs if not str(values.get(name, "")).strip()]
    return requirement[1] if missing else None


def _credentialed_provider_result(cur, source_key):
    """Return source status from the latest real provider run, not env-var guesses."""
    providers = CREDENTIAL_PROVIDER_MAP.get(source_key)
    if not providers:
        return None
    cur.execute(
        """
          SELECT status, finished_at, records_seen, error
          FROM provider_runs
          WHERE provider = ANY(%s)
          ORDER BY finished_at DESC
          LIMIT 1
        """,
        (list(providers),),
    )
    row = cur.fetchone()
    if not row:
        return None
    run_status, finished_at, records_seen, error = row
    if run_status == "success":
        state = "connected" if int(records_seen or 0) > 0 else "reachable_empty"
        last_error = None
    else:
        state = "unreachable"
        last_error = error or f"Latest provider run status: {run_status}"
    return state, finished_at, records_seen or 0, last_error


SOURCES = [
    {"key":"biorxiv-cell-biology","name":"bioRxiv Cell Biology","country":"Global","language":"en","kind":"preprint","url":"https://connect.biorxiv.org/biorxiv_xml.php?subject=cell_biology","mode":"rss"},
    {"key":"biorxiv-api","name":"bioRxiv REST API","country":"Global","language":"en","kind":"preprint-api","url":"https://api.biorxiv.org/details/biorxiv/7d/0","mode":"http"},
    {"key":"medrxiv-api","name":"medRxiv REST API","country":"Global","language":"en","kind":"preprint-api","url":"https://api.biorxiv.org/details/medrxiv/7d/0","mode":"http"},
    {"key":"medrxiv-all","name":"medRxiv","country":"Global","language":"en","kind":"preprint","url":"https://connect.medrxiv.org/medrxiv_xml.php?subject=all","mode":"rss"},
    {"key":"nature-news","name":"Nature News","country":"Global","language":"en","kind":"journal-news","url":"https://www.nature.com/nature.rss","mode":"rss"},
    {"key":"google-news-cell-therapy","name":"Google News — Cell Therapy","country":"Global","language":"multi","kind":"news-discovery","url":"https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=%22cell+therapy%22+OR+%22CAR-T%22","mode":"rss"},
    {"key":"google-news-regenerative-medicine","name":"Google News — Regenerative Medicine","country":"Global","language":"multi","kind":"news-discovery","url":"https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=%22regenerative+medicine%22+OR+%22stem+cell+therapy%22","mode":"rss"},
    {"key":"google-news-tcr-nk","name":"Google News — TCR/NK","country":"Global","language":"multi","kind":"news-discovery","url":"https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=%22TCR-T%22+OR+%22NK+cell+therapy%22","mode":"rss"},
    {"key":"google-news-asia-cell-therapy","name":"Google News — Asia Cell Therapy","country":"Asia","language":"multi","kind":"regional-news","url":"https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=%22cell+therapy%22+Japan+OR+China+OR+Korea","mode":"rss"},
    {"key":"clinicaltrialsgov","name":"ClinicalTrials.gov API","country":"United States / Global","language":"en","kind":"registry","url":"https://clinicaltrials.gov/api/v2/studies?format=json&pageSize=1","mode":"http"},
    {"key":"europepmc","name":"Europe PMC REST API","country":"Europe / Global","language":"en","kind":"literature","url":"https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:12345&format=json&pageSize=1","mode":"http"},
    {"key":"pubmed","name":"NCBI PubMed","country":"United States / Global","language":"en","kind":"literature","url":"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=cell+therapy&retmax=1&retmode=json","mode":"http"},
    {"key":"crossref","name":"Crossref REST API","country":"Global","language":"multi","kind":"literature-metadata","url":"https://api.crossref.org/works?query=cell+therapy&rows=1","mode":"http"},
    {"key":"openalex","name":"OpenAlex Works API","country":"Global","language":"multi","kind":"literature-metadata","url":"https://api.openalex.org/works?search=cell+therapy&per-page=1","mode":"http","api_key_env":"OPENALEX_API_KEY"},
    {"key":"openalex-awards","name":"OpenAlex Awards API","country":"Global","language":"multi","kind":"funding-award-api","url":"https://api.openalex.org/awards?search=cell+therapy&per-page=1","mode":"credentialed_api","credential_reason":"Requires a free verified OPENALEX_API_KEY; remains catalogued until a successful provider run."},
    {"key":"fda-cber","name":"FDA CBER","country":"United States","language":"en","kind":"regulator","url":"https://www.fda.gov/vaccines-blood-biologics/cellular-gene-therapy-products/approved-cellular-and-gene-therapy-products","mode":"http"},
    {"key":"fda-purple-book","name":"FDA Purple Book — Licensed Biologics CSV","country":"United States","language":"en","kind":"regulatory-product-catalogue","url":"https://purplebooksearch.fda.gov/downloads","mode":"http"},
    {"key":"fda-openfda","name":"FDA openFDA Drugs@FDA API","country":"United States","language":"en","kind":"regulatory-api","url":"https://api.fda.gov/drug/drugsfda.json?limit=1","mode":"http"},
    {"key":"fda-openfda-label","name":"FDA openFDA Drug Label API","country":"United States","language":"en","kind":"regulatory-label-api","url":"https://api.fda.gov/drug/label.json?limit=1","mode":"http"},
    {"key":"fda-openfda-enforcement","name":"FDA openFDA Drug Enforcement API","country":"United States","language":"en","kind":"regulatory-safety-api","url":"https://api.fda.gov/drug/enforcement.json?limit=1","mode":"http"},
    {"key":"health-canada-dpd","name":"Health Canada Drug Product Database API","country":"Canada","language":"en/fr","kind":"regulatory-product-api","url":"https://health-products.canada.ca/api/drug/drugproduct/?lang=en&type=json","mode":"http"},
    {"key":"health-canada-noc","name":"Health Canada Notice of Compliance API","country":"Canada","language":"en/fr","kind":"regulatory-approval-api","url":"https://health-products.canada.ca/api/notice-of-compliance/noticeofcompliancemain/?lang=en&type=json","mode":"http"},
    {"key":"health-canada-sbd","name":"Health Canada Summary Basis of Decision API","country":"Canada","language":"en/fr","kind":"regulatory-assessment-api","url":"https://health-products.canada.ca/api/summary-report/api/basisdecision/?lang=en&type=json","mode":"http"},
    {"key":"ema-atmp","name":"European Medicines Agency — ATMP","country":"European Union","language":"en","kind":"regulator","url":"https://www.ema.europa.eu/en/human-regulatory-overview/advanced-therapy-medicinal-products-overview","mode":"http"},
    {"key":"ema-article57","name":"European Medicines Agency — Article 57 Product Dataset","country":"European Economic Area","language":"en","kind":"regulatory-product-catalogue","url":"https://www.ema.europa.eu/en/documents/other/article-57-product-data_en.xlsx","mode":"xlsx"},
    {"key":"ema-pms-public-api","name":"European Medicines Agency — Product Management Service Public API (Beta)","country":"European Union","language":"en","kind":"regulatory-product-master-data-api","url":"https://api.pms.ema.europa.eu/public/v1","mode":"manual_only","manual_reason":"EMA public PMS API beta requires registration and Bearer-token authentication. EMA beta terms state it may be used for familiarisation, testing and analytical exploration, but not for business purposes. Catalogue only; do not ingest into PCELL commercial workflows until EMA updates the terms and permitted use is confirmed."},
    {"key":"pmda","name":"Japan PMDA","country":"Japan","language":"en/ja","kind":"regulator","url":"https://www.pmda.go.jp/english/","mode":"http"},
    {"key":"who-ictrp","name":"WHO International Clinical Trials Registry Platform (ICTRP)","country":"Global","language":"multi","kind":"trial-registry-aggregator","url":"https://trialsearch.who.int/","mode":"manual_only","manual_reason":"WHO ICTRP is an aggregator, not a primary registry. Its JSON/XML web service is provided to approved research partners under separate conditions and may involve cost; no PCELL access agreement is recorded. Portal link only; do not crawl or bulk-ingest."},
    {"key":"anzctr","name":"Australian New Zealand Clinical Trials Registry (ANZCTR)","country":"Australia / New Zealand","language":"en","kind":"trial-registry","url":"https://www.anzctr.org.au/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"rebec","name":"Brazilian Clinical Trials Registry (ReBEC)","country":"Brazil","language":"pt/en","kind":"trial-registry","url":"https://www.ensaiosclinicos.gov.br/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"chictr","name":"Chinese Clinical Trial Registry (ChiCTR)","country":"China","language":"zh/en","kind":"trial-registry","url":"https://www.chictr.org.cn/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"cris-korea","name":"Clinical Research Information Service (CRiS)","country":"South Korea","language":"ko/en","kind":"trial-registry","url":"https://cris.nih.go.kr/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"ctis","name":"Clinical Trials Information System (CTIS)","country":"European Union / EEA","language":"multi","kind":"trial-registry","url":"https://euclinicaltrials.eu/","mode":"manual_only","manual_reason":"WHO-recognized primary registry and EU clinical-trial portal. Official portal catalogued; automated access and applicable data-use terms require separate validation."},
    {"key":"ctri","name":"Clinical Trials Registry - India (CTRI)","country":"India","language":"en","kind":"trial-registry","url":"https://ctri.nic.in/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"rpcec","name":"Cuban Public Registry of Clinical Trials (RPCEC)","country":"Cuba","language":"es/en","kind":"trial-registry","url":"https://rpcec.sld.cu/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"eu-ctr","name":"EU Clinical Trials Register (EU-CTR / EudraCT)","country":"European Union","language":"multi","kind":"trial-registry","url":"https://www.clinicaltrialsregister.eu/","mode":"manual_only","manual_reason":"WHO-recognized primary registry for legacy EU trial records. Official portal catalogued; no validated PCELL ingestion connector is configured."},
    {"key":"drks","name":"German Clinical Trials Register (DRKS)","country":"Germany","language":"de/en","kind":"trial-registry","url":"https://www.drks.de/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"irct","name":"Iranian Registry of Clinical Trials (IRCT)","country":"Iran","language":"fa/en","kind":"trial-registry","url":"https://en.irct.ir/","mode":"manual_only","manual_reason":"Official Iranian primary trial registry. No verified public API or commercial bulk-data permission; linked source only until access terms are confirmed."},
    {"key":"isrctn","name":"ISRCTN Registry","country":"United Kingdom / Global","language":"en","kind":"trial-registry","url":"https://www.isrctn.org/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; data licensing and API access must be confirmed before ingestion."},
    {"key":"itmctr","name":"International Traditional Medicine Clinical Trial Registry (ITMCTR)","country":"China / Global","language":"zh/en","kind":"trial-registry","url":"https://itmctr.ccebtcm.org.cn/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"jrct","name":"Japan Registry of Clinical Trials (jRCT)","country":"Japan","language":"ja/en","kind":"trial-registry","url":"https://jrct.mhlw.go.jp/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"lbctr","name":"Lebanese Clinical Trials Registry (LBCTR)","country":"Lebanon","language":"ar/en","kind":"trial-registry","url":"https://lbctr.moph.gov.lb/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"tctr","name":"Thai Clinical Trials Registry (TCTR)","country":"Thailand","language":"th/en","kind":"trial-registry","url":"https://thaiclinicaltrials.org/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"pactr","name":"Pan African Clinical Trial Registry (PACTR)","country":"Africa","language":"en","kind":"trial-registry","url":"https://pactr.samrc.ac.za/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"repec","name":"Peruvian Clinical Trial Registry (REPEC)","country":"Peru","language":"es","kind":"trial-registry","url":"https://ensayosclinicos-repec.ins.gob.pe/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"slctr","name":"Sri Lanka Clinical Trials Registry (SLCTR)","country":"Sri Lanka","language":"en","kind":"trial-registry","url":"https://www.slctr.lk/","mode":"manual_only","manual_reason":"WHO-recognized primary registry. Official portal catalogued; no validated PCELL API or bulk-data permission is configured."},
    {"key":"omon","name":"Overview of Medical Research in the Netherlands (OMON)","country":"Netherlands","language":"nl/en","kind":"trial-registry-data-provider","url":"https://onderzoekmetmensen.nl/en","mode":"manual_only","manual_reason":"Official WHO ICTRP data provider, but not currently listed by WHO as a Primary Registry. OMON includes former NTR, ToetsingOnline, Research Portal and public CTIS records. No validated PCELL API or bulk-data permission is configured; preserve OMON identifiers and source attribution."},
    {"key":"ifda-nfi","name":"Iran FDA National Drug Information Portal (NFI)","country":"Iran","language":"fa","kind":"regulatory-drug-information","url":"https://nfi.ttac.ir/","mode":"manual_only","manual_reason":"Public-facing official drug-information portal; no documented public API verified. Manual source link only; do not scrape or infer regulatory status."},
    {"key":"ifda-irc-list","name":"Iran FDA IRC Official Drug List","country":"Iran","language":"fa","kind":"regulatory-product-list","url":"https://irc.fda.gov.ir/Home/HomePage","mode":"manual_only","manual_reason":"Official public drug-list portal; no documented public API verified. Manual source link only pending permitted machine-readable access."},
    {"key":"google-news-iran-cell-gene-therapy","name":"Google News — Iran Cell & Gene Therapy","country":"Iran","language":"multi","kind":"regional-news-discovery","url":"https://news.google.com/rss/search?hl=en-US&gl=US&ceid=US:en&q=(Iran+OR+Iranian)+(%22cell+therapy%22+OR+%22stem+cell%22+OR+%22CAR-T%22+OR+%22gene+therapy%22+OR+%22regenerative+medicine%22)","mode":"rss"},
    {"key":"google-news-kian-immune-cell","name":"Kian Immune Cell","country":"Iran","language":"multi","kind":"company-intelligence","url":"https://kiacell-immune.com/","mode":"http"},
    {"key":"google-news-megct","name":"Middle East Gene Therapy Company","country":"Iran","language":"multi","kind":"company-intelligence","url":"https://megct.com/en/","mode":"http"},
    {"key":"google-news-taskin-bioregeneration","name":"Taskin Bioregeneration","country":"Iran","language":"multi","kind":"company-intelligence","url":"https://taskinbr.com/","mode":"http"},
    {"key":"google-news-sinacell","name":"Sinacell","country":"Iran","language":"multi","kind":"company-intelligence","url":"https://www.sinacellco.com/","mode":"http"},
    {"key":"google-news-royan-research","name":"Royan Institute — Cell & Gene Research","country":"Iran","language":"multi","kind":"research-center-intelligence","url":"https://www.royan.org/en/","mode":"http"},
    {"key":"google-news-insf-biotech-funding","name":"INSF — Biotechnology & Stem Cell Funding","country":"Iran","language":"fa/en","kind":"grant-discovery","url":"https://insf.org/fa","mode":"http"},
    {"key":"wipo-patentscope","name":"WIPO PATENTSCOPE (manual search only)","country":"Global","language":"multi","kind":"patents","url":"https://patentscope.wipo.int/","mode":"manual_only"},
    {"key":"epo-ops","name":"EPO Open Patent Services (credentialed API)","country":"Europe / Global","language":"en","kind":"patents","url":"https://ops.epo.org/3.2/rest-services/published-data/search/biblio","mode":"credentialed_api"},
    {"key":"uspto-odp","name":"USPTO Open Data Portal (credentialed API)","country":"United States","language":"en","kind":"patents","url":"https://api.uspto.gov/api/v1/patent/applications/search","mode":"credentialed_api","credential_reason":"Requires USPTO_ODP_API_KEY; remains catalogued until a credentialed provider run succeeds."},
    {"key":"asgct-events","name":"ASGCT Official Events Calendar","country":"United States / Global","language":"en","kind":"official-events","url":"https://www.asgct.org/events","mode":"http"},
    {"key":"isct-events","name":"ISCT Official Events Calendar","country":"Global","language":"en","kind":"official-events","url":"https://www.isctglobal.org/education/upcoming-events1","mode":"http"},
    {"key":"esgct-events","name":"ESGCT Official Events Calendar","country":"Europe / Global","language":"en","kind":"official-events","url":"https://www.esgct.eu/","mode":"http"},
    {"key":"isscr-events","name":"ISSCR Official Events Calendar","country":"Global","language":"en","kind":"official-events","url":"https://www.isscr.org/upcoming-events","mode":"http"},
    {"key":"youtube-asgct","name":"ASGCT Official Public Video Channel","country":"United States / Global","language":"en","kind":"official-video-feed","url":"https://www.youtube.com/feeds/videos.xml?channel_id=UCqBoSnKcP997h96ExhjKPbw","mode":"rss"},
    {"key":"youtube-isscr","name":"ISSCR Official Public Video Channel","country":"Global","language":"en","kind":"official-video-feed","url":"https://www.youtube.com/feeds/videos.xml?channel_id=UC9ITtSxc8IyMiUVLh2NuD9w","mode":"rss"},
    {"key":"youtube-esgct","name":"ESGCT Official Public Video Channel","country":"Europe / Global","language":"en","kind":"official-video-feed","url":"https://www.youtube.com/feeds/videos.xml?channel_id=UCqEZcFPv1nzdMzLWg7HXmtQ","mode":"rss"},
    {"key":"ebmt-events","name":"EBMT Official Events Calendar","country":"Europe / Global","language":"en","kind":"official-events","url":"https://www.ebmt.org/events","mode":"http"},
    {"key":"bio-events","name":"BIO Official Events Calendar","country":"United States / Global","language":"en","kind":"official-events","url":"https://www.bio.org/events","mode":"http"},
    {"key":"fundingdata-api","name":"FundingData API (cited rounds and capital events)","country":"Global","language":"en","kind":"funding-investors-api","url":"https://fundingdata.com/v1/rounds","mode":"credentialed_api"},
    {"key":"grants-gov-api","name":"Grants.gov Applicant REST API (search2 + fetchOpportunity)","country":"United States","language":"en","kind":"public-grant-opportunities","url":"https://api.grants.gov/v1/api/search2","mode":"post_json"},
    {"key":"euraxess-jobs-rss","name":"EURAXESS Official Research Jobs RSS","country":"Europe / Global","language":"en","kind":"research-jobs-opportunities","url":"https://euraxess.ec.europa.eu/job-feed","mode":"rss"},
    {"key":"nih-reporter-api","name":"NIH RePORTER Projects API v2","country":"United States / Global","language":"en","kind":"awarded-research-funding","url":"https://api.reporter.nih.gov/v2/projects/search","mode":"post_json_nih"},
    {"key":"europepmc-grist","name":"Europe PMC GRIST Grants API","country":"Europe / Global","language":"en","kind":"awarded-research-funding","url":"https://www.ebi.ac.uk/europepmc/GristAPI/rest/get/query=cell%20therapy&format=json","mode":"http"},
    {"key":"ncbi-gene-api","name":"NCBI Gene E-utilities","country":"United States / Global","language":"en","kind":"gene-knowledgebase","url":"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=gene&term=CD19%5BGene%20Name%5D%20AND%20Homo%20sapiens%5BOrganism%5D&retmode=json&retmax=1","mode":"http"},
    {"key":"uniprot-rest","name":"UniProtKB REST API","country":"Global","language":"en","kind":"protein-knowledgebase","url":"https://rest.uniprot.org/uniprotkb/search?query=gene_exact%3ACD19%20AND%20organism_id%3A9606%20AND%20reviewed%3Atrue&format=json&size=1","mode":"http"},
    {"key":"reactome-content-service","name":"Reactome Content Service","country":"Global","language":"en","kind":"pathway-knowledgebase","url":"https://reactome.org/ContentService/data/mapping/UniProt/P15391/pathways?species=9606","mode":"http"},
    {"key":"rcsb-pdb-data-api","name":"RCSB PDB Search and Data APIs","country":"Global","language":"en","kind":"protein-structure-knowledgebase","url":"https://data.rcsb.org/rest/v1/core/entry/6AL5","mode":"http"},
    {"key":"open-targets-platform","name":"Open Targets Platform GraphQL API","country":"Global","language":"en","kind":"target-disease-knowledgebase","url":"https://api.platform.opentargets.org/api/v4/graphql","mode":"post_json_opentargets"},
    {"key":"eu-funding-tenders-api","name":"European Commission Funding & Tenders public Search API","country":"European Union","language":"en","kind":"public-grant-opportunities","url":"https://api.tech.ec.europa.eu/search-api/prod/rest/search","mode":"post_multipart_eu"},
    {"key":"cordis-project-api","name":"European Commission CORDIS Data Extraction API","country":"European Union / Global","language":"en","kind":"eu-funded-cgt-projects","url":"https://cordis.europa.eu/api/dataextractions/getExtraction","mode":"manual_only","manual_reason":"The collector uses CORDIS asynchronous data-extraction tasks and requires CORDIS_API_KEY. The source-health checker does not submit extraction jobs; catalogued until a non-invasive credentialed health probe is implemented."},
]

def run():
    with conn() as db, db.cursor() as cur:
        for s in SOURCES:
            cur.execute("""
              INSERT INTO intelligence_sources
                (source_key,name,country,language,source_kind,endpoint,access_mode)
              VALUES (%s,%s,%s,%s,%s,%s,%s)
              ON CONFLICT (source_key) DO UPDATE SET
                name=EXCLUDED.name,country=EXCLUDED.country,language=EXCLUDED.language,
                source_kind=EXCLUDED.source_kind,endpoint=EXCLUDED.endpoint,
                access_mode=EXCLUDED.access_mode,updated_at=now()
            """, (s["key"],s["name"],s["country"],s["language"],s["kind"],s["url"],s["mode"]))
    checked = connected = 0
    for s in SOURCES:
        status, entries, error, state = None, 0, None, "unreachable"
        credential_requirement = CREDENTIAL_ENV_REQUIREMENTS.get(s["key"])
        missing_credential = _credential_missing_reason(s["key"])
        if missing_credential:
            error = missing_credential
            with conn() as db, db.cursor() as cur:
                cur.execute("""
                  UPDATE intelligence_sources SET connection_status='catalogued',
                    last_checked_at=now(), http_status=NULL, entries_seen=0,
                    last_error=%s, updated_at=now()
                  WHERE source_key=%s
                """, (error, s["key"]))
            checked += 1
            print(f"source-health {s['key']}: catalogued; credential_missing={credential_requirement[0]}")
            continue
        if s["key"] in CREDENTIAL_PROVIDER_MAP:
            with conn() as db, db.cursor() as cur:
                provider_result = _credentialed_provider_result(cur, s["key"])
                if provider_result:
                    state, checked_at, entries, error = provider_result
                    cur.execute("""
                      UPDATE intelligence_sources SET connection_status=%s,
                        last_checked_at=%s,
                        last_success_at=CASE WHEN %s IN ('connected','reachable_empty') THEN %s ELSE last_success_at END,
                        http_status=NULL, entries_seen=%s, last_error=%s, updated_at=now()
                      WHERE source_key=%s
                    """, (state, checked_at, state, checked_at, entries, error, s["key"]))
                    checked += 1
                    if state in ("connected", "reachable", "reachable_empty"):
                        connected += 1
                    print(f"source-health {s['key']}: {state}; provider_run={checked_at}; entries={entries}; error={error or '-'}")
                    continue

        if s["mode"] in ("manual_only", "credentialed_api"):
            error = (
                s.get("manual_reason", "Manual source; automated ingestion is not enabled pending documented access terms")
                if s["mode"] == "manual_only"
                else s.get("credential_reason", "Credentialed API; no provider run recorded yet")
            )
            with conn() as db, db.cursor() as cur:
                cur.execute("""
                  UPDATE intelligence_sources SET connection_status='catalogued',
                    last_checked_at=now(), http_status=NULL, entries_seen=0,
                    last_error=%s, updated_at=now()
                  WHERE source_key=%s
                """, (error, s["key"]))
            checked += 1
            print(f"source-health {s['key']}: catalogued; automated_probe=skipped; note={error}")
            continue
        response = None
        try:
            headers = {"User-Agent":"PCELL-Global-Intelligence/1.1", "Accept":"application/json"}
            if s["mode"] == "post_json":
                response = requests.post(
                    s["url"], json={"rows": 1, "keyword": "cell therapy", "oppStatuses": "posted"},
                    timeout=18, headers=headers,
                )
            elif s["mode"] == "post_json_nih":
                response = requests.post(
                    s["url"],
                    json={
                        "criteria": {
                            "advanced_text_search": {
                                "operator": "and",
                                "search_field": "all",
                                "search_text": "cell therapy",
                            },
                            "fiscal_years": [],
                            "include_active_projects": True,
                        },
                        "offset": 0,
                        "limit": 1,
                    },
                    timeout=18, headers=headers,
                )
            elif s["mode"] == "post_json_opentargets":
                response = requests.post(
                    s["url"],
                    json={"query": '{ search(queryString: "CD19") { hits { id } } }'},
                    timeout=18, headers={**headers, "Content-Type":"application/json"},
                )
            elif s["mode"] == "post_multipart_eu":
                query = {"bool": {"must": [
                    {"terms": {"type": ["1", "2", "8"]}},
                    {"terms": {"status": ["31094501", "31094503"]}},
                ]}}
                response = requests.post(
                    s["url"],
                    params={"apiKey":"SEDIA","text":"cell therapy","pageSize":"1","pageNumber":"1"},
                    files={
                        "query": ("query.json", json.dumps(query), "application/json"),
                        "languages": ("languages.json", json.dumps(["en"]), "application/json"),
                        "displayLanguage": (None, "en"),
                    },
                    timeout=18,
                    headers={**headers,"Referer":"https://ec.europa.eu/info/funding-tenders/opportunities/portal/","Origin":"https://ec.europa.eu"},
                )
            else:
                api_key_params = {}
                if s.get("api_key_env"):
                    configured_key = os.getenv(s["api_key_env"], "").strip()
                    if configured_key:
                        api_key_params["api_key"] = configured_key
                response = requests.get(
                    s["url"], params=api_key_params or None, timeout=18, headers=headers
                )
            status = response.status_code
            response.raise_for_status()
            if s["mode"] == "xlsx":
                try:
                    with ZipFile(BytesIO(response.content)) as workbook:
                        names = set(workbook.namelist())
                        if "xl/workbook.xml" not in names:
                            raise ValueError("XLSX package is missing xl/workbook.xml")
                        worksheets = [name for name in names if name.startswith("xl/worksheets/sheet") and name.endswith(".xml")]
                        if not worksheets:
                            raise ValueError("XLSX package contains no worksheet XML")
                        state = "reachable"
                        entries = 0  # Workbook sheets are not counted as ingested records.
                except BadZipFile as exc:
                    raise ValueError("EMA endpoint did not return a valid XLSX package") from exc
            elif s["mode"] == "rss":
                parsed = feedparser.parse(response.content)
                entries = len(parsed.entries)
                if parsed.bozo and not entries:
                    raise ValueError("RSS/Atom parse failed")
                state = "connected" if entries else "reachable_empty"
            elif s["mode"] == "post_json":
                payload = response.json()
                if not isinstance(payload, dict) or payload.get("errorcode", 0) not in (0, "0", None):
                    raise ValueError("Grants.gov returned an unsuccessful API response")
                entries = len((payload.get("data") or {}).get("oppHits") or [])
                state = "reachable" if entries else "reachable_empty"
            elif s["mode"] == "post_json_nih":
                payload = response.json()
                entries = len(payload.get("results") or [])
                state = "reachable" if entries else "reachable_empty"
            elif s["mode"] == "post_json_opentargets":
                payload = response.json()
                if payload.get("errors"):
                    raise ValueError("Open Targets GraphQL returned errors")
                entries = len(((payload.get("data") or {}).get("search") or {}).get("hits") or [])
                state = "reachable" if entries else "reachable_empty"
            elif s["mode"] == "post_multipart_eu":
                payload = response.json()
                if not isinstance(payload, dict) or "results" not in payload:
                    raise ValueError("EU Funding & Tenders returned an unexpected response")
                entries = len(payload.get("results") or [])
                state = "reachable" if entries else "reachable_empty"
            else:
                state = "reachable"
        except Exception as exc:
            error = f"{type(exc).__name__}: {str(exc)[:450]}"
            # FDA may redirect automated clients to its abuse-detection apology page.
            # That proves the official host was reached, but does not verify data access.
            if s["key"] == "fda-cber" and response is not None and _fda_access_challenge(response):
                state = "reachable"
                error = (
                    "FDA automated-access challenge detected after redirect; "
                    "official source host is reachable, but product-list ingestion is not verified."
                )
            else:
                # HTTP 429 means the endpoint is reachable but currently rate-limiting us.
                state = _http_failure_state(status)
                if state == "reachable":
                    error = f"Rate limited (HTTP 429); endpoint is reachable: {str(exc)[:350]}"
        if state in ("connected", "reachable", "reachable_empty"):
            connected += 1
        with conn() as db, db.cursor() as cur:
            cur.execute("""
              UPDATE intelligence_sources SET connection_status=%s,
                last_checked_at=now(),
                last_success_at=CASE WHEN %s IN ('connected','reachable','reachable_empty') THEN now() ELSE last_success_at END,
                http_status=%s,entries_seen=%s,last_error=%s,updated_at=now()
              WHERE source_key=%s
            """, (state,state,status,entries,error,s["key"]))
        checked += 1
        print(f"source-health {s['key']}: {state}; http={status}; entries={entries}; error={error or '-'}")
    print(f"source registry: {checked} checked; {connected} reachable; {len(SOURCES)} catalogued")

if __name__ == "__main__":
    run()
