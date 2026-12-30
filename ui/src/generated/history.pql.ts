// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface HistoryVariables {
  /** `$token: Int!` */
  token: number;
  /** `$first: Int!` */
  first: number;
  /** `$after: UInt64` */
  after?: bigint | number | null;
  /** `$reveal: Boolean` */
  reveal?: boolean | null;
}

/** The data of the answer: what `read` gives as `data`. */
export interface HistoryData {
  user: string | null;
  history: {
    edges: {
      cursor: bigint;
      node: {
        kind: string;
        tokenId: number;
        fromHolder: string;
        fromOwner: string;
        toHolder: string;
        toOwner: string;
        effect: string;
        amount: string;
        memo: string;
        time: string;
        fromKind: number;
        toKind: number;
        waitingTag: bigint;
        sentMemo: string;
        by: string;
      };
    }[];
    pageInfo: {
      hasNextPage: boolean;
      endCursor: bigint | null;
    };
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(historyArtifact, { scalars })`). */
export const historyArtifact =
  "cHFsYQFWAAAAcAEABB8AAAAAABMwGAAAAwEHAgsDjwAQEgABAAAQDwAAAAEAAwAEAAUABgAHAAgACQAKAAsADAANAA4ADwABEAIAAQADAAEAAAABAAAAAAAAAAAAAADiwkaI43ERdv8EAAB7ImsiOlsidXNlciIsImhpc3RvcnkiLCJlZGdlcyIsImN1cnNvciIsIm5vZGUiLCJraW5kIiwidG9rZW5JZCIsImZyb21Ib2xkZXIiLCJmcm9tT3duZXIiLCJ0b0hvbGRlciIsInRvT3duZXIiLCJlZmZlY3QiLCJhbW91bnQiLCJtZW1vIiwidGltZSIsImZyb21LaW5kIiwidG9LaW5kIiwid2FpdGluZ1RhZyIsInNlbnRNZW1vIiwiYnkiLCJwYWdlSW5mbyIsImhhc05leHRQYWdlIiwiZW5kQ3Vyc29yIl0sInUiOlswLDEsNyw5LDEwLDEyLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxLDIyLDIzLDI0LDI1LDI2LDI3LDI5LDMwXSwicCI6WzIsMywzLDMsMyw3NSwzLDgzLDMsOTAsMyw5NywzLDEwMiwzLDExMCwzLDEyMSwzLDEzMSwzLDE0MCwzLDE0OCwzLDE1NSwzLDE2MiwzLDE2NywzLDE3MiwzLDE4MSwzLDE4OCwzLDE5OSwzLDIwOCwzLDIxNSwzLDIyNiwzLDIzOF0sInYiOltbInRva2VuIiwxLDEwLDRdLFsiZmlyc3QiLDEsMTAsNF0sWyJhZnRlciIsMiw4LDhdLFsicmV2ZWFsIiwyLDEzLDFdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsiaGlzdG9yeSIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjQsInoiOjF9LHsiayI6Im8iLCJ0Ijo1fSx7ImsiOiJyIiwidyI6NCwibSI6W1siZWRnZXMiLDYsLTEsMF0sWyJwYWdlSW5mbyIsMTIsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6NywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJjdXJzb3IiLDgsOCwwXSxbIm5vZGUiLDksLTEsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6OH0seyJrIjoiciIsInciOjQsIm0iOltbImtpbmQiLDIsLTEsMF0sWyJ0b2tlbklkIiwxMCw0LDBdLFsiZnJvbUhvbGRlciIsMiwtMSwwXSxbImZyb21Pd25lciIsMiwtMSwwXSxbInRvSG9sZGVyIiwyLC0xLDBdLFsidG9Pd25lciIsMiwtMSwwXSxbImVmZmVjdCIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJ0aW1lIiwyLC0xLDBdLFsiZnJvbUtpbmQiLDExLDEsMF0sWyJ0b0tpbmQiLDExLDEsMF0sWyJ3YWl0aW5nVGFnIiw4LDgsMF0sWyJzZW50TWVtbyIsMiwtMSwwXSxbImJ5IiwyLC0xLDBdXSwiaCI6MX0seyJrIjoiaSIsInMiOjR9LHsiayI6ImkiLCJzIjoxfSx7ImsiOiJyIiwidyI6MSwibSI6W1siaGFzTmV4dFBhZ2UiLDEzLDEsMF0sWyJlbmRDdXJzb3IiLDE0LC0xLDFdXSwiaCI6MX0seyJrIjoiYiJ9LHsiayI6Im8iLCJ0Ijo4fV0sImQiOjAsImgiOjMwMTYxNzM4NDl9";

/**
 * The query, prepared:
 *
 *     query($token: Int!, $first: Int!, $after: UInt64, $reveal: Boolean) {
 *       user
 *       history(token: $token, first: $first, after: $after, reveal: $reveal) { edges { cursor node { kind tokenId fromHolder fromOwner toHolder toOwner effect amount memo time fromKind toKind waitingTag sentMemo by } } pageInfo { hasNextPage endCursor } }
 *     }
 */
export const historyQuery: PqlTypedQuery<HistoryVariables, HistoryData> = /* @__PURE__ */ pqlQuery(historyArtifact);
