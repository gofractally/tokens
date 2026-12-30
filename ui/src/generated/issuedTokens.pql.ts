// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export type IssuedTokensVariables = Record<string, never>;

/** The data of the answer: what `read` gives as `data`. */
export interface IssuedTokensData {
  user: string | null;
  issuedTokens: {
    edges: {
      node: {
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
      };
    }[];
    pageInfo: {
      hasNextPage: boolean;
    };
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(issuedTokensArtifact, { scalars })`). */
export const issuedTokensArtifact =
  "cHFsYQFEAAAAcAEAAB4AAAAAAA0wGgBkgAAQFQAAEBMAAAABAAIAAwAEAAUABgAHAAgACQAKAAsADAANABIADgAPABAAEQABEAEAAQCxQIHK9khgwzYFAAB7ImsiOlsidXNlciIsImlzc3VlZFRva2VucyIsImVkZ2VzIiwibm9kZSIsImlkIiwicHJlY2lzaW9uIiwibmFtZSIsImxhYmVsIiwidW5yZWNhbGxhYmxlIiwiaXNzdWVkIiwicmV0aXJlZCIsIm1heElzc3VlZCIsImljb24iLCJ1bmZyZWV6YWJsZSIsImlzc3VlciIsImFwcHJvdmVzSG9sZGVycyIsIm9wZW5Ub0FsbCIsImlzc3VlclNlZXNBbGwiLCJrZWVwc0hpc3RvcnkiLCJ1bmNhbmNlbGxhYmxlIiwicHJveGllcyIsIm1heVByb3h5IiwiY2FuY2VsbGVkIiwicGFnZUluZm8iLCJoYXNOZXh0UGFnZSJdLCJ1IjpbMCwxLDQsNiw4LDksMTAsMTEsMTIsMTMsMTQsMTUsMTYsMTcsMTgsMTksMjAsMjEsMjIsMjMsMjQsMjUsMjYsMjcsMjldLCJwIjpbMiwzLDMsMywzLDMwLDMsMzgsMyw0NSwzLDQ4LDMsNTgsMyw2MywzLDY5LDMsODIsMyw4OSwzLDk3LDMsMTA3LDMsMTEyLDMsMTI0LDMsMTMxLDMsMTQ3LDMsMTU3LDMsMTcxLDMsMTg0LDMsMTk4LDMsMjA2LDMsMjE1LDMsMjI5LDMsMjQwXSwidiI6W10sIm4iOlt7ImsiOiJyIiwidyI6NCwibSI6W1sidXNlciIsMSwtMSwxXSxbImlzc3VlZFRva2VucyIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjQsInoiOjF9LHsiayI6Im8iLCJ0Ijo1fSx7ImsiOiJyIiwidyI6NCwibSI6W1siZWRnZXMiLDYsLTEsMF0sWyJwYWdlSW5mbyIsMTMsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6NywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJub2RlIiw4LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbImlkIiw5LDQsMF0sWyJwcmVjaXNpb24iLDEwLDEsMF0sWyJuYW1lIiwyLC0xLDBdLFsibGFiZWwiLDIsLTEsMF0sWyJ1bnJlY2FsbGFibGUiLDExLDEsMF0sWyJpc3N1ZWQiLDIsLTEsMF0sWyJyZXRpcmVkIiwyLC0xLDBdLFsibWF4SXNzdWVkIiwyLC0xLDBdLFsiaWNvbiIsMTIsLTEsMF0sWyJ1bmZyZWV6YWJsZSIsMTEsMSwwXSxbImlzc3VlciIsMiwtMSwwXSxbImFwcHJvdmVzSG9sZGVycyIsMTEsMSwwXSxbIm9wZW5Ub0FsbCIsMTEsMSwwXSxbImlzc3VlclNlZXNBbGwiLDExLDEsMF0sWyJrZWVwc0hpc3RvcnkiLDExLDEsMF0sWyJ1bmNhbmNlbGxhYmxlIiwxMSwxLDBdLFsicHJveGllcyIsMTAsMSwwXSxbIm1heVByb3h5IiwxMCwxLDBdLFsiY2FuY2VsbGVkIiw5LDQsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjF9LHsiayI6ImIifSx7ImsiOiJ5In0seyJrIjoiciIsInciOjEsIm0iOltbImhhc05leHRQYWdlIiwxMSwxLDBdXSwiaCI6MX1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     {
 *       user
 *       issuedTokens(first: 100) { edges { node { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } } pageInfo { hasNextPage } }
 *     }
 */
export const issuedTokensQuery: PqlTypedQuery<IssuedTokensVariables, IssuedTokensData> = /* @__PURE__ */ pqlQuery(issuedTokensArtifact);
