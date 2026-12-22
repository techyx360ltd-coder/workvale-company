import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Careers",
  description: "Open roles and job applications.",
};

export default function CareersLayout({ children }: LayoutProps<"/careers">) {
  return children;
}
