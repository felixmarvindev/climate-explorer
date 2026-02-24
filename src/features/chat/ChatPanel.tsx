import { memo, useCallback, useRef, useState, useEffect } from 'react';
import { MessageCircle, Send, Loader2, ChevronRight, X, GripHorizontal, Pin, PinOff } from 'lucide-react';
import { useDashboard } from '@/context/DashboardContext';
import { fetchLayerMetrics } from '@/services/layerMetricsApi';
import {
  buildChatContext,
  sendChatMessage,
  type ChatMessage,
} from '@/services/chatService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const hasChatKey = () =>
  !!(
    import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ||
    import.meta.env.VITE_GROQ_API_KEY?.trim()
  );

const ChatPanel = memo(() => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, mouseX: 0, mouseY: 0 });
  const listRef = useRef<HTMLDivElement>(null);
  const {
    timeRange,
    layers,
    selectedCounty,
    comparedCountyIds,
    stressWeights,
    sidebarOpen,
    setSidebarOpen,
    chatPinnedToSidebar,
    setChatPinnedToSidebar,
  } = useDashboard();

  const activeLayer = layers.find((l) => l.visible) ?? layers[0];

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading || !hasChatKey()) return;

    setInput('');
    const userMsg: ChatMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await fetchLayerMetrics(timeRange, stressWeights);
      const context = buildChatContext({
        timeRange,
        activeLayerName: activeLayer.name,
        selectedCounty,
        comparedCountyIds,
        metrics: response.metrics ?? [],
      });
      const nextMessages: ChatMessage[] = [...messages, userMsg];
      const reply = await sendChatMessage(context, nextMessages);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (e) {
      const err = e instanceof Error ? e.message : 'Request failed';
      setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${err}` }]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }), 50);
    }
  }, [input, loading, timeRange, stressWeights, activeLayer.name, selectedCounty, comparedCountyIds, messages]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: dragPosition.x,
      y: dragPosition.y,
      mouseX: e.clientX,
      mouseY: e.clientY,
    };
  }, [dragPosition.x, dragPosition.y]);

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => {
      setDragPosition({
        x: dragStartRef.current.x + (e.clientX - dragStartRef.current.mouseX),
        y: dragStartRef.current.y + (e.clientY - dragStartRef.current.mouseY),
      });
    };
    const onUp = () => setIsDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragging]);

  const handlePinToSidebar = () => {
    setChatPinnedToSidebar(true);
    setSidebarOpen(true);
    setOpen(true);
  };

  const handleUnpin = () => {
    setChatPinnedToSidebar(false);
    setSidebarOpen(false);
  };

  const chatContent = (
    <>
      {!hasChatKey() ? (
        <div className="p-4 text-xs text-muted-foreground">
          Add <code className="bg-accent/50 px-1 rounded">VITE_OPENROUTER_API_KEY</code> or{' '}
          <code className="bg-accent/50 px-1 rounded">VITE_GROQ_API_KEY</code> to .env.local to enable chat.
        </div>
      ) : (
        <>
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[120px]"
          >
            {messages.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Ask about the map (selected county, compare list) or general climate topics—drought, floods, NDVI, Kenya, adaptation, etc.
              </p>
            )}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  'text-xs rounded-lg px-3 py-2 max-w-[92%]',
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground ml-auto'
                    : 'bg-accent/40 text-foreground'
                )}
              >
                {msg.content}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Thinking…
              </div>
            )}
          </div>

          <div className="p-3 border-t border-border flex gap-2 shrink-0">
            <Input
              placeholder="Ask about counties, climate, or general insights…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading || !hasChatKey()}
              className="text-sm"
            />
            <Button
              size="icon"
              onClick={send}
              disabled={!input.trim() || loading || !hasChatKey()}
              aria-label="Send"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </>
      )}
    </>
  );

  return (
    <>
      {/* Toggle button: when pinned, open/close sidebar; when not pinned, open/close floating panel */}
      <button
        type="button"
        onClick={() =>
          chatPinnedToSidebar ? setSidebarOpen(!sidebarOpen) : setOpen((p) => !p)
        }
        className="absolute bottom-20 left-4 z-30 h-10 px-3 rounded-md border border-border bg-card/95 backdrop-blur-md text-xs font-medium text-foreground hover:bg-accent transition-colors inline-flex items-center gap-2 shadow-md"
        aria-label={
          chatPinnedToSidebar
            ? (sidebarOpen ? 'Close chat sidebar' : 'Open chat sidebar')
            : (open ? 'Close chat' : 'Open chat')
        }
      >
        <MessageCircle className="h-4 w-4 text-primary" />
        Ask about counties
        <ChevronRight
          className={cn(
            'h-4 w-4 transition-transform',
            (chatPinnedToSidebar ? sidebarOpen : open) && 'rotate-180'
          )}
        />
      </button>

      {/* Pinned: full left sidebar */}
      {chatPinnedToSidebar && (
        <div
          className={cn(
            'absolute top-16 left-0 z-20 h-[calc(100%-4rem)] transition-all duration-300 ease-in-out flex flex-col',
            sidebarOpen ? 'w-72' : 'w-0'
          )}
        >
          <div
            className={cn(
              'h-full bg-card/95 backdrop-blur-md border-r border-border overflow-hidden flex flex-col transition-opacity duration-300',
              sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
            )}
          >
            <div className="p-3 border-b border-border flex items-center justify-between shrink-0">
              <h3 className="text-sm font-semibold">Context chat</h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUnpin}
                  className="p-1.5 rounded hover:bg-accent"
                  aria-label="Unpin chat from sidebar"
                  title="Unpin from sidebar"
                >
                  <PinOff className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </div>
            <div className="flex-1 flex flex-col min-h-0">{chatContent}</div>
          </div>
        </div>
      )}

      {/* Not pinned: floating draggable panel */}
      {!chatPinnedToSidebar && (
        <aside
          className={cn(
            'absolute bottom-[5.5rem] left-4 z-30 w-[380px] max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-card/95 backdrop-blur-md shadow-lg transition-all duration-300 flex flex-col max-h-[min(50vh,380px)]',
            open ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none',
            isDragging && 'select-none'
          )}
          style={{
            transform: open
              ? `translate(${dragPosition.x}px, ${dragPosition.y}px)`
              : `translate(${dragPosition.x}px, ${dragPosition.y + 8}px)`,
          }}
        >
          <div
            role="button"
            tabIndex={0}
            onMouseDown={handleDragStart}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); }}
            className={cn(
              'p-3 border-b border-border flex items-center justify-between shrink-0 cursor-grab active:cursor-grabbing',
              isDragging && 'cursor-grabbing'
            )}
            aria-label="Drag to move chat panel"
          >
            <div className="flex items-center gap-2">
              <GripHorizontal className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Context chat</h3>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handlePinToSidebar(); }}
                className="p-1.5 rounded hover:bg-accent"
                aria-label="Pin chat to sidebar"
                title="Pin to left sidebar"
              >
                <Pin className="h-4 w-4 text-muted-foreground" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setOpen(false); }}
                className="p-1 rounded hover:bg-accent"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          {chatContent}
        </aside>
      )}
    </>
  );
});

ChatPanel.displayName = 'ChatPanel';
export default ChatPanel;
