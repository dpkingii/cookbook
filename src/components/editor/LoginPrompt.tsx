import { inlineLink } from "@/components/ui/styles";

export function LoginPrompt({ message = "Log in to save recipes" }: { message?: string }) {
  return (
    <div role="alert" className="text-base">
      <p className="font-semibold">{message}</p>
      <p>
        <a href="/login" target="_blank" className={inlineLink}>
          Log in
        </a>{" "}
        or{" "}
        <a href="/signup" target="_blank" className={inlineLink}>
          create an account
        </a>{" "}
        in a new tab, then come back and press Save recipe again. Your draft stays right here.
      </p>
    </div>
  );
}
