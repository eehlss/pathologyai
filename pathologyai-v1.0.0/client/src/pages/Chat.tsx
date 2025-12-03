import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSearch, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Send,
  Brain,
  Image,
  Loader2,
  Sparkles,
  FileImage,
  Microscope,
  MessageSquare,
  Trash2,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import type { ChatMessage, Slide, Case } from "@shared/schema";

const SUGGESTED_PROMPTS = [
  "What cell types do you see in this image?",
  "Describe the morphological features of the cells",
  "Are there any abnormal cells present?",
  "What is the estimated differential cell count?",
  "Identify any blast cells and describe their features",
  "Comment on the red blood cell morphology",
  "Is there evidence of dysplasia?",
  "What staining pattern do you observe?",
];

function MessageBubble({
  message,
  isUser,
  userImage,
}: {
  message: ChatMessage;
  isUser: boolean;
  userImage?: string;
}) {
  return (
    <div
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}
      data-testid={`message-${message.id}`}
    >
      <Avatar className="h-8 w-8 shrink-0">
        {isUser ? (
          <>
            <AvatarImage src={userImage} />
            <AvatarFallback>U</AvatarFallback>
          </>
        ) : (
          <AvatarFallback className="bg-primary text-primary-foreground">
            <Brain className="h-4 w-4" />
          </AvatarFallback>
        )}
      </Avatar>
      <div
        className={`flex flex-col gap-1 max-w-[80%] ${isUser ? "items-end" : ""}`}
      >
        <div
          className={`rounded-2xl px-4 py-2.5 ${
            isUser
              ? "bg-primary text-primary-foreground rounded-br-md"
              : "bg-muted rounded-bl-md"
          }`}
        >
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
        <span className="text-xs text-muted-foreground px-1">
          {message.createdAt
            ? new Date(message.createdAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : ""}
        </span>
      </div>
    </div>
  );
}

