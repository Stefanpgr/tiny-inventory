import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { StoresPage } from "@/pages/stores";
import { StoreDetailPage } from "@/pages/store-detail";
import { Package } from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen bg-background">

          <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container mx-auto flex h-14 items-center px-4">
              <Link to="/" className="flex items-center gap-2 font-bold text-lg hover:opacity-80">
                <Package className="h-5 w-5" />
                Tiny Inventory
              </Link>
            </div>
          </header>


          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<StoresPage />} />
              <Route path="/stores/:id" element={<StoreDetailPage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
