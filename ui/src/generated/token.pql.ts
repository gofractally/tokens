// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface TokenVariables {
  /** `$id: Int!` */
  id: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface TokenData {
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
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(tokenArtifact, { scalars })`). */
export const tokenArtifact =
  "cHFsYQE4AAAAcAEAARYAAAAJMBMAAIMAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0AEgAOAA8AEAARAAEAAADrWwWfU8NlsOoDAAB7ImsiOlsidG9rZW4iLCJpZCIsInByZWNpc2lvbiIsIm5hbWUiLCJsYWJlbCIsInVucmVjYWxsYWJsZSIsImlzc3VlZCIsInJldGlyZWQiLCJtYXhJc3N1ZWQiLCJpY29uIiwidW5mcmVlemFibGUiLCJpc3N1ZXIiLCJhcHByb3Zlc0hvbGRlcnMiLCJvcGVuVG9BbGwiLCJpc3N1ZXJTZWVzQWxsIiwia2VlcHNIaXN0b3J5IiwidW5jYW5jZWxsYWJsZSIsInByb3hpZXMiLCJtYXlQcm94eSIsImNhbmNlbGxlZCJdLCJ1IjpbMCwzLDQsNSw2LDcsOCw5LDEwLDExLDEyLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxXSwicCI6WzEsMjAsMSwzNywxLDQwLDEsNTAsMSw1NSwxLDYxLDEsNzQsMSw4MSwxLDg5LDEsOTksMSwxMDQsMSwxMTYsMSwxMjMsMSwxMzksMSwxNDksMSwxNjMsMSwxNzYsMSwxOTAsMSwxOTgsMSwyMDddLCJ2IjpbWyJpZCIsMSw0LDRdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ0b2tlbiIsMSwtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJvIiwidCI6M30seyJrIjoiciIsInciOjQsIm0iOltbImlkIiw0LDQsMF0sWyJwcmVjaXNpb24iLDUsMSwwXSxbIm5hbWUiLDYsLTEsMF0sWyJsYWJlbCIsNiwtMSwwXSxbInVucmVjYWxsYWJsZSIsNywxLDBdLFsiaXNzdWVkIiw2LC0xLDBdLFsicmV0aXJlZCIsNiwtMSwwXSxbIm1heElzc3VlZCIsNiwtMSwwXSxbImljb24iLDgsLTEsMF0sWyJ1bmZyZWV6YWJsZSIsNywxLDBdLFsiaXNzdWVyIiw2LC0xLDBdLFsiYXBwcm92ZXNIb2xkZXJzIiw3LDEsMF0sWyJvcGVuVG9BbGwiLDcsMSwwXSxbImlzc3VlclNlZXNBbGwiLDcsMSwwXSxbImtlZXBzSGlzdG9yeSIsNywxLDBdLFsidW5jYW5jZWxsYWJsZSIsNywxLDBdLFsicHJveGllcyIsNSwxLDBdLFsibWF5UHJveHkiLDUsMSwwXSxbImNhbmNlbGxlZCIsNCw0LDBdXSwiaCI6MX0seyJrIjoiaSIsInMiOjR9LHsiayI6ImkiLCJzIjoxfSx7ImsiOiJzIn0seyJrIjoiYiJ9LHsiayI6InkifV0sImQiOjAsImgiOjcwODY4OTEwOH0=";

/**
 * The query, prepared:
 *
 *     query($id: Int!) { token(id: $id) { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } }
 */
export const tokenQuery: PqlTypedQuery<TokenVariables, TokenData> = /* @__PURE__ */ pqlQuery(tokenArtifact);
