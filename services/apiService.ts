import type { UserData, User, Message, Knowledge, HistoryEntry } from '../types';

const USERS_DB_KEY = 'rag-chatbot-users';
const APP_DATA_DB_KEY = 'rag-chatbot-app-data';

// --- MOCK DATABASE HELPERS ---

const getMockUsers = (): Record<string, UserData> => {
  try {
    return JSON.parse(localStorage.getItem(USERS_DB_KEY) || '{}');
  } catch {
    return {};
  }
};

const saveMockUsers = (users: Record<string, UserData>): void => {
  localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
};

const getMockAppData = (phone: string): { messages: Message[], knowledge: Knowledge, history: HistoryEntry[] } => {
  try {
    const allData = JSON.parse(localStorage.getItem(APP_DATA_DB_KEY) || '{}');
    return allData[phone] || { messages: [], knowledge: { text: '', images: [] }, history: [] };
  } catch {
    return { messages: [], knowledge: { text: '', images: [] }, history: [] };
  }
};

const saveMockAppData = (phone: string, data: { messages: Message[], knowledge: Knowledge, history: HistoryEntry[] }): void => {
  const allData = JSON.parse(localStorage.getItem(APP_DATA_DB_KEY) || '{}');
  allData[phone] = data;
  localStorage.setItem(APP_DATA_DB_KEY, JSON.stringify(allData));
};


// --- API SERVICE ---

// Helper to simulate network delay
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));


// Authentication APIs
export const api = {
  async register(phone: string, email: string, password: string): Promise<{ success: true }> {
    await delay(500);
    const users = getMockUsers();
    if (users[phone]) {
      throw new Error('An account with this phone number already exists.');
    }
    if (Object.values(users).some(user => user.email === email)) {
        throw new Error('An account with this email address already exists.');
    }
    const secretKey = Math.random().toString(36).substring(2, 8).toUpperCase();
    users[phone] = { email, password, secretKey };
    saveMockUsers(users);
    return { success: true };
  },

  async login(phone: string, password: string): Promise<{ token: string; user: User }> {
    await delay(500);
     if (phone === '7667080466' && password === 'Santhosh9944..') {
      const devUser = {
        phone,
        email: 'santhosh.dev@email.com',
        secretKey: 'DEV-SECRET',
        password, // Not sent to frontend in real app
      };
       return { token: `mock_token_${phone}`, user: devUser };
    }
    
    const users = getMockUsers();
    const userData = users[phone];
    if (userData && userData.password === password) {
      const user: User = { phone, ...userData };
      return { token: `mock_token_${phone}`, user };
    }
    throw new Error('Invalid phone number or password.');
  },
  
  async checkSession(token: string): Promise<{ user: User }> {
      await delay(300);
      const phone = token.replace('mock_token_', '');
      
      if (phone === '7667080466') {
         return { user: { phone: '7667080466', email: 'santhosh.dev@email.com', password: 'Santhosh9944..', secretKey: 'DEV-SECRET' }};
      }

      const users = getMockUsers();
      const userData = users[phone];
      if (userData) {
          return { user: { phone, ...userData } };
      }
      throw new Error("Invalid session token");
  },

  async forgotPassword(email: string, secretKey: string): Promise<{ phone: string }> {
    await delay(500);
    const users = getMockUsers();
    const userEntry = Object.entries(users).find(([, u]) => u.email === email);
    if (!userEntry) {
      throw new Error('No account found with this email address.');
    }
    if (userEntry[1].secretKey !== secretKey) {
      throw new Error('The secret key is incorrect for this account.');
    }
    return { phone: userEntry[0] };
  },
  
  async resetPassword(phone: string, newPassword: string): Promise<{ success: true }> {
    await delay(500);
    const users = getMockUsers();
    if (users[phone]) {
      users[phone].password = newPassword;
      saveMockUsers(users);
      return { success: true };
    }
    throw new Error('User not found.');
  },

  // Chat APIs
  async getChatHistory(phone: string): Promise<Message[]> {
    await delay(200);
    const { messages } = getMockAppData(phone);
    return messages;
  },
  
  async saveChatHistory(phone: string, messages: Message[]): Promise<void> {
    await delay(100);
    const data = getMockAppData(phone);
    data.messages = messages;
    saveMockAppData(phone, data);
  },

  async sendMessage(phone: string, question: string): Promise<{ response: string }> {
    await delay(1500);
    const { knowledge } = getMockAppData(phone);
    if (!knowledge.text.trim() && knowledge.images.length === 0) {
      return { response: "Please add some information to the knowledge base first. Go to the 'Knowledge' tab and paste some text or upload a screenshot." };
    }
    // This simulates the backend calling the Gemini API
    const response = `This is a simulated AI response to your question: "${question}". In a real app, the backend would use your knowledge base context to answer this.`;
    return { response };
  },

  // Knowledge APIs
  async getKnowledge(phone: string): Promise<Knowledge> {
    await delay(200);
    const { knowledge } = getMockAppData(phone);
    return knowledge;
  },

  async saveKnowledge(phone: string, knowledge: Knowledge): Promise<{ success: true }> {
    await delay(400);
    const data = getMockAppData(phone);
    data.knowledge = knowledge;
    saveMockAppData(phone, data);
    return { success: true };
  },

  // History APIs
  async getHistory(phone: string): Promise<HistoryEntry[]> {
    await delay(200);
    const { history } = getMockAppData(phone);
    return history;
  },
  
  async addHistoryEntry(phone: string, entry: Omit<HistoryEntry, 'id'>): Promise<void> {
    await delay(100);
    const data = getMockAppData(phone);
    const newHistory = [...data.history, { ...entry, id: self.crypto.randomUUID() }];
    data.history = newHistory;
    saveMockAppData(phone, data);
  },

  // Settings APIs
  async updateProfilePicture(phone: string, picture?: string): Promise<{ success: true }> {
    await delay(400);
    const users = getMockUsers();
    if (users[phone]) {
      users[phone].profilePicture = picture;
      saveMockUsers(users);
      return { success: true };
    }
    throw new Error("User not found to update picture.");
  }
};