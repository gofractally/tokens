// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export type WalletVariables = Record<string, never>;

/** The data of the answer: what `read` gives as `data`. */
export interface WalletData {
  user: string | null;
  liveness: {
    state: string;
  } | null;
  balances: {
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
        amount: string;
        heldForMe: string;
        heldForOthers: string;
        state: string;
        frozen: boolean;
        accepted: boolean;
      };
    }[];
    pageInfo: {
      hasNextPage: boolean;
    };
  } | null;
  waiting: {
    edges: {
      node: {
        tokenId: number;
        creditor: string;
        debitor: string;
        amount: string;
        memo: string;
        tag: bigint;
        frozen: boolean;
        settling: boolean | null;
      };
    }[];
    pageInfo: {
      hasNextPage: boolean;
    };
  } | null;
  heldForMe: {
    edges: {
      node: {
        tokenId: number;
        custodian: string;
        amount: string;
        kind: number;
        tag: bigint;
        withdrawable: boolean;
        wholeOnly: boolean;
        frozen: boolean;
      };
    }[];
    pageInfo: {
      hasNextPage: boolean;
    };
  } | null;
  mentioned: {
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
  }[] | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(walletArtifact, { scalars })`). */
export const walletArtifact =
  "cHFsYQHMAAAAcAEAAGIAAAAAAAEQAQAAAAIwIgBkgAAQHQAAEBsAABATAAAAAQACAAMABAAFAAYABwAIAAkACgALAAwADQASAA4ADwAQABEAAQACAAMABAAFAAYAARABAAEABDAPAGSAABAKAAAQCAAAAAIAAwAEAAUABgAIAAkAARABAAEABTAPAGSAABAKAAAQCAAAAAIAAwAEAAUABgAHAAgAARABAAEABhATAAAAAQACAAMABAAFAAYABwAIAAkACgALAAwADQASAA4ADwAQABEAWuWRh6kczBmsDwAAeyJrIjpbInVzZXIiLCJsaXZlbmVzcyIsInN0YXRlIiwiYmFsYW5jZXMiLCJlZGdlcyIsIm5vZGUiLCJ0b2tlbiIsImlkIiwicHJlY2lzaW9uIiwibmFtZSIsImxhYmVsIiwidW5yZWNhbGxhYmxlIiwiaXNzdWVkIiwicmV0aXJlZCIsIm1heElzc3VlZCIsImljb24iLCJ1bmZyZWV6YWJsZSIsImlzc3VlciIsImFwcHJvdmVzSG9sZGVycyIsIm9wZW5Ub0FsbCIsImlzc3VlclNlZXNBbGwiLCJrZWVwc0hpc3RvcnkiLCJ1bmNhbmNlbGxhYmxlIiwicHJveGllcyIsIm1heVByb3h5IiwiY2FuY2VsbGVkIiwiYW1vdW50IiwiaGVsZEZvck1lIiwiaGVsZEZvck90aGVycyIsInN0YXRlIiwiZnJvemVuIiwiYWNjZXB0ZWQiLCJwYWdlSW5mbyIsImhhc05leHRQYWdlIiwid2FpdGluZyIsImVkZ2VzIiwibm9kZSIsInRva2VuSWQiLCJjcmVkaXRvciIsImRlYml0b3IiLCJhbW91bnQiLCJtZW1vIiwidGFnIiwiZnJvemVuIiwic2V0dGxpbmciLCJwYWdlSW5mbyIsImhhc05leHRQYWdlIiwiaGVsZEZvck1lIiwiZWRnZXMiLCJub2RlIiwidG9rZW5JZCIsImN1c3RvZGlhbiIsImFtb3VudCIsImtpbmQiLCJ0YWciLCJ3aXRoZHJhd2FibGUiLCJ3aG9sZU9ubHkiLCJmcm96ZW4iLCJwYWdlSW5mbyIsImhhc05leHRQYWdlIiwibWVudGlvbmVkIiwiaWQiLCJwcmVjaXNpb24iLCJuYW1lIiwibGFiZWwiLCJ1bnJlY2FsbGFibGUiLCJpc3N1ZWQiLCJyZXRpcmVkIiwibWF4SXNzdWVkIiwiaWNvbiIsInVuZnJlZXphYmxlIiwiaXNzdWVyIiwiYXBwcm92ZXNIb2xkZXJzIiwib3BlblRvQWxsIiwiaXNzdWVyU2Vlc0FsbCIsImtlZXBzSGlzdG9yeSIsInVuY2FuY2VsbGFibGUiLCJwcm94aWVzIiwibWF5UHJveHkiLCJjYW5jZWxsZWQiXSwidSI6WzAsMSwzLDQsNyw5LDExLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxLDIyLDIzLDI0LDI1LDI2LDI3LDI4LDI5LDMwLDMxLDMyLDMzLDM0LDM1LDM2LDM3LDM4LDQwLDQxLDQ0LDQ2LDQ4LDQ5LDUwLDUxLDUyLDUzLDU0LDU1LDU2LDU4LDU5LDYyLDY0LDY2LDY3LDY4LDY5LDcwLDcxLDcyLDczLDc0LDc2LDc3LDc5LDgwLDgxLDgyLDgzLDg0LDg1LDg2LDg3LDg4LDg5LDkwLDkxLDkyLDkzLDk0LDk1LDk2LDk3XSwicCI6WzIsMywzLDMsMywxNCw0LDMsNCwyNiw0LDM0LDQsNDEsNCw0OSw0LDUyLDQsNjIsNCw2Nyw0LDczLDQsODYsNCw5Myw0LDEwMSw0LDExMSw0LDExNiw0LDEyOCw0LDEzNSw0LDE1MSw0LDE2MSw0LDE3NSw0LDE4OCw0LDIwMiw0LDIxMCw0LDIxOSw0LDIzMSw0LDIzOCw0LDI0OCw0LDI2Miw0LDI2OCw0LDI3NSw0LDI4OCw0LDI5OSw1LDMsNSwyNSw1LDMzLDUsNDAsNSw0OCw1LDU3LDUsNjUsNSw3Miw1LDc3LDUsODEsNSw4OCw1LDEwMSw1LDExMiw2LDMsNiwyNyw2LDM1LDYsNDIsNiw1MCw2LDYwLDYsNjcsNiw3Miw2LDc2LDYsODksNiw5OSw2LDExMCw2LDEyMSw3LDMsNywxNSw3LDE4LDcsMjgsNywzMyw3LDM5LDcsNTIsNyw1OSw3LDY3LDcsNzcsNyw4Miw3LDk0LDcsMTAxLDcsMTE3LDcsMTI3LDcsMTQxLDcsMTU0LDcsMTY4LDcsMTc2LDcsMTg1XSwidiI6W10sIm4iOlt7ImsiOiJyIiwidyI6NCwibSI6W1sidXNlciIsMSwtMSwxXSxbImxpdmVuZXNzIiwzLC0xLDFdLFsiYmFsYW5jZXMiLDUsLTEsMV0sWyJ3YWl0aW5nIiwxNywtMSwxXSxbImhlbGRGb3JNZSIsMjYsLTEsMV0sWyJtZW50aW9uZWQiLDMzLC0xLDFdXSwiaCI6MX0seyJrIjoibyIsInQiOjIsInoiOjF9LHsiayI6InMifSx7ImsiOiJvIiwidCI6NH0seyJrIjoiciIsInciOjQsIm0iOltbInN0YXRlIiwyLC0xLDBdXSwiaCI6MX0seyJrIjoibyIsInQiOjYsInoiOjF9LHsiayI6Im8iLCJ0Ijo3fSx7ImsiOiJyIiwidyI6NCwibSI6W1siZWRnZXMiLDgsLTEsMF0sWyJwYWdlSW5mbyIsMTYsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6OSwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJub2RlIiwxMCwtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0b2tlbiIsMTEsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJoZWxkRm9yTWUiLDIsLTEsMF0sWyJoZWxkRm9yT3RoZXJzIiwyLC0xLDBdLFsic3RhdGUiLDIsLTEsMF0sWyJmcm96ZW4iLDE0LDEsMF0sWyJhY2NlcHRlZCIsMTQsMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsMTIsNCwwXSxbInByZWNpc2lvbiIsMTMsMSwwXSxbIm5hbWUiLDIsLTEsMF0sWyJsYWJlbCIsMiwtMSwwXSxbInVucmVjYWxsYWJsZSIsMTQsMSwwXSxbImlzc3VlZCIsMiwtMSwwXSxbInJldGlyZWQiLDIsLTEsMF0sWyJtYXhJc3N1ZWQiLDIsLTEsMF0sWyJpY29uIiwxNSwtMSwwXSxbInVuZnJlZXphYmxlIiwxNCwxLDBdLFsiaXNzdWVyIiwyLC0xLDBdLFsiYXBwcm92ZXNIb2xkZXJzIiwxNCwxLDBdLFsib3BlblRvQWxsIiwxNCwxLDBdLFsiaXNzdWVyU2Vlc0FsbCIsMTQsMSwwXSxbImtlZXBzSGlzdG9yeSIsMTQsMSwwXSxbInVuY2FuY2VsbGFibGUiLDE0LDEsMF0sWyJwcm94aWVzIiwxMywxLDBdLFsibWF5UHJveHkiLDEzLDEsMF0sWyJjYW5jZWxsZWQiLDEyLDQsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjF9LHsiayI6ImIifSx7ImsiOiJ5In0seyJrIjoiciIsInciOjEsIm0iOltbImhhc05leHRQYWdlIiwxNCwxLDBdXSwiaCI6MX0seyJrIjoibyIsInQiOjE4LCJ6IjoxfSx7ImsiOiJvIiwidCI6MTl9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJlZGdlcyIsMjAsLTEsMF0sWyJwYWdlSW5mbyIsMjUsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6MjEsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1sibm9kZSIsMjIsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidG9rZW5JZCIsMTIsNCwwXSxbImNyZWRpdG9yIiwyLC0xLDBdLFsiZGViaXRvciIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJ0YWciLDIzLDgsMF0sWyJmcm96ZW4iLDE0LDEsMF0sWyJzZXR0bGluZyIsMjQsLTEsMV1dLCJoIjoxfSx7ImsiOiJpIiwicyI6OH0seyJrIjoibyIsInQiOjE0fSx7ImsiOiJyIiwidyI6MSwibSI6W1siaGFzTmV4dFBhZ2UiLDE0LDEsMF1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MjcsInoiOjF9LHsiayI6Im8iLCJ0IjoyOH0seyJrIjoiciIsInciOjQsIm0iOltbImVkZ2VzIiwyOSwtMSwwXSxbInBhZ2VJbmZvIiwzMiwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0IjozMCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJub2RlIiwzMSwtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0b2tlbklkIiwxMiw0LDBdLFsiY3VzdG9kaWFuIiwyLC0xLDBdLFsiYW1vdW50IiwyLC0xLDBdLFsia2luZCIsMTMsMSwwXSxbInRhZyIsMjMsOCwwXSxbIndpdGhkcmF3YWJsZSIsMTQsMSwwXSxbIndob2xlT25seSIsMTQsMSwwXSxbImZyb3plbiIsMTQsMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3IjoxLCJtIjpbWyJoYXNOZXh0UGFnZSIsMTQsMSwwXV0sImgiOjF9LHsiayI6Im8iLCJ0IjozNH0seyJrIjoibyIsInQiOjM1LCJ6IjoxfSx7ImsiOiJsIiwidCI6MzYsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDEyLDQsMF0sWyJwcmVjaXNpb24iLDEzLDEsMF0sWyJuYW1lIiwyLC0xLDBdLFsibGFiZWwiLDIsLTEsMF0sWyJ1bnJlY2FsbGFibGUiLDE0LDEsMF0sWyJpc3N1ZWQiLDIsLTEsMF0sWyJyZXRpcmVkIiwyLC0xLDBdLFsibWF4SXNzdWVkIiwyLC0xLDBdLFsiaWNvbiIsMTUsLTEsMF0sWyJ1bmZyZWV6YWJsZSIsMTQsMSwwXSxbImlzc3VlciIsMiwtMSwwXSxbImFwcHJvdmVzSG9sZGVycyIsMTQsMSwwXSxbIm9wZW5Ub0FsbCIsMTQsMSwwXSxbImlzc3VlclNlZXNBbGwiLDE0LDEsMF0sWyJrZWVwc0hpc3RvcnkiLDE0LDEsMF0sWyJ1bmNhbmNlbGxhYmxlIiwxNCwxLDBdLFsicHJveGllcyIsMTMsMSwwXSxbIm1heVByb3h5IiwxMywxLDBdLFsiY2FuY2VsbGVkIiwxMiw0LDBdXSwiaCI6MX1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     {
 *       user
 *       liveness { state }
 *       balances(first: 100) { edges { node { token { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } amount heldForMe heldForOthers state frozen accepted } } pageInfo { hasNextPage } }
 *       waiting(first: 100) { edges { node { tokenId creditor debitor amount memo tag frozen settling } } pageInfo { hasNextPage } }
 *       heldForMe(first: 100) { edges { node { tokenId custodian amount kind tag withdrawable wholeOnly frozen } } pageInfo { hasNextPage } }
 *       mentioned { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled }
 *     }
 */
export const walletQuery: PqlTypedQuery<WalletVariables, WalletData> = /* @__PURE__ */ pqlQuery(walletArtifact);
