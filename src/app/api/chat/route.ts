import { OpenAI } from "openai";
import { TypeSafeClient, choice } from "@typesafe-ai/sdk";
import cities from "@/cities.json";

const openai = new OpenAI({
  baseURL: process.env.LLM_BASE_URL || "http://localhost:20128/v1",
  apiKey: process.env.LLM_API_KEY || "local-development-placeholder",
});

const typeSafeClient = new TypeSafeClient({
  baseURL: process.env.JEV_BASE_URL || "https://api.codiv.ai",
  apiKey: process.env.JEV_API_KEY || "local-development-placeholder",
  defaultModel: "openjev-latest",
});

export const maxDuration = 60;

async function searchHotels(args: any) {
  const searchCity = (args.city || "").toLowerCase().trim();

  const city = (cities as any[]).find(
    (c) =>
      c.english_name?.toLowerCase() === searchCity ||
      c.name === searchCity
  ) || (cities as any[]).find(
    (c) =>
      c.english_name?.toLowerCase().includes(searchCity) ||
      c.name.includes(searchCity)
  );

  const cityId = city ? city.id : 36; // default to Mashhad

  const url = new URL("https://www.eghamat24.com/search/get-properties-v2");
  url.searchParams.set("destination_id", cityId.toString());

  // Set defaults
  // Default check-in to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultCheckIn = tomorrow.toISOString().split("T")[0];

  url.searchParams.set("check_in", args.checkIn || defaultCheckIn);
  url.searchParams.set("length_of_stay", (args.nights || 2).toString());

  // Additional Parameters
  if (args.starRating) {
    if (Array.isArray(args.starRating)) {
      args.starRating.forEach((s: number, i: number) => {
        url.searchParams.set(`stars[${i}]`, s.toString());
      });
    } else {
      url.searchParams.set("stars[0]", args.starRating.toString());
    }
  }

  if (args.boardTypes && Array.isArray(args.boardTypes)) {
    args.boardTypes.forEach((bt: string, i: number) => {
      url.searchParams.set(`board_types[${i}]`, bt);
    });
  }

  if (args.beds && Array.isArray(args.beds)) {
    args.beds.forEach((b: number, i: number) => {
      url.searchParams.set(`beds[${i}]`, b.toString());
    });
  }

  if (args.facilities && Array.isArray(args.facilities)) {
    args.facilities.forEach((f: number, i: number) => {
      url.searchParams.set(`facilities[${i}]`, f.toString());
    });
  }

  if (args.priceFrom) url.searchParams.set("price[from]", args.priceFrom.toString());
  if (args.priceTo) url.searchParams.set("price[to]", args.priceTo.toString());

  if (args.transfer) url.searchParams.set("transfer", "true");

  if (args.promotions && Array.isArray(args.promotions)) {
    args.promotions.forEach((p: string, i: number) => {
      url.searchParams.set(`promotions[${i}]`, p);
    });
  }

  try {
    const res = await fetch(url.toString(), {
      headers: {
        "accept": "*/*",
        "client-token": process.env.HOTEL_CLIENT_TOKEN ?? "",
        "x-api-key": process.env.HOTEL_API_KEY ?? ""
      }
    });
    const data = await res.json();

    // Only return properties that are available
    if (data?.value?.properties) {
      return data.value.properties
        // Filter out bad coordinates and limit to 15
        .filter((p: any) => p.lat && p.lng && p.lat !== 0 && p.lng !== 0)
        .slice(0, 15)
        .map((p: any) => ({
          id: p.id,
          name: p.name,
          full_name: p.full_name,
          star: p.star,
          min_price: p.min_price,
          address: p.address,
          lat: p.lat,
          lng: p.lng,
          image: `https://www.eghamat24.com/app/public/hotel_images/original/${p.original_image}`,
          rating: p.rating,
          uri: p.uri,
          comment_count: p.comment_count
        }));
    }
    return [];
  } catch (e) {
    console.error("API error:", e);
    return [];
  }
}

function sortHotels(hotels: any[], sortBy: string, order: string = "asc") {
  const sorted = [...hotels];
  const dir = order === "desc" ? -1 : 1;

  sorted.sort((a, b) => {
    switch (sortBy) {
      case "price":
        return dir * (Number(a.min_price || 0) - Number(b.min_price || 0));
      case "rating":
        return dir * ((a.rating || 0) - (b.rating || 0));
      case "star":
        return dir * (Number(a.star || 0) - Number(b.star || 0));
      case "comments":
        return dir * ((a.comment_count || 0) - (b.comment_count || 0));
      default:
        return 0;
    }
  });
  return sorted;
}

