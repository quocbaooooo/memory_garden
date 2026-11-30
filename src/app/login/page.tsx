import { AuthSplitScreen } from "@/components/AuthSplitScreen";
import { validTopicId } from "@/lib/discussions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const discussion = typeof next === "string" && next.startsWith("/discussions/")
    ? next.slice("/discussions/".length)
    : "";
  const redirectTo = next === "/discussions" || validTopicId(discussion)
    ? `/discussions${discussion ? `/${discussion}` : ""}`
    : "/garden";
  return <AuthSplitScreen defaultTab="login" redirectTo={redirectTo} />;
}
