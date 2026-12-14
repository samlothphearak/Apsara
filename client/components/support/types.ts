export const supportCategories = [
  "account",
  "friends",
  "posts",
  "privacy",
  "billing",
  "other",
] as const;

export type SupportCategory = (typeof supportCategories)[number];
export type SupportStatus =
  | "open"
  | "in_progress"
  | "waiting_on_user"
  | "resolved"
  | "closed";

export type SupportTicket = {
  id: string;
  requester_id: string;
  subject: string;
  category: SupportCategory;
  status: SupportStatus;
  priority: "normal" | "high" | "urgent";
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  requester?: {
    username: string;
    full_name: string;
    avatar_url: string | null;
  } | null;
  assignee?: {
    username: string;
    full_name: string;
    avatar_url: string | null;
  } | null;
};

export type SupportMessage = {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_type: "customer" | "staff";
  sender_name: string | null;
  body: string;
  created_at: string;
  sender: {
    username: string;
    full_name: string;
  } | null;
};

export const supportStatusLabels: Record<SupportStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  waiting_on_user: "Waiting on you",
  resolved: "Resolved",
  closed: "Closed",
};

export const supportCategoryLabels: Record<SupportCategory, string> = {
  account: "Account & sign-in",
  friends: "Friends & connections",
  posts: "Posts & media",
  privacy: "Privacy & safety",
  billing: "ApsaraVerified",
  other: "Something else",
};
