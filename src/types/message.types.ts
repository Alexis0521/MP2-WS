export interface ChatMessage {
  roomId: string;
  senderId: string;
  senderName?: string;
  text: string;
  timestamp: string;
}

export interface StoredMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName?: string;
  text: string;
  timestamp: { toDate: () => Date };
}