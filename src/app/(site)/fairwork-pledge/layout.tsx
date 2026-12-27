import { banglaFonts } from "@/lib/bangla-fonts";

export default function FairworkPledgeLayout({ children }: LayoutProps<"/fairwork-pledge">) {
  return <div className={banglaFonts}>{children}</div>;
}
