// Generated from a prepared pql query (pql-prepare). Do not edit.

import { pqlQuery, type PqlTypedQuery } from "psio/pql-runtime";

/** The variables of the query: what `request` takes. */
export interface GroupsVariables {
  /** `$token: Int!` */
  token: number;
  /** `$rows: Int!` */
  rows: number;
}

/** The data of the answer: what `read` gives as `data`. */
export interface GroupsData {
  user: string | null;
  groups: {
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
    title: string;
    accepted: boolean;
    refused: boolean;
    balance: {
      address: {
        trustee: string;
        beneficiary: string;
        kind: number;
        tag: bigint;
        name: string;
      };
      key: string;
      what: string;
      party: string;
      name: string;
      memo: string;
      amount: string;
      figure: string;
      note: string;
      detail: string[];
      marks: {
        text: string;
        tone: string;
      }[];
      actions: {
        label: string;
        primary: boolean;
        form: boolean;
        draft: {
          kind: string;
          token: number;
          tokenText: string;
          account: string;
          beneficiary: string;
          amount: string;
          memo: string;
          name: string;
          other: string;
          typeText: string;
          tag: string;
          each: string;
          total: string;
          days: string;
          option: string;
          second: string;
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
          requireAck: boolean;
          fromNowOn: boolean;
          fixed: string[] | null;
        };
      }[];
      more: {
        label: string;
        primary: boolean;
        form: boolean;
        draft: {
          kind: string;
          token: number;
          tokenText: string;
          account: string;
          beneficiary: string;
          amount: string;
          memo: string;
          name: string;
          other: string;
          typeText: string;
          tag: string;
          each: string;
          total: string;
          days: string;
          option: string;
          second: string;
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
          requireAck: boolean;
          fromNowOn: boolean;
          fixed: string[] | null;
        };
      }[];
      names: string[];
    };
    yours: {
      id: string;
      heading: string;
      role: string;
      partyHeading: string;
      nameHeading: string;
      amountHeading: string;
      total: string;
      totalNote: string;
      empty: string;
      rows: {
        address: {
          trustee: string;
          beneficiary: string;
          kind: number;
          tag: bigint;
          name: string;
        };
        key: string;
        what: string;
        party: string;
        name: string;
        memo: string;
        amount: string;
        figure: string;
        note: string;
        detail: string[];
        marks: {
          text: string;
          tone: string;
        }[];
        actions: {
          label: string;
          primary: boolean;
          form: boolean;
          draft: {
            kind: string;
            token: number;
            tokenText: string;
            account: string;
            beneficiary: string;
            amount: string;
            memo: string;
            name: string;
            other: string;
            typeText: string;
            tag: string;
            each: string;
            total: string;
            days: string;
            option: string;
            second: string;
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
            requireAck: boolean;
            fromNowOn: boolean;
            fixed: string[] | null;
          };
        }[];
        more: {
          label: string;
          primary: boolean;
          form: boolean;
          draft: {
            kind: string;
            token: number;
            tokenText: string;
            account: string;
            beneficiary: string;
            amount: string;
            memo: string;
            name: string;
            other: string;
            typeText: string;
            tag: string;
            each: string;
            total: string;
            days: string;
            option: string;
            second: string;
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
            requireAck: boolean;
            fromNowOn: boolean;
            fixed: string[] | null;
          };
        }[];
        names: string[];
      }[];
    };
    heldForYou: {
      id: string;
      heading: string;
      role: string;
      partyHeading: string;
      nameHeading: string;
      amountHeading: string;
      total: string;
      totalNote: string;
      empty: string;
      rows: {
        address: {
          trustee: string;
          beneficiary: string;
          kind: number;
          tag: bigint;
          name: string;
        };
        key: string;
        what: string;
        party: string;
        name: string;
        memo: string;
        amount: string;
        figure: string;
        note: string;
        detail: string[];
        marks: {
          text: string;
          tone: string;
        }[];
        actions: {
          label: string;
          primary: boolean;
          form: boolean;
          draft: {
            kind: string;
            token: number;
            tokenText: string;
            account: string;
            beneficiary: string;
            amount: string;
            memo: string;
            name: string;
            other: string;
            typeText: string;
            tag: string;
            each: string;
            total: string;
            days: string;
            option: string;
            second: string;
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
            requireAck: boolean;
            fromNowOn: boolean;
            fixed: string[] | null;
          };
        }[];
        more: {
          label: string;
          primary: boolean;
          form: boolean;
          draft: {
            kind: string;
            token: number;
            tokenText: string;
            account: string;
            beneficiary: string;
            amount: string;
            memo: string;
            name: string;
            other: string;
            typeText: string;
            tag: string;
            each: string;
            total: string;
            days: string;
            option: string;
            second: string;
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
            requireAck: boolean;
            fromNowOn: boolean;
            fixed: string[] | null;
          };
        }[];
        names: string[];
      }[];
    };
    heldByYou: {
      id: string;
      heading: string;
      role: string;
      partyHeading: string;
      nameHeading: string;
      amountHeading: string;
      total: string;
      totalNote: string;
      empty: string;
      rows: {
        address: {
          trustee: string;
          beneficiary: string;
          kind: number;
          tag: bigint;
          name: string;
        };
        key: string;
        what: string;
        party: string;
        name: string;
        memo: string;
        amount: string;
        figure: string;
        note: string;
        detail: string[];
        marks: {
          text: string;
          tone: string;
        }[];
        actions: {
          label: string;
          primary: boolean;
          form: boolean;
          draft: {
            kind: string;
            token: number;
            tokenText: string;
            account: string;
            beneficiary: string;
            amount: string;
            memo: string;
            name: string;
            other: string;
            typeText: string;
            tag: string;
            each: string;
            total: string;
            days: string;
            option: string;
            second: string;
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
            requireAck: boolean;
            fromNowOn: boolean;
            fixed: string[] | null;
          };
        }[];
        more: {
          label: string;
          primary: boolean;
          form: boolean;
          draft: {
            kind: string;
            token: number;
            tokenText: string;
            account: string;
            beneficiary: string;
            amount: string;
            memo: string;
            name: string;
            other: string;
            typeText: string;
            tag: string;
            each: string;
            total: string;
            days: string;
            option: string;
            second: string;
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
            requireAck: boolean;
            fromNowOn: boolean;
            fixed: string[] | null;
          };
        }[];
        names: string[];
      }[];
    };
    toClaim: string;
    notes: string[];
    more: string;
    names: string[];
  } | null;
}

