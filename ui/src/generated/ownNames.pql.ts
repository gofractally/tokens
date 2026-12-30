// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface OwnNamesVariables {
  /** `$tokens: [Int!]!` */
  tokens: number[];
}

/** The data of the answer: what `read` gives as `data`. */
export interface OwnNamesData {
  user: string | null;
  ownNames: string[] | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(ownNamesArtifact, { scalars })`). */
export const ownNamesArtifact =
  "cHFsYQESAAAAcAEAAQMAAAAAABogAIMBAAAAAh1SH6W4FV8zAQAAeyJrIjpbInVzZXIiLCJvd25OYW1lcyJdLCJ1IjpbMCwxXSwicCI6WzIsMywzLDNdLCJ2IjpbWyJ0b2tlbnMiLDEsNiwtMV1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJvd25OYW1lcyIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjR9LHsiayI6Im8iLCJ0Ijo1LCJ6IjoxfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6ImwiLCJ0Ijo3LCJ3Ijo0LCJmIjo0fSx7ImsiOiJpIiwicyI6NH1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     query($tokens: [Int!]!) {
 *       user
 *       ownNames(tokens: $tokens)
 *     }
 */
export const ownNamesQuery: PqlTypedQuery<OwnNamesVariables, OwnNamesData> = /* @__PURE__ */ pqlQuery(ownNamesArtifact);
