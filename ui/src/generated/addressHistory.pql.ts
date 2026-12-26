// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface AddressHistoryVariables {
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
  /** `$first: Int!` */
  first: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface AddressHistoryData {
  user: string | null;
  addressHistory: {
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

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(addressHistoryArtifact, { scalars })`). */
export const addressHistoryArtifact =
  "cHFsYQFiAAAAcAEABiEAAAAAABQwGAAAAwEHAgsDDwQTBZcAEBIAAQAAEA8AAAABAAMABAAFAAYABwAIAAkACgALAAwADQAOAA8AARACAAEAAwABAAAAAQAAAAEAAAABAAAAAQAAAAEAAADcAk6eDnA+MzcFAAB7ImsiOlsidXNlciIsImFkZHJlc3NIaXN0b3J5IiwiZWRnZXMiLCJjdXJzb3IiLCJub2RlIiwia2luZCIsInRva2VuSWQiLCJmcm9tSG9sZGVyIiwiZnJvbU93bmVyIiwidG9Ib2xkZXIiLCJ0b093bmVyIiwiZWZmZWN0IiwiYW1vdW50IiwibWVtbyIsInRpbWUiLCJmcm9tS2luZCIsInRvS2luZCIsIndhaXRpbmdUYWciLCJzZW50TWVtbyIsImJ5IiwicGFnZUluZm8iLCJoYXNOZXh0UGFnZSIsImVuZEN1cnNvciJdLCJ1IjpbMCwxLDksMTEsMTIsMTQsMTUsMTYsMTcsMTgsMTksMjAsMjEsMjIsMjMsMjQsMjUsMjYsMjcsMjgsMjksMzEsMzJdLCJwIjpbMiwzLDMsMywzLDEyMCwzLDEyOCwzLDEzNSwzLDE0MiwzLDE0NywzLDE1NSwzLDE2NiwzLDE3NiwzLDE4NSwzLDE5MywzLDIwMCwzLDIwNywzLDIxMiwzLDIxNywzLDIyNiwzLDIzMywzLDI0NCwzLDI1MywzLDI2MCwzLDI3MSwzLDI4M10sInYiOltbInRva2VuIiwxLDEwLDRdLFsidHJ1c3RlZSIsMSwyLC0xXSxbImJlbmVmaWNpYXJ5IiwxLDIsLTFdLFsia2luZCIsMSwxMSwxXSxbInRhZyIsMSw4LDhdLFsiZmlyc3QiLDEsMTAsNF1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJhZGRyZXNzSGlzdG9yeSIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjQsInoiOjF9LHsiayI6Im8iLCJ0Ijo1fSx7ImsiOiJyIiwidyI6NCwibSI6W1siZWRnZXMiLDYsLTEsMF0sWyJwYWdlSW5mbyIsMTIsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6NywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJjdXJzb3IiLDgsOCwwXSxbIm5vZGUiLDksLTEsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6OH0seyJrIjoiciIsInciOjQsIm0iOltbImtpbmQiLDIsLTEsMF0sWyJ0b2tlbklkIiwxMCw0LDBdLFsiZnJvbUhvbGRlciIsMiwtMSwwXSxbImZyb21Pd25lciIsMiwtMSwwXSxbInRvSG9sZGVyIiwyLC0xLDBdLFsidG9Pd25lciIsMiwtMSwwXSxbImVmZmVjdCIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJ0aW1lIiwyLC0xLDBdLFsiZnJvbUtpbmQiLDExLDEsMF0sWyJ0b0tpbmQiLDExLDEsMF0sWyJ3YWl0aW5nVGFnIiw4LDgsMF0sWyJzZW50TWVtbyIsMiwtMSwwXSxbImJ5IiwyLC0xLDBdXSwiaCI6MX0seyJrIjoiaSIsInMiOjR9LHsiayI6ImkiLCJzIjoxfSx7ImsiOiJyIiwidyI6MSwibSI6W1siaGFzTmV4dFBhZ2UiLDEzLDEsMF0sWyJlbmRDdXJzb3IiLDE0LC0xLDFdXSwiaCI6MX0seyJrIjoiYiJ9LHsiayI6Im8iLCJ0Ijo4fV0sImQiOjAsImgiOjcwODY4OTEwOH0=";

/**
 * The query, prepared:
 *
 *     query($token: Int!, $trustee: String!, $beneficiary: String!, $kind: Int!, $tag: UInt64!, $first: Int!) {
 *       user
 *       addressHistory(token: $token, trustee: $trustee, beneficiary: $beneficiary, kind: $kind, tag: $tag, first: $first) { edges { cursor node { kind tokenId fromHolder fromOwner toHolder toOwner effect amount memo time fromKind toKind waitingTag sentMemo by } } pageInfo { hasNextPage endCursor } }
 *     }
 */
export const addressHistoryQuery: PqlTypedQuery<AddressHistoryVariables, AddressHistoryData> = /* @__PURE__ */ pqlQuery(addressHistoryArtifact);
