import { ChatPanel } from "@/components/ChatPanel";

export const metadata = {
  title: "Chat",
};

export default function ChatPage() {
  return (
    <div className="flex flex-1 flex-col items-center bg-zinc-50 p-4 sm:p-8">
      <div className="flex h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-200 shadow-sm">
        <div className="border-b border-zinc-200 bg-white px-4 py-3">
          <h1 className="text-sm font-semibold text-zinc-900">Assistant</h1>
          <p className="text-xs text-zinc-500">Ask about the program, or share your details to get in touch.</p>
        </div>
        <div className="flex-1">
          <ChatPanel channel="web" storageKey="chatbot_web_uid" />
        </div>
      </div>
    </div>
  );
}
