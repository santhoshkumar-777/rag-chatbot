

import React, { useState, useRef, useEffect } from 'react';
import type { Message } from '../types';
import { Sender } from '../types';
import { SendIcon, CopyIcon, CheckIcon, TrashIcon, ExportIcon } from './icons';

interface ChatViewProps {
  messages: Message[];
  isLoading: boolean;
  onSendMessage: (message: string) => Promise<boolean>;
  onInitiateClear: () => void;
}

// Component for rendering a code block with a copy button
const CodeBlock: React.FC<{ code: string; language?: string }> = ({ code, language }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = () => {
    if (isCopied) return;
    navigator.clipboard.writeText(code).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }).catch(err => {
      console.error('Failed to copy code: ', err);
    });
  };

  return (
    <div className="bg-slate-900/80 rounded-lg my-2 overflow-hidden border border-slate-700/50">
      <div className="flex justify-between items-center px-3 py-1.5 bg-slate-800/60 border-b border-slate-700/50">
        <span className="text-xs font-semibold text-slate-400 capitalize">{language || 'Code'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          disabled={isCopied}
        >
          {isCopied ? (
            <>
              <CheckIcon className="w-4 h-4 text-green-400" />
              Copied!
            </>
          ) : (
            <>
              <CopyIcon className="w-4 h-4" />
              Copy
            </>
          )}
        </button>
      </div>
      <div className="p-4 overflow-x-auto">
        <pre className="whitespace-pre-wrap">
          <code className="font-mono text-sm text-cyan-300">{code}</code>
        </pre>
      </div>
    </div>
  );
};


// Helper function to render inline markdown elements, including links
const renderInline = (text: string): (string | React.ReactElement)[] => {
    // Regex to split by bold, italic, inline code, and links.
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/;
    // Added support for __bold__ and _italic_.
    const inlineParts = text.split(/(\*\*.*?\*\*|__.*?__|\*.*?\*|_.*?_|`.*?`|https?:\/\/[^\s]+|www\.[^\s]+)/g);
    
    return inlineParts.map((part, i) => {
        if (!part) return '';
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i}>{part.slice(2, -2)}</strong>;
        } else if (part.startsWith('__') && part.endsWith('__')) {
            return <strong key={i}>{part.slice(2, -2)}</strong>;
        } else if (part.startsWith('*') && part.endsWith('*')) {
            return <em key={i}>{part.slice(1, -1)}</em>;
        } else if (part.startsWith('_') && part.endsWith('_')) {
            return <em key={i}>{part.slice(1, -1)}</em>;
        } else if (part.startsWith('`') && part.endsWith('`')) {
            return <code key={i} className="bg-slate-900/70 rounded px-1.5 py-0.5 font-mono text-sm text-cyan-300">{part.slice(1, -1)}</code>;
        } else if (urlRegex.test(part)) {
            let url = part;
            let trailingPunctuation = '';

            // Heuristic: Find and separate common sentence-ending punctuation from the URL.
            const punctuationMatch = url.match(/([.,;!?\)\]\}]+)$/);
            if (punctuationMatch) {
                trailingPunctuation = punctuationMatch[1];
                url = url.slice(0, -trailingPunctuation.length);
            }

            // If we stripped everything, it was just punctuation, so render the original part.
            if (!url) {
              return part;
            }

            const href = url.startsWith('www.') ? `https://${url}` : url;
            return (
              <React.Fragment key={i}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline hover:text-cyan-300 transition-colors">{url}</a>
                {trailingPunctuation}
              </React.Fragment>
            );
        }
        return part;
    });
};