/** The prepared query as `pqlQuery` takes it (for a page that reads scalars of its own: `pqlQuery(groupsArtifact, { scalars })`). */
export const groupsArtifact =
  "cHFsYQHOAwAAcAEAAt8BAAAAAAgw2gEAAwGHABATAAAAAQACAAMABAAFAAYABwAIAAkACgALAAwADQASAA4ADwAQABEAAQACAAMABAAFEGUAABAFAAAAAQACAAMABAABAAIAAwAEAAUABgAHAAgACQAKEAIAAAABAAsQJgAAAAEAAgADECEAAAABAAIAAwAEAAUABgAHAAgACQAKAAsADAANAA4ADwAQEAUAAAABAAIAAwAEABEQBQAAAAEAAgADAAQAEgATABQADBAmAAAAAQACAAMQIQAAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0ADgAPABAQBQAAAAEAAgADAAQAERAFAAAAAQACAAMABAASABMAFAANAAYQcAAAAAEAAgADAAQABQAGAAcACAAJEGUAABAFAAAAAQACAAMABAABAAIAAwAEAAUABgAHAAgACQAKEAIAAAABAAsQJgAAAAEAAgADECEAAAABAAIAAwAEAAUABgAHAAgACQAKAAsADAANAA4ADwAQEAUAAAABAAIAAwAEABEQBQAAAAEAAgADAAQAEgATABQADBAmAAAAAQACAAMQIQAAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0ADgAPABAQBQAAAAEAAgADAAQAERAFAAAAAQACAAMABAASABMAFAANAAcQcAAAAAEAAgADAAQABQAGAAcACAAJEGUAABAFAAAAAQACAAMABAABAAIAAwAEAAUABgAHAAgACQAKEAIAAAABAAsQJgAAAAEAAgADECEAAAABAAIAAwAEAAUABgAHAAgACQAKAAsADAANAA4ADwAQEAUAAAABAAIAAwAEABEQBQAAAAEAAgADAAQAEgATABQADBAmAAAAAQACAAMQIQAAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0ADgAPABAQBQAAAAEAAgADAAQAERAFAAAAAQACAAMABAASABMAFAANAAgQcAAAAAEAAgADAAQABQAGAAcACAAJEGUAABAFAAAAAQACAAMABAABAAIAAwAEAAUABgAHAAgACQAKEAIAAAABAAsQJgAAAAEAAgADECEAAAABAAIAAwAEAAUABgAHAAgACQAKAAsADAANAA4ADwAQEAUAAAABAAIAAwAEABEQBQAAAAEAAgADAAQAEgATABQADBAmAAAAAQACAAMQIQAAAAEAAgADAAQABQAGAAcACAAJAAoACwAMAA0ADgAPABAQBQAAAAEAAgADAAQAERAFAAAAAQACAAMABAASABMAFAANAAkACgALAA0AAQAAAAEAAACbjvOKHToY7OlIAAB7ImsiOlsidXNlciIsImdyb3VwcyIsInRva2VuIiwiaWQiLCJwcmVjaXNpb24iLCJuYW1lIiwibGFiZWwiLCJ1bnJlY2FsbGFibGUiLCJpc3N1ZWQiLCJyZXRpcmVkIiwibWF4SXNzdWVkIiwiaWNvbiIsInVuZnJlZXphYmxlIiwiaXNzdWVyIiwiYXBwcm92ZXNIb2xkZXJzIiwib3BlblRvQWxsIiwiaXNzdWVyU2Vlc0FsbCIsImtlZXBzSGlzdG9yeSIsInVuY2FuY2VsbGFibGUiLCJwcm94aWVzIiwibWF5UHJveHkiLCJjYW5jZWxsZWQiLCJ0b2tlbk5hbWUiLCJ0aXRsZSIsImFjY2VwdGVkIiwicmVmdXNlZCIsImJhbGFuY2UiLCJhZGRyZXNzIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJrZXkiLCJ3aGF0IiwicGFydHkiLCJuYW1lIiwibWVtbyIsImFtb3VudCIsImZpZ3VyZSIsIm5vdGUiLCJkZXRhaWwiLCJtYXJrcyIsInRleHQiLCJ0b25lIiwiYWN0aW9ucyIsImxhYmVsIiwicHJpbWFyeSIsImZvcm0iLCJkcmFmdCIsImtpbmQiLCJ0b2tlbiIsInRva2VuVGV4dCIsImFjY291bnQiLCJiZW5lZmljaWFyeSIsImFtb3VudCIsIm1lbW8iLCJuYW1lIiwib3RoZXIiLCJ0eXBlVGV4dCIsInRhZyIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJvcHRpb24iLCJzZWNvbmQiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwicmVxdWlyZUFjayIsImZyb21Ob3dPbiIsImZpeGVkIiwibW9yZSIsImxhYmVsIiwicHJpbWFyeSIsImZvcm0iLCJkcmFmdCIsImtpbmQiLCJ0b2tlbiIsInRva2VuVGV4dCIsImFjY291bnQiLCJiZW5lZmljaWFyeSIsImFtb3VudCIsIm1lbW8iLCJuYW1lIiwib3RoZXIiLCJ0eXBlVGV4dCIsInRhZyIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJvcHRpb24iLCJzZWNvbmQiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwicmVxdWlyZUFjayIsImZyb21Ob3dPbiIsImZpeGVkIiwibmFtZXMiLCJ5b3VycyIsImlkIiwiaGVhZGluZyIsInJvbGUiLCJwYXJ0eUhlYWRpbmciLCJuYW1lSGVhZGluZyIsImFtb3VudEhlYWRpbmciLCJ0b3RhbCIsInRvdGFsTm90ZSIsImVtcHR5Iiwicm93cyIsImFkZHJlc3MiLCJ0cnVzdGVlIiwiYmVuZWZpY2lhcnkiLCJraW5kIiwidGFnIiwibmFtZSIsImtleSIsIndoYXQiLCJwYXJ0eSIsIm5hbWUiLCJtZW1vIiwiYW1vdW50IiwiZmlndXJlIiwibm90ZSIsImRldGFpbCIsIm1hcmtzIiwidGV4dCIsInRvbmUiLCJhY3Rpb25zIiwibGFiZWwiLCJwcmltYXJ5IiwiZm9ybSIsImRyYWZ0Iiwia2luZCIsInRva2VuIiwidG9rZW5UZXh0IiwiYWNjb3VudCIsImJlbmVmaWNpYXJ5IiwiYW1vdW50IiwibWVtbyIsIm5hbWUiLCJvdGhlciIsInR5cGVUZXh0IiwidGFnIiwiZWFjaCIsInRvdGFsIiwiZGF5cyIsIm9wdGlvbiIsInNlY29uZCIsImZyb20iLCJ0cnVzdGVlIiwiYmVuZWZpY2lhcnkiLCJraW5kIiwidGFnIiwibmFtZSIsInRvIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJyZXF1aXJlQWNrIiwiZnJvbU5vd09uIiwiZml4ZWQiLCJtb3JlIiwibGFiZWwiLCJwcmltYXJ5IiwiZm9ybSIsImRyYWZ0Iiwia2luZCIsInRva2VuIiwidG9rZW5UZXh0IiwiYWNjb3VudCIsImJlbmVmaWNpYXJ5IiwiYW1vdW50IiwibWVtbyIsIm5hbWUiLCJvdGhlciIsInR5cGVUZXh0IiwidGFnIiwiZWFjaCIsInRvdGFsIiwiZGF5cyIsIm9wdGlvbiIsInNlY29uZCIsImZyb20iLCJ0cnVzdGVlIiwiYmVuZWZpY2lhcnkiLCJraW5kIiwidGFnIiwibmFtZSIsInRvIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJyZXF1aXJlQWNrIiwiZnJvbU5vd09uIiwiZml4ZWQiLCJuYW1lcyIsImhlbGRGb3JZb3UiLCJpZCIsImhlYWRpbmciLCJyb2xlIiwicGFydHlIZWFkaW5nIiwibmFtZUhlYWRpbmciLCJhbW91bnRIZWFkaW5nIiwidG90YWwiLCJ0b3RhbE5vdGUiLCJlbXB0eSIsInJvd3MiLCJhZGRyZXNzIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJrZXkiLCJ3aGF0IiwicGFydHkiLCJuYW1lIiwibWVtbyIsImFtb3VudCIsImZpZ3VyZSIsIm5vdGUiLCJkZXRhaWwiLCJtYXJrcyIsInRleHQiLCJ0b25lIiwiYWN0aW9ucyIsImxhYmVsIiwicHJpbWFyeSIsImZvcm0iLCJkcmFmdCIsImtpbmQiLCJ0b2tlbiIsInRva2VuVGV4dCIsImFjY291bnQiLCJiZW5lZmljaWFyeSIsImFtb3VudCIsIm1lbW8iLCJuYW1lIiwib3RoZXIiLCJ0eXBlVGV4dCIsInRhZyIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJvcHRpb24iLCJzZWNvbmQiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwicmVxdWlyZUFjayIsImZyb21Ob3dPbiIsImZpeGVkIiwibW9yZSIsImxhYmVsIiwicHJpbWFyeSIsImZvcm0iLCJkcmFmdCIsImtpbmQiLCJ0b2tlbiIsInRva2VuVGV4dCIsImFjY291bnQiLCJiZW5lZmljaWFyeSIsImFtb3VudCIsIm1lbW8iLCJuYW1lIiwib3RoZXIiLCJ0eXBlVGV4dCIsInRhZyIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJvcHRpb24iLCJzZWNvbmQiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwicmVxdWlyZUFjayIsImZyb21Ob3dPbiIsImZpeGVkIiwibmFtZXMiLCJoZWxkQnlZb3UiLCJpZCIsImhlYWRpbmciLCJyb2xlIiwicGFydHlIZWFkaW5nIiwibmFtZUhlYWRpbmciLCJhbW91bnRIZWFkaW5nIiwidG90YWwiLCJ0b3RhbE5vdGUiLCJlbXB0eSIsInJvd3MiLCJhZGRyZXNzIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJrZXkiLCJ3aGF0IiwicGFydHkiLCJuYW1lIiwibWVtbyIsImFtb3VudCIsImZpZ3VyZSIsIm5vdGUiLCJkZXRhaWwiLCJtYXJrcyIsInRleHQiLCJ0b25lIiwiYWN0aW9ucyIsImxhYmVsIiwicHJpbWFyeSIsImZvcm0iLCJkcmFmdCIsImtpbmQiLCJ0b2tlbiIsInRva2VuVGV4dCIsImFjY291bnQiLCJiZW5lZmljaWFyeSIsImFtb3VudCIsIm1lbW8iLCJuYW1lIiwib3RoZXIiLCJ0eXBlVGV4dCIsInRhZyIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJvcHRpb24iLCJzZWNvbmQiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwicmVxdWlyZUFjayIsImZyb21Ob3dPbiIsImZpeGVkIiwibW9yZSIsImxhYmVsIiwicHJpbWFyeSIsImZvcm0iLCJkcmFmdCIsImtpbmQiLCJ0b2tlbiIsInRva2VuVGV4dCIsImFjY291bnQiLCJiZW5lZmljaWFyeSIsImFtb3VudCIsIm1lbW8iLCJuYW1lIiwib3RoZXIiLCJ0eXBlVGV4dCIsInRhZyIsImVhY2giLCJ0b3RhbCIsImRheXMiLCJvcHRpb24iLCJzZWNvbmQiLCJmcm9tIiwidHJ1c3RlZSIsImJlbmVmaWNpYXJ5Iiwia2luZCIsInRhZyIsIm5hbWUiLCJ0byIsInRydXN0ZWUiLCJiZW5lZmljaWFyeSIsImtpbmQiLCJ0YWciLCJuYW1lIiwicmVxdWlyZUFjayIsImZyb21Ob3dPbiIsImZpeGVkIiwibmFtZXMiLCJ0b0NsYWltIiwibm90ZXMiLCJtb3JlIiwibmFtZXMiXSwidSI6WzAsMSw1LDcsOCw5LDEwLDExLDEyLDEzLDE0LDE1LDE2LDE3LDE4LDE5LDIwLDIxLDIyLDIzLDI0LDI1LDI2LDI3LDI4LDI5LDMwLDMyLDM0LDM1LDM2LDM3LDM4LDM5LDQwLDQxLDQyLDQzLDQ0LDQ1LDQ2LDQ3LDQ4LDUwLDUxLDUyLDU0LDU1LDU2LDU3LDU5LDYwLDYxLDYyLDYzLDY0LDY1LDY2LDY3LDY4LDY5LDcwLDcxLDcyLDczLDc0LDc1LDc3LDc4LDc5LDgwLDgxLDgyLDg0LDg1LDg2LDg3LDg4LDg5LDkwLDkxLDkyLDk0LDk1LDk2LDk3LDk5LDEwMCwxMDEsMTAyLDEwMywxMDQsMTA1LDEwNiwxMDcsMTA4LDEwOSwxMTAsMTExLDExMiwxMTMsMTE0LDExNSwxMTcsMTE4LDExOSwxMjAsMTIxLDEyMiwxMjQsMTI1LDEyNiwxMjcsMTI4LDEyOSwxMzAsMTMxLDEzMiwxMzMsMTM1LDEzNiwxMzcsMTM4LDEzOSwxNDAsMTQxLDE0MiwxNDMsMTQ0LDE0NiwxNDgsMTQ5LDE1MCwxNTEsMTUyLDE1MywxNTQsMTU1LDE1NiwxNTcsMTU4LDE1OSwxNjAsMTYxLDE2MiwxNjQsMTY1LDE2NiwxNjgsMTY5LDE3MCwxNzEsMTczLDE3NCwxNzUsMTc2LDE3NywxNzgsMTc5LDE4MCwxODEsMTgyLDE4MywxODQsMTg1LDE4NiwxODcsMTg4LDE4OSwxOTEsMTkyLDE5MywxOTQsMTk1LDE5NiwxOTgsMTk5LDIwMCwyMDEsMjAyLDIwMywyMDQsMjA1LDIwNiwyMDgsMjA5LDIxMCwyMTEsMjEzLDIxNCwyMTUsMjE2LDIxNywyMTgsMjE5LDIyMCwyMjEsMjIyLDIyMywyMjQsMjI1LDIyNiwyMjcsMjI4LDIyOSwyMzEsMjMyLDIzMywyMzQsMjM1LDIzNiwyMzgsMjM5LDI0MCwyNDEsMjQyLDI0MywyNDQsMjQ1LDI0NiwyNDcsMjQ5LDI1MCwyNTEsMjUyLDI1MywyNTQsMjU1LDI1NiwyNTcsMjU4LDI2MCwyNjIsMjYzLDI2NCwyNjUsMjY2LDI2NywyNjgsMjY5LDI3MCwyNzEsMjcyLDI3MywyNzQsMjc1LDI3NiwyNzgsMjc5LDI4MCwyODIsMjgzLDI4NCwyODUsMjg3LDI4OCwyODksMjkwLDI5MSwyOTIsMjkzLDI5NCwyOTUsMjk2LDI5NywyOTgsMjk5LDMwMCwzMDEsMzAyLDMwMywzMDUsMzA2LDMwNywzMDgsMzA5LDMxMCwzMTIsMzEzLDMxNCwzMTUsMzE2LDMxNywzMTgsMzE5LDMyMCwzMjIsMzIzLDMyNCwzMjUsMzI3LDMyOCwzMjksMzMwLDMzMSwzMzIsMzMzLDMzNCwzMzUsMzM2LDMzNywzMzgsMzM5LDM0MCwzNDEsMzQyLDM0MywzNDUsMzQ2LDM0NywzNDgsMzQ5LDM1MCwzNTIsMzUzLDM1NCwzNTUsMzU2LDM1NywzNTgsMzU5LDM2MCwzNjEsMzYzLDM2NCwzNjUsMzY2LDM2NywzNjgsMzY5LDM3MCwzNzEsMzcyLDM3NCwzNzYsMzc3LDM3OCwzNzksMzgwLDM4MSwzODIsMzgzLDM4NCwzODUsMzg2LDM4NywzODgsMzg5LDM5MCwzOTIsMzkzLDM5NCwzOTYsMzk3LDM5OCwzOTksNDAxLDQwMiw0MDMsNDA0LDQwNSw0MDYsNDA3LDQwOCw0MDksNDEwLDQxMSw0MTIsNDEzLDQxNCw0MTUsNDE2LDQxNyw0MTksNDIwLDQyMSw0MjIsNDIzLDQyNCw0MjYsNDI3LDQyOCw0MjksNDMwLDQzMSw0MzIsNDMzLDQzNCw0MzYsNDM3LDQzOCw0MzksNDQxLDQ0Miw0NDMsNDQ0LDQ0NSw0NDYsNDQ3LDQ0OCw0NDksNDUwLDQ1MSw0NTIsNDUzLDQ1NCw0NTUsNDU2LDQ1Nyw0NTksNDYwLDQ2MSw0NjIsNDYzLDQ2NCw0NjYsNDY3LDQ2OCw0NjksNDcwLDQ3MSw0NzIsNDczLDQ3NCw0NzUsNDc2LDQ3Nyw0NzhdLCJwIjpbMiwzLDMsMywzLDQwLDMsNDgsMyw1MSwzLDYxLDMsNjYsMyw3MiwzLDg1LDMsOTIsMywxMDAsMywxMTAsMywxMTUsMywxMjcsMywxMzQsMywxNTAsMywxNjAsMywxNzQsMywxODcsMywyMDEsMywyMDksMywyMTgsMywyMzAsMywyNDAsMywyNDYsMywyNTUsMywyNjMsMywyNzMsMywyODMsMywyOTEsMywzMDMsMywzMDgsMywzMTIsMywzMTksMywzMjMsMywzMjgsMywzMzQsMywzMzksMywzNDQsMywzNTEsMywzNTgsMywzNjMsMywzNzAsMywzNzgsMywzODMsMywzOTAsMyw0MDAsMyw0MDYsMyw0MTQsMyw0MTksMyw0MjcsMyw0MzIsMyw0MzgsMyw0NDgsMyw0NTYsMyw0NjgsMyw0NzUsMyw0ODAsMyw0ODUsMyw0OTEsMyw1MDAsMyw1MDQsMyw1MDksMyw1MTUsMyw1MjAsMyw1MjcsMyw1MzQsMyw1NDEsMyw1NDksMyw1NjEsMyw1NjYsMyw1NzAsMyw1NzcsMyw1ODIsMyw1OTAsMyw2MDIsMyw2MDcsMyw2MTEsMyw2MTgsMyw2MjksMyw2MzksMyw2NDksMyw2NTYsMyw2NjIsMyw2NzAsMyw2NzUsMyw2ODMsMyw2ODgsMyw2OTQsMyw3MDQsMyw3MTIsMyw3MjQsMyw3MzEsMyw3MzYsMyw3NDEsMyw3NDcsMyw3NTYsMyw3NjAsMyw3NjUsMyw3NzEsMyw3NzYsMyw3ODMsMyw3OTAsMyw3OTcsMyw4MDUsMyw4MTcsMyw4MjIsMyw4MjYsMyw4MzMsMyw4MzgsMyw4NDYsMyw4NTgsMyw4NjMsMyw4NjcsMyw4NzQsMyw4ODUsMyw4OTUsMyw5MDUsMyw5MTMsMyw5MjEsMyw5MjQsMyw5MzIsMyw5MzcsMyw5NTAsMyw5NjIsMyw5NzYsMyw5ODIsMyw5OTIsMyw5OTgsMywxMDA1LDMsMTAxNSwzLDEwMjMsMywxMDM1LDMsMTA0MCwzLDEwNDQsMywxMDUxLDMsMTA1NSwzLDEwNjAsMywxMDY2LDMsMTA3MSwzLDEwNzYsMywxMDgzLDMsMTA5MCwzLDEwOTUsMywxMTAyLDMsMTExMCwzLDExMTUsMywxMTIyLDMsMTEzMiwzLDExMzgsMywxMTQ2LDMsMTE1MSwzLDExNTksMywxMTY0LDMsMTE3MCwzLDExODAsMywxMTg4LDMsMTIwMCwzLDEyMDcsMywxMjEyLDMsMTIxNywzLDEyMjMsMywxMjMyLDMsMTIzNiwzLDEyNDEsMywxMjQ3LDMsMTI1MiwzLDEyNTksMywxMjY2LDMsMTI3MywzLDEyODEsMywxMjkzLDMsMTI5OCwzLDEzMDIsMywxMzA5LDMsMTMxNCwzLDEzMjIsMywxMzM0LDMsMTMzOSwzLDEzNDMsMywxMzUwLDMsMTM2MSwzLDEzNzEsMywxMzgxLDMsMTM4OCwzLDEzOTQsMywxNDAyLDMsMTQwNywzLDE0MTUsMywxNDIwLDMsMTQyNiwzLDE0MzYsMywxNDQ0LDMsMTQ1NiwzLDE0NjMsMywxNDY4LDMsMTQ3MywzLDE0NzksMywxNDg4LDMsMTQ5MiwzLDE0OTcsMywxNTAzLDMsMTUwOCwzLDE1MTUsMywxNTIyLDMsMTUyOSwzLDE1MzcsMywxNTQ5LDMsMTU1NCwzLDE1NTgsMywxNTY1LDMsMTU3MCwzLDE1NzgsMywxNTkwLDMsMTU5NSwzLDE1OTksMywxNjA2LDMsMTYxNywzLDE2MjcsMywxNjM3LDMsMTY0NywzLDE2NjAsMywxNjYzLDMsMTY3MSwzLDE2NzYsMywxNjg5LDMsMTcwMSwzLDE3MTUsMywxNzIxLDMsMTczMSwzLDE3MzcsMywxNzQ0LDMsMTc1NCwzLDE3NjIsMywxNzc0LDMsMTc3OSwzLDE3ODMsMywxNzkwLDMsMTc5NCwzLDE3OTksMywxODA1LDMsMTgxMCwzLDE4MTUsMywxODIyLDMsMTgyOSwzLDE4MzQsMywxODQxLDMsMTg0OSwzLDE4NTQsMywxODYxLDMsMTg3MSwzLDE4NzcsMywxODg1LDMsMTg5MCwzLDE4OTgsMywxOTAzLDMsMTkwOSwzLDE5MTksMywxOTI3LDMsMTkzOSwzLDE5NDYsMywxOTUxLDMsMTk1NiwzLDE5NjIsMywxOTcxLDMsMTk3NSwzLDE5ODAsMywxOTg2LDMsMTk5MSwzLDE5OTgsMywyMDA1LDMsMjAxMiwzLDIwMjAsMywyMDMyLDMsMjAzNywzLDIwNDEsMywyMDQ4LDMsMjA1MywzLDIwNjEsMywyMDczLDMsMjA3OCwzLDIwODIsMywyMDg5LDMsMjEwMCwzLDIxMTAsMywyMTIwLDMsMjEyNywzLDIxMzMsMywyMTQxLDMsMjE0NiwzLDIxNTQsMywyMTU5LDMsMjE2NSwzLDIxNzUsMywyMTgzLDMsMjE5NSwzLDIyMDIsMywyMjA3LDMsMjIxMiwzLDIyMTgsMywyMjI3LDMsMjIzMSwzLDIyMzYsMywyMjQyLDMsMjI0NywzLDIyNTQsMywyMjYxLDMsMjI2OCwzLDIyNzYsMywyMjg4LDMsMjI5MywzLDIyOTcsMywyMzA0LDMsMjMwOSwzLDIzMTcsMywyMzI5LDMsMjMzNCwzLDIzMzgsMywyMzQ1LDMsMjM1NiwzLDIzNjYsMywyMzc2LDMsMjM4NiwzLDIzOTgsMywyNDAxLDMsMjQwOSwzLDI0MTQsMywyNDI3LDMsMjQzOSwzLDI0NTMsMywyNDU5LDMsMjQ2OSwzLDI0NzUsMywyNDgyLDMsMjQ5MiwzLDI1MDAsMywyNTEyLDMsMjUxNywzLDI1MjEsMywyNTI4LDMsMjUzMiwzLDI1MzcsMywyNTQzLDMsMjU0OCwzLDI1NTMsMywyNTYwLDMsMjU2NywzLDI1NzIsMywyNTc5LDMsMjU4NywzLDI1OTIsMywyNTk5LDMsMjYwOSwzLDI2MTUsMywyNjIzLDMsMjYyOCwzLDI2MzYsMywyNjQxLDMsMjY0NywzLDI2NTcsMywyNjY1LDMsMjY3NywzLDI2ODQsMywyNjg5LDMsMjY5NCwzLDI3MDAsMywyNzA5LDMsMjcxMywzLDI3MTgsMywyNzI0LDMsMjcyOSwzLDI3MzYsMywyNzQzLDMsMjc1MCwzLDI3NTgsMywyNzcwLDMsMjc3NSwzLDI3NzksMywyNzg2LDMsMjc5MSwzLDI3OTksMywyODExLDMsMjgxNiwzLDI4MjAsMywyODI3LDMsMjgzOCwzLDI4NDgsMywyODU4LDMsMjg2NSwzLDI4NzEsMywyODc5LDMsMjg4NCwzLDI4OTIsMywyODk3LDMsMjkwMywzLDI5MTMsMywyOTIxLDMsMjkzMywzLDI5NDAsMywyOTQ1LDMsMjk1MCwzLDI5NTYsMywyOTY1LDMsMjk2OSwzLDI5NzQsMywyOTgwLDMsMjk4NSwzLDI5OTIsMywyOTk5LDMsMzAwNiwzLDMwMTQsMywzMDI2LDMsMzAzMSwzLDMwMzUsMywzMDQyLDMsMzA0NywzLDMwNTUsMywzMDY3LDMsMzA3MiwzLDMwNzYsMywzMDgzLDMsMzA5NCwzLDMxMDQsMywzMTE0LDMsMzEyNCwzLDMxMzIsMywzMTM4LDMsMzE0M10sInYiOltbInRva2VuIiwxLDcsNF0sWyJyb3dzIiwxLDcsNF1dLCJuIjpbeyJrIjoiciIsInciOjQsIm0iOltbInVzZXIiLDEsLTEsMV0sWyJncm91cHMiLDMsLTEsMV1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MiwieiI6MX0seyJrIjoicyJ9LHsiayI6Im8iLCJ0Ijo0LCJ6IjoxfSx7ImsiOiJvIiwidCI6NX0seyJrIjoiciIsInciOjQsIm0iOltbInRva2VuIiw2LC0xLDBdLFsidG9rZW5OYW1lIiwyLC0xLDBdLFsidGl0bGUiLDIsLTEsMF0sWyJhY2NlcHRlZCIsOSwxLDBdLFsicmVmdXNlZCIsOSwxLDBdLFsiYmFsYW5jZSIsMTEsLTEsMF0sWyJ5b3VycyIsMzIsLTEsMF0sWyJoZWxkRm9yWW91Iiw1NCwtMSwwXSxbImhlbGRCeVlvdSIsNzYsLTEsMF0sWyJ0b0NsYWltIiwyLC0xLDBdLFsibm90ZXMiLDk4LC0xLDBdLFsibW9yZSIsMiwtMSwwXSxbIm5hbWVzIiw5OSwtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJpZCIsNyw0LDBdLFsicHJlY2lzaW9uIiw4LDEsMF0sWyJuYW1lIiwyLC0xLDBdLFsibGFiZWwiLDIsLTEsMF0sWyJ1bnJlY2FsbGFibGUiLDksMSwwXSxbImlzc3VlZCIsMiwtMSwwXSxbInJldGlyZWQiLDIsLTEsMF0sWyJtYXhJc3N1ZWQiLDIsLTEsMF0sWyJpY29uIiwxMCwtMSwwXSxbInVuZnJlZXphYmxlIiw5LDEsMF0sWyJpc3N1ZXIiLDIsLTEsMF0sWyJhcHByb3Zlc0hvbGRlcnMiLDksMSwwXSxbIm9wZW5Ub0FsbCIsOSwxLDBdLFsiaXNzdWVyU2Vlc0FsbCIsOSwxLDBdLFsia2VlcHNIaXN0b3J5Iiw5LDEsMF0sWyJ1bmNhbmNlbGxhYmxlIiw5LDEsMF0sWyJwcm94aWVzIiw4LDEsMF0sWyJtYXlQcm94eSIsOCwxLDBdLFsiY2FuY2VsbGVkIiw3LDQsMF1dLCJoIjoxfSx7ImsiOiJpIiwicyI6NH0seyJrIjoiaSIsInMiOjF9LHsiayI6ImIifSx7ImsiOiJ5In0seyJrIjoiciIsInciOjQsIm0iOltbImFkZHJlc3MiLDEyLC0xLDBdLFsia2V5IiwyLC0xLDBdLFsid2hhdCIsMiwtMSwwXSxbInBhcnR5IiwyLC0xLDBdLFsibmFtZSIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJmaWd1cmUiLDIsLTEsMF0sWyJub3RlIiwyLC0xLDBdLFsiZGV0YWlsIiwxNCwtMSwwXSxbIm1hcmtzIiwxNSwtMSwwXSxbImFjdGlvbnMiLDE3LC0xLDBdLFsibW9yZSIsMjQsLTEsMF0sWyJuYW1lcyIsMzEsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidHJ1c3RlZSIsMiwtMSwwXSxbImJlbmVmaWNpYXJ5IiwyLC0xLDBdLFsia2luZCIsOCwxLDBdLFsidGFnIiwxMyw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImkiLCJzIjo4fSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6ImwiLCJ0IjoxNiwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0ZXh0IiwyLC0xLDBdLFsidG9uZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0IjoxOCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJsYWJlbCIsMiwtMSwwXSxbInByaW1hcnkiLDksMSwwXSxbImZvcm0iLDksMSwwXSxbImRyYWZ0IiwxOSwtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJraW5kIiwyLC0xLDBdLFsidG9rZW4iLDcsNCwwXSxbInRva2VuVGV4dCIsMiwtMSwwXSxbImFjY291bnQiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJuYW1lIiwyLC0xLDBdLFsib3RoZXIiLDIsLTEsMF0sWyJ0eXBlVGV4dCIsMiwtMSwwXSxbInRhZyIsMiwtMSwwXSxbImVhY2giLDIsLTEsMF0sWyJ0b3RhbCIsMiwtMSwwXSxbImRheXMiLDIsLTEsMF0sWyJvcHRpb24iLDIsLTEsMF0sWyJzZWNvbmQiLDIsLTEsMF0sWyJmcm9tIiwyMCwtMSwwXSxbInRvIiwyMSwtMSwwXSxbInJlcXVpcmVBY2siLDksMSwwXSxbImZyb21Ob3dPbiIsOSwxLDBdLFsiZml4ZWQiLDIyLC0xLDFdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidHJ1c3RlZSIsMiwtMSwwXSxbImJlbmVmaWNpYXJ5IiwyLC0xLDBdLFsia2luZCIsOCwxLDBdLFsidGFnIiwxMyw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6Im8iLCJ0IjoyMywieiI6MX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJsIiwidCI6MjUsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1sibGFiZWwiLDIsLTEsMF0sWyJwcmltYXJ5Iiw5LDEsMF0sWyJmb3JtIiw5LDEsMF0sWyJkcmFmdCIsMjYsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sia2luZCIsMiwtMSwwXSxbInRva2VuIiw3LDQsMF0sWyJ0b2tlblRleHQiLDIsLTEsMF0sWyJhY2NvdW50IiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsibmFtZSIsMiwtMSwwXSxbIm90aGVyIiwyLC0xLDBdLFsidHlwZVRleHQiLDIsLTEsMF0sWyJ0YWciLDIsLTEsMF0sWyJlYWNoIiwyLC0xLDBdLFsidG90YWwiLDIsLTEsMF0sWyJkYXlzIiwyLC0xLDBdLFsib3B0aW9uIiwyLC0xLDBdLFsic2Vjb25kIiwyLC0xLDBdLFsiZnJvbSIsMjcsLTEsMF0sWyJ0byIsMjgsLTEsMF0sWyJyZXF1aXJlQWNrIiw5LDEsMF0sWyJmcm9tTm93T24iLDksMSwwXSxbImZpeGVkIiwyOSwtMSwxXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0cnVzdGVlIiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJraW5kIiw4LDEsMF0sWyJ0YWciLDEzLDgsMF0sWyJuYW1lIiwyLC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJvIiwidCI6MzAsInoiOjF9LHsiayI6ImwiLCJ0IjoyLCJ3Ijo0LCJmIjotMX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDIsLTEsMF0sWyJoZWFkaW5nIiwyLC0xLDBdLFsicm9sZSIsMiwtMSwwXSxbInBhcnR5SGVhZGluZyIsMiwtMSwwXSxbIm5hbWVIZWFkaW5nIiwyLC0xLDBdLFsiYW1vdW50SGVhZGluZyIsMiwtMSwwXSxbInRvdGFsIiwyLC0xLDBdLFsidG90YWxOb3RlIiwyLC0xLDBdLFsiZW1wdHkiLDIsLTEsMF0sWyJyb3dzIiwzMywtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0IjozNCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJhZGRyZXNzIiwzNSwtMSwwXSxbImtleSIsMiwtMSwwXSxbIndoYXQiLDIsLTEsMF0sWyJwYXJ0eSIsMiwtMSwwXSxbIm5hbWUiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsiYW1vdW50IiwyLC0xLDBdLFsiZmlndXJlIiwyLC0xLDBdLFsibm90ZSIsMiwtMSwwXSxbImRldGFpbCIsMzYsLTEsMF0sWyJtYXJrcyIsMzcsLTEsMF0sWyJhY3Rpb25zIiwzOSwtMSwwXSxbIm1vcmUiLDQ2LC0xLDBdLFsibmFtZXMiLDUzLC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6ImwiLCJ0IjozOCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0ZXh0IiwyLC0xLDBdLFsidG9uZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0Ijo0MCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJsYWJlbCIsMiwtMSwwXSxbInByaW1hcnkiLDksMSwwXSxbImZvcm0iLDksMSwwXSxbImRyYWZ0Iiw0MSwtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJraW5kIiwyLC0xLDBdLFsidG9rZW4iLDcsNCwwXSxbInRva2VuVGV4dCIsMiwtMSwwXSxbImFjY291bnQiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJuYW1lIiwyLC0xLDBdLFsib3RoZXIiLDIsLTEsMF0sWyJ0eXBlVGV4dCIsMiwtMSwwXSxbInRhZyIsMiwtMSwwXSxbImVhY2giLDIsLTEsMF0sWyJ0b3RhbCIsMiwtMSwwXSxbImRheXMiLDIsLTEsMF0sWyJvcHRpb24iLDIsLTEsMF0sWyJzZWNvbmQiLDIsLTEsMF0sWyJmcm9tIiw0MiwtMSwwXSxbInRvIiw0MywtMSwwXSxbInJlcXVpcmVBY2siLDksMSwwXSxbImZyb21Ob3dPbiIsOSwxLDBdLFsiZml4ZWQiLDQ0LC0xLDFdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidHJ1c3RlZSIsMiwtMSwwXSxbImJlbmVmaWNpYXJ5IiwyLC0xLDBdLFsia2luZCIsOCwxLDBdLFsidGFnIiwxMyw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6Im8iLCJ0Ijo0NSwieiI6MX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJsIiwidCI6NDcsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1sibGFiZWwiLDIsLTEsMF0sWyJwcmltYXJ5Iiw5LDEsMF0sWyJmb3JtIiw5LDEsMF0sWyJkcmFmdCIsNDgsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sia2luZCIsMiwtMSwwXSxbInRva2VuIiw3LDQsMF0sWyJ0b2tlblRleHQiLDIsLTEsMF0sWyJhY2NvdW50IiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsibmFtZSIsMiwtMSwwXSxbIm90aGVyIiwyLC0xLDBdLFsidHlwZVRleHQiLDIsLTEsMF0sWyJ0YWciLDIsLTEsMF0sWyJlYWNoIiwyLC0xLDBdLFsidG90YWwiLDIsLTEsMF0sWyJkYXlzIiwyLC0xLDBdLFsib3B0aW9uIiwyLC0xLDBdLFsic2Vjb25kIiwyLC0xLDBdLFsiZnJvbSIsNDksLTEsMF0sWyJ0byIsNTAsLTEsMF0sWyJyZXF1aXJlQWNrIiw5LDEsMF0sWyJmcm9tTm93T24iLDksMSwwXSxbImZpeGVkIiw1MSwtMSwxXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0cnVzdGVlIiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJraW5kIiw4LDEsMF0sWyJ0YWciLDEzLDgsMF0sWyJuYW1lIiwyLC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJvIiwidCI6NTIsInoiOjF9LHsiayI6ImwiLCJ0IjoyLCJ3Ijo0LCJmIjotMX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDIsLTEsMF0sWyJoZWFkaW5nIiwyLC0xLDBdLFsicm9sZSIsMiwtMSwwXSxbInBhcnR5SGVhZGluZyIsMiwtMSwwXSxbIm5hbWVIZWFkaW5nIiwyLC0xLDBdLFsiYW1vdW50SGVhZGluZyIsMiwtMSwwXSxbInRvdGFsIiwyLC0xLDBdLFsidG90YWxOb3RlIiwyLC0xLDBdLFsiZW1wdHkiLDIsLTEsMF0sWyJyb3dzIiw1NSwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0Ijo1NiwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJhZGRyZXNzIiw1NywtMSwwXSxbImtleSIsMiwtMSwwXSxbIndoYXQiLDIsLTEsMF0sWyJwYXJ0eSIsMiwtMSwwXSxbIm5hbWUiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsiYW1vdW50IiwyLC0xLDBdLFsiZmlndXJlIiwyLC0xLDBdLFsibm90ZSIsMiwtMSwwXSxbImRldGFpbCIsNTgsLTEsMF0sWyJtYXJrcyIsNTksLTEsMF0sWyJhY3Rpb25zIiw2MSwtMSwwXSxbIm1vcmUiLDY4LC0xLDBdLFsibmFtZXMiLDc1LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6ImwiLCJ0Ijo2MCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0ZXh0IiwyLC0xLDBdLFsidG9uZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0Ijo2MiwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJsYWJlbCIsMiwtMSwwXSxbInByaW1hcnkiLDksMSwwXSxbImZvcm0iLDksMSwwXSxbImRyYWZ0Iiw2MywtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJraW5kIiwyLC0xLDBdLFsidG9rZW4iLDcsNCwwXSxbInRva2VuVGV4dCIsMiwtMSwwXSxbImFjY291bnQiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJuYW1lIiwyLC0xLDBdLFsib3RoZXIiLDIsLTEsMF0sWyJ0eXBlVGV4dCIsMiwtMSwwXSxbInRhZyIsMiwtMSwwXSxbImVhY2giLDIsLTEsMF0sWyJ0b3RhbCIsMiwtMSwwXSxbImRheXMiLDIsLTEsMF0sWyJvcHRpb24iLDIsLTEsMF0sWyJzZWNvbmQiLDIsLTEsMF0sWyJmcm9tIiw2NCwtMSwwXSxbInRvIiw2NSwtMSwwXSxbInJlcXVpcmVBY2siLDksMSwwXSxbImZyb21Ob3dPbiIsOSwxLDBdLFsiZml4ZWQiLDY2LC0xLDFdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidHJ1c3RlZSIsMiwtMSwwXSxbImJlbmVmaWNpYXJ5IiwyLC0xLDBdLFsia2luZCIsOCwxLDBdLFsidGFnIiwxMyw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6Im8iLCJ0Ijo2NywieiI6MX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJsIiwidCI6NjksInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1sibGFiZWwiLDIsLTEsMF0sWyJwcmltYXJ5Iiw5LDEsMF0sWyJmb3JtIiw5LDEsMF0sWyJkcmFmdCIsNzAsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sia2luZCIsMiwtMSwwXSxbInRva2VuIiw3LDQsMF0sWyJ0b2tlblRleHQiLDIsLTEsMF0sWyJhY2NvdW50IiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsibmFtZSIsMiwtMSwwXSxbIm90aGVyIiwyLC0xLDBdLFsidHlwZVRleHQiLDIsLTEsMF0sWyJ0YWciLDIsLTEsMF0sWyJlYWNoIiwyLC0xLDBdLFsidG90YWwiLDIsLTEsMF0sWyJkYXlzIiwyLC0xLDBdLFsib3B0aW9uIiwyLC0xLDBdLFsic2Vjb25kIiwyLC0xLDBdLFsiZnJvbSIsNzEsLTEsMF0sWyJ0byIsNzIsLTEsMF0sWyJyZXF1aXJlQWNrIiw5LDEsMF0sWyJmcm9tTm93T24iLDksMSwwXSxbImZpeGVkIiw3MywtMSwxXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0cnVzdGVlIiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJraW5kIiw4LDEsMF0sWyJ0YWciLDEzLDgsMF0sWyJuYW1lIiwyLC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJvIiwidCI6NzQsInoiOjF9LHsiayI6ImwiLCJ0IjoyLCJ3Ijo0LCJmIjotMX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1siaWQiLDIsLTEsMF0sWyJoZWFkaW5nIiwyLC0xLDBdLFsicm9sZSIsMiwtMSwwXSxbInBhcnR5SGVhZGluZyIsMiwtMSwwXSxbIm5hbWVIZWFkaW5nIiwyLC0xLDBdLFsiYW1vdW50SGVhZGluZyIsMiwtMSwwXSxbInRvdGFsIiwyLC0xLDBdLFsidG90YWxOb3RlIiwyLC0xLDBdLFsiZW1wdHkiLDIsLTEsMF0sWyJyb3dzIiw3NywtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0Ijo3OCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJhZGRyZXNzIiw3OSwtMSwwXSxbImtleSIsMiwtMSwwXSxbIndoYXQiLDIsLTEsMF0sWyJwYXJ0eSIsMiwtMSwwXSxbIm5hbWUiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsiYW1vdW50IiwyLC0xLDBdLFsiZmlndXJlIiwyLC0xLDBdLFsibm90ZSIsMiwtMSwwXSxbImRldGFpbCIsODAsLTEsMF0sWyJtYXJrcyIsODEsLTEsMF0sWyJhY3Rpb25zIiw4MywtMSwwXSxbIm1vcmUiLDkwLC0xLDBdLFsibmFtZXMiLDk3LC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6ImwiLCJ0Ijo4MiwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0ZXh0IiwyLC0xLDBdLFsidG9uZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6ImwiLCJ0Ijo4NCwidyI6NCwiZiI6LTF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJsYWJlbCIsMiwtMSwwXSxbInByaW1hcnkiLDksMSwwXSxbImZvcm0iLDksMSwwXSxbImRyYWZ0Iiw4NSwtMSwwXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJraW5kIiwyLC0xLDBdLFsidG9rZW4iLDcsNCwwXSxbInRva2VuVGV4dCIsMiwtMSwwXSxbImFjY291bnQiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImFtb3VudCIsMiwtMSwwXSxbIm1lbW8iLDIsLTEsMF0sWyJuYW1lIiwyLC0xLDBdLFsib3RoZXIiLDIsLTEsMF0sWyJ0eXBlVGV4dCIsMiwtMSwwXSxbInRhZyIsMiwtMSwwXSxbImVhY2giLDIsLTEsMF0sWyJ0b3RhbCIsMiwtMSwwXSxbImRheXMiLDIsLTEsMF0sWyJvcHRpb24iLDIsLTEsMF0sWyJzZWNvbmQiLDIsLTEsMF0sWyJmcm9tIiw4NiwtMSwwXSxbInRvIiw4NywtMSwwXSxbInJlcXVpcmVBY2siLDksMSwwXSxbImZyb21Ob3dPbiIsOSwxLDBdLFsiZml4ZWQiLDg4LC0xLDFdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sidHJ1c3RlZSIsMiwtMSwwXSxbImJlbmVmaWNpYXJ5IiwyLC0xLDBdLFsia2luZCIsOCwxLDBdLFsidGFnIiwxMyw4LDBdLFsibmFtZSIsMiwtMSwwXV0sImgiOjF9LHsiayI6Im8iLCJ0Ijo4OSwieiI6MX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJsIiwidCI6OTEsInciOjQsImYiOi0xfSx7ImsiOiJyIiwidyI6NCwibSI6W1sibGFiZWwiLDIsLTEsMF0sWyJwcmltYXJ5Iiw5LDEsMF0sWyJmb3JtIiw5LDEsMF0sWyJkcmFmdCIsOTIsLTEsMF1dLCJoIjoxfSx7ImsiOiJyIiwidyI6NCwibSI6W1sia2luZCIsMiwtMSwwXSxbInRva2VuIiw3LDQsMF0sWyJ0b2tlblRleHQiLDIsLTEsMF0sWyJhY2NvdW50IiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJhbW91bnQiLDIsLTEsMF0sWyJtZW1vIiwyLC0xLDBdLFsibmFtZSIsMiwtMSwwXSxbIm90aGVyIiwyLC0xLDBdLFsidHlwZVRleHQiLDIsLTEsMF0sWyJ0YWciLDIsLTEsMF0sWyJlYWNoIiwyLC0xLDBdLFsidG90YWwiLDIsLTEsMF0sWyJkYXlzIiwyLC0xLDBdLFsib3B0aW9uIiwyLC0xLDBdLFsic2Vjb25kIiwyLC0xLDBdLFsiZnJvbSIsOTMsLTEsMF0sWyJ0byIsOTQsLTEsMF0sWyJyZXF1aXJlQWNrIiw5LDEsMF0sWyJmcm9tTm93T24iLDksMSwwXSxbImZpeGVkIiw5NSwtMSwxXV0sImgiOjF9LHsiayI6InIiLCJ3Ijo0LCJtIjpbWyJ0cnVzdGVlIiwyLC0xLDBdLFsiYmVuZWZpY2lhcnkiLDIsLTEsMF0sWyJraW5kIiw4LDEsMF0sWyJ0YWciLDEzLDgsMF0sWyJuYW1lIiwyLC0xLDBdXSwiaCI6MX0seyJrIjoiciIsInciOjQsIm0iOltbInRydXN0ZWUiLDIsLTEsMF0sWyJiZW5lZmljaWFyeSIsMiwtMSwwXSxbImtpbmQiLDgsMSwwXSxbInRhZyIsMTMsOCwwXSxbIm5hbWUiLDIsLTEsMF1dLCJoIjoxfSx7ImsiOiJvIiwidCI6OTYsInoiOjF9LHsiayI6ImwiLCJ0IjoyLCJ3Ijo0LCJmIjotMX0seyJrIjoibCIsInQiOjIsInciOjQsImYiOi0xfSx7ImsiOiJsIiwidCI6MiwidyI6NCwiZiI6LTF9LHsiayI6ImwiLCJ0IjoyLCJ3Ijo0LCJmIjotMX1dLCJkIjowLCJoIjozMDE2MTczODQ5fQ==";

