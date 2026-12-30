// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface AddressAtVariables {
  /** `$token: Int!` */
  token: number;
  /** `$trustee: String!` */
  trustee: string;
  /** `$beneficiary: String!` */
  beneficiary: string;
  /** `$kind: Int!` */
  kind: number;
  /** `$tag: UInt64!` */
  tag: bigint | number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface AddressAtData {
  user: string | null;
  addressAt: {
    amount: string;
    exists: boolean;
    frozen: boolean;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(addressAtArtifact, { scalars })`). */
export const addressAtArtifact =
  "cHFsYQEyAAAAcAEABQsAAAAAAA8wAwAAAwEHAgsDDwSTAAABAAIAAQAAAAEAAAABAAAAAQAAAAEAAACf0KeRwJa0be8BAAB7ImsiOlsidXNlciIsImFkZHJlc3NBdCIsImFtb3VudCIsImV4aXN0cyIsImZyb3plbiJdLCJ1IjpbMCwxLDgsOSwxMF0sInAiOlsyLDMsMywzLDMsMTAwLDMsMTA3LDMsMTE0XSwidiI6W1sidG9rZW4iLDEsNyw0XSxbInRydXN0ZWUiLDEsMiwtMV0sWyJiZW5lZmljaWFyeSIsMSwyLC0xXSxbImtpbmQiLDEsOCwxXSxbInRhZyIsMSw5LDhdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsiYWRkcmVzc0F0IiwzLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NCwieiI6MX0seyJrIjoibyIsInQiOjV9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJhbW91bnQiLDIsLTEsMF0sWyJleGlzdHMiLDYsMSwwXSxbImZyb3plbiIsNiwxLDBdXSwiaCI6MX0seyJrIjoiYiJ9LHsiayI6ImkiLCJzIjo0fSx7ImsiOiJpIiwicyI6MX0seyJrIjoiaSIsInMiOjh9XSwiZCI6MCwiaCI6MzAxNjE3Mzg0OX0=";

/**
 * The query, prepared:
 *
 *     query($token: Int!, $trustee: String!, $beneficiary: String!, $kind: Int!, $tag: UInt64!) {
 *       user
 *       addressAt(token: $token, trustee: $trustee, beneficiary: $beneficiary, kind: $kind, tag: $tag) { amount exists frozen }
 *     }
 */
export const addressAtQuery: PqlTypedQuery<AddressAtVariables, AddressAtData> = /* @__PURE__ */ pqlQuery(addressAtArtifact);
