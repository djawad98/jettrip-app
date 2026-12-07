"use client";

import dynamic from "next/dynamic";
import ChatBox from "@/components/ChatBox";
import Drawers from "@/components/Drawers";
import InspectPanel from "@/components/InspectPanel";

const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gray-50 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-gray-100 flex flex-col md:flex-row font-sans">
      <InspectPanel />
      {/* 1. Chat Sidebar (Rightmost on Desktop, Bottom on Mobile) */}
      <div className="w-full md:w-[360px] h-[45vh] md:h-full bg-white shadow-lg md:shadow-sm z-20 flex flex-col relative shrink-0 border-t md:border-t-0 border-l-0 md:border-l border-gray-200 rounded-t-3xl md:rounded-none order-2 md:order-none">
        <div className="p-4 border-b border-gray-100 bg-white md:rounded-none rounded-t-3xl">
          <h1 className="text-lg font-bold text-gray-900 flex items-center gap-2 justify-center md:justify-start">
            <span className="text-xl">✈️</span> جت‌تریپ AI
          </h1>
          <p className="text-xs text-gray-500 mt-1 text-center md:text-right">
            هتل رویایی‌تان را توصیف کنید، ما آن را پیدا می‌کنیم.
          </p>
        </div>
        <div className="flex-1 overflow-hidden">
          <ChatBox />
        </div>
      </div>

      {/* 2. Drawers (Beside Chatbox on Desktop, Full Overlays on Mobile) */}
      <Drawers />

      {/* 3. Map (Shrinks automatically to fill remainder on Desktop, Background on Mobile) */}
      <div className="flex-1 h-[55vh] md:h-full relative z-0 order-1 md:order-none w-full">
        <Map />
      </div>
    </main>
  );
}
