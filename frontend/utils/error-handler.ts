import axios from "axios";

interface NestErrorPayload {
  message?: string | string[];
  error?: string;
}

export function getErrorMessage(
  error: unknown,
  fallback = "တစ်ခုခု မှားယွင်းသွားပါသည်။ ထပ်မံကြိုးစားကြည့်ပါ။",
): string {
  if (axios.isAxiosError<NestErrorPayload>(error)) {
    const apiMessage = error.response?.data?.message;
    if (Array.isArray(apiMessage) && apiMessage.length > 0) {
      return apiMessage[0];
    }
    if (typeof apiMessage === "string" && apiMessage.trim()) {
      return apiMessage;
    }
    if (error.code === "ERR_NETWORK") {
      return "Backend API (http://localhost:8000) သို့ ချိတ်ဆက်၍ မရပါ။";
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}
