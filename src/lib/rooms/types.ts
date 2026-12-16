import type { SongRowData } from "@/lib/music/types";
import type { RequestStatusValue } from "./core";

export type RoomRequestDto = {
  id: string;
  song: SongRowData;
  guestName: string;
  votes: number;
  status: RequestStatusValue;
  /** this viewer has voted for it */
  voted: boolean;
  /** this viewer asked for it */
  mine: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RoomStateDto = {
  room: {
    code: string;
    title: string;
    open: boolean;
    expiresAt: string;
    hostName: string | null;
    nowPlaying: SongRowData | null;
  };
  requests: RoomRequestDto[];
  viewer: { isHost: boolean; pendingCount: number };
};
