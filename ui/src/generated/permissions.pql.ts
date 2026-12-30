// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export type PermissionsVariables = Record<string, never>;

/** The data of the answer: what `read` gives as `data`. */
export interface PermissionsData {
  user: string | null;
  permissions: {
    edges: {
      node: {
        app: string;
        tokenId: number;
        token: string;
        each: string;
        total: string;
        days: number;
        taken: string;
        left: string;
        since: bigint;
        payments: {
          at: bigint;
          amount: string;
          memo: string;
        }[];
        to: {
          trustee: string;
          beneficiary: string;
          kind: number;
          tag: bigint;
          name: string;
        } | null;
      };
    }[];
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(permissionsArtifact, { scalars })`). */
export const permissionsArtifact =
  "cHFsYQFCAAAAcAEAAB0AAAAAABEwGQBkgAAQFwAAEBUAAAABAAIAAwAEAAUABgAHAAgACRADAAAAAQACAAoQBQAAAAEAAgADAAQA4hAnjpZriiCbBAAAeyJrIjpbInVzZXIiLCJwZXJtaXNzaW9ucyIsImVkZ2VzIiwibm9kZSIsImFwcCIsInRva2VuSWQiLCJ0b2tlbiIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJ0YWtlbiIsImxlZnQiLCJzaW5jZSIsInBheW1lbnRzIiwiYXQiLCJhbW91bnQiLCJtZW1vIiwidG8iLCJ0cnVzdGVlIiwiYmVuZWZpY2lhcnkiLCJraW5kIiwidGFnIiwibmFtZSJdLCJ1IjpbMCwxLDQsNiw4LDksMTAsMTEsMTIsMTMsMTQsMTUsMTYsMTcsMTksMjAsMjEsMjIsMjQsMjUsMjYsMjcsMjhdLCJwIjpbMiwzLDMsMywzLDI5LDMsMzcsMyw0NCwzLDQ4LDMsNTYsMyw2MiwzLDY3LDMsNzMsMyw3OCwzLDg0LDMsODksMyw5NSwzLDEwNiwzLDEwOSwzLDExNiwzLDEyMywzLDEyOCwzLDEzNiwzLDE0OCwzLDE1MywzLDE1N10sInYiOltdLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJwZXJtaXNzaW9ucyIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjQsInoiOjF9LHsiayI6Im8iLCJ0Ijo1fSx7ImsiOiJyIiwidyI6NCwibSI6W1siZWRnZXMiLDYsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6NywidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJub2RlIiw4LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbImFwcCIsMiwtMSwwXSxbInRva2VuSWQiLDksNCwwXSxbInRva2VuIiwyLC0xLDBdLFsiZWFjaCIsMiwtMSwwXSxbInRvdGFsIiwyLC0xLDBdLFsiZGF5cyIsOSw0LDBdLFsidGFrZW4iLDIsLTEsMF0sWyJsZWZ0IiwyLC0xLDBdLFsic2luY2UiLDEwLDgsMF0sWyJwYXltZW50cyIsMTEsLTEsMF0sWyJ0byIsMTMsLTEsMV1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjh9LHsiayI6ImwiLCJ0IjoxMiwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJhdCIsMTAsOCwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MTR9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0cnVzdGVlIiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJraW5kIiwxNSwxLDBdLFsidGFnIiwxMCw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjoxfV0sImQiOjAsImgiOjMwMTYxNzM4NDl9";

/**
 * The query, prepared:
 *
 *     {
 *       user
 *       permissions(first: 100) { edges { node { app tokenId token each total days taken left since payments { at amount memo } to { trustee beneficiary kind tag name } } } }
 *     }
 */
export const permissionsQuery: PqlTypedQuery<PermissionsVariables, PermissionsData> = /* @__PURE__ */ pqlQuery(permissionsArtifact);
