
export function formatDate(
  value: string | null | undefined
): string {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(value.length === 10
      ? { timeZone: "UTC" }
      : {}),
  });
}

export function isOverdue(
  deadline: string | null,
  status: string
): boolean {
  if (!deadline || status === "completed") {
    return false;
  }

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  return deadline < today;
}
