// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface CustodyVariables {
  /** `$token: Int!` */
  token: number;
  /** `$custodian: String!` */
  custodian: string;
  /** `$kind: Int!` */
  kind: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface CustodyData {
  user: string | null;
  custody: {
    takesDeposits: boolean;
    withdrawable: boolean;
    wholeOnly: boolean;
    opened: boolean;
    held: string;
    frozen: boolean;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(custodyArtifact, { scalars })`). */
export const custodyArtifact =
  "cHFsYQEsAAAAcAEAAwwAAAAAABAwBgAAAwEHAosAAAEAAgADAAQABgABAAAAAQAAAAEAAACF+CtUl60XbzcCAAB7ImsiOlsidXNlciIsImN1c3RvZHkiLCJ0YWtlc0RlcG9zaXRzIiwid2l0aGRyYXdhYmxlIiwid2hvbGVPbmx5Iiwib3BlbmVkIiwiaGVsZCIsImZyb3plbiJdLCJ1IjpbMCwxLDYsNyw4LDksMTAsMTFdLCJwIjpbMiwzLDMsMywzLDY0LDMsNzgsMyw5MSwzLDEwMSwzLDEwOCwzLDExM10sInYiOltbInRva2VuIiwxLDcsNF0sWyJjdXN0b2RpYW4iLDEsMiwtMV0sWyJraW5kIiwxLDgsMV1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJjdXN0b2R5IiwzLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NCwieiI6MX0seyJrIjoibyIsInQiOjV9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0YWtlc0RlcG9zaXRzIiw2LDEsMF0sWyJ3aXRoZHJhd2FibGUiLDYsMSwwXSxbIndob2xlT25seSIsNiwxLDBdLFsib3BlbmVkIiw2LDEsMF0sWyJoZWxkIiwyLC0xLDBdLFsiZnJvemVuIiw2LDEsMF1dLCJoIjoxfSx7ImsiOiJiIn0seyJrIjoiaSIsInMiOjR9LHsiayI6ImkiLCJzIjoxfV0sImQiOjAsImgiOjcwODY4OTEwOH0=";

/**
 * The query, prepared:
 *
 *     query($token: Int!, $custodian: String!, $kind: Int!) {
 *       user
 *       custody(token: $token, custodian: $custodian, kind: $kind) { takesDeposits withdrawable wholeOnly opened held frozen }
 *     }
 */
export const custodyQuery: PqlTypedQuery<CustodyVariables, CustodyData> = /* @__PURE__ */ pqlQuery(custodyArtifact);
