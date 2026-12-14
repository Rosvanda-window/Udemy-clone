"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, TimerOff } from "lucide-react";
import { motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";

import { ActionButton } from "@/components/common/action-form";
import { Button } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { routes } from "@/config/site";
import { usePolling } from "@/hooks/usePolling";
import { formatDuration, formatPrice } from "@/lib/format";
import { springs } from "@/lib/motion";

import { paymentStatusAction, simulatePaymentAction } from "../actions";

interface PaymentCardProps {
  paymentId: string;
  orderNumber: string;
  items: Array<{ courseId: string; courseTitle: string; price: number }>;
  amount: number;
  qr: string;
  expiresAt: number;
  initialStatus: "PENDING" | "PAID" | "EXPIRED";
}

/** KHQR payment. Only the server decides whether it was paid; this component just asks. */
export function PaymentCard({
  paymentId,
  orderNumber,
  items,
  amount,
  qr,
  expiresAt,
  initialStatus,
}: PaymentCardProps) {
  const { data } = usePolling(() => paymentStatusAction(paymentId), {
    intervalMs: 3000,
    until: (status) => status !== "PENDING",
    enabled: initialStatus === "PENDING",
  });
  // A final status from the server wins over an older poll answer.
  const status = initialStatus !== "PENDING" ? initialStatus : (data ?? "PENDING");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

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
          <p role="timer" className="mt-3 text-lg font-bold">
            {secondsLeft === null ? "…" : formatDuration(secondsLeft, "clock")}
          </p>
          <p className="text-sm text-muted-foreground">
            Scan with any Bakong-supported banking app
          </p>
          <div className="mt-5 rounded-lg bg-secondary p-4 text-sm">
            <p className="font-bold">Test mode: this sample code can&apos;t be paid</p>
            <div className="mt-3 flex justify-center gap-2">
              <ActionButton size="sm" action={() => simulatePaymentAction(paymentId, "PAID")}>
                Simulate payment
              </ActionButton>
              <ActionButton
                size="sm"
                variant="outline"
                action={() => simulatePaymentAction(paymentId, "EXPIRED")}
              >
                Simulate expiry
              </ActionButton>
            </div>
          </div>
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
          <Button asChild className="h-12 w-full text-base font-bold">
            <Link href={routes.myLearning}>Go to My Learning</Link>
          </Button>
        </div>
      )}
      {status === "EXPIRED" && (
        <div className="space-y-4">
          <TimerOff className="mx-auto size-20 text-muted-foreground" aria-hidden />
          <h1 className="text-2xl font-bold">QR expired</h1>
          <p className="text-sm text-muted-foreground">
            The order was cancelled. Your cart is still there.
          </p>
          <Button asChild className="h-12 w-full text-base font-bold">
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
