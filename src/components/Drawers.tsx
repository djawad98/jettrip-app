"use client";

import { useStore } from "@/lib/store";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

function StarRating({ stars }: { stars: string | null }) {
  if (!stars) return null;
  const count = parseInt(stars, 10);
  if (isNaN(count)) return null;

  return (
    <div className="flex text-yellow-400 text-xs">
      {Array(count).fill(0).map((_, i) => (
        <span key={i}>★</span>
      ))}
    </div>
  );
}

export default function Drawers() {
  const { hotels, selectedHotel, selectHotel, drawerOpen, detailOpen, setDrawerOpen } = useStore();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  if (!drawerOpen || hotels.length === 0) return null;

  return (
    <>
      {/* List Drawer */}
      <motion.div
        initial={isMobile ? { y: "100%" } : { width: 0 }}
        animate={isMobile ? { y: 0 } : { width: 320 }}
        exit={isMobile ? { y: "100%" } : { width: 0 }}
        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
        className="w-full md:w-80 h-[55vh] md:h-full bg-white flex flex-col shrink-0 border-t md:border-t-0 md:border-l border-gray-200 z-30 absolute md:relative bottom-0 md:bottom-auto left-0 md:left-auto rounded-t-3xl md:rounded-none"
      >
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center rounded-t-3xl md:rounded-none">
          <h2 className="font-semibold text-gray-800">
            نتایج <span className="text-gray-500 text-sm font-normal">({hotels.length})</span>
          </h2>
          <button
            onClick={() => setDrawerOpen(false)}
            className="md:hidden text-gray-500 hover:text-gray-800 p-1"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 pb-6 md:pb-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={hotels.map((h) => h.id).join(",")}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              {hotels.map((hotel, index) => (
                <motion.div
                  key={hotel.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.2 }}
                  onClick={() => selectHotel(hotel)}
                  className={`flex gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                    selectedHotel?.id === hotel.id
                      ? "bg-blue-50 border-blue-200 ring-1 ring-blue-500"
                      : "bg-white hover:bg-gray-50 border-transparent hover:border-gray-200"
                  } border`}
                >
                  <img
                    src={hotel.image}
                    alt={hotel.name}
                    className="w-20 h-20 object-cover rounded-lg shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://via.placeholder.com/150?text=No+Image";
                    }}
                  />
                  <div className="flex flex-col flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-gray-900 truncate">
                      {hotel.name}
                    </h3>
                    <StarRating stars={hotel.star} />
                    {hotel.comment_count ? (
                      <p className="text-xs text-gray-400 mt-0.5">{hotel.comment_count} نظر</p>
                    ) : null}
                    <div className="mt-auto pt-2">
                      <p className="text-xs text-gray-500 line-clamp-1 mb-1">{hotel.address}</p>
                      <p className="font-bold text-blue-600 text-sm">
                        {hotel.min_price
                          ? `${Number(hotel.min_price).toLocaleString("fa-IR")} ریال`
                          : "نامشخص"}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Detail Drawer */}
      <AnimatePresence>
        {detailOpen && selectedHotel && (
          <motion.div
            initial={isMobile ? { y: "100%" } : { width: 0, opacity: 0 }}
            animate={isMobile ? { y: 0 } : { width: 384, opacity: 1 }}
            exit={isMobile ? { y: "100%" } : { width: 0, opacity: 0 }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            className="w-full md:w-96 h-[80vh] md:h-full bg-white flex flex-col overflow-hidden shrink-0 border-t md:border-t-0 md:border-l border-gray-200 z-40 absolute md:relative bottom-0 md:bottom-auto left-0 md:left-auto rounded-t-3xl md:rounded-none"
          >
            <div className="w-full md:w-96 h-full flex flex-col">
              <div className="relative h-48 md:h-48 shrink-0">
                <img
                  src={selectedHotel.image}
                  alt={selectedHotel.full_name}
                  className="w-full h-full object-cover rounded-t-3xl md:rounded-none"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "https://via.placeholder.com/400x200?text=No+Image";
                  }}
                />
                <button
                  onClick={() => selectHotel(null)}
                  className="absolute top-4 left-4 md:top-3 md:left-3 w-8 h-8 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center transition-colors backdrop-blur-sm"
                >
                  ✕
                </button>
              </div>

              <div className="p-5 flex flex-col flex-1 overflow-y-auto pb-8 md:pb-5">
                <div className="mb-4">
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="text-xl font-bold text-gray-900 leading-tight">
                      {selectedHotel.full_name}
                    </h2>
                    {selectedHotel.rating && (
                      <div className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded-md shrink-0 mr-3 mt-1">
                        {selectedHotel.rating} / ۵
                      </div>
                    )}
                  </div>
                  <StarRating stars={selectedHotel.star} />
                  {selectedHotel.comment_count ? (
                    <p className="text-xs text-gray-400 mt-1">{selectedHotel.comment_count} نظر</p>
                  ) : null}
                </div>

                <div className="space-y-4 flex-1">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                      آدرس
                    </h4>
                    <p className="text-sm text-gray-700 leading-relaxed">{selectedHotel.address}</p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                      شروع قیمت از
                    </h4>
                    <p className="text-lg font-bold text-gray-900">
                      {selectedHotel.min_price
                        ? `${Number(selectedHotel.min_price).toLocaleString("fa-IR")} ریال`
                        : "تماس بگیرید"}
                    </p>
                  </div>
                </div>

                {selectedHotel.uri ? (
                  <a
                    href={`https://www.eghamat24.com${selectedHotel.uri}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3.5 px-4 rounded-xl transition-colors mt-6 shadow-sm flex items-center justify-center text-center"
                  >
                    رزرو آنلاین
                  </a>
                ) : (
                  <button
                    disabled
                    className="w-full bg-gray-300 text-gray-500 font-medium py-3.5 px-4 rounded-xl transition-colors mt-6 shadow-sm text-center cursor-not-allowed"
                  >
                    لینک رزرو موجود نیست
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
