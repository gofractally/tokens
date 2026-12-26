// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface TokensVariables {
  /** `$ids: [Int!]!` */
  ids: number[];
}

/** The data of the answer: what `read` gives as `data`. */
export interface TokensData {
  tokens: ({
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
  } | null)[] | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(tokensArtifact, { scalars })`). */
export const tokensArtifact =
  "cHFsYQE4AAAAcAEAARYAAAAKMBMAAIMAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0AEgAOAA8AEAARAAEAAAAwunZAMVk9qSkEAAB7ImsiOlsidG9rZW5zIiwiaWQiLCJwcmVjaXNpb24iLCJuYW1lIiwibGFiZWwiLCJ1bnJlY2FsbGFibGUiLCJpc3N1ZWQiLCJyZXRpcmVkIiwibWF4SXNzdWVkIiwiaWNvbiIsInVuZnJlZXphYmxlIiwiaXNzdWVyIiwiYXBwcm92ZXNIb2xkZXJzIiwib3BlblRvQWxsIiwiaXNzdWVyU2Vlc0FsbCIsImtlZXBzSGlzdG9yeSIsInVuY2FuY2VsbGFibGUiLCJwcm94aWVzIiwibWF5UHJveHkiLCJjYW5jZWxsZWQiXSwidSI6WzAsMyw0LDUsNiw3LDgsOSwxMCwxMSwxMiwxMywxNCwxNSwxNiwxNywxOCwxOSwyMCwyMV0sInAiOlsxLDI0LDEsNDQsMSw0NywxLDU3LDEsNjIsMSw2OCwxLDgxLDEsODgsMSw5NiwxLDEwNiwxLDExMSwxLDEyMywxLDEzMCwxLDE0NiwxLDE1NiwxLDE3MCwxLDE4MywxLDE5NywxLDIwNSwxLDIxNF0sInYiOltbImlkcyIsMSwxMCwtMV1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInRva2VucyIsMSwtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJsIiwidCI6MywidyI6NCwiZiI6LTF9LHsiayI6Im8iLCJ0Ijo0fSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDUsNCwwXSxbInByZWNpc2lvbiIsNiwxLDBdLFsibmFtZSIsNywtMSwwXSxbImxhYmVsIiw3LC0xLDBdLFsidW5yZWNhbGxhYmxlIiw4LDEsMF0sWyJpc3N1ZWQiLDcsLTEsMF0sWyJyZXRpcmVkIiw3LC0xLDBdLFsibWF4SXNzdWVkIiw3LC0xLDBdLFsiaWNvbiIsOSwtMSwwXSxbInVuZnJlZXphYmxlIiw4LDEsMF0sWyJpc3N1ZXIiLDcsLTEsMF0sWyJhcHByb3Zlc0hvbGRlcnMiLDgsMSwwXSxbIm9wZW5Ub0FsbCIsOCwxLDBdLFsiaXNzdWVyU2Vlc0FsbCIsOCwxLDBdLFsia2VlcHNIaXN0b3J5Iiw4LDEsMF0sWyJ1bmNhbmNlbGxhYmxlIiw4LDEsMF0sWyJwcm94aWVzIiw2LDEsMF0sWyJtYXlQcm94eSIsNiwxLDBdLFsiY2FuY2VsbGVkIiw1LDQsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjF9LHsiayI6InMifSx7ImsiOiJiIn0seyJrIjoieSJ9LHsiayI6ImwiLCJ0Ijo1LCJ3Ijo0LCJmIjo0fV0sImQiOjAsImgiOjcwODY4OTEwOH0=";

/**
 * The query, prepared:
 *
 *     query($ids: [Int!]!) { tokens(ids: $ids) { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } }
 */
export const tokensQuery: PqlTypedQuery<TokensVariables, TokensData> = /* @__PURE__ */ pqlQuery(tokensArtifact);
