// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface ApproveRequestVariables {
  /** `$id: String!` */
  id: string;
}

/** The data of the answer: what `read` gives as `data`. */
export interface ApproveRequestData {
  user: string | null;
  request: {
    id: string;
    asker: string;
    sender: string;
    user: string;
    what: string;
    token: number;
    amount: string;
    units: string;
    from: {
      trustee: string;
      beneficiary: string;
      kind: number;
      tag: bigint;
      name: string;
    };
    to: {
      trustee: string;
      beneficiary: string;
      kind: number;
      tag: bigint;
      name: string;
    };
    memo: string;
    standing: {
      each: string;
      total: string;
      days: number;
    } | null;
    made: bigint;
    expires: bigint;
    state: string;
    firstTime: boolean;
    firstApproved: bigint | null;
    back: string | null;
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(approveRequestArtifact, { scalars })`). */
export const approveRequestArtifact =
  "cHFsYQFYAAAAcAEAASYAAAAAABUwIgAAgwAAAQACAAMABAAFAAYABwAIEAUAAAABAAIAAwAEAAkQBQAAAAEAAgADAAQACgALEAMAAAABAAIADAANAA4ADwAQABEAAQAAAJ4uNoYEK3tf5QUAAHsiayI6WyJ1c2VyIiwicmVxdWVzdCIsImlkIiwiYXNrZXIiLCJzZW5kZXIiLCJ1c2VyIiwid2hhdCIsInRva2VuIiwiYW1vdW50IiwidW5pdHMiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwibWVtbyIsInN0YW5kaW5nIiwiZWFjaCIsInRvdGFsIiwiZGF5cyIsIm1hZGUiLCJleHBpcmVzIiwic3RhdGUiLCJmaXJzdFRpbWUiLCJmaXJzdEFwcHJvdmVkIiwiYmFjayJdLCJ1IjpbMCwxLDQsNSw2LDcsOCw5LDEwLDExLDEyLDE0LDE1LDE2LDE3LDE4LDE5LDIxLDIyLDIzLDI0LDI1LDI2LDI3LDI5LDMwLDMxLDMyLDMzLDM0LDM1LDM2LDM3XSwicCI6WzIsMywzLDMsMywyMiwzLDI1LDMsMzEsMywzOCwzLDQzLDMsNDgsMyw1NCwzLDYxLDMsNjcsMyw3NCwzLDgyLDMsOTQsMyw5OSwzLDEwMywzLDExMCwzLDExNSwzLDEyMywzLDEzNSwzLDE0MCwzLDE0NCwzLDE1MSwzLDE1NiwzLDE2NywzLDE3MiwzLDE3OCwzLDE4NSwzLDE5MCwzLDE5OCwzLDIwNCwzLDIxNCwzLDIyOF0sInYiOltbImlkIiwxLDIsLTFdXSwibiI6W3siayI6InIiLCJ3Ijo0LCJtIjpbWyJ1c2VyIiwxLC0xLDFdLFsicmVxdWVzdCIsMywtMSwxXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyLCJ6IjoxfSx7ImsiOiJzIn0seyJrIjoibyIsInQiOjQsInoiOjF9LHsiayI6Im8iLCJ0Ijo1fSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDIsLTEsMF0sWyJhc2tlciIsMiwtMSwwXSxbInNlbmRlciIsMiwtMSwwXSxbInVzZXIiLDIsLTEsMF0sWyJ3aGF0IiwyLC0xLDBdLFsidG9rZW4iLDYsNCwwXSxbImFtb3VudCIsMiwtMSwwXSxbInVuaXRzIiwyLC0xLDBdLFsiZnJvbSIsNywtMSwwXSxbInRvIiwxMCwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJzdGFuZGluZyIsMTEsLTEsMV0sWyJtYWRlIiw5LDgsMF0sWyJleHBpcmVzIiw5LDgsMF0sWyJzdGF0ZSIsMiwtMSwwXSxbImZpcnN0VGltZSIsMTMsMSwwXSxbImZpcnN0QXBwcm92ZWQiLDE0LC0xLDFdLFsiYmFjayIsMTUsLTEsMV1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsOSw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjoxfSx7ImsiOiJpIiwicyI6OH0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsOSw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoxMn0seyJrIjoiciIsInciOjQsIm0iOltbImVhY2giLDIsLTEsMF0sWyJ0b3RhbCIsMiwtMSwwXSxbImRheXMiLDYsNCwwXV0sImgiOjF9LHsiayI6ImIifSx7ImsiOiJvIiwidCI6OX0seyJrIjoibyIsInQiOjIsInoiOjF9XSwiZCI6MCwiaCI6NzA4Njg5MTA4fQ==";

/**
 * The query, prepared:
 *
 *     query($id: String!) {
 *       user
 *       request(id: $id) { id asker sender user what token amount units from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } memo standing { each total days } made expires state firstTime firstApproved back }
 *     }
 */
export const approveRequestQuery: PqlTypedQuery<ApproveRequestVariables, ApproveRequestData> = /* @__PURE__ */ pqlQuery(approveRequestArtifact);
