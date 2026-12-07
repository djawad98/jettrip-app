import { create } from "zustand";
import type { Hotel, ChatMessage, Metrics } from "./types";

interface AppState {
  messages: ChatMessage[];
  hotels: Hotel[];
  selectedHotel: Hotel | null;
  isLoading: boolean;
  drawerOpen: boolean;
  detailOpen: boolean;
  metrics: Metrics | null;

  addMessage: (msg: ChatMessage) => void;
  setHotels: (hotels: Hotel[]) => void;
  selectHotel: (hotel: Hotel | null) => void;
  setLoading: (v: boolean) => void;
  setDrawerOpen: (v: boolean) => void;
  setDetailOpen: (v: boolean) => void;
  setMetrics: (metrics: Metrics | null) => void;

  sendMessage: (content: string, sttTime?: number) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  messages: [],
  hotels: [],
  selectedHotel: null,
  isLoading: false,
  drawerOpen: false,
  detailOpen: false,
  metrics: null,

  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setHotels: (hotels) => set({ hotels, drawerOpen: hotels.length > 0, detailOpen: false, selectedHotel: null }),
  selectHotel: (hotel) => set({ selectedHotel: hotel, detailOpen: !!hotel }),
  setLoading: (isLoading) => set({ isLoading }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setDetailOpen: (detailOpen) => set({ detailOpen, selectedHotel: detailOpen ? get().selectedHotel : null }),
  setMetrics: (metrics) => set({ metrics }),

  sendMessage: async (content: string, sttTime?: number) => {
    const { addMessage, setHotels, setLoading, setMetrics, setDrawerOpen, setDetailOpen } = get();
    const userMsg: ChatMessage = { role: "user", content };
    addMessage(userMsg);
    setMetrics(sttTime !== undefined ? { sttTime } : null);

    // Close and reset results on each user prompt
    setDrawerOpen(false);
    setDetailOpen(false);
    setHotels([]);

    setLoading(true);

    try {
      const allMessages = [...get().messages];
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          currentResults: get().hotels,
        }),
      });

      const data = await res.json();

      if (data.metrics) {
        setMetrics({
          ...data.metrics,
          sttTime,
        });
      }

      if (data.error) {
        addMessage({ role: "assistant", content: `خطا: ${data.error}` });
      } else {
        addMessage({ role: "assistant", content: data.content });
        if (data.results !== null && data.results !== undefined) {
          setHotels(data.results);
        }
      }
    } catch (e) {
      addMessage({ role: "assistant", content: "مشکلی در برقراری ارتباط رخ داد. لطفاً دوباره تلاش کنید." });
    } finally {
      setLoading(false);
    }
  },
}));
