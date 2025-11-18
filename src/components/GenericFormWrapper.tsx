import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import React from "react";

interface GenericFormWrapperProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
  submitButtonText: string;
  children: React.ReactNode;
  className?: string; // Pour personnaliser la taille ou le style du DialogContent
  submitButtonIcon?: React.ReactNode;
  cancelButtonText?: string;
}

export const GenericFormWrapper = ({
  open,
  onClose,
  title,
  description,
  onSubmit,
  isSubmitting,
  submitButtonText,
  children,
  className,
  submitButtonIcon,
  cancelButtonText = "Annuler",
}: GenericFormWrapperProps) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className={`max-w-2xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-900 to-slate-800 border-slate-600 ${className}`}>
        <DialogHeader>
          <DialogTitle className="text-2xl text-white">
            {title}
          </DialogTitle>
          {description && <p className="text-slate-400 text-sm mt-2">{description}</p>}
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-6">
          {children}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
              disabled={isSubmitting}
            >
              {cancelButtonText}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Chargement...
                </>
              ) : (
                <>
                  {submitButtonIcon && <span className="mr-2">{submitButtonIcon}</span>}
                  {submitButtonText}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
