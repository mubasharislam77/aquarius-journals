import { TopBar } from "@/components/app/TopBar";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen">
      <TopBar />
      {children}
    </div>
  );
}
