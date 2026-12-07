"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useStore } from "@/lib/store";

export default function ChatBox() {
  const [input, setInput] = useState("");
  const { messages, isLoading, sendMessage, setLoading, setMetrics } = useStore();
  const isCancelledRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [voiceToastMessage, setVoiceToastMessage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const [loadingIndex, setLoadingIndex] = useState(0);
  const loadingMessages = [
    "در حال جستجو در میان صدها هتل اقامت۲۴...",
    "در حال بررسی ظرفیت‌ها...",
    "در حال مقایسه بهترین قیمت‌ها...",
    "در حال تحلیل موقعیت مکانی...",
    "ارتباط با سرورهای رزرواسیون...",
    "در حال فیلتر کردن بر اساس نظرات مهمانان...",
    "در حال جستجوی امکانات مورد نظر شما...",
    "درحال امتیازدهی به هتل‌ها...",
    "دریافت تصاویر و مشخصات هتل‌ها...",
    "در حال مرتب‌سازی بهترین نتایج..."
  ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setLoadingIndex((prev) => (prev + 1) % loadingMessages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [isLoading]);

  const cancelVoiceRecord = useCallback(() => {
    isCancelledRef.current = true;
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
    mediaRecorderRef.current = null;
    setIsRecording(false);
  }, []);

  const handleVoiceRecord = useCallback(async () => {
    if (isRecording) {
      if (mediaRecorderRef.current) {
        isCancelledRef.current = false;
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      isCancelledRef.current = false;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (isCancelledRef.current) {
          audioStreamRef.current?.getTracks().forEach((track) => track.stop());
          audioStreamRef.current = null;
          mediaRecorderRef.current = null;
          isCancelledRef.current = false;
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });

        // Release microphone immediately
        audioStreamRef.current?.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;

        setMetrics(null);
        setLoading(true);
        setIsTranscribing(true);
        const sttStart = performance.now();

        try {
          const formData = new FormData();
          formData.append("file", audioBlob, "audio.webm");

          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: formData,
          });

          const data = await response.json();
          const sttDuration = Math.round(performance.now() - sttStart);
          if (data.text) {
            sendMessage(data.text, sttDuration);
          } else {
            setLoading(false);
          }
        } catch (error) {
          console.error("Error transcribing:", error);
          setVoiceToastMessage("خطا در پردازش صدا. لطفاً دوباره تلاش کنید.");
          setTimeout(() => setVoiceToastMessage(null), 3000);
          setLoading(false);
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      alert("دسترسی به میکروفون داده نشد.");
    }
  }, [isRecording, sendMessage, setLoading, setMetrics]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim());
    setInput("");
    // Re-focus textarea so it doesn't blur after submit
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* Voice toast */}
      {voiceToastMessage && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-lg text-sm z-10 transition-opacity">
          {voiceToastMessage}
        </div>
      )}
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-8">
            <div className="text-4xl mb-3">🏨</div>
            <p className="text-sm font-medium">کجا می‌خواهید اقامت کنید؟</p>
            <p className="text-xs mt-1 text-gray-500">
              مثال: &quot;من یک هتل ۴ ستاره تمیز تو بابلسر نزدیک ساحل میخوام&quot;
            </p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex w-full ${msg.role === "user" ? "justify-start" : "justify-end"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-blue-600 text-white rounded-tr-md" // RTL: rounded-tr-md makes the top-right corner sharp, wait. Standard bubbles: user bubble tail is on right. So rounded-tr-sm or rounded-br-sm. Let's use rounded-br-md.
                  : "bg-gray-100 text-gray-800 rounded-bl-md"
              }`}
              style={{
                borderBottomRightRadius: msg.role === "user" ? "4px" : "16px",
                borderBottomLeftRadius: msg.role !== "user" ? "4px" : "16px",
              }}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex w-full justify-end">
            <div className="text-gray-500 py-2 text-xs flex items-center gap-2">
              <div className="w-3.5 h-3.5 border-[1.5px] border-gray-300 border-t-gray-500 rounded-full animate-spin shrink-0" />
              <span>{loadingMessages[loadingIndex]}</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {isRecording || isTranscribing ? (
        <div className="p-3 border-t border-gray-200 bg-white">
          <div className={`flex gap-2 items-center rounded-xl px-4 h-[44px] border ${isRecording ? 'border-red-400 bg-red-50' : 'border-blue-400 bg-blue-50'}`}>
            {isTranscribing ? (
              <>
                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin shrink-0" />
                <span className="text-blue-700 text-sm font-medium mr-2">در حال پردازش صدا...</span>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={cancelVoiceRecord}
                  className="w-8 h-8 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 flex items-center justify-center shrink-0 transition-colors mr-1"
                  title="انصراف"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="flex items-center gap-2 text-red-600 text-sm font-medium pl-2 border-l border-red-200 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                  <span>در حال شنیدن...</span>
                </div>

                <div className="flex-1 flex items-center justify-center gap-1 h-6 px-2 overflow-hidden">
                  {[40, 70, 30, 90, 60, 100, 50, 80, 45, 95, 65, 85, 35, 75, 55, 90, 40].map((h, i) => (
                    <div
                      key={i}
                      className="w-1 bg-red-500 rounded-full animate-soundwave"
                      style={{
                        height: `${h}%`,
                        animationDuration: `${0.4 + (i % 5) * 0.1}s`,
                        animationDelay: `${(i % 4) * 0.1}s`,
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleVoiceRecord}
                  className="w-8 h-8 rounded-lg bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center shrink-0 transition-colors ml-1"
                  title="پایان ضبط"
                >
                  <div className="w-3.5 h-3.5 bg-red-600 rounded-sm" />
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-3 border-t border-gray-200 bg-white">
          <div className="flex gap-2 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="جستجوی هتل..."
              rows={1}
              style={{ resize: "none", minHeight: "44px", maxHeight: "120px" }}
              className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent overflow-y-auto leading-relaxed"
            />
            <button
              type="button"
              onClick={handleVoiceRecord}
              className="w-[44px] h-[44px] rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors flex items-center justify-center shrink-0"
              title="ضبط صدا"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z"
                />
              </svg>
            </button>
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              disabled={isLoading || !input.trim()}
              className="bg-blue-600 text-white rounded-xl px-4 h-[44px] shrink-0 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              ارسال
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
