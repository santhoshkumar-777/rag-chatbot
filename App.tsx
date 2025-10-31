import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ChatView } from './components/ChatView';
import { KnowledgeView } from './components/KnowledgeView';
import { WelcomeView } from './components/WelcomeView';
import { LoginView, SignUpView, ForgotPasswordView } from './components/AuthViews';
import { SettingsView } from './components/SettingsView';
import { HistoryView } from './components/HistoryView';
import { ChatIcon, KnowledgeIcon, WarningIcon, AIBuddyLogo, LogoutIcon, SettingsIcon, HistoryIcon, EllipsisVerticalIcon } from './components/icons';
import { api } from './services/apiService';
import type { Message, Knowledge, User, HistoryEntry } from './types';
import { Sender, View, HistoryActionType } from './types';

const SESSION_TOKEN_KEY = 'rag-chatbot-token';

const DEFAULT_MESSAGES: Message[] = [
  {
    sender: Sender.Bot,
    text: "Hello! I'm your RAG assistant. Go to the 'Knowledge' tab to add some information (text and/or a screenshot), then come back here to ask me questions about it.",
    timestamp: new Date().toISOString(),
  },
];

const ConfirmationModal: React.FC<{
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onConfirm, onCancel, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in" aria-modal="true" role="dialog">
       <style>{`
          @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
        `}</style>
      <div className="bg-slate-800 rounded-lg shadow-xl p-6 w-full max-w-sm border border-slate-700">
        <div className="flex items-start gap-4">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-900/50 sm:mx-0 sm:h-10 sm:w-10">
                <WarningIcon className="h-6 w-6 text-red-400" />
            </div>
            <div className="mt-0 text-left flex-1">
                <h3 className="text-lg leading-6 font-semibold text-white" id="modal-title">{title}</h3>
                <div className="mt-2">
                    <p className="text-sm text-slate-400">{children}</p>
                </div>
            </div>
        </div>
        <div className="mt-5 sm:mt-4 flex flex-row-reverse gap-3">
          <button
            type="button"
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm transition-colors"
            onClick={onConfirm}
          >
            Confirm
          </button>
          <button
            type="button"
            className="w-full inline-flex justify-center rounded-md border border-slate-600 shadow-sm px-4 py-2 bg-slate-700 text-base font-medium text-slate-200 hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 sm:mt-0 sm:w-auto sm:text-sm transition-colors"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};


const App: React.FC = () => {
  const [sessionToken, setSessionToken] = useState<string | null>(() => localStorage.getItem(SESSION_TOKEN_KEY));
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [authView, setAuthView] = useState<'login' | 'signup' | 'forgotPassword'>('login');
  const [authActionMessage, setAuthActionMessage] = useState<string | undefined>(undefined);
  
  const [view, setView] = useState<View>(View.Welcome);
  const [knowledge, setKnowledge] = useState<Knowledge>({ text: '', images: [] });
  const [messages, setMessages] = useState<Message[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isAppLoading, setIsAppLoading] = useState<boolean>(true);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);


  const handleLogout = useCallback(() => {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    setSessionToken(null);
    setCurrentUser(null);
    setMessages([]);
    setKnowledge({ text: '', images: [] });
    setHistory([]);
    setAuthView('login');
  }, []);

  const addHistoryEntry = useCallback(async (entry: Omit<HistoryEntry, 'id'>) => {
    if (!currentUser) return;
    await api.addHistoryEntry(currentUser.phone, entry);
    // Refresh history from "source of truth"
    const updatedHistory = await api.getHistory(currentUser.phone);
    setHistory(updatedHistory);
  }, [currentUser]);

  // Effect to check session on app load
  useEffect(() => {
    const checkUserSession = async () => {
        if (sessionToken) {
            try {
                const { user } = await api.checkSession(sessionToken);
                setCurrentUser(user);
                
                // Fetch all user data once authenticated
                const [userMessages, userKnowledge, userHistory] = await Promise.all([
                    api.getChatHistory(user.phone),
                    api.getKnowledge(user.phone),
                    api.getHistory(user.phone),
                ]);

                setMessages(userMessages.length > 0 ? userMessages : DEFAULT_MESSAGES);
                setKnowledge(userKnowledge);
                setHistory(userHistory);

            } catch (error) {
                console.error("Session check failed:", error);
                handleLogout();
            }
        }
        setIsAppLoading(false);
    };
    checkUserSession();
  }, [sessionToken, handleLogout]);

  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLoginSuccess = useCallback((token: string, user: User) => {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
    setSessionToken(token);
    setCurrentUser(user);
    setView(View.Welcome);
    setIsAppLoading(true); // Will be set to false by session check effect
  }, []);

  const handleSignUpSuccess = useCallback(() => {
    setAuthActionMessage("Sign up successful! Please log in.");
    setAuthView('login');
  }, []);

  const handleSendMessage = useCallback(async (question: string): Promise<boolean> => {
    if (!currentUser) return false;

    const isFirstMessage = messages.length === 1 && messages[0].sender === Sender.Bot;

    const newUserMessage: Message = { sender: Sender.User, text: question, timestamp: new Date().toISOString() };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const { response: botResponse } = await api.sendMessage(currentUser.phone, question);
      const newBotMessage: Message = { sender: Sender.Bot, text: botResponse, timestamp: new Date().toISOString() };
      const finalMessages = [...updatedMessages, newBotMessage];
      setMessages(finalMessages);
      await api.saveChatHistory(currentUser.phone, finalMessages);

      if (isFirstMessage) {
        await addHistoryEntry({
            timestamp: new Date().toISOString(),
            type: HistoryActionType.Chat,
            summary: `Started a new chat: "${question.slice(0, 50)}..."`
        });
      }
      return true;
    } catch (error) {
      console.error("Failed to get chat response:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      const errorBotMessage: Message = { sender: Sender.Bot, text: `Sorry, something went wrong: ${errorMessage}`, timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, errorBotMessage]);
      await api.saveChatHistory(currentUser.phone, [...updatedMessages, errorBotMessage]);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, messages, addHistoryEntry]);

  const handleSaveKnowledge = useCallback(async (newKnowledge: Knowledge) => {
    if (!currentUser) return;
    setKnowledge(newKnowledge); // Optimistic update
    await api.saveKnowledge(currentUser.phone, newKnowledge);
    await addHistoryEntry({
        timestamp: new Date().toISOString(),
        type: HistoryActionType.KnowledgeUpdate,
        summary: "Knowledge base was updated."
    });
  }, [currentUser, addHistoryEntry]);

  const handleClearChat = useCallback(async () => {
    if (!currentUser) return;
    setMessages(DEFAULT_MESSAGES);
    await api.saveChatHistory(currentUser.phone, DEFAULT_MESSAGES);
  }, [currentUser]);
  
  const handleConfirmClear = () => {
    handleClearChat();
    setShowConfirmClear(false);
  };

  const handleUpdateProfilePicture = useCallback(async (picture?: string) => {
    if (!currentUser) return;
    await api.updateProfilePicture(currentUser.phone, picture);
    // Re-fetch user to get the latest state
    const { user } = await api.checkSession(sessionToken!);
    setCurrentUser(user);
  }, [currentUser, sessionToken]);
  
  if (isAppLoading) {
    return (
        <div className="flex items-center justify-center h-screen bg-slate-900">
            <AIBuddyLogo className="w-16 h-16 animate-pulse" />
        </div>
    );
  }

  if (!currentUser) {
    if (authView === 'login') {
      return <LoginView 
        onLoginSuccess={handleLoginSuccess}
        onNavigateToSignUp={() => { setAuthActionMessage(undefined); setAuthView('signup'); }}
        onNavigateToForgotPassword={() => { setAuthActionMessage(undefined); setAuthView('forgotPassword'); }}
        successMessage={authActionMessage}
      />
    }
    if (authView === 'signup') {
        return <SignUpView
          onSignUpSuccess={handleSignUpSuccess}
          onNavigateToLogin={() => setAuthView('login')}
        />
    }
    if (authView === 'forgotPassword') {
        return <ForgotPasswordView
            onNavigateToLogin={(message) => {
                setAuthActionMessage(message);
                setAuthView('login');
            }}
        />
    }
  }

  const NavButton: React.FC<{
    targetView: View;
    label: string;
    icon: React.ReactNode;
  }> = ({ targetView, label, icon }) => (
    <button
      onClick={() => setView(targetView)}
      className={`flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
        view === targetView
          ? 'bg-blue-500/20 text-blue-300 ring-1 ring-inset ring-blue-500/30'
          : 'text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  const MenuItem: React.FC<{
    onClick: () => void;
    label: string;
    icon: React.ReactNode;
    isActive?: boolean;
  }> = ({ onClick, label, icon, isActive }) => (
    <button
        onClick={onClick}
        className={`flex items-center gap-3 w-full px-3 py-2 text-sm text-left rounded-md transition-colors ${
            isActive ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'
        }`}
    >
        {icon}
        <span>{label}</span>
    </button>
  );


  if (view === View.Welcome) {
    return <WelcomeView onGetStarted={() => setView(View.Chat)} />;
  }

  return (
    <div className="flex flex-col h-screen font-sans bg-gradient-to-br from-gray-900 to-slate-800">
      <ConfirmationModal
        isOpen={showConfirmClear}
        onConfirm={handleConfirmClear}
        onCancel={() => setShowConfirmClear(false)}
        title="Confirm Clear Chat"
      >
        Are you sure you want to permanently delete all messages in this conversation? This action cannot be undone.
      </ConfirmationModal>

      <header className="px-4 py-3 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50 shadow-lg sticky top-0 z-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="p-1.5 bg-slate-800 rounded-lg">
                    <AIBuddyLogo className="w-7 h-7"/>
                </div>
                <h1 className="text-base sm:text-lg font-bold text-gray-100 tracking-tight truncate">
                    Personal AI Buddy
                </h1>
            </div>
          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-2 p-1 bg-slate-800/60 rounded-full ring-1 ring-slate-700">
              <NavButton 
                targetView={View.Chat} 
                label="Chat" 
                icon={<ChatIcon className="w-5 h-5" />} 
              />
              <NavButton 
                targetView={View.Knowledge} 
                label="Knowledge" 
                icon={<KnowledgeIcon className="w-5 h-5" />} 
              />
            </nav>
             <div className="relative" ref={menuRef}>
                <button
                    onClick={() => setIsMenuOpen(prev => !prev)}
                    className="p-2 rounded-full text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
                    aria-label="More options"
                    aria-haspopup="true"
                    aria-expanded={isMenuOpen}
                >
                    <EllipsisVerticalIcon className="w-5 h-5" />
                </button>
                {isMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-slate-800 rounded-lg shadow-xl ring-1 ring-slate-700 p-1.5 z-30 animate-fade-in-sm">
                        <style>{`
                            @keyframes fade-in-sm {
                                from { opacity: 0; transform: scale(0.95); }
                                to { opacity: 1; transform: scale(1); }
                            }
                            .animate-fade-in-sm { animation: fade-in-sm 0.1s ease-out forwards; }
                        `}</style>
                        <MenuItem 
                            onClick={() => { setView(View.History); setIsMenuOpen(false); }}
                            label="History"
                            icon={<HistoryIcon className="w-5 h-5"/>}
                            isActive={view === View.History}
                        />
                        <MenuItem 
                            onClick={() => { setView(View.Settings); setIsMenuOpen(false); }}
                            label="Settings"
                            icon={<SettingsIcon className="w-5 h-5"/>}
                            isActive={view === View.Settings}
                        />
                        <div className="h-px bg-slate-700 my-1.5"></div>
                        <MenuItem 
                            onClick={() => { handleLogout(); setIsMenuOpen(false); }}
                            label="Logout"
                            icon={<LogoutIcon className="w-5 h-5"/>}
                        />
                    </div>
                )}
            </div>
          </div>
        </div>
      </header>
      
      <main className={`flex-1 overflow-y-auto p-2 sm:p-4`}>
        <div className="max-w-4xl mx-auto h-full">
          {view === View.Chat && (
            <ChatView 
              messages={messages} 
              isLoading={isLoading} 
              onSendMessage={handleSendMessage}
              onInitiateClear={() => setShowConfirmClear(true)}
            />
          )}
          {view === View.Knowledge && (
            <KnowledgeView currentKnowledge={knowledge} onSave={handleSaveKnowledge} />
          )}
           {view === View.History && (
            <HistoryView history={history} />
          )}
          {view === View.Settings && (
            <SettingsView 
              user={currentUser} 
              onBack={() => setView(View.Chat)}
              onUpdateProfilePicture={handleUpdateProfilePicture}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;