// Component to render markdown content from the bot
const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    // Regex to split by major block elements. It looks for:
    // 1. Code blocks (```...```)
    // 2. Unordered lists (lines starting with -, *, or +)
    // 3. Ordered lists (lines starting with 1., 2., etc.)
    // 4. Blockquotes (lines starting with >)
    const blocks = content.split(/(```[\s\S]*?```|(?:(?:^|\n)(?:-|\*|\+)\s.*)+|(?:(?:^|\n)\d+\.\s.*)+|(?:(?:^|\n)>\s.*)+)/g);

    return (
        <div className="text-sm leading-relaxed">
            {blocks.map((block, index) => {
                if (!block.trim()) return null; // Filter out whitespace-only blocks

                // Render code blocks
                if (block.startsWith('```')) {
                    let codeContent = block.slice(3, -3).trim();
                    let language = '';
                    const firstLineEnd = codeContent.indexOf('\n');
                    
                    // Check if there is a language specifier on the first line
                    if (firstLineEnd !== -1) {
                        const firstLine = codeContent.substring(0, firstLineEnd).trim();
                        // A simple heuristic: if the first line is a single word, it's likely the language.
                        if (firstLine && !firstLine.includes(' ')) {
                            language = firstLine;
                            codeContent = codeContent.substring(firstLineEnd + 1);
                        }
                    }
                    return <CodeBlock key={index} code={codeContent} language={language} />;
                }
                // Render unordered lists
                else if (/^\s*(?:-|\*|\+)\s/.test(block)) {
                    return (
                        <ul key={index} className="list-disc list-inside my-2 space-y-1 pl-2">
                            {block.trim().split('\n').map((item, i) => (
                                <li key={i}>{renderInline(item.replace(/^\s*(?:-|\*|\+)\s/, ''))}</li>
                            ))}
                        </ul>
                    );
                }
                // Render ordered lists
                else if (/^\s*\d+\.\s/.test(block)) {
                    return (
                        <ol key={index} className="list-decimal list-inside my-2 space-y-1 pl-2">
                            {block.trim().split('\n').map((item, i) => (
                                <li key={i}>{renderInline(item.replace(/^\s*\d+\.\s/, ''))}</li>
                            ))}
                        </ol>
                    );
                }
                // Render blockquotes
                else if (/^\s*>\s/.test(block)) {
                    const quoteContent = block.trim().split('\n').map(line => line.replace(/^\s*>\s?/, '')).join('\n');
                    return (
                        <blockquote key={index} className="border-l-4 border-slate-600 pl-4 my-2 text-slate-400 italic">
                            <p className="whitespace-pre-wrap">
                                {renderInline(quoteContent)}
                            </p>
                        </blockquote>
                    );
                }
                // Render paragraphs with inline formatting
                else {
                    return (
                        <p key={index} className="whitespace-pre-wrap">
                            {renderInline(block)}
                        </p>
                    );
                }
            })}
        </div>
    );
};


