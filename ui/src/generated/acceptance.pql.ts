// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface AcceptanceVariables {
  /** `$token: Int!` */
  token: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface AcceptanceData {
  user: string | null;
  acceptance: {
    token: {
      id: number;
      precision: number;
      name: string;
      label: string;
      unrecallable: boolean;
      issued: string;
      retired: string;
      maxIssued: string;
      icon: Uint8Array;
      unfreezable: boolean;
      issuer: string;
      approvesHolders: boolean;
      openToAll: boolean;
      issuerSeesAll: boolean;
      keepsHistory: boolean;
      uncancellable: boolean;
      proxies: number;
      mayProxy: number;
      cancelled: number;
    };
    accepted: boolean;
    standing: string;
    refused: boolean;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(acceptanceArtifact, { scalars })`). */
export const acceptanceArtifact =
  "cHFsYQFEAAAAcAEAARwAAAAAAA4wGAAAgwAQEwAAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0AEgAOAA8AEAARAAEAAgADAAEAAAANKfA19SOTNt8EAAB7ImsiOlsidXNlciIsImFjY2VwdGFuY2UiLCJ0b2tlbiIsImlkIiwicHJlY2lzaW9uIiwibmFtZSIsImxhYmVsIiwidW5yZWNhbGxhYmxlIiwiaXNzdWVkIiwicmV0aXJlZCIsIm1heElzc3VlZCIsImljb24iLCJ1bmZyZWV6YWJsZSIsImlzc3VlciIsImFwcHJvdmVzSG9sZGVycyIsIm9wZW5Ub0FsbCIsImlzc3VlclNlZXNBbGwiLCJrZWVwc0hpc3RvcnkiLCJ1bmNhbmNlbGxhYmxlIiwicHJveGllcyIsIm1heVByb3h5IiwiY2FuY2VsbGVkIiwiYWNjZXB0ZWQiLCJzdGFuZGluZyIsInJlZnVzZWQiXSwidSI6WzAsMSw0LDYsNyw4LDksMTAsMTEsMTIsMTMsMTQsMTUsMTYsMTcsMTgsMTksMjAsMjEsMjIsMjMsMjQsMjUsMjYsMjddLCJwIjpbMiwzLDMsMywzLDMxLDMsMzksMyw0MiwzLDUyLDMsNTcsMyw2MywzLDc2LDMsODMsMyw5MSwzLDEwMSwzLDEwNiwzLDExOCwzLDEyNSwzLDE0MSwzLDE1MSwzLDE2NSwzLDE3OCwzLDE5MiwzLDIwMCwzLDIwOSwzLDIyMSwzLDIzMCwzLDIzOV0sInYiOltbInRva2VuIiwxLDcsNF1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJhY2NlcHRhbmNlIiwzLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NCwieiI6MX0seyJrIjoibyIsInQiOjV9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0b2tlbiIsNiwtMSwwXSxbImFjY2VwdGVkIiw5LDEsMF0sWyJzdGFuZGluZyIsMiwtMSwwXSxbInJlZnVzZWQiLDksMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsNyw0LDBdLFsicHJlY2lzaW9uIiw4LDEsMF0sWyJuYW1lIiwyLC0xLDBdLFsibGFiZWwiLDIsLTEsMF0sWyJ1bnJlY2FsbGFibGUiLDksMSwwXSxbImlzc3VlZCIsMiwtMSwwXSxbInJldGlyZWQiLDIsLTEsMF0sWyJtYXhJc3N1ZWQiLDIsLTEsMF0sWyJpY29uIiwxMCwtMSwwXSxbInVuZnJlZXphYmxlIiw5LDEsMF0sWyJpc3N1ZXIiLDIsLTEsMF0sWyJhcHByb3Zlc0hvbGRlcnMiLDksMSwwXSxbIm9wZW5Ub0FsbCIsOSwxLDBdLFsiaXNzdWVyU2Vlc0FsbCIsOSwxLDBdLFsia2VlcHNIaXN0b3J5Iiw5LDEsMF0sWyJ1bmNhbmNlbGxhYmxlIiw5LDEsMF0sWyJwcm94aWVzIiw4LDEsMF0sWyJtYXlQcm94eSIsOCwxLDBdLFsiY2FuY2VsbGVkIiw3LDQsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjF9LHsiayI6ImIifSx7ImsiOiJ5In1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     query($token: Int!) {
 *       user
 *       acceptance(token: $token) { token { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } accepted standing refused }
 *     }
 */
export const acceptanceQuery: PqlTypedQuery<AcceptanceVariables, AcceptanceData> = /* @__PURE__ */ pqlQuery(acceptanceArtifact);
