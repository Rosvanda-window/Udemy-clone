"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, Copy, TimerOff } from "lucide-react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

import { ActionButton } from "@/components/common/action-form";
import { Button } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { routes } from "@/config/site";
import { usePolling } from "@/hooks/usePolling";
import { formatDuration, formatPrice } from "@/lib/format";
import type { ActionResult } from "@/lib/action-result";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { cancelPaymentAction, paymentStatusAction, simulatePaymentAction } from "../actions";

interface PaymentCardProps {
  paymentId: string;
  orderNumber: string;
  items: Array<{ courseId: string; courseTitle: string; price: number }>;
  amount: number;
  qr: string;
  expiresAt: number;
  initialStatus: "PENDING" | "PAID" | "EXPIRED";
  /** Mock mode: show buttons that stand in for the bank. */
  testMode: boolean;
  /** Mock mode only: also show a button that expires the code. */
  testExpiry: boolean;
  /** Starts a new order from the same cart (used after the QR expires). */
  retry: () => Promise<ActionResult>;
}

const REDIRECT_AFTER_PAID_MS = 4000;
const LOW_TIME_SECONDS = 60;

/** KHQR payment. Only the server decides whether it was paid; this component just asks. */
export function PaymentCard({
  paymentId,
  orderNumber,
  items,
  amount,
  qr,
  expiresAt,
  initialStatus,
  testMode,
  testExpiry,
  retry,
}: PaymentCardProps) {
  const router = useRouter();
  const { data } = usePolling(() => paymentStatusAction(paymentId), {
    intervalMs: 3000,
    until: (status) => status !== "PENDING",
    enabled: initialStatus === "PENDING",
  });
  // A final status from the server wins over an older poll answer.
  const status = initialStatus !== "PENDING" ? initialStatus : (data ?? "PENDING");
  const [now, setNow] = useState<number | null>(null);
  // True after the buyer pressed "Cancel payment", so the page says "cancelled" and not "expired".
  const [cancelledByBuyer, setCancelledByBuyer] = useState(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (status !== "PAID") return;
    const timer = setTimeout(() => router.push(routes.myLearning), REDIRECT_AFTER_PAID_MS);
    return () => clearTimeout(timer);
  }, [status, router]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(qr);
      toast.success("Payment code copied");
    } catch {
      toast.error("Couldn't copy. Scan the QR code instead.");
    }
  };

  const secondsLeft = now === null ? null : Math.max(0, Math.ceil((expiresAt - now) / 1000));

  return (
    <div className="mx-auto my-10 w-[440px] rounded-2xl border bg-card p-8 text-center shadow-lg">
      {status === "PENDING" && (
        <>
          <h1 className="text-2xl font-bold">Scan to pay</h1>
          <p className="text-sm text-muted-foreground">{brand.name}</p>
          <p className="my-3 font-display text-4xl font-extrabold">{formatPrice(amount)}</p>
          <div className="mx-auto w-fit rounded-xl border p-4">
            <QRCodeSVG value={qr} size={200} level="M" title="KHQR code" />
          </div>
          <p
            role="timer"
            className={cn(
              "mt-3 text-lg font-bold",
              secondsLeft !== null && secondsLeft <= LOW_TIME_SECONDS && "text-destructive",
            )}
          >
            {secondsLeft === null ? "…" : formatDuration(secondsLeft, "clock")}
          </p>
          {secondsLeft !== null && secondsLeft <= LOW_TIME_SECONDS && (
            <p role="status" className="text-sm font-bold text-destructive">
              Less than a minute left. Finish paying now.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Scan with any Bakong-supported banking app
          </p>
          <Button type="button" variant="ghost" size="sm" className="mt-1" onClick={copyCode}>
            <Copy aria-hidden />
            Copy payment code
          </Button>
          <ActionButton
            variant="outline"
            className="mt-4 w-full font-bold"
            pendingLabel="Cancelling…"
            action={async () => {
              const result = await cancelPaymentAction(paymentId);
              if (result?.ok) setCancelledByBuyer(true);
              return result;
            }}
          >
            Cancel payment
          </ActionButton>
          {testMode && (
            <div className="mt-5 rounded-lg bg-secondary p-4 text-sm">
              <p className="font-bold">Test mode: this sample code can&apos;t be paid</p>
              <div className="mt-3 flex justify-center gap-2">
                <ActionButton
                  size="sm"
                  pendingLabel="Paying…"
                  action={() => simulatePaymentAction(paymentId, "PAID")}
                >
                  Simulate payment
                </ActionButton>
                {testExpiry && (
                  <ActionButton
                    size="sm"
                    variant="outline"
                    pendingLabel="Expiring…"
                    action={() => simulatePaymentAction(paymentId, "EXPIRED")}
                  >
                    Simulate expiry
                  </ActionButton>
                )}
              </div>
            </div>
          )}
        </>
      )}
      {status === "PAID" && (
        <div className="space-y-4">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={springs.snappy}
          >
            <CircleCheck className="mx-auto size-20 text-emerald-700" aria-hidden />
          </motion.div>
          <h1 className="text-2xl font-bold">Payment successful</h1>
          <p role="status" className="text-sm text-muted-foreground">
            Taking you to My Learning…
          </p>
          <Button asChild className="h-12 w-full text-base font-bold">
            <Link href={routes.myLearning}>Go to My Learning now</Link>
          </Button>
        </div>
      )}
      {status === "EXPIRED" && (
        <div className="space-y-4">
          <TimerOff className="mx-auto size-20 text-muted-foreground" aria-hidden />
          <h1 className="text-2xl font-bold">
            {cancelledByBuyer ? "Payment cancelled" : "QR expired"}
          </h1>
          <p className="text-sm text-muted-foreground">
            The order was cancelled. Your cart is still there.
          </p>
          <ActionButton
            className="h-12 w-full text-base font-bold"
            pendingLabel="Creating a new code…"
            action={retry}
          >
            Try again with a new code
          </ActionButton>
          <Button asChild variant="outline" className="h-12 w-full text-base font-bold">
            <Link href={routes.cart}>Back to cart</Link>
          </Button>
        </div>
      )}
      <div className="mt-6 border-t pt-4 text-left text-sm">
        <p className="mb-2 text-muted-foreground">Order {orderNumber}</p>
        {items.map((item) => (
          <p key={item.courseId} className="flex justify-between gap-4">
            <span className="truncate">{item.courseTitle}</span>
            <span className="font-bold">{formatPrice(item.price)}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