function SlidePreview({ slide }: { slide: Slide }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3 bg-card">
      <div className="h-16 w-16 rounded-md overflow-hidden bg-muted shrink-0">
        {slide.thumbnailPath ? (
          <img
            src={slide.thumbnailPath}
            alt={slide.originalFilename}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            <FileImage className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{slide.originalFilename}</p>
        <div className="flex items-center gap-2 mt-1">
          <Badge variant="secondary" className="text-xs">
            {slide.magnification || "Unknown"}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {slide.stainType || "Unknown"}
          </Badge>
        </div>
      </div>
      <Link href={`/viewer/${slide.id}`}>
        <Button size="sm" variant="ghost">
          <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </div>
  );
}

export default function Chat() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const preselectedSlideId = params.get("slideId");

  const [selectedSlideId, setSelectedSlideId] = useState<string>(preselectedSlideId || "");
  const [message, setMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: slides } = useQuery<Slide[]>({
    queryKey: ["/api/slides"],
  });

  const selectedSlide = slides?.find((s) => s.id === selectedSlideId);

  const { data: messages, isLoading: messagesLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat", selectedSlideId],
    enabled: !!selectedSlideId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/chat", {
        slideId: selectedSlideId,
        content,
      });
      return res.json();
    },
    onMutate: () => {
      setIsStreaming(true);
      setStreamingMessage("");
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat", selectedSlideId] });
      setMessage("");
      setIsStreaming(false);
      setStreamingMessage("");
    },
    onError: (error) => {
      setIsStreaming(false);
      setStreamingMessage("");
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

  const clearChatMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/chat/${selectedSlideId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat", selectedSlideId] });
      toast({
        title: "Chat cleared",
        description: "All messages have been removed.",
      });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingMessage]);

  const handleSend = () => {
    if (!message.trim() || !selectedSlideId || isStreaming) return;
    sendMessageMutation.mutate(message.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestedPrompt = (prompt: string) => {
    setMessage(prompt);
    textareaRef.current?.focus();
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Brain className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold" data-testid="text-chat-title">AI Pathology Consultant</h1>
              <p className="text-sm text-muted-foreground">
                Multimodal analysis for hematological specimens
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {messages && messages.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => clearChatMutation.mutate()}
                disabled={clearChatMutation.isPending}
                data-testid="button-clear-chat"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="p-4 border-b">
          <div className="flex items-center gap-4">
            <Select value={selectedSlideId} onValueChange={setSelectedSlideId}>
              <SelectTrigger className="w-[300px]" data-testid="select-slide">
                <Image className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Select a slide for analysis..." />
              </SelectTrigger>
              <SelectContent>
                {slides?.map((slide) => (
                  <SelectItem key={slide.id} value={slide.id}>
                    <div className="flex items-center gap-2">
                      <span className="truncate">{slide.originalFilename}</span>
                      <Badge variant="outline" className="text-xs ml-2">
                        {slide.magnification || "?"}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedSlide && (
              <SlidePreview slide={selectedSlide} />
            )}
          </div>
        </div>

        <ScrollArea className="flex-1 p-4">
          {!selectedSlideId ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Microscope className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Select a Slide</h3>
              <p className="text-muted-foreground max-w-sm mb-4">
                Choose a slide from the dropdown to start an AI-powered pathology consultation.
              </p>
              <Link href="/upload">
                <Button variant="outline">
                  <Image className="mr-2 h-4 w-4" />
                  Upload New Slides
                </Button>
              </Link>
            </div>
          ) : messagesLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className={`flex gap-3 ${i % 2 ? "flex-row-reverse" : ""}`}>
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-20 w-64 rounded-2xl" />
                </div>
              ))}
            </div>
          ) : messages && messages.length > 0 ? (
            <div className="space-y-4">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isUser={msg.role === "user"}
                  userImage={user?.profileImageUrl ?? undefined}
                />
              ))}
              {isStreaming && streamingMessage && (
                <MessageBubble
                  message={{
                    id: "streaming",
                    content: streamingMessage,
                    role: "assistant",
                    userId: "",
                    createdAt: new Date(),
                  } as ChatMessage}
                  isUser={false}
                />
              )}
              {isStreaming && !streamingMessage && (
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <Brain className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">Analyzing image...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center py-8">
                <Sparkles className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Start a Consultation</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Ask questions about the selected slide. The AI will analyze the image and provide expert-level insights.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Suggested prompts:</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_PROMPTS.slice(0, 4).map((prompt) => (
                    <Button
                      key={prompt}
                      variant="outline"
                      size="sm"
                      onClick={() => handleSuggestedPrompt(prompt)}
                      className="text-left h-auto py-2"
                      data-testid={`prompt-${prompt.slice(0, 20)}`}
                    >
                      <MessageSquare className="mr-2 h-3 w-3 shrink-0" />
                      <span className="truncate">{prompt}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </ScrollArea>

        <div className="border-t p-4">
          <div className="flex gap-3">
            <Textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                selectedSlideId
                  ? "Ask a question about this slide..."
                  : "Select a slide to start..."
              }
              disabled={!selectedSlideId || isStreaming}
              className="min-h-[60px] resize-none"
              data-testid="input-message"
            />
            <Button
              onClick={handleSend}
              disabled={!message.trim() || !selectedSlideId || isStreaming}
              className="shrink-0"
              data-testid="button-send"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            AI analysis is for educational purposes. Always verify with qualified pathologists.
          </p>
        </div>
      </div>

      <div className="w-80 border-l flex flex-col">
        <div className="p-4 border-b">
          <h2 className="font-medium">Quick Prompts</h2>
          <p className="text-sm text-muted-foreground">Common pathology questions</p>
        </div>
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <Button
                key={prompt}
                variant="ghost"
                size="sm"
                onClick={() => handleSuggestedPrompt(prompt)}
                className="w-full justify-start text-left h-auto py-2 px-3"
                disabled={!selectedSlideId}
              >
                <span className="text-sm">{prompt}</span>
              </Button>
            ))}
          </div>
        </ScrollArea>
        <div className="border-t p-4">
          <Card className="bg-muted/50">
            <CardContent className="p-3">
              <div className="flex items-start gap-2">
                <Brain className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm font-medium">AI Model</p>
                  <p className="text-xs text-muted-foreground">
                    GPT-4o Vision for multimodal pathology analysis
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
