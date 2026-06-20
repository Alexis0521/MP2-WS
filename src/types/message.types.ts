export interface ChatMessage {
  roomId: string;
  senderId: string;
  senderName?: string;
  text: string;
  timestamp: string;
}