const ChatMessage: React.FC<{ message: Message }> = ({ message }) => {
  const isUser = message.sender === Sender.User;
  const [isCopied, setIsCopied] = useState(false);
  
  const timestamp = new Date(message.timestamp);
  const formattedTime = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(message.text).then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      }).catch(err => {
        console.error('Failed to copy: ', err);
      });
    }
  };

  return (
    <div className={`flex items-end gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`group relative max-w-xs md:max-w-md lg:max-w-2xl px-4 py-3 rounded-xl shadow-md ${isUser ? 'bg-gradient-to-br from-blue-600 to-blue-500 rounded-br-none' : 'bg-gradient-to-br from-slate-700 to-slate-800 rounded-bl-none'}`}>
        {isUser ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
        ) : (
          <>
            <MarkdownRenderer content={message.text} />
            <button 
              onClick={handleCopy}
              className="absolute top-2 right-2 p-1.5 rounded-md text-slate-400 bg-slate-800/50 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all duration-200 hover:bg-slate-700 hover:text-slate-200"
              aria-label={isCopied ? "Copied to clipboard" : "Copy message"}
              title={isCopied ? "Copied!" : "Copy message"}
            >
              {isCopied ? (
                <CheckIcon className="w-4 h-4 text-green-400" />
              ) : (
                <CopyIcon className="w-4 h-4" />
              )}
            </button>
          </>
        )}
      </div>
       <time className="text-xs text-slate-500" dateTime={timestamp.toISOString()}>{formattedTime}</time>
    </div>
  );
};

const TypingIndicator: React.FC = () => (
    <div className="flex items-start gap-3 justify-start animate-fade-in-up">
        <style>
            {`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.5s ease-out forwards;
                }
            `}
        </style>
      <div className="max-w-xs md:max-w-md lg:max-w-2xl px-4 py-3 rounded-xl bg-slate-700 rounded-bl-none">
        <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" style={{ animationDelay: '0s' }}></div>
            <div className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" style={{ animationDelay: '0.15s' }}></div>
            <div className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" style={{ animationDelay: '0.3s' }}></div>
        </div>
      </div>
    </div>
);

// Helper to format date separators
const formatDateSeparator = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    }
    if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    }
    return date.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
};


export const ChatView: React.FC<ChatViewProps> = ({ messages, isLoading, onSendMessage, onInitiateClear }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async () => {
    const currentInput = input.trim();
    if (currentInput && !isLoading) {
      setInput(''); // Optimistically clear for better UX
      const success = await onSendMessage(currentInput);
      if (!success) {
        setInput(currentInput); // Restore on failure
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  
  const handleExportChat = () => {
    if (messages.length <= 1 && messages[0]?.sender === Sender.Bot) return;

    const fileContent = messages.map(message => {
        const prefix = message.sender === Sender.User ? 'You' : 'AI Buddy';
        const timestamp = new Date(message.timestamp).toLocaleString();
        return `[${timestamp}] ${prefix}:\n${message.text}\n`;
    }).join('\n---\n\n');

    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    const timestamp = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    link.download = `chat-session-${timestamp}.txt`;
    
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  const renderMessagesWithSeparators = () => {
    let lastDate: string | null = null;
    return messages.map((msg, index) => {
      const messageDate = new Date(msg.timestamp).toDateString();
      let separator = null;
      if (messageDate !== lastDate) {
        separator = (
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-700/60" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-slate-800 px-2 text-xs font-semibold text-slate-400">
                {formatDateSeparator(msg.timestamp)}
              </span>
            </div>
          </div>
        );
        lastDate = messageDate;
      }
      return (
        <React.Fragment key={index}>
          {separator}
          <ChatMessage message={msg} />
        </React.Fragment>
      );
    });
  };

  return (
    <>
      <div className="flex flex-col h-full bg-slate-800/60 rounded-lg overflow-hidden border border-slate-700/50 shadow-2xl">
        <div className="flex items-center justify-between p-3 border-b border-slate-700/50 bg-slate-800/80">
          <h2 className="text-base font-semibold text-slate-200">Conversation</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={handleExportChat}
              disabled={messages.length <= 1 && messages[0]?.sender === Sender.Bot}
              className="p-2 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
              title="Export chat"
              aria-label="Export chat as a text file"
            >
              <ExportIcon className="w-5 h-5" />
            </button>
            <button
              onClick={onInitiateClear}
              disabled={messages.length <= 1 && messages[0]?.sender === Sender.Bot}
              className="p-2 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
              title="Clear chat history"
              aria-label="Clear chat history"
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 space-y-6 overflow-y-auto">
          {renderMessagesWithSeparators()}
          {isLoading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-2 sm:p-4 border-t border-slate-700/50 bg-slate-800">
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask your AI Buddy anything..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg py-3 pl-4 pr-16 text-sm resize-none focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-all duration-300 shadow-inner min-h-[46px]"
              rows={1}
              style={{ maxHeight: '120px' }}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 text-white hover:scale-110 disabled:bg-slate-600 disabled:scale-100 disabled:cursor-not-allowed transition-all duration-200"
              aria-label="Send message"
            >
              <SendIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
