const clean = (value) => typeof value === "string" ? value.trim() : "";

export function normalizePatentIdentifier(value) {
  const raw = clean(value);
  if (!raw) return null;
  const normalized = raw.toUpperCase().replace(/[\\s-]+/g, "").replace(/[^A-Z0-9]/g, "");
  return normalized || null;
}

export function classifyPatentIdentity(record = {}) {
  const application = normalizePatentIdentifier(record.patent_application_number);
  const publication = normalizePatentIdentifier(record.patent_publication_number);
  const patent = normalizePatentIdentifier(record.patent_number);
  const familyId = normalizePatentIdentifier(record.patent_family_id);
  const familySource = clean(record.patent_family_source).toUpperCase() || null;
  const declaredFamilyType = clean(record.patent_family_type).toUpperCase();
  // EPO OPS bibliographic family-id is specifically a DOCDB simple-family ID.
  // Never infer INPADOC membership from that identifier.
  const familyType = declaredFamilyType === "DOCDB_SIMPLE" || declaredFamilyType === "INPADOC_EXTENDED"
    ? declaredFamilyType
    : familyId && familySource?.includes("EPO OPS")
      ? "DOCDB_SIMPLE"
      : familyId
        ? "source_reported_unspecified"
        : null;
  const publicationCountry = clean(record.publication_country).toUpperCase() || null;

  let identityStatus = "insufficient_identifiers";
  if (familyId) identityStatus = "source_reported_family_id";
  else if (publication) identityStatus = "publication_identifier_only";
  else if (application) identityStatus = "application_identifier_only";
  else if (patent) identityStatus = "patent_identifier_only";

  return {
    application,
    publication,
    patent,
    familyId,
    familySource,
    familyType,
    publicationCountry,
    identityStatus,
    familyIdReported: Boolean(familyId),
    // A source-reported ID is not independently verified by this classifier.
    familyVerified: false,
    requiresFamilyLookup: !familyId || familyType === "source_reported_unspecified",
  };
}

export function groupPatentRecordsByExactIdentity(records = []) {
  const groups = new Map();
  for (const record of records) {
    const identity = classifyPatentIdentity(record);
    // Exact publication/application identifiers are deduplication keys, not family IDs.
    // A bare publication number is not globally unique across patent offices.
    // Require a jurisdiction prefix or an explicit publication_country.
    const publicationJurisdiction = identity.publicationCountry
      || identity.publication?.match(/^([A-Z]{2})/)?.[1]
      || null;
    const applicationJurisdiction = clean(record.application_country).toUpperCase()
      || identity.application?.match(/^([A-Z]{2})/)?.[1]
      || null;
    const patentJurisdiction = clean(record.patent_country).toUpperCase()
      || identity.patent?.match(/^([A-Z]{2})/)?.[1]
      || null;
    const publicationKey = identity.publication && publicationJurisdiction
      ? `publication:${publicationJurisdiction}:${identity.publication}`
      : null;
    const applicationKey = identity.application && applicationJurisdiction
      ? `application:${applicationJurisdiction}:${identity.application}`
      : null;
    const patentKey = identity.patent && patentJurisdiction
      ? `patent:${patentJurisdiction}:${identity.patent}`
      : null;
    const key = publicationKey || applicationKey || patentKey;
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, {
      identityKey: key,
      records: [],
      familyVerified: false,
      groupingMeaning: "exact_identifier_match_only",
      requiresFamilyLookup: true,
    });
    groups.get(key).records.push(record);
  }
  return [...groups.values()];
}

export function summarizePatentFamilyReadiness(records = []) {
  const identities = records.map(classifyPatentIdentity);
  return {
    totalRecords: records.length,
    withPublicationIdentifier: identities.filter(x => x.publication).length,
    withApplicationIdentifier: identities.filter(x => x.application).length,
    withPatentIdentifier: identities.filter(x => x.patent).length,
    withSourceReportedFamilyId: identities.filter(x => x.familyIdReported).length,
    requiringFamilyLookup: identities.filter(x => x.requiresFamilyLookup).length,
    caveat: "Exact identifier matches support record deduplication only. Patent-family membership requires an authoritative family identifier from a trusted patent registry.",
  };
}