/**
 * The query, prepared:
 *
 *     query($token: Int!, $rows: Int!) {
 *       user
 *       groups(token: $token, rows: $rows) { token { id precision name label unrecallable issued retired maxIssued icon unfreezable issuer approvesHolders openToAll issuerSeesAll keepsHistory uncancellable proxies mayProxy cancelled } tokenName title accepted refused balance { address { trustee beneficiary kind tag name } key what party name memo amount figure note detail marks { text tone } actions { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } more { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } names } yours { id heading role partyHeading nameHeading amountHeading total totalNote empty rows { address { trustee beneficiary kind tag name } key what party name memo amount figure note detail marks { text tone } actions { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } more { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } names } } heldForYou { id heading role partyHeading nameHeading amountHeading total totalNote empty rows { address { trustee beneficiary kind tag name } key what party name memo amount figure note detail marks { text tone } actions { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } more { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } names } } heldByYou { id heading role partyHeading nameHeading amountHeading total totalNote empty rows { address { trustee beneficiary kind tag name } key what party name memo amount figure note detail marks { text tone } actions { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } more { label primary form draft { kind token tokenText account beneficiary amount memo name other typeText tag each total days option second from { trustee beneficiary kind tag name } to { trustee beneficiary kind tag name } requireAck fromNowOn fixed } } names } } toClaim notes more names }
 *     }
 */
export const groupsQuery: PqlTypedQuery<GroupsVariables, GroupsData> = /* @__PURE__ */ pqlQuery(groupsArtifact);
