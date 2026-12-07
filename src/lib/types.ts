export interface Hotel {
  id: number;
  name: string;
  full_name: string;
  star: string | null;
  min_price: string;
  address: string;
  lat: number;
  lng: number;
  image: string;
  rating: number;
  uri?: string;
  comment_count?: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Metrics {
  sttTime?: number;
  jevTime?: number;
  llmTime?: number;
  backendTime?: number;
  parsedSchema?: any;
}
