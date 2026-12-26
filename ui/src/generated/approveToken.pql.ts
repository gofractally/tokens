// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface ApproveTokenVariables {
  /** `$tokens: [Int!]!` */
  tokens: number[];
}

/** The data of the answer: what `read` gives as `data`. */
export interface ApproveTokenData {
  user: string | null;
  balancesOf: ({
    units: bigint;
    text: string;
  } | null)[] | null;
  tokens: ({
    id: number;
    precision: number;
    label: string;
    issuer: string;
    unrecallable: boolean;
    unfreezable: boolean;
  } | null)[] | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(approveTokenArtifact, { scalars })`). */
export const approveTokenArtifact =
  "cHFsYQEqAAAAcAEAAQ8AAAAAAAMwAgAAgwAAAQAKMAYAAIMAAAEAAwAKAAQACQABAAAAF6aSXG+2t3sxAwAAeyJrIjpbInVzZXIiLCJiYWxhbmNlc09mIiwidW5pdHMiLCJ0ZXh0IiwidG9rZW5zIiwiaWQiLCJwcmVjaXNpb24iLCJsYWJlbCIsImlzc3VlciIsInVucmVjYWxsYWJsZSIsInVuZnJlZXphYmxlIl0sInUiOlswLDEsNCw1LDYsOSwxMCwxMSwxMiwxMywxNF0sInAiOlsyLDMsMywzLDMsMzMsMywzOSw0LDMsNCwyNiw0LDI5LDQsMzksNCw0NSw0LDUyLDQsNjVdLCJ2IjpbWyJ0b2tlbnMiLDEsMTYsLTFdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsiYmFsYW5jZXNPZiIsMywtMSwxXSxbInRva2VucyIsOSwtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjR9LHsiayI6Im8iLCJ0Ijo1LCJ6IjoxfSx7ImsiOiJsIiwidCI6NiwidyI6NCwiZiI6LTF9LHsiayI6Im8iLCJ0Ijo3fSx7ImsiOiJyIiwidyI6NCwibSI6W1sidW5pdHMiLDgsOCwwXSxbInRleHQiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6OH0seyJrIjoibyIsInQiOjEwLCJ6IjoxfSx7ImsiOiJsIiwidCI6MTEsInciOjQsImYiOi0xfSx7ImsiOiJvIiwidCI6MTJ9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsMTMsNCwwXSxbInByZWNpc2lvbiIsMTQsMSwwXSxbImxhYmVsIiwyLC0xLDBdLFsiaXNzdWVyIiwyLC0xLDBdLFsidW5yZWNhbGxhYmxlIiwxNSwxLDBdLFsidW5mcmVlemFibGUiLDE1LDEsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjF9LHsiayI6ImIifSx7ImsiOiJsIiwidCI6MTMsInciOjQsImYiOjR9XSwiZCI6MCwiaCI6NzA4Njg5MTA4fQ==";

/**
 * The query, prepared:
 *
 *     query($tokens: [Int!]!) {
 *       user
 *       balancesOf(tokens: $tokens) { units text }
 *       tokens(ids: $tokens) { id precision label issuer unrecallable unfreezable }
 *     }
 */
export const approveTokenQuery: PqlTypedQuery<ApproveTokenVariables, ApproveTokenData> = /* @__PURE__ */ pqlQuery(approveTokenArtifact);
