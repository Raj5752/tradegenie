export const AI_LANGUAGES = ["en", "hi", "bn", "ta", "te", "mr", "gu"] as const;

export type AILanguage = (typeof AI_LANGUAGES)[number];

export function getLanguageLabel(language: AILanguage) {
  switch (language) {
    case "hi":
      return "Hindi (हिंदी)";
    case "bn":
      return "Bengali (বাংলা)";
    case "ta":
      return "Tamil (தமிழ்)";
    case "te":
      return "Telugu (తెలుగు)";
    case "mr":
      return "Marathi (मराठी)";
    case "gu":
      return "Gujarati (ગુજરાતી)";
    default:
      return "English";
  }
}

export function getLanguageInstruction(language: AILanguage) {
  switch (language) {
    case "hi":
      return "Respond in Hindi (हिंदी). Keep all financial terms, buy/sell/hold suggestions, and market analysis in Hindi. Use ₹ for all amounts.";
    case "bn":
      return "Respond in Bengali (বাংলা). Keep all financial terms, buy/sell/hold suggestions, and market analysis in Bengali. Use ₹ for all amounts.";
    case "ta":
      return "Respond in Tamil (தமிழ்). Keep all financial terms, buy/sell/hold suggestions, and market analysis in Tamil. Use ₹ for all amounts.";
    case "te":
      return "Respond in Telugu (తెలుగు). Keep all financial terms, buy/sell/hold suggestions, and market analysis in Telugu. Use ₹ for all amounts.";
    case "mr":
      return "Respond in Marathi (मराठी). Keep all financial terms, buy/sell/hold suggestions, and market analysis in Marathi. Use ₹ for all amounts.";
    case "gu":
      return "Respond in Gujarati (ગુજરાતી). Keep all financial terms, buy/sell/hold suggestions, and market analysis in Gujarati. Use ₹ for all amounts.";
    default:
      return "Respond in English. Keep all financial terms, buy/sell/hold suggestions, and market analysis in English. Use ₹ for all amounts.";
  }
}
