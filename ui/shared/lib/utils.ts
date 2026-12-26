import { type ClassValue, clsx } from "../../vendor/clsx.mjs";
import { twMerge } from "../../vendor/tailwind-merge.mjs";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
