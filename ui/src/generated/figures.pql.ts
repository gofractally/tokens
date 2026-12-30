// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export type FiguresVariables = Record<string, never>;

/** The data of the answer: what `read` gives as `data`. */
export interface FiguresData {
  user: string | null;
  figures: {
    edges: {
      node: {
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
      };
    }[];
    pageInfo: {
      hasNextPage: boolean;
    };
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(figuresArtifact, { scalars })`). */
export const figuresArtifact =
  "cHFsYQFgAAAAcAEAACwAAAAAAAcwKABkgAAQIwAAECEAABATAAAAAQACAAMABAAFAAYABwAIAAkACgALAAwADQASAA4ADwAQABEAAQACAAMQBAAAAAEAAgADAAQABQAGAAcAARABAAEAUVTbz4y/+NJMBwAAeyJrIjpbInVzZXIiLCJmaWd1cmVzIiwiZWRnZXMiLCJub2RlIiwidG9rZW4iLCJpZCIsInByZWNpc2lvbiIsIm5hbWUiLCJsYWJlbCIsInVucmVjYWxsYWJsZSIsImlzc3VlZCIsInJldGlyZWQiLCJtYXhJc3N1ZWQiLCJpY29uIiwidW5mcmVlemFibGUiLCJpc3N1ZXIiLCJhcHByb3Zlc0hvbGRlcnMiLCJvcGVuVG9BbGwiLCJpc3N1ZXJTZWVzQWxsIiwia2VlcHNIaXN0b3J5IiwidW5jYW5jZWxsYWJsZSIsInByb3hpZXMiLCJtYXlQcm94eSIsImNhbmNlbGxlZCIsInRva2VuTmFtZSIsInJvdXRlIiwiZmlndXJlcyIsImlkIiwibGFiZWwiLCJmaWd1cmUiLCJ6ZXJvIiwid2FpdGluZyIsInRvQ2xhaW0iLCJzdGF0dXMiLCJuYW1lcyIsInBhZ2VJbmZvIiwiaGFzTmV4dFBhZ2UiXSwidSI6WzAsMSw0LDYsOCwxMCwxMSwxMiwxMywxNCwxNSwxNiwxNywxOCwxOSwyMCwyMSwyMiwyMywyNCwyNSwyNiwyNywyOCwyOSwzMCwzMSwzMywzNCwzNSwzNiwzNywzOCwzOSw0MCw0MSw0M10sInAiOlsyLDMsMywzLDMsMjUsMywzMywzLDQwLDMsNDgsMyw1MSwzLDYxLDMsNjYsMyw3MiwzLDg1LDMsOTIsMywxMDAsMywxMTAsMywxMTUsMywxMjcsMywxMzQsMywxNTAsMywxNjAsMywxNzQsMywxODcsMywyMDEsMywyMDksMywyMTgsMywyMzAsMywyNDAsMywyNDYsMywyNTYsMywyNTksMywyNjUsMywyNzIsMywyNzksMywyODcsMywyOTUsMywzMDIsMywzMTIsMywzMjNdLCJ2IjpbXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsiZmlndXJlcyIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjQsInoiOjF9LHsiayI6Im8iLCJ0Ijo1fSx7ImsiOiJyIiwidyI6NCwibSI6W1siZWRnZXMiLDYsLTEsMF0sWyJwYWdlSW5mbyIsMTcsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6NywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJub2RlIiw4LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRva2VuIiw5LC0xLDBdLFsidG9rZW5OYW1lIiwyLC0xLDBdLFsicm91dGUiLDIsLTEsMF0sWyJmaWd1cmVzIiwxNCwtMSwwXSxbIndhaXRpbmciLDEyLDEsMF0sWyJ0b0NsYWltIiwyLC0xLDBdLFsic3RhdHVzIiwyLC0xLDBdLFsibmFtZXMiLDE2LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbImlkIiwxMCw0LDBdLFsicHJlY2lzaW9uIiwxMSwxLDBdLFsibmFtZSIsMiwtMSwwXSxbImxhYmVsIiwyLC0xLDBdLFsidW5yZWNhbGxhYmxlIiwxMiwxLDBdLFsiaXNzdWVkIiwyLC0xLDBdLFsicmV0aXJlZCIsMiwtMSwwXSxbIm1heElzc3VlZCIsMiwtMSwwXSxbImljb24iLDEzLC0xLDBdLFsidW5mcmVlemFibGUiLDEyLDEsMF0sWyJpc3N1ZXIiLDIsLTEsMF0sWyJhcHByb3Zlc0hvbGRlcnMiLDEyLDEsMF0sWyJvcGVuVG9BbGwiLDEyLDEsMF0sWyJpc3N1ZXJTZWVzQWxsIiwxMiwxLDBdLFsia2VlcHNIaXN0b3J5IiwxMiwxLDBdLFsidW5jYW5jZWxsYWJsZSIsMTIsMSwwXSxbInByb3hpZXMiLDExLDEsMF0sWyJtYXlQcm94eSIsMTEsMSwwXSxbImNhbmNlbGxlZCIsMTAsNCwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjo0fSx7ImsiOiJpIiwicyI6MX0seyJrIjoiYiJ9LHsiayI6InkifSx7ImsiOiJsIiwidCI6MTUsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDIsLTEsMF0sWyJsYWJlbCIsMiwtMSwwXSxbImZpZ3VyZSIsMiwtMSwwXSxbInplcm8iLDEyLDEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3IjoxLCJtIjpbWyJoYXNOZXh0UGFnZSIsMTIsMSwwXV0sImgiOjF9XSwiZCI6MCwiaCI6MzAxNjE3Mzg0OX0=";

/**
 * The query, prepared:
 *
 *     {
 *       user
 *       figures(first: 100) { edges { node { token { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } tokenName route figures { id label figure zero } waiting toClaim status names } } pageInfo { hasNextPage } }
 *     }
 */
export const figuresQuery: PqlTypedQuery<FiguresVariables, FiguresData> = /* @__PURE__ */ pqlQuery(figuresArtifact);
