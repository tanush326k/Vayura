"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import {
  askEnvironmentalAssistant,
  type AskEnvironmentalContext,
  type GroundingSource,
} from "@/lib/gemini/askClient";

export interface ConversationEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  groundingSources?: GroundingSource[];
  model?: string;
  isError?: boolean;
  errorType?: string;
  isStreaming?: boolean;
}

interface GeminiContextValue {
  messages: ConversationEntry[];
  loading: boolean;
  drawerOpen: boolean;
  includeLocationContext: boolean;
  enableGrounding: boolean;
  activeEnvironment: AskEnvironmentalContext | null;
  activeArticle: AskEnvironmentalContext["articleTopic"] | null;
  setActiveEnvironment: (env: AskEnvironmentalContext | null) => void;
  setActiveArticle: (article: AskEnvironmentalContext["articleTopic"] | null) => void;
  setIncludeLocationContext: (val: boolean) => void;
  setEnableGrounding: (val: boolean) => void;
  openDrawer: (options?: {
    initialPrompt?: string;
    articleTopic?: AskEnvironmentalContext["articleTopic"];
  }) => void;
  closeDrawer: () => void;
  sendMessage: (
    prompt: string,
    overrideContext?: Partial<AskEnvironmentalContext>
  ) => Promise<void>;
  retryLast: () => Promise<void>;
  clearConversation: () => void;
}

const GeminiContext = createContext<GeminiContextValue | null>(null);

export function GeminiProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<ConversationEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [includeLocationContext, setIncludeLocationContext] = useState(true);
  const [enableGrounding, setEnableGrounding] = useState(false);
  const [activeEnvironment, setActiveEnvironment] =
    useState<AskEnvironmentalContext | null>(null);
  const [activeArticle, setActiveArticle] =
    useState<AskEnvironmentalContext["articleTopic"] | null>(null);

  const sendMessage = useCallback(
    async (prompt: string, overrideContext?: Partial<AskEnvironmentalContext>) => {
      const trimmed = prompt.trim();
      if (!trimmed || loading) return;

      const userEntry: ConversationEntry = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      const streamId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const historyBeforeError = messages.filter((m) => !m.isError);
      const nextHistory = [...historyBeforeError, userEntry];
      setMessages((prev) => [...prev, userEntry]);
      setLoading(true);

      const mergedContext: AskEnvironmentalContext = {
        ...(includeLocationContext && activeEnvironment ? activeEnvironment : {}),
        ...(activeArticle ? { articleTopic: activeArticle } : {}),
        ...(overrideContext ?? {}),
      };

      const hasContext = Object.keys(mergedContext).length > 0;
      let streamStarted = false;

      const res = await askEnvironmentalAssistant({
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        context: hasContext ? mergedContext : undefined,
        enableGrounding,
        onDelta: (_delta, accumulated) => {
          if (!streamStarted) {
            streamStarted = true;
            setMessages((prev) => [
              ...prev,
              {
                id: streamId,
                role: "assistant",
                content: accumulated,
                timestamp: new Date().toISOString(),
                isStreaming: true,
              },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamId ? { ...m, content: accumulated } : m))
            );
          }
        },
      });

      if (res.ok) {
        if (streamStarted) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamId
                ? {
                    ...m,
                    content: res.reply,
                    model: res.model,
                    groundingSources: res.groundingSources,
                    isStreaming: false,
                  }
                : m
            )
          );
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: streamId,
              role: "assistant",
              content: res.reply,
              timestamp: new Date().toISOString(),
              groundingSources: res.groundingSources,
              model: res.model,
            },
          ]);
        }
      } else {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== streamId),
          {
            id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "assistant",
            content: res.message,
            timestamp: new Date().toISOString(),
            isError: true,
            errorType: res.errorType,
          },
        ]);
      }

      setLoading(false);
    },
    [activeArticle, activeEnvironment, enableGrounding, includeLocationContext, loading, messages]
  );

  const openDrawer = useCallback(
    (options?: {
      initialPrompt?: string;
      articleTopic?: AskEnvironmentalContext["articleTopic"];
    }) => {
      if (options?.articleTopic) {
        setActiveArticle(options.articleTopic);
      }
      setDrawerOpen(true);
      if (options?.initialPrompt) {
        void sendMessage(
          options.initialPrompt,
          options.articleTopic ? { articleTopic: options.articleTopic } : undefined
        );
      }
    },
    [sendMessage]
  );

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const clearConversation = useCallback(() => {
    setMessages([]);
  }, []);

  const retryLast = useCallback(async () => {
    if (loading) return;
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    setMessages((prev) => {
      const cleaned = [...prev];
      while (cleaned.length > 0 && cleaned[cleaned.length - 1]?.isError) {
        cleaned.pop();
      }
      if (cleaned[cleaned.length - 1]?.id === lastUser.id) {
        cleaned.pop();
      }
      return cleaned;
    });
    await sendMessage(lastUser.content);
  }, [loading, messages, sendMessage]);

  return (
    <GeminiContext.Provider
      value={{
        messages,
        loading,
        drawerOpen,
        includeLocationContext,
        enableGrounding,
        activeEnvironment,
        activeArticle,
        setActiveEnvironment,
        setActiveArticle,
        setIncludeLocationContext,
        setEnableGrounding,
        openDrawer,
        closeDrawer,
        sendMessage,
        retryLast,
        clearConversation,
      }}
    >
      {children}
    </GeminiContext.Provider>
  );
}

export function useGemini() {
  const ctx = useContext(GeminiContext);
  if (!ctx) {
    throw new Error("useGemini must be used within a GeminiProvider");
  }
  return ctx;
}
