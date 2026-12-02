"use client";

import { useState, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils/cn";
import { Check, Loader2, User, Mail, Shirt, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPORTS } from "@/lib/constants/site";

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SIZE_OPTIONS = [
  { value: "YXS", label: "Youth XS" },
  { value: "YS", label: "Youth S" },
  { value: "YM", label: "Youth M" },
  { value: "YL", label: "Youth L" },
  { value: "AS", label: "Adult S" },
  { value: "AM", label: "Adult M" },
  { value: "AL", label: "Adult L" },
  { value: "AXL", label: "Adult XL" },
  { value: "A2XL", label: "Adult 2XL" },
];

interface JerseySizesFormData {
  athleteName: string;
  sports: string[];
  jerseySize: string;
  trackPantsSize: string;
  jerseyNumber: string;
  parentName: string;
  email: string;
}

const EMPTY_FORM: JerseySizesFormData = {
  athleteName: "",
  sports: [],
  jerseySize: "",
  trackPantsSize: "",
  jerseyNumber: "",
  parentName: "",
  email: "",
};

function SizePicker({
  legend, value, onChange, name,
}: {
  legend: string;
  value: string;
  onChange: (v: string) => void;
  name: string;
}) {
  return (
    <fieldset>
      <legend className="block text-sm font-medium text-neutral-700 mb-2">{legend}</legend>
      <div className="grid grid-cols-3 gap-2">
        {SIZE_OPTIONS.map((size) => (
          <button
            key={`${name}-${size.value}`}
            type="button"
            onClick={() => onChange(size.value)}
            className={cn(
              "min-h-[44px] rounded-xl border-2 px-2 py-2.5 text-sm font-semibold transition-all",
              value === size.value
                ? "border-accent bg-accent/5 text-accent ring-1 ring-accent/20"
                : "border-neutral-200 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50"
            )}
            aria-pressed={value === size.value}
          >
            {size.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function JerseySizesForm() {
  const prefersReduced = useReducedMotion();
  const [form, setForm] = useState<JerseySizesFormData>(EMPTY_FORM);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const toggleSport = useCallback((slug: string) => {
    setForm((f) => ({
      ...f,
      sports: f.sports.includes(slug) ? f.sports.filter((s) => s !== slug) : [...f.sports, slug],
    }));
  }, []);

  const canSubmit =
    form.athleteName.trim() !== "" &&
    form.sports.length > 0 &&
    form.jerseySize !== "" &&
    form.trackPantsSize !== "" &&
    /^\d{1,2}$/.test(form.jerseyNumber) &&
    form.parentName.trim() !== "" &&
    form.email.trim() !== "";

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    try {
      const res = await fetch("/api/jersey-sizes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Submit failed");
      }
      setStatus("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }, [form]);

  // Success state
  if (status === "success") {
    return (
      <div className="rounded-2xl bg-white shadow-card-elevated p-8 text-center max-w-md mx-auto">
        <motion.div
          initial={prefersReduced ? {} : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.4, ease: APPLE_EASE }}
          className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-accent/10"
        >
          <Check className="h-8 w-8 text-accent" />
        </motion.div>
        <h3 className="font-display text-xl font-bold text-neutral-900 mb-2">Sizes received!</h3>
        <p className="text-neutral-500 mb-4">
          {form.athleteName.trim()}&rsquo;s kit, with #{form.jerseyNumber} on the back, is on the list.
          We&rsquo;ll reach out when the kit is ready for pickup.
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => { setForm(EMPTY_FORM); setStatus("idle"); }}
        >
          Submit another athlete
        </Button>
      </div>
    );
  }

  const inputCn = "w-full px-4 py-3 rounded-xl border border-neutral-200 bg-white text-neutral-900 text-sm outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20 transition-colors placeholder:text-neutral-400";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white shadow-card-elevated overflow-hidden max-w-lg mx-auto"
    >
      <div className="px-5 pt-6 pb-5 space-y-6">
        {/* ── Athlete ───────────────────────────── */}
        <div>
          <h3 className="font-display text-lg font-bold text-neutral-900 mb-4 flex items-center gap-2">
            <Shirt className="h-5 w-5 text-accent" />
            Kid details
          </h3>
          <div className="space-y-4">
            <div>
              <label htmlFor="jersey-athlete-name" className="block text-sm font-medium text-neutral-700 mb-1">
                Kid&rsquo;s name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  id="jersey-athlete-name" type="text" required
                  value={form.athleteName}
                  onChange={(e) => setForm((f) => ({ ...f, athleteName: e.target.value }))}
                  placeholder="First and last name"
                  className={cn(inputCn, "pl-10")}
                />
              </div>
            </div>
            <fieldset>
              <legend className="block text-sm font-medium text-neutral-700 mb-2">Sport</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {SPORTS.map((sport) => (
                  <button
                    key={sport.slug}
                    type="button"
                    onClick={() => toggleSport(sport.slug)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border-2 p-3 transition-all text-left min-h-[44px]",
                      form.sports.includes(sport.slug)
                        ? "border-accent bg-accent/5 ring-1 ring-accent/20"
                        : "border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50"
                    )}
                    aria-pressed={form.sports.includes(sport.slug)}
                  >
                    {form.sports.includes(sport.slug) && <Check className="h-4 w-4 text-accent shrink-0" />}
                    <span className="text-sm font-semibold text-neutral-900">{sport.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>

        {/* ── Sizes ─────────────────────────────── */}
        <div className="space-y-5 border-t border-neutral-100 pt-5">
          <SizePicker
            legend="Shirt size"
            name="jersey"
            value={form.jerseySize}
            onChange={(v) => setForm((f) => ({ ...f, jerseySize: v }))}
          />
          <SizePicker
            legend="Pants size"
            name="pants"
            value={form.trackPantsSize}
            onChange={(v) => setForm((f) => ({ ...f, trackPantsSize: v }))}
          />
          <p className="text-xs text-neutral-400">
            Between sizes? Pick the larger one — kids grow fast.
          </p>
          <div>
            <label htmlFor="jersey-number" className="block text-sm font-medium text-neutral-700 mb-1">
              Jersey number <span className="text-neutral-400 font-normal">(printed on the back)</span>
            </label>
            <div className="relative">
              <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                id="jersey-number" type="text" inputMode="numeric" required
                pattern="[0-9]{1,2}" maxLength={2}
                aria-describedby="jersey-number-hint"
                value={form.jerseyNumber}
                onChange={(e) => setForm((f) => ({ ...f, jerseyNumber: e.target.value.replace(/\D/g, "").slice(0, 2) }))}
                placeholder="0–99"
                className={cn(inputCn, "pl-10")}
              />
            </div>
            <p id="jersey-number-hint" className="mt-1 text-xs text-neutral-400">Any number from 0 to 99.</p>
          </div>
        </div>

        {/* ── Parent contact ────────────────────── */}
        <div className="space-y-4 border-t border-neutral-100 pt-5">
          <h3 className="font-display text-lg font-bold text-neutral-900">Parent contact</h3>
          <div>
            <label htmlFor="jersey-parent-name" className="block text-sm font-medium text-neutral-700 mb-1">Parent name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                id="jersey-parent-name" type="text" required
                value={form.parentName}
                onChange={(e) => setForm((f) => ({ ...f, parentName: e.target.value }))}
                placeholder="Your name"
                className={cn(inputCn, "pl-10")}
              />
            </div>
          </div>
          <div>
            <label htmlFor="jersey-email" className="block text-sm font-medium text-neutral-700 mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                id="jersey-email" type="email" required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                className={cn(inputCn, "pl-10")}
              />
            </div>
          </div>
        </div>

        {status === "error" && (
          <p className="text-sm text-red-600 text-center" role="alert">{errorMsg}</p>
        )}
      </div>

      {/* Submit */}
      <div className="border-t border-neutral-100 px-5 py-4">
        <Button type="submit" className="w-full" disabled={!canSubmit || status === "loading"}>
          {status === "loading" ? (
            <>
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Check className="h-4 w-4 mr-1" />
              Submit Sizes
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
