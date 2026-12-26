// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export type ReadersVariables = Record<string, never>;

/** The data of the answer: what `read` gives as `data`. */
export interface ReadersData {
  user: string | null;
  readers: {
    edges: {
      node: {
        app: string;
        allowed: boolean;
      };
    }[];
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(readersArtifact, { scalars })`). */
export const readersArtifact =
  "cHFsYQEcAAAAcAEAAAoAAAAAABIwBgBkgAAQBAAAEAIAAAABAEt/IMNi6SQQzgEAAHsiayI6WyJ1c2VyIiwicmVhZGVycyIsImVkZ2VzIiwibm9kZSIsImFwcCIsImFsbG93ZWQiXSwidSI6WzAsMSw0LDYsOCw5XSwicCI6WzIsMywzLDMsMywyNSwzLDMzLDMsNDAsMyw0NF0sInYiOltdLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJyZWFkZXJzIiwzLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NCwieiI6MX0seyJrIjoibyIsInQiOjV9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJlZGdlcyIsNiwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0Ijo3LCJ3Ijo0LCJmIjotMX0seyJrIjoiciIsInciOjQsIm0iOltbIm5vZGUiLDgsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1siYXBwIiwyLC0xLDBdLFsiYWxsb3dlZCIsOSwxLDBdXSwiaCI6MX0seyJrIjoiYiJ9XSwiZCI6MCwiaCI6NzA4Njg5MTA4fQ==";

/**
 * The query, prepared:
 *
 *     {
 *       user
 *       readers(first: 100) { edges { node { app allowed } } }
 *     }
 */
export const readersQuery: PqlTypedQuery<ReadersVariables, ReadersData> = /* @__PURE__ */ pqlQuery(readersArtifact);
