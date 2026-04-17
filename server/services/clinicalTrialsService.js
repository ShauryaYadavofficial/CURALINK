// server/services/clinicalTrialsService.js
import axios from "axios";

export async function fetchClinicalTrials(disease, query, pageSize = 50) {
  const searchTerm = `${disease} ${query}`.trim();

  const res = await axios.get(
    "https://clinicaltrials.gov/api/v2/studies",
    {
      params: {
        "query.cond": disease,
        "query.term": query,
        "filter.overallStatus": "RECRUITING,ACTIVE_NOT_RECRUITING,COMPLETED",
        pageSize,
        format: "json",
      },
    }
  );

  const studies = res.data?.studies ?? [];

  return studies.map((s) => {
    const proto = s.protocolSection;
    const id = proto?.identificationModule;
    const status = proto?.statusModule;
    const eligibility = proto?.eligibilityModule;
    const contacts =
      proto?.contactsLocationsModule?.centralContacts?.[0];
    const locations =
      proto?.contactsLocationsModule?.locations ?? [];

    return {
      title: id?.briefTitle ?? "No title",
      nctId: id?.nctId ?? "",
      status: status?.overallStatus ?? "Unknown",
      phase: proto?.designModule?.phases?.[0] ?? "N/A",
      eligibility: eligibility?.eligibilityCriteria ?? "Not specified",
      minAge: eligibility?.minimumAge ?? "N/A",
      maxAge: eligibility?.maximumAge ?? "N/A",
      location: locations
        .slice(0, 3)
        .map((l) => `${l.city ?? ""}, ${l.country ?? ""}`)
        .join(" | "),
      contact: contacts
        ? `${contacts.name ?? ""} — ${contacts.email ?? ""}`
        : "Not listed",
      url: `https://clinicaltrials.gov/study/${id?.nctId}`,
    };
  });
}