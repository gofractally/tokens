// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface TokenListVariables {
  /** `$search: String!` */
  search: string;
}

/** The data of the answer: what `read` gives as `data`. */
export interface TokenListData {
  user: string | null;
  tokenList: {
    groups: {
      issuer: string;
      folded: boolean;
      tokens: {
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
        };
        tokenName: string;
        ownName: string;
        route: string;
        figures: {
          id: string;
          label: string;
          figure: string;
          zero: boolean;
        }[];
        waiting: boolean;
        toClaim: string;
        status: string;
        names: string[];
      }[];
    }[];
    byIssuer: boolean;
    searchable: boolean;
    more: boolean;
    noMatch: string;
    searched: boolean;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(tokenListArtifact, { scalars })`). */
export const tokenListArtifact =
  "cHFsYQFuAAAAcAEAATEAAAAAABkwLQAAgwAQJgAAAAEAAhAiAAAQEwAAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0AEgAOAA8AEAARAAEAAgADAAQQBAAAAAEAAgADAAUABgAHAAgAAQACAAMABAAFAAEAAABK0xE/T5vePTQIAAB7ImsiOlsidXNlciIsInRva2VuTGlzdCIsImdyb3VwcyIsImlzc3VlciIsImZvbGRlZCIsInRva2VucyIsInRva2VuIiwiaWQiLCJwcmVjaXNpb24iLCJuYW1lIiwibGFiZWwiLCJ1bnJlY2FsbGFibGUiLCJpc3N1ZWQiLCJyZXRpcmVkIiwibWF4SXNzdWVkIiwiaWNvbiIsInVuZnJlZXphYmxlIiwiaXNzdWVyIiwiYXBwcm92ZXNIb2xkZXJzIiwib3BlblRvQWxsIiwiaXNzdWVyU2Vlc0FsbCIsImtlZXBzSGlzdG9yeSIsInVuY2FuY2VsbGFibGUiLCJwcm94aWVzIiwibWF5UHJveHkiLCJjYW5jZWxsZWQiLCJ0b2tlbk5hbWUiLCJvd25OYW1lIiwicm91dGUiLCJmaWd1cmVzIiwiaWQiLCJsYWJlbCIsImZpZ3VyZSIsInplcm8iLCJ3YWl0aW5nIiwidG9DbGFpbSIsInN0YXR1cyIsIm5hbWVzIiwiYnlJc3N1ZXIiLCJzZWFyY2hhYmxlIiwibW9yZSIsIm5vTWF0Y2giLCJzZWFyY2hlZCJdLCJ1IjpbMCwxLDQsNiw3LDgsMTAsMTIsMTMsMTQsMTUsMTYsMTcsMTgsMTksMjAsMjEsMjIsMjMsMjQsMjUsMjYsMjcsMjgsMjksMzAsMzEsMzIsMzMsMzQsMzYsMzcsMzgsMzksNDAsNDEsNDIsNDMsNDQsNDUsNDYsNDcsNDhdLCJwIjpbMiwzLDMsMywzLDMyLDMsNDEsMyw0OCwzLDU1LDMsNjQsMyw3MiwzLDc1LDMsODUsMyw5MCwzLDk2LDMsMTA5LDMsMTE2LDMsMTI0LDMsMTM0LDMsMTM5LDMsMTUxLDMsMTU4LDMsMTc0LDMsMTg0LDMsMTk4LDMsMjExLDMsMjI1LDMsMjMzLDMsMjQyLDMsMjU0LDMsMjY0LDMsMjcyLDMsMjc4LDMsMjg4LDMsMjkxLDMsMjk3LDMsMzA0LDMsMzExLDMsMzE5LDMsMzI3LDMsMzM0LDMsMzQ0LDMsMzUzLDMsMzY0LDMsMzY5LDMsMzc3XSwidiI6W1sic2VhcmNoIiwxLDIsLTFdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsidG9rZW5MaXN0IiwzLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NCwieiI6MX0seyJrIjoibyIsInQiOjV9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJncm91cHMiLDYsLTEsMF0sWyJieUlzc3VlciIsOCwxLDBdLFsic2VhcmNoYWJsZSIsOCwxLDBdLFsibW9yZSIsOCwxLDBdLFsibm9NYXRjaCIsMiwtMSwwXSxbInNlYXJjaGVkIiw4LDEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6NywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpc3N1ZXIiLDIsLTEsMF0sWyJmb2xkZWQiLDgsMSwwXSxbInRva2VucyIsOSwtMSwwXV0sImgiOjF9LHsiayI6ImIifSx7ImsiOiJsIiwidCI6MTAsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidG9rZW4iLDExLC0xLDBdLFsidG9rZW5OYW1lIiwyLC0xLDBdLFsib3duTmFtZSIsMiwtMSwwXSxbInJvdXRlIiwyLC0xLDBdLFsiZmlndXJlcyIsMTUsLTEsMF0sWyJ3YWl0aW5nIiw4LDEsMF0sWyJ0b0NsYWltIiwyLC0xLDBdLFsic3RhdHVzIiwyLC0xLDBdLFsibmFtZXMiLDE3LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbImlkIiwxMiw0LDBdLFsicHJlY2lzaW9uIiwxMywxLDBdLFsibmFtZSIsMiwtMSwwXSxbImxhYmVsIiwyLC0xLDBdLFsidW5yZWNhbGxhYmxlIiw4LDEsMF0sWyJpc3N1ZWQiLDIsLTEsMF0sWyJyZXRpcmVkIiwyLC0xLDBdLFsibWF4SXNzdWVkIiwyLC0xLDBdLFsiaWNvbiIsMTQsLTEsMF0sWyJ1bmZyZWV6YWJsZSIsOCwxLDBdLFsiaXNzdWVyIiwyLC0xLDBdLFsiYXBwcm92ZXNIb2xkZXJzIiw4LDEsMF0sWyJvcGVuVG9BbGwiLDgsMSwwXSxbImlzc3VlclNlZXNBbGwiLDgsMSwwXSxbImtlZXBzSGlzdG9yeSIsOCwxLDBdLFsidW5jYW5jZWxsYWJsZSIsOCwxLDBdLFsicHJveGllcyIsMTMsMSwwXSxbIm1heVByb3h5IiwxMywxLDBdLFsiY2FuY2VsbGVkIiwxMiw0LDBdXSwiaCI6MX0seyJrIjoiaSIsInMiOjR9LHsiayI6ImkiLCJzIjoxfSx7ImsiOiJ5In0seyJrIjoibCIsInQiOjE2LCJ3Ijo0LCJmIjotMX0seyJrIjoiciIsInciOjQsIm0iOltbImlkIiwyLC0xLDBdLFsibGFiZWwiLDIsLTEsMF0sWyJmaWd1cmUiLDIsLTEsMF0sWyJ6ZXJvIiw4LDEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9XSwiZCI6MCwiaCI6MzAxNjE3Mzg0OX0=";

/**
 * The query, prepared:
 *
 *     query($search: String!) {
 *       user
 *       tokenList(search: $search) { groups { issuer folded tokens { token { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } tokenName ownName route figures { id label figure zero } waiting toClaim status names } } byIssuer searchable more noMatch searched }
 *     }
 */
export const tokenListQuery: PqlTypedQuery<TokenListVariables, TokenListData> = /* @__PURE__ */ pqlQuery(tokenListArtifact);
