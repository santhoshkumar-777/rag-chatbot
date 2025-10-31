export enum Sender {
  User = 'user',
  Bot = 'bot',
}

export interface Message {
  sender: Sender;
  text: string;
  timestamp: string; // ISO string
}

export enum View {
  Welcome = 'welcome',
  Chat = 'chat',
  Knowledge = 'knowledge',
  History = 'history',
  Settings = 'settings',
}

export type Knowledge = {
  text: string;
  images: {
    data: string; // base64 encoded image
    mimeType: string;
  }[];
};

export enum HistoryActionType {
  Chat = 'chat',
  KnowledgeUpdate = 'knowledge_update',
}

export interface HistoryEntry {
  id: string;
  timestamp: string; // ISO string
  type: HistoryActionType;
  summary: string;
}

export interface UserData {
  email: string;
  password: string; // In a real app, this should be a hash
  secretKey: string;
  profilePicture?: string; // base64 encoded image
}

export interface User extends UserData {
  phone: string;
}
