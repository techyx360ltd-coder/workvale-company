import Image from "next/image";
import { GrowthIcon, OperationsIcon, UsersIcon } from "@/components/icons";

const features = [
  {
    title: "Manage your workforce",
    description:
      "Employees, clients, deployments, and attendance in one place.",
    Icon: UsersIcon,
  },
  {
    title: "Keep operations moving",
    description: "Leave, payroll, and day-to-day work stay connected.",
    Icon: OperationsIcon,
  },
  {
    title: "Keep growing",
    description:
      "Use WorkVale’s tools to find your next operational opportunity.",
    Icon: GrowthIcon,
  },
] as const;

export function LoginLogoMark() {
  return (
    <div className="flex justify-center lg:hidden">
      <Image
        src="/workvale-logo.png"
        alt="WorkVale"
        width={180}
        height={45}
        className="h-10 w-auto object-contain sm:h-11"
        priority
      />
    </div>
  );
}

export function LoginHero() {
  return (
    <aside className="animate-soft-scale relative hidden w-full max-w-[540px] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-primary-deep via-primary-mid to-primary px-7 py-6 text-white shadow-[0_24px_60px_rgba(8,187,30,0.22)] sm:px-8 sm:py-7 lg:flex lg:h-full lg:max-w-none lg:px-9 lg:py-8">
      <div
        className="animate-panel-glow pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 20% 15%, rgba(255,255,255,0.18), transparent 55%), radial-gradient(ellipse 70% 50% at 85% 85%, rgba(5,28,61,0.22), transparent 50%)",
        }}
      />

      <div className="relative z-10">
        <div className="animate-fade-up inline-flex items-center rounded-2xl bg-white p-2.5 shadow-[0_8px_24px_rgba(5,28,61,0.12)]">
          <Image
            src="/workvale-logo.png"
            alt="WorkVale"
            width={160}
            height={40}
            className="h-9 w-auto object-contain"
            priority
          />
        </div>

        <h2 className="animate-fade-up delay-1 mt-6 font-sans text-[1.85rem] leading-[1.15] font-semibold tracking-normal text-white sm:text-[2.15rem]">
          Welcome back.
        </h2>
        <p className="animate-fade-up delay-2 mt-2.5 max-w-[22rem] text-sm leading-relaxed text-white/85 sm:text-[15px]">
          Pick up where you left off and keep your organisation moving.
        </p>
      </div>

      <ul className="relative z-10 mt-7 space-y-3.5">
        {features.map(({ title, description, Icon }, index) => (
          <li
            key={title}
            className={[
              "animate-fade-up flex items-start gap-3",
              index === 0 ? "delay-2" : index === 1 ? "delay-3" : "delay-4",
            ].join(" ")}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-[0_8px_20px_rgba(5,28,61,0.12)]">
              <Icon className="h-4 w-4" />
            </span>
            <span className="pt-0.5">
              <span className="block text-sm font-bold tracking-tight sm:text-[15px]">
                {title}
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-white/80 sm:text-sm">
                {description}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
