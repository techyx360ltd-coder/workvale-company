export function greetingForNow(label: string, now = new Date()) {
  const hour = now.getHours();
  const period =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return `${period}, ${label} 👋`;
}
