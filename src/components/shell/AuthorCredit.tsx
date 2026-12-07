import { useTranslations } from "next-intl";
import { AUTHOR } from "@/lib/author";
import { cn } from "@/ui/cn";

const linkClass =
  "rounded font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent";

export function AuthorCredit({ className }: { className?: string }) {
  const t = useTranslations("common");
  const links = [
    { label: "LinkedIn", href: AUTHOR.linkedin },
    { label: "GitHub", href: AUTHOR.github },
    { label: "shaiktalha.com", href: AUTHOR.website },
  ].filter((l) => l.href);
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      <span>
        {t("builtBy")} <span className="font-semibold text-ink">{AUTHOR.name}</span>
      </span>
      {links.map((link) => (
        <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass} dir="ltr">
          {link.label}
          <span className="sr-only"> {t("newTab")}</span>
        </a>
      ))}
    </p>
  );
}
