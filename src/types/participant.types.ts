export interface Participant {
  uid: string;
  displayName: string;
}

export interface RoomParticipant {
  roomId: string;
  uid: string;
  displayName: string;
  micOn: boolean;
  camOn: boolean;
  screenSharing: boolean;
}
