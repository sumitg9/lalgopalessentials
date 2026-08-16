"use client";

import * as React from "react";
import Link from "next/link";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  ExternalLink,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import { sendChatMessageAction } from "../actions/chatbot.actions";
import { ChatMessage } from "../services/chatbot.service";

const SUGGESTED_PROMPTS = [
  "Where is my order?",
  "How many reward points do I have?",
  "What offers are available?",
  "How can I use cashback?",
  "Store timings and delivery info",
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    sender: "bot",
    text: "👋 Hello! I am the **Lalgopal Essentials Assistant**. I can help you track your orders, check loyalty points, discover coupons, or find grocery items in Siliguri!",
    quickLinks: [
      { label: "Track Orders", url: "/account/orders" },
      { label: "Rewards", url: "/account/rewards" },
      { label: "Coupons", url: "/account/coupons" },
    ],
  },
];

export function CustomerChatbotWidget() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = React.useState("");
  const [isTyping, setIsTyping] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isTyping) return;

    const userMsg: ChatMessage = {
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputValue("");
    setIsTyping(true);

    try {
      const res = await sendChatMessageAction(text);
      if (res.success && res.data) {
        setMessages((prev) => [...prev, res.data]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: "bot",
            text: res.error || "Sorry, I encountered an issue. Please call our Siliguri store at +91 9832017554.",
          },
        ]);
      }
    } catch (_err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Network connection issue. Please verify your connection or try again shortly.",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageText = (text: string) => {
    // Simple markdown renderer for bold and bullets
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // Replace **bold** with <strong>
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const formattedParts = parts.map((part, pIdx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={pIdx} className="text-slate-900 font-bold">{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      return (
        <div key={idx} className={line.startsWith("•") ? "pl-2.5 py-0.5" : "py-0.5"}>
          {formattedParts}
        </div>
      );
    });
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-full bg-emerald-600 text-white font-black text-xs shadow-2xl hover:bg-emerald-700 active:scale-95 transition-all group border border-emerald-500"
          aria-label="Open AI Assistant"
        >
          <div className="relative">
            <Bot className="h-5 w-5 animate-pulse text-white" />
            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-300 border-2 border-emerald-600 animate-ping" />
          </div>
          <span className="hidden sm:inline tracking-tight">Need Help? Ask AI</span>
        </button>
      )}

      {/* Slide-in Chat Window */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[580px] max-h-[85vh] rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center relative shadow-xs">
                <Sparkles className="h-4 w-4" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-600 border-2 border-white" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>Lalgopal Store Assistant</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono font-semibold">
                    AI Online
                  </span>
                </h3>
                <p className="text-[10px] text-slate-500">Siliguri Store • 8:00 AM – 10:00 PM</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages(INITIAL_MESSAGES)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
                title="Reset conversation"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
                title="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs bg-slate-50/50">
            {messages.map((msg, index) => {
              const isUser = msg.sender === "user";

              return (
                <div
                  key={index}
                  className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}
                >
                  <div
                    className={`h-7 w-7 rounded-xl shrink-0 flex items-center justify-center text-[10px] ${
                      isUser
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-emerald-700 border border-slate-200 shadow-xs"
                    }`}
                  >
                    {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                  </div>

                  <div className={`space-y-1.5 max-w-[80%] ${isUser ? "text-right" : "text-left"}`}>
                    <div
                      className={`p-3 rounded-2xl leading-relaxed text-[11px] ${
                        isUser
                          ? "bg-emerald-600 text-white rounded-tr-none shadow-xs font-medium"
                          : "bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-xs"
                      }`}
                    >
                      {formatMessageText(msg.text)}
                    </div>

                    {/* Quick Link Chips */}
                    {msg.quickLinks && msg.quickLinks.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.quickLinks.map((link, lIdx) => (
                          <Link
                            key={lIdx}
                            href={link.url}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 text-[10px] font-bold text-emerald-700 border border-slate-200 hover:border-emerald-300 transition-colors shadow-xs"
                          >
                            <span>{link.label}</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start gap-2.5">
                <div className="h-7 w-7 rounded-xl bg-white text-emerald-700 border border-slate-200 shadow-xs flex items-center justify-center shrink-0">
                  <Bot className="h-3.5 w-3.5 animate-pulse" />
                </div>
                <div className="p-3 rounded-2xl rounded-tl-none bg-white border border-slate-200 shadow-xs text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Loader2 className="h-3 w-3 animate-spin text-emerald-600" />
                  <span>Checking store information...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Quick Prompt Chips */}
          <div className="px-3 py-2 border-t border-slate-200 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[10px]">
            {SUGGESTED_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={isTyping}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200 transition-colors shrink-0 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about orders, products, points..."
              maxLength={500}
              disabled={isTyping}
              className="flex-1 bg-slate-50 border border-slate-200 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors"
            />

            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isTyping}
              className="h-8 w-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors shadow-xs"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
