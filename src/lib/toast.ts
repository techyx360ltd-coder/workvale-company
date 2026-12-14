import { toast as sonnerToast } from "sonner";

export const toast = {
  success(message: string, description?: string) {
    return sonnerToast.success(message, { description });
  },
  error(message: string, description?: string) {
    return sonnerToast.error(message, { description });
  },
  info(message: string, description?: string) {
    return sonnerToast.message(message, { description });
  },
};
