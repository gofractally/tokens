import { QueryClientProvider } from "../vendor/tanstack--react-query.mjs";
import dayjs from "../vendor/dayjs.mjs";
import localizedFormat from "../vendor/dayjs--plugin--localizedFormat.mjs";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "../vendor/react-router-dom.mjs";

import { ThemeProvider } from "../shared/components/theme-provider";
import { queryClient } from "../shared/lib/query-client";
import { Toaster } from "../shared/shadcn/ui/sonner";
import "../shared/styles/globals.css";

import { SignInCard } from "./components/sign-in-card";
import { router } from "./router";
import "./wallet.css";

dayjs.extend(localizedFormat);

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
            <QueryClientProvider client={queryClient}>
                {router ? <RouterProvider router={router} /> : <SignInCard needsHome />}
                <Toaster />
            </QueryClientProvider>
        </ThemeProvider>
    </StrictMode>,
);
