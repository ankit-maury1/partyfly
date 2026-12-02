"use client";

import dynamic from "next/dynamic";

const AiChatbot = dynamic(() => import("./ai-chatbot"), { ssr: false });

/** Client-only lazy loader for the AI chatbot widget to keep initial page bundles lean. */
export default function LazyAiChatbot() {
  return <AiChatbot />;
}
