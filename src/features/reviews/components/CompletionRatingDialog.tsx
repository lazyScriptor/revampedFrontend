import { onPaper } from "@/features/season/LookArea";
import { useEffect, useState } from "react";
import {
  Box,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Rating,
  TextField,
  Typography,
} from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import { useCreateReview, useInvoiceReviews } from "@/features/reviews/hooks/useInvoiceReviews";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, dialogFoot, dialogPaper, Icon, NoButton } from "@/components/ui/pictures";
import { ReviewTagChips, appendTagLabelToComment } from "./ReviewTagChips";

interface CompletionRatingDialogProps {
  open: boolean;
  invoiceId: number | null;
  customerName?: string | null;
  onClose: () => void;
  showToast: (message: string, severity?: "error" | "success" | "warning") => void;
}

// Shown once, right after an invoice is completed (Manage Orders -> Complete
// invoice). Staff rate the customer 1-5 stars; the comment is optional.
// The rating is saved as the primary InvoiceReview for this invoice
// (stage "return"), so the backend recomputes CUSTOMERS.rating exactly as
// the existing Reviews accordion does. Skipping leaves the rating untouched
// and never blocks completion — completion already succeeded before this
// dialog opens.
export const CompletionRatingDialog = onPaper(function CompletionRatingDialog({
  open,
  invoiceId,
  customerName,
  onClose,
  showToast,
}: CompletionRatingDialogProps) {
  const { t } = useTranslation();
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const { data: reviews = [], isLoading: loadingReviews } = useInvoiceReviews(invoiceId);
  const { mutate: createReview, isPending: saving } = useCreateReview(invoiceId ?? 0);

  // Start fresh every time the dialog opens for a (possibly different) invoice.
  useEffect(() => {
    if (!open) return;
    setRating(null);
    setComment("");
    setSelectedTags([]);
  }, [open, invoiceId]);

  const alreadyRated = reviews.some((r) => r.is_primary && r.rating !== null);

  const save = () => {
    if (!invoiceId || !rating) return;
    createReview(
      { rating, comment: comment.trim() || null, stage: "return", is_primary: true, ...(selectedTags.length > 0 ? { tags: selectedTags } : {}) },
      {
        onSuccess: () => {
          showToast(t("invoices.CompletionRating.saved"), "success");
          onClose();
        },
        onError: (e: any) =>
          showToast(e?.response?.data?.message || e?.message || t("errors.unexpected"), "error"),
      },
    );
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="rate-customer-title" slotProps={{ paper: dialogPaper }}>
      <DialogHead id="rate-customer-title" picture={<Icon name="star" size={28} />} title={t("invoices.CompletionRating.title")} />
      <DialogContent>
        {loadingReviews ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <CircularProgress size={24} />
          </Box>
        ) : alreadyRated ? (
          <Typography variant="body2" color="text.secondary">
            {t("invoices.CompletionRating.alreadyRated")}
          </Typography>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pt: 0.5 }}>
            {customerName && <Typography sx={{ fontWeight: 800, fontSize: 17, color: "#0f172a", textAlign: "center" }}>{customerName}</Typography>}
            <Rating
              value={rating}
              onChange={(_, v) => setRating(v)}
              title={t("invoices.CompletionRating.subtitle")}
              sx={{ alignSelf: "center", fontSize: 52 }}
              icon={<StarIcon sx={{ color: "#f59e0b" }} fontSize="inherit" />}
              emptyIcon={<StarBorderIcon fontSize="inherit" />}
            />
            <ReviewTagChips
              selectedKeys={selectedTags}
              onToggleTag={(tag, label, willSelect) => {
                setSelectedTags((prev) =>
                  willSelect ? [...prev, tag.key] : prev.filter((k) => k !== tag.key),
                );
                setComment((prev) => appendTagLabelToComment(prev, label, willSelect));
              }}
            />
            <TextField
              size="small"
              multiline
              minRows={2}
              label={t("reviews.ReviewThread.commentOptionalIfRatingSet")}
              placeholder={t("orders.reviewPlaceholder")}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {!rating && (
              <Typography variant="caption" color="text.secondary">
                {t("invoices.CompletionRating.selectRating")}
              </Typography>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={dialogFoot}>
        {alreadyRated ? (
          <BigAction label={t("common.done")} onClick={onClose} />
        ) : (
          <>
            <NoButton onClick={onClose} disabled={saving}>
              {t("common.skip")}
            </NoButton>
            <BigAction
              icons={[saving ? <CircularProgress key="busy" size={22} color="inherit" /> : <Icon key="ok" name="ok" size={24} />]}
              label={t("orders.saveReview")}
              disabled={!rating || saving || loadingReviews}
              onClick={save}
              sx={{ fontSize: 17, whiteSpace: "normal" }}
            />
          </>
        )}
      </DialogActions>
    </Dialog>
  );
});
