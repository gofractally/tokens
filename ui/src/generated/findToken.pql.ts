// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface FindTokenVariables {
  /** `$name: String!` */
  name: string;
}

/** The data of the answer: what `read` gives as `data`. */
export interface FindTokenData {
  findToken: {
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
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(findTokenArtifact, { scalars })`). */
export const findTokenArtifact =
  "cHFsYQE4AAAAcAEAARYAAAALMBMAAIMAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0AEgAOAA8AEAARAAEAAADecPpS+4evpPgDAAB7ImsiOlsiZmluZFRva2VuIiwiaWQiLCJwcmVjaXNpb24iLCJuYW1lIiwibGFiZWwiLCJ1bnJlY2FsbGFibGUiLCJpc3N1ZWQiLCJyZXRpcmVkIiwibWF4SXNzdWVkIiwiaWNvbiIsInVuZnJlZXphYmxlIiwiaXNzdWVyIiwiYXBwcm92ZXNIb2xkZXJzIiwib3BlblRvQWxsIiwiaXNzdWVyU2Vlc0FsbCIsImtlZXBzSGlzdG9yeSIsInVuY2FuY2VsbGFibGUiLCJwcm94aWVzIiwibWF5UHJveHkiLCJjYW5jZWxsZWQiXSwidSI6WzAsMyw0LDUsNiw3LDgsOSwxMCwxMSwxMiwxMywxNCwxNSwxNiwxNywxOCwxOSwyMCwyMV0sInAiOlsxLDI1LDEsNTAsMSw1MywxLDYzLDEsNjgsMSw3NCwxLDg3LDEsOTQsMSwxMDIsMSwxMTIsMSwxMTcsMSwxMjksMSwxMzYsMSwxNTIsMSwxNjIsMSwxNzYsMSwxODksMSwyMDMsMSwyMTEsMSwyMjBdLCJ2IjpbWyJuYW1lIiwxLDYsLTFdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJmaW5kVG9rZW4iLDEsLTEsMV1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MiwieiI6MX0seyJrIjoibyIsInQiOjN9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsNCw0LDBdLFsicHJlY2lzaW9uIiw1LDEsMF0sWyJuYW1lIiw2LC0xLDBdLFsibGFiZWwiLDYsLTEsMF0sWyJ1bnJlY2FsbGFibGUiLDcsMSwwXSxbImlzc3VlZCIsNiwtMSwwXSxbInJldGlyZWQiLDYsLTEsMF0sWyJtYXhJc3N1ZWQiLDYsLTEsMF0sWyJpY29uIiw4LC0xLDBdLFsidW5mcmVlemFibGUiLDcsMSwwXSxbImlzc3VlciIsNiwtMSwwXSxbImFwcHJvdmVzSG9sZGVycyIsNywxLDBdLFsib3BlblRvQWxsIiw3LDEsMF0sWyJpc3N1ZXJTZWVzQWxsIiw3LDEsMF0sWyJrZWVwc0hpc3RvcnkiLDcsMSwwXSxbInVuY2FuY2VsbGFibGUiLDcsMSwwXSxbInByb3hpZXMiLDUsMSwwXSxbIm1heVByb3h5Iiw1LDEsMF0sWyJjYW5jZWxsZWQiLDQsNCwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjo0fSx7ImsiOiJpIiwicyI6MX0seyJrIjoicyJ9LHsiayI6ImIifSx7ImsiOiJ5In1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     query($name: String!) { findToken(name: $name) { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } }
 */
export const findTokenQuery: PqlTypedQuery<FindTokenVariables, FindTokenData> = /* @__PURE__ */ pqlQuery(findTokenArtifact);
