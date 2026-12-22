"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import { logoutRequest } from "@/lib/api";
import { displayName, initialsOf } from "@/lib/company-session";

export function ProfileMenu() {
  const router = useRouter();
  const { session } = useCompanySession();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const name = session ? displayName(session.user) : "User";
  const initials = initialsOf(name);
  const avatarUrl = session?.user.avatarUrl ?? null;
  const email = session?.user.email ?? "";

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function logout() {
    setOpen(false);
    await logoutRequest();
    router.push("/login");
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy text-xs font-bold text-white ring-2 ring-transparent transition hover:ring-border focus-visible:ring-primary/40 focus-visible:outline-none"
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
        title={name}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- external Cloudinary URL
          <img
            src={avatarUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </button>

      {open ? (
        <div
          role="menu"
          className="fixed top-16 right-4 z-50 w-52 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-white py-1.5 shadow-[0_16px_40px_rgba(5,28,61,0.14)] sm:absolute sm:top-[calc(100%+8px)] sm:right-0"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="text-xs font-semibold text-navy">{name}</p>
            <p className="text-[11px] text-muted">{email}</p>
          </div>
          <Link
            href="/company-settings?section=my-profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-3 py-2.5 text-sm font-medium text-navy transition hover:bg-surface"
          >
            My Profile
          </Link>
          <Link
            href="/company-settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block px-3 py-2.5 text-sm font-medium text-navy transition hover:bg-surface"
          >
            Company Settings
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="block w-full px-3 py-2.5 text-left text-sm font-medium text-danger transition hover:bg-[#fdecee]"
          >
            Sign Out
          </button>
        </div>
      ) : null}
    </div>
  );
}
