"use client";

import { useState, useEffect } from "react";
import { useStore } from "@/lib/store";

export default function InspectPanel() {
  const { metrics, isLoading } = useStore();
  const [isMinimized, setIsMinimized] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isLoading) return;
    const start = performance.now();
    const interval = setInterval(() => {
      setElapsed(Math.round(performance.now() - start));
    }, 50);
    return () => clearInterval(interval);
  }, [isLoading]);

  if (!metrics && !isLoading) return null;

  return (
    <div
      className={`fixed top-4 left-4 z-[100] bg-gray-900 text-green-400 font-mono text-xs shadow-2xl border border-gray-700 rounded-lg overflow-hidden transition-all duration-200 opacity-95 ${isMinimized ? 'w-[200px]' : 'w-[320px]'}`}
    >
      {/* Header */}
      <div className="bg-gray-800 p-2 flex justify-between items-center select-none border-b border-gray-700">
        <div className="flex items-center gap-2 text-gray-300 font-bold">
          {isLoading ? (
            <div className="w-3.5 h-3.5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin shrink-0" />
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-purple-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
          )}
          <span>9router Inspector</span>
          {isLoading && <span className="text-[10px] text-yellow-400 font-normal animate-pulse">Running...</span>}
        </div>
        <button
          onClick={() => setIsMinimized(!isMinimized)}
          className="text-gray-400 hover:text-white p-1 rounded hover:bg-gray-700"
        >
          {isMinimized ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              <path fillRule="evenodd" d="M3 14a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
              <path fillRule="evenodd" d="M3 6a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          )}
        </button>
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-3 max-h-[400px] overflow-auto custom-scrollbar">
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Latency Metrics</div>
              <div className="flex justify-between border-b border-gray-800 pb-1">
                <span>Speech-to-Text:</span>
                <span className={metrics?.sttTime !== undefined ? "text-yellow-400" : "text-gray-500"}>
                  {metrics?.sttTime !== undefined ? `${metrics.sttTime}ms` : "-"}
                </span>
              </div>
              <div className="flex justify-between border-b border-gray-800 pb-1">
                <span>Jev Intent:</span>
                {isLoading ? (
                  <span className="text-blue-400 animate-pulse">measuring...</span>
                ) : (
                  <span className="text-blue-400">{metrics?.jevTime !== undefined ? `${metrics.jevTime}ms` : "-"}</span>
                )}
              </div>
              <div className="flex justify-between border-b border-gray-800 pb-1">
                <span>LLM Router:</span>
                {isLoading ? (
                  <span className="text-purple-400 animate-pulse">measuring...</span>
                ) : (
                  <span className="text-purple-400">{metrics?.llmTime !== undefined ? `${metrics.llmTime}ms` : "-"}</span>
                )}
              </div>
              <div className="flex justify-between border-b border-gray-800 pb-1">
                <span>Backend DB:</span>
                {isLoading ? (
                  <span className="text-pink-400 animate-pulse">measuring...</span>
                ) : (
                  <span className="text-pink-400">{metrics?.backendTime !== undefined ? `${metrics.backendTime}ms` : "-"}</span>
                )}
              </div>
              <div className="flex justify-between pt-1 font-bold text-white">
                <span>Total Time:</span>
                <span className="text-emerald-400">
                  {isLoading ? (
                    <span className="animate-pulse">{elapsed + (metrics?.sttTime || 0)}ms</span>
                  ) : (
                    `${((metrics?.sttTime || 0) + (metrics?.jevTime || 0) + (metrics?.llmTime || 0) + (metrics?.backendTime || 0))}ms`
                  )}
                </span>
              </div>
            </div>

            {isLoading ? (
              <div className="pt-2 border-t border-gray-800">
                <div className="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Parsed Schema</div>
                <div className="text-[10px] text-gray-500 italic py-2 flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 border border-gray-500 border-t-transparent rounded-full animate-spin" />
                  Generating schema from response...
                </div>
              </div>
            ) : metrics?.parsedSchema ? (
              <div className="space-y-1 pt-2 border-t border-gray-800">
                <div className="text-gray-400 uppercase tracking-wider text-[10px] font-bold">Parsed Schema</div>
                <pre dir="ltr" className="text-[10px] text-gray-300 bg-gray-950 p-2 rounded overflow-x-auto text-left">
                  {JSON.stringify(metrics.parsedSchema, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
