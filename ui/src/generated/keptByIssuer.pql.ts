// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface KeptByIssuerVariables {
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
export interface KeptByIssuerData {
  user: string | null;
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
  addressAt: {
    amount: string;
    exists: boolean;
    frozen: boolean;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(keptByIssuerArtifact, { scalars })`). */
export const keptByIssuerArtifact =
  "cHFsYQFeAAAAcAEABSEAAAAAAAkwEwAAgwAAAQACAAMABAAFAAYABwAIAAkACgALAAwADQASAA4ADwAQABEADzADAAADAQcCCwMPBJMAAAEAAgABAAAAAQAAAAEAAAABAAAAAQAAAJHWFIckLWwVTwUAAHsiayI6WyJ1c2VyIiwidG9rZW4iLCJpZCIsInByZWNpc2lvbiIsIm5hbWUiLCJsYWJlbCIsInVucmVjYWxsYWJsZSIsImlzc3VlZCIsInJldGlyZWQiLCJtYXhJc3N1ZWQiLCJpY29uIiwidW5mcmVlemFibGUiLCJpc3N1ZXIiLCJhcHByb3Zlc0hvbGRlcnMiLCJvcGVuVG9BbGwiLCJpc3N1ZXJTZWVzQWxsIiwia2VlcHNIaXN0b3J5IiwidW5jYW5jZWxsYWJsZSIsInByb3hpZXMiLCJtYXlQcm94eSIsImNhbmNlbGxlZCIsImFkZHJlc3NBdCIsImFtb3VudCIsImV4aXN0cyIsImZyb3plbiJdLCJ1IjpbMCwxLDQsNSw2LDcsOCw5LDEwLDExLDEyLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxLDIyLDIzLDMwLDMxLDMyXSwicCI6WzIsMywzLDMsMywyMywzLDI2LDMsMzYsMyw0MSwzLDQ3LDMsNjAsMyw2NywzLDc1LDMsODUsMyw5MCwzLDEwMiwzLDEwOSwzLDEyNSwzLDEzNSwzLDE0OSwzLDE2MiwzLDE3NiwzLDE4NCwzLDE5Myw0LDMsNCwxMDAsNCwxMDcsNCwxMTRdLCJ2IjpbWyJ0b2tlbiIsMSw2LDRdLFsidHJ1c3RlZSIsMSwyLC0xXSxbImJlbmVmaWNpYXJ5IiwxLDIsLTFdLFsia2luZCIsMSw3LDFdLFsidGFnIiwxLDEzLDhdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsidG9rZW4iLDMsLTEsMV0sWyJhZGRyZXNzQXQiLDEwLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NCwieiI6MX0seyJrIjoibyIsInQiOjV9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsNiw0LDBdLFsicHJlY2lzaW9uIiw3LDEsMF0sWyJuYW1lIiwyLC0xLDBdLFsibGFiZWwiLDIsLTEsMF0sWyJ1bnJlY2FsbGFibGUiLDgsMSwwXSxbImlzc3VlZCIsMiwtMSwwXSxbInJldGlyZWQiLDIsLTEsMF0sWyJtYXhJc3N1ZWQiLDIsLTEsMF0sWyJpY29uIiw5LC0xLDBdLFsidW5mcmVlemFibGUiLDgsMSwwXSxbImlzc3VlciIsMiwtMSwwXSxbImFwcHJvdmVzSG9sZGVycyIsOCwxLDBdLFsib3BlblRvQWxsIiw4LDEsMF0sWyJpc3N1ZXJTZWVzQWxsIiw4LDEsMF0sWyJrZWVwc0hpc3RvcnkiLDgsMSwwXSxbInVuY2FuY2VsbGFibGUiLDgsMSwwXSxbInByb3hpZXMiLDcsMSwwXSxbIm1heVByb3h5Iiw3LDEsMF0sWyJjYW5jZWxsZWQiLDYsNCwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjo0fSx7ImsiOiJpIiwicyI6MX0seyJrIjoiYiJ9LHsiayI6InkifSx7ImsiOiJvIiwidCI6MTEsInoiOjF9LHsiayI6Im8iLCJ0IjoxMn0seyJrIjoiciIsInciOjQsIm0iOltbImFtb3VudCIsMiwtMSwwXSxbImV4aXN0cyIsOCwxLDBdLFsiZnJvemVuIiw4LDEsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6OH1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     query($token: Int!, $trustee: String!, $beneficiary: String!, $kind: Int!, $tag: UInt64!) {
 *       user
 *       token(id: $token) { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled }
 *       addressAt(token: $token, trustee: $trustee, beneficiary: $beneficiary, kind: $kind, tag: $tag) { amount exists frozen }
 *     }
 */
export const keptByIssuerQuery: PqlTypedQuery<KeptByIssuerVariables, KeptByIssuerData> = /* @__PURE__ */ pqlQuery(keptByIssuerArtifact);
