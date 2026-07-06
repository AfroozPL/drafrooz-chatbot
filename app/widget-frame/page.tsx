import { ChatPanel } from "@/components/ChatPanel";

export const metadata = {
  title: "Chat widget",
};

/**
 * Rendered inside the <iframe> that widget/src/widget.ts injects into a
 * third-party page. Deliberately chrome-less — the floating bubble UI
 * (header, close button) lives in the injector script, not here.
 */
export default function WidgetFramePage() {
  return (
    <div className="h-screen">
      <ChatPanel channel="widget" storageKey="chatbot_widget_uid" placeholder="Ask a question…" />
    </div>
  );
}
