export type MiniProfile = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
};

export type Friendship = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
};

export type Connection = {
  friendship: Friendship;
  profile: MiniProfile;
};

export type ConnectionKind = "incoming" | "outgoing" | "friend";

export type ConnectionAction =
  | "accept"
  | "decline"
  | "cancel"
  | "remove"
  | "message";

export type FriendsTab =
  | "all"
  | "incoming"
  | "outgoing"
  | "friends"
  | "discover";
