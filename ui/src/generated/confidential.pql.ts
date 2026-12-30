// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface ConfidentialVariables {
  /** `$token: Int!` */
  token: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface ConfidentialData {
  user: string | null;
  confidential: {
    enabled: boolean;
    amount: string;
    incoming: {
      id: bigint;
      other: string;
      amount: string;
      valid: boolean;
    }[];
    outgoing: {
      id: bigint;
      other: string;
      amount: string;
      valid: boolean;
    }[];
    returns: {
      id: bigint;
      other: string;
      amount: string;
      valid: boolean;
    }[];
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(confidentialArtifact, { scalars })`). */
export const confidentialArtifact =
  "cHFsYQE8AAAAcAEAARgAAAAAABswFAAAgwAAAQACEAQAAAABAAIAAwADEAQAAAABAAIAAwAEEAQAAAABAAIAAwABAAAA3cJd0d4rXHAQBAAAeyJrIjpbInVzZXIiLCJjb25maWRlbnRpYWwiLCJlbmFibGVkIiwiYW1vdW50IiwiaW5jb21pbmciLCJpZCIsIm90aGVyIiwiYW1vdW50IiwidmFsaWQiLCJvdXRnb2luZyIsImlkIiwib3RoZXIiLCJhbW91bnQiLCJ2YWxpZCIsInJldHVybnMiLCJpZCIsIm90aGVyIiwiYW1vdW50IiwidmFsaWQiXSwidSI6WzAsMSw0LDUsNiw4LDksMTAsMTEsMTIsMTQsMTUsMTYsMTcsMTgsMjAsMjEsMjIsMjNdLCJwIjpbMiwzLDMsMyw0LDUsNSw1LDYsNSw2LDE2LDYsMTksNiwyNSw2LDMyLDcsNSw3LDE2LDcsMTksNywyNSw3LDMyLDgsNSw4LDE1LDgsMTgsOCwyNCw4LDMxXSwidiI6W1sidG9rZW4iLDEsMTQsNF1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJjb25maWRlbnRpYWwiLDMsLTEsMV1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MiwieiI6MX0seyJrIjoicyJ9LHsiayI6Im8iLCJ0Ijo0LCJ6IjoxfSx7ImsiOiJvIiwidCI6NX0seyJrIjoiciIsInciOjQsIm0iOltbImVuYWJsZWQiLDYsMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbImluY29taW5nIiw3LC0xLDBdLFsib3V0Z29pbmciLDEwLC0xLDBdLFsicmV0dXJucyIsMTIsLTEsMF1dLCJoIjoxfSx7ImsiOiJiIn0seyJrIjoibCIsInQiOjgsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDksOCwwXSxbIm90aGVyIiwyLC0xLDBdLFsiYW1vdW50IiwyLC0xLDBdLFsidmFsaWQiLDYsMSwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjo4fSx7ImsiOiJsIiwidCI6MTEsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDksOCwwXSxbIm90aGVyIiwyLC0xLDBdLFsiYW1vdW50IiwyLC0xLDBdLFsidmFsaWQiLDYsMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0IjoxMywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsOSw4LDBdLFsib3RoZXIiLDIsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJ2YWxpZCIsNiwxLDBdXSwiaCI6MX0seyJrIjoiaSIsInMiOjR9XSwiZCI6MCwiaCI6MzAxNjE3Mzg0OX0=";

/**
 * The query, prepared:
 *
 *     query($token: Int!) {
 *       user
 *       confidential(token: $token) {
 *         enabled
 *         amount
 *         incoming { id other amount valid }
 *         outgoing { id other amount valid }
 *         returns { id other amount valid }
 *       }
 *     }
 */
export const confidentialQuery: PqlTypedQuery<ConfidentialVariables, ConfidentialData> = /* @__PURE__ */ pqlQuery(confidentialArtifact);