export async function POST(req: Request) {
  try {
    const { messages, currentResults } = await req.json();
    const metrics: any = {};

    // Fast check using Jev via TypeSafe AI SDK
    try {
      const hasResults = currentResults && currentResults.length > 0;

      const jevStart = performance.now();
      const jevRes = await typeSafeClient.systemOne({
        state: { messages, hasResults },
        questions: {
          category: choice("Classify the user intent based on latest message and context", {
            greeting: "Simple greetings like 'Hi', 'Hello', 'سلام', or questions about identity like 'who are you', 'تو کی هستی'",
            missing_city: "User wants to search for a hotel or accommodation, but has not specified any city name",
            search_or_filter: "User provided a city to search for hotels, or wants to sort/filter existing hotel results"
          })
        }
      });
      metrics.jevTime = Math.round(performance.now() - jevStart);

      const intent = jevRes.answers.category.choice;
      metrics.parsedSchema = { intent };

      // Hardcoded list of answers for fast responses
      const responses: Record<string, string[]> = {
        greeting: [
          "سلام! من دستیار رزرو هتل JetTrip هستم. چطور می‌توانم کمکتان کنم؟",
          "درود! برای پیدا کردن بهترین هتل‌ها در خدمت شما هستم. مقصودتان کجاست؟",
          "سلام وقت بخیر! دستیار JetTrip هستم. آماده رزرو هتل هستید؟",
          "سلام! چه شهری را برای اقامت در نظر دارید؟ دستیار JetTrip اینجاست.",
          "روز بخیر! من دستیار هوشمند شما برای رزرو هتل در JetTrip هستم."
        ],
        missing_city: [
          "لطفاً نام شهر مورد نظر خود را برای جستجوی هتل‌ها مشخص کنید.",
          "برای پیدا کردن هتل، ابتدا بفرمایید در کدام شهر؟",
          "مایل هستید در چه شهری اقامت داشته باشید؟",
          "جستجوی هتل نیاز به نام شهر دارد. مقصد شما کجاست؟",
          "لطفاً شهر مقصد را وارد کنید تا بهترین گزینه‌ها را نشان دهم."
        ]
      };

      if (intent in responses) {
        const options = responses[intent];
        const randomResponse = options[Math.floor(Math.random() * options.length)];
        return new Response(JSON.stringify({
          content: randomResponse,
          results: null,
          metrics
        }), {
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (e) {
      console.warn("Jev fallback to LLM:", e);
    }

    const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
      {
        type: "function",
        function: {
          name: "searchHotels",
          description: "جستجوی هتل در یک شهر خاص با معیارهایی مانند ستاره، تاریخ، قیمت و غیره.",
          parameters: {
            type: "object",
            properties: {
              city: {
                type: "string",
                description: "نام شهر برای جستجو به فارسی یا انگلیسی"
              },
              starRating: {
                type: "array",
                items: { type: "number" },
                description: "تعداد ستاره هتل، مثلا [4, 5]"
              },
              nights: {
                type: "number",
                description: "تعداد شب‌های اقامت، مثلا 2"
              },
              checkIn: {
                type: "string",
                description: "تاریخ ورود با فرمت YYYY-MM-DD"
              },
              boardTypes: {
                type: "array",
                items: { type: "string" },
                description: "نوع غذا مثل bed_and_breakfast یا breakfast_and_dinner"
              },
              beds: {
                type: "array",
                items: { type: "number" },
                description: "تعداد تخت مورد نیاز، مثلا [2] برای دو نفره"
              },
              priceFrom: {
                type: "number",
                description: "حداقل قیمت"
              },
              priceTo: {
                type: "number",
                description: "حداکثر قیمت"
              },
              transfer: {
                type: "boolean",
                description: "نیاز به ترانسفر دارد یا خیر"
              },
              facilities: {
                type: "array",
                items: { type: "number" },
                description: "آیدی امکانات مورد نیاز"
              }
            },
            required: ["city"]
          }
        }
      },
      {
        type: "function",
        function: {
          name: "filterByAddress",
          description: "فیلتر نتایج بر اساس نزدیکی به یک مکان خاص مثل میدان، خیابان یا محله. این ابزار آدرس هتل‌های فعلی را بررسی می‌کند.",
          parameters: {
            type: "object",
            properties: {
              keyword: {
                type: "string",
                description: "کلمه کلیدی مکان، مثلا جانباز، فلسطین، حرم"
              },
              city: {
                type: "string",
                description: "نام شهر برای جستجو اگر نتایج فعلی خالی باشد"
              }
            },
            required: ["keyword"]
          }
        }
      },
      {
        type: "function",
        function: {
          name: "sortResults",
          description: "مرتب‌سازی نتایج جستجوی فعلی. فقط وقتی استفاده شود که کاربر درخواست مرتب کردن نتایج روی نقشه را دارد.",
          parameters: {
            type: "object",
            properties: {
              sortBy: {
                type: "string",
                enum: ["price", "rating", "star", "comments"],
                description: "معیار مرتب‌سازی: price=قیمت, rating=امتیاز, star=ستاره, comments=تعداد نظرات"
              },
              order: {
                type: "string",
                enum: ["asc", "desc"],
                description: "ترتیب: asc=صعودی (ارزان‌ترین/کمترین), desc=نزولی (گران‌ترین/بیشترین)"
              }
            },
            required: ["sortBy"]
          }
        }
      }
    ];

    // First call to the LLM
    const llmStart = performance.now();
    const response = await openai.chat.completions.create({
      model: "opus-google-gangbang",
      messages: [
        {
          role: "system",
          content: `شما یک دستیار هوشمند رزرو هتل برای JetTrip هستید.
- اگر کاربر هتلی می‌خواهد، از ابزار searchHotels استفاده کنید.
- اگر کاربر می‌خواهد نتایج فعلی را مرتب کند، از ابزار sortResults استفاده کنید.
- وقتی کاربر هتلی نزدیک یک مکان خاص (میدان، خیابان، محله) می‌خواهد، از ابزار filterByAddress استفاده کنید. اگر نتایج فعلی خالی باشد، حتماً city را هم بفرستید.
- کوتاه، مودبانه و به زبان فارسی پاسخ دهید.
${currentResults && currentResults.length > 0 ? `\nنتایج فعلی: ${currentResults.length} هتل موجود است.` : ""}`
        },
        ...messages
      ],
      tools,
      tool_choice: "auto",
      stream: false
    });
    metrics.llmTime = Math.round(performance.now() - llmStart);

    const openaiChoice = response.choices[0];
    const message = openaiChoice.message;

    // Check if the model wants to call a tool
    if (message.tool_calls && message.tool_calls.length > 0) {
      const toolCall = message.tool_calls[0] as any;
      const args = JSON.parse(toolCall.function.arguments);

      metrics.parsedSchema = {
        function: toolCall.function.name,
        arguments: args
      };

      if (toolCall.type === "function" && toolCall.function.name === "searchHotels") {
        const backendStart = performance.now();
        const properties = await searchHotels(args);
        metrics.backendTime = Math.round(performance.now() - backendStart);

        const count = properties.length;
        const msg = count > 0
          ? `نتایج جستجو برای شما روی نقشه به‌روزرسانی شد (${count} هتل یافت شد). می‌توانید با کلیک روی کارت‌ها جزئیات بیشتر را ببینید.`
          : `متأسفانه اقامتگاه در دسترسی با این شرایط پیدا نشد.`;

        return new Response(JSON.stringify({
          content: msg,
          results: properties,
          metrics
        }), {
          headers: { "Content-Type": "application/json" }
        });
      }

      if (toolCall.type === "function" && toolCall.function.name === "sortResults") {
        if (currentResults && currentResults.length > 0) {
          const sorted = sortHotels(currentResults, args.sortBy, args.order || "asc");

          const labels: Record<string, string> = { price: "قیمت", rating: "امتیاز", star: "ستاره", comments: "تعداد نظرات" };
          const orderLabel = (args.order || "asc") === "asc" ? "صعودی" : "نزولی";

          return new Response(JSON.stringify({
            content: `نتایج بر اساس ${labels[args.sortBy] || args.sortBy} به صورت ${orderLabel} مرتب شدند.`,
            results: sorted,
            metrics
          }), { headers: { "Content-Type": "application/json" } });
        }

        return new Response(JSON.stringify({
          content: "نتایجی برای مرتب‌سازی وجود ندارد. لطفاً ابتدا جستجو کنید.",
          results: [],
          metrics
        }), { headers: { "Content-Type": "application/json" } });
      }

      if (toolCall.type === "function" && toolCall.function.name === "filterByAddress") {
        const keyword = args.keyword || "";

        let candidates = currentResults && currentResults.length > 0 ? currentResults : [];

        // If no current results, do a fresh search
        if (candidates.length === 0 && args.city) {
          const backendStart = performance.now();
          candidates = await searchHotels({ city: args.city });
          metrics.backendTime = Math.round(performance.now() - backendStart);
        }

        const filtered = candidates.filter((h: any) =>
          (h.address || "").includes(keyword) ||
          (h.full_name || "").includes(keyword) ||
          (h.name || "").includes(keyword)
        );

        if (filtered.length > 0) {
          return new Response(JSON.stringify({
            content: `${filtered.length} هتل نزدیک "${keyword}" پیدا شد.`,
            results: filtered,
            metrics
          }), { headers: { "Content-Type": "application/json" } });
        }

        return new Response(JSON.stringify({
          content: `متأسفانه هتلی نزدیک "${keyword}" پیدا نشد.`,
          results: null,
          metrics
        }), { headers: { "Content-Type": "application/json" } });
      }
    }

    return new Response(JSON.stringify({
      content: message.content,
      results: null, // null means don't update current results
      metrics
    }), {
      headers: { "Content-Type": "application/json" }
    });

  } catch (error: any) {
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
