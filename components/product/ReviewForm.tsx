"use client";

import { useActionState, useState } from "react";
import { LuStar } from "react-icons/lu";
import { submitReview } from "@/app/actions/reviews";
import { useI18n } from "@/components/providers/I18nProvider";

export default function ReviewForm({ productId }: { productId: string }) {
  const { t } = useI18n();
  const [rating, setRating] = useState(5);
  const [state, action, pending] = useActionState(submitReview, { status: "idle" as const });

  if (state.status === "ok") return <p className="text-ok font-medium">{t.product.reviewThanks}</p>;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <fieldset>
        <legend className="label">{t.product.yourRating}</legend>
        <div className="flex gap-1" dir="ltr">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i}`} aria-pressed={i <= rating}>
              <LuStar className={`h-7 w-7 ${i <= rating ? "fill-copper text-copper" : "text-line"}`} />
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="comment" className="label">{t.product.yourComment}</label>
        <textarea id="comment" name="comment" rows={3} maxLength={1500} className="field" />
      </div>
      {state.status === "forbidden" && <p className="text-sm text-sale">{t.product.reviewBuyersOnly}</p>}
      {state.status === "error" && <p className="text-sm text-sale">{t.common.somethingWrong}</p>}
      <button className="btn-dark" disabled={pending}>{t.product.submitReview}</button>
    </form>
  );
}
