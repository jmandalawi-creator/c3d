import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2, Eraser, Copy, Check } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

interface Message {
  role: 'user' | 'model';
  text: string;
}

const CodeBlock: React.FC<{ content: string }> = ({ content }) => {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-3 rounded-lg bg-slate-950 border border-slate-700/80 shadow-inner overflow-hidden">
      <div className="absolute top-2 right-2 flex opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
        <button 
          onClick={handleCopy}
          className="flex items-center space-x-1 p-1.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-md transition-colors border border-slate-700"
          title="Copy prompt"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span className="text-xs font-medium">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className="p-4 pt-8 sm:pt-4 text-sm font-mono text-indigo-200/90 overflow-x-auto whitespace-pre-wrap break-words">
        {content}
      </div>
    </div>
  );
};

const MessageContent = ({ text, isUser }: { text: string, isUser: boolean }) => {
  if (isUser) {
    return <p className="whitespace-pre-wrap">{text}</p>;
  }

  // Split by code blocks (triple backticks)
  const parts = text.split(/```/);

  return (
    <div className="space-y-2">
      {parts.map((part, index) => {
        // Even indexes are regular text, Odd indexes are code/prompts
        if (index % 2 === 0) {
          if (!part.trim()) return null;
          return <p key={index} className="whitespace-pre-wrap">{part.trim()}</p>;
        } else {
          return <CodeBlock key={index} content={part.trim()} />;
        }
      })}
    </div>
  );
};

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Ready. Ask me for prompts, specs, or styling ideas." }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: `You are a concise, expert design assistant for C3D AI Solutions.
Your goal is to provide specific, high-quality text prompts for the user to copy-paste into the app's workflows.

RULES:
1. Be extremely concise. Eliminate all conversational filler. Get straight to the point.
2. When generating a prompt, technical spec, or instruction block, ALWAYS enclose it in triple backticks (\`\`\`).
3. This allows the user to copy *only* the specific data they need for the workflow via a copy button.
4. Do not include language identifiers (like 'json' or 'text') after the backticks unless necessary.`,
        },
        history: history
      });

      const result = await chat.sendMessage({ message: userMessage });
      const responseText = result.text;

      setMessages(prev => [...prev, { role: 'model', text: responseText }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Connection error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      { role: 'model', text: "Chat cleared." }
    ]);
  };

  return (
    <div className="flex flex-col h-[600px] bg-slate-900/50 rounded-2xl border border-slate-700/50 overflow-hidden shadow-2xl">
      {/* Chat Header */}
      <div className="p-4 border-b border-slate-700/50 bg-slate-900/80 flex justify-between items-center backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-br from-indigo-500/20 to-violet-500/20 rounded-lg border border-indigo-500/20 text-indigo-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">AI Assistant</h3>
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Gemini 2.5 Flash</p>
          </div>
        </div>
        <button 
          onClick={clearChat}
          className="p-2 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-colors"
          title="Clear Chat"
        >
          <Eraser className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar bg-slate-950/20">
        {messages.map((msg, idx) => (
          <div 
            key={idx} 
            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center shrink-0 border shadow-lg
              ${msg.role === 'user' 
                ? 'bg-indigo-600 border-indigo-500' 
                : 'bg-slate-800 border-slate-700'
              }
            `}>
              {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Sparkles className="w-4 h-4 text-indigo-400" />}
            </div>
            
            <div className={`
              max-w-[85%] rounded-2xl px-5 py-3 text-sm leading-relaxed shadow-lg
              ${msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-slate-800/80 text-slate-200 rounded-tl-none border border-slate-700/50 backdrop-blur-sm'
              }
            `}>
               <MessageContent text={msg.text} isUser={msg.role === 'user'} />
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
               <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
            </div>
            <div className="bg-slate-800/50 text-slate-400 rounded-2xl rounded-tl-none px-4 py-2 text-sm border border-slate-700/50 flex items-center space-x-2">
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-4 bg-slate-900 border-t border-slate-700/50">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for prompts..."
            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl pl-4 pr-12 py-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all focus:bg-slate-800"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-0 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-indigo-500/25"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
