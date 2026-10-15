export const getNormalizedDate = (date) => {
  if (!date) return "-";

  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "-" : parsed.toLocaleString("en-PH");
};