import { model, ErrorStatus } from "@/model.js";
import { API_LAST_CBOM_URL, API_SEARCH_CBOM_URL, API_CHECK_POLICY, API_CHECK_POLICY_NAME } from "@/app.config";
import { checkValidComplianceResults, createLocalComplianceReport, isViewerOnly } from "@/helpers.js";


// Incremented on every list request so a slow, stale response can't overwrite a newer one.
let lastCbomsRequestId = 0;

function loadCbomList(apiUrl, onLoaded) {
  const requestId = ++lastCbomsRequestId;
  model.lastCbomsLoading = true;
  fetchDataFromApi(apiUrl, null)
    .then((jsonData) => {
      if (requestId !== lastCbomsRequestId) return;
      model.lastCboms = Array.isArray(jsonData) ? jsonData : [];
      model.lastCbomsLoading = false;
      onLoaded(model.lastCboms);
    })
    .catch((error) => {
      if (requestId !== lastCbomsRequestId) return;
      console.error("Error:", error.message);
      model.lastCboms = [];
      model.lastCbomsLoading = false;
      model.addError(ErrorStatus.NoConnection);
    });
}

export function fetchLastCboms(number) {
  loadCbomList(`${API_LAST_CBOM_URL}/${number}`, (cboms) => {
    if (cboms.length === 0) {
      model.addError(ErrorStatus.EmptyDatabase);
    }
  });
}

// Search stored CBOMs whose project identifier (PURL) starts with `prefix`.
// An empty prefix falls back to the plain "most recent" list.
export function searchCboms(prefix, number) {
  const trimmed = (prefix || "").trim();
  if (trimmed === "") {
    fetchLastCboms(number);
    return;
  }
  const url = new URL(API_SEARCH_CBOM_URL);
  url.searchParams.set("prefix", trimmed);
  url.searchParams.set("limit", number);
  loadCbomList(url.toString(), () => {});
}

function getLocalComplianceReport(cbom) {
  let jsonDataLocal = createLocalComplianceReport(cbom);
  if (checkValidComplianceResults(jsonDataLocal)) {
    model.policyCheckResult = jsonDataLocal;
  } else {
    model.policyCheckResult = { error: true };
  }
}

function getRemoteComplianceReport(cbom, policyIdentifier = API_CHECK_POLICY_NAME) {
  const apiUrl = `${API_CHECK_POLICY}?policyIdentifier=${policyIdentifier}`;

  // Create the request options
  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(cbom),
  };

  // Make the POST request
  fetchDataFromApi(apiUrl, requestOptions)
    .then((jsonData) => {
      if (checkValidComplianceResults(jsonData)) {
        model.policyCheckResult = jsonData;
      } else {
        // An error occured in the backend compliance service, we use the local compliance service instead
        console.warn("Using the local compliance report instead of the remote one")
        model.addError(ErrorStatus.FallBackLocalComplianceReport)
        getLocalComplianceReport(cbom)
      }
    })
    .catch(() => {
      console.warn("Using the local compliance report instead of the remote one")
      model.addError(ErrorStatus.FallBackLocalComplianceReport)
      getLocalComplianceReport(cbom)
    });
}

export function getComplianceReport(cbom, policyIdentifier = API_CHECK_POLICY_NAME) {
  if (isViewerOnly()) {
    getLocalComplianceReport(cbom)
  } else {
    getRemoteComplianceReport(cbom, policyIdentifier)
  }
}

function fetchDataFromApi(apiUrl, requestOptions) {
  let fetchPromise;
  if (requestOptions === null) {
    fetchPromise = fetch(apiUrl);
  } else {
    fetchPromise = fetch(apiUrl, requestOptions);
  }
  return fetchPromise
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      // console.log(`Received data from ${apiUrl}:`, data)
      return data;
    })
    .catch((error) => {
      // Handle errors during the fetch
      console.error("Error during request:", error.message);
      throw error;
    });
}
