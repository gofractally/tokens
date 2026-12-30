// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface TokenStatsVariables {
  /** `$id: Int!` */
  id: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface TokenStatsData {
  tokenStats: {
    transfers: string;
    volume: string;
    custodyMoves: string;
    custodyVolume: string;
    holders: number;
    issued: string;
    retired: string;
    day: number;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(tokenStatsArtifact, { scalars })`). */
export const tokenStatsArtifact =
  "cHFsYQEiAAAAcAEAAQsAAAAMMAgAAIMAAAEAAgADAAQABQAGAAcAAQAAAIUg+tSe0jA/EgIAAHsiayI6WyJ0b2tlblN0YXRzIiwidHJhbnNmZXJzIiwidm9sdW1lIiwiY3VzdG9keU1vdmVzIiwiY3VzdG9keVZvbHVtZSIsImhvbGRlcnMiLCJpc3N1ZWQiLCJyZXRpcmVkIiwiZGF5Il0sInUiOlswLDMsNCw1LDYsNyw4LDksMTBdLCJwIjpbMSwyMCwxLDQyLDEsNTIsMSw1OSwxLDcyLDEsODYsMSw5NCwxLDEwMSwxLDEwOV0sInYiOltbImlkIiwxLDUsNF1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInRva2VuU3RhdHMiLDEsLTEsMV1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MiwieiI6MX0seyJrIjoibyIsInQiOjN9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0cmFuc2ZlcnMiLDQsLTEsMF0sWyJ2b2x1bWUiLDQsLTEsMF0sWyJjdXN0b2R5TW92ZXMiLDQsLTEsMF0sWyJjdXN0b2R5Vm9sdW1lIiw0LC0xLDBdLFsiaG9sZGVycyIsNSw0LDBdLFsiaXNzdWVkIiw0LC0xLDBdLFsicmV0aXJlZCIsNCwtMSwwXSxbImRheSIsNSw0LDBdXSwiaCI6MX0seyJrIjoicyJ9LHsiayI6ImkiLCJzIjo0fV0sImQiOjAsImgiOjMwMTYxNzM4NDl9";

/**
 * The query, prepared:
 *
 *     query($id: Int!) { tokenStats(id: $id) { transfers volume custodyMoves custodyVolume holders issued retired day } }
 */
export const tokenStatsQuery: PqlTypedQuery<TokenStatsVariables, TokenStatsData> = /* @__PURE__ */ pqlQuery(tokenStatsArtifact);
