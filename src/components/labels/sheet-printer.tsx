"use client";

import { useState } from "react";
import { FileDown, Loader2, Ruler } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StyledSelect } from "@/components/ui/styled-select";
import {
  LABEL_SHEETS,
  type LabelSheetId,
  PAGE,
  labelSpot,
  labelsPerSheet,
} from "@/lib/label-sheets";
import type { LabelFields, LabelSpool } from "./label-types";

const STORAGE_KEY = "respool-label-sheet";
const MM_PER_INCH = 25.4;
const MAX_OFFSET_MM = 10;

interface SheetPrinterProps {
  spools: LabelSpool[];
  fields: LabelFields;
  baseUrl: string;
}

interface Settings {
  sheetId: LabelSheetId;
  /** Kept as typed, in mm, so that "-" and "0." can be entered */
  right: string;
  down: string;
}

const DEFAULTS: Settings = { sheetId: "5160", right: "0", down: "0" };

function loadSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      sheetId: Object.hasOwn(LABEL_SHEETS, saved.sheetId) ? saved.sheetId : DEFAULTS.sheetId,
      right: limitMm(saved.right),
      down: limitMm(saved.down),
    };
  } catch {
    return DEFAULTS;
  }
}

function limitMm(value: unknown): string {
  const mm = Number(value) || 0;
  return String(Math.max(-MAX_OFFSET_MM, Math.min(MAX_OFFSET_MM, mm)));
}

function download(pdf: Uint8Array, filename: string) {
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(pdf)], { type: "application/pdf" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  // Safari still reads the address after click() returns
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function SheetPrinter({ spools, fields, baseUrl }: SheetPrinterProps) {
  const [settings, setSettings] = useState(loadSettings);
  const [skip, setSkip] = useState(0);
  const [copies, setCopies] = useState(1);
  const [busy, setBusy] = useState<"labels" | "test" | null>(null);

  const sheet = LABEL_SHEETS[settings.sheetId];
  const perSheet = labelsPerSheet(sheet);
  const count = spools.length * copies;
  const pages = Math.ceil((skip + count) / perSheet);
  const offset = {
    x: Number(limitMm(settings.right)) / MM_PER_INCH,
    y: Number(limitMm(settings.down)) / MM_PER_INCH,
  };

  const update = (change: Partial<Settings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Private browsing can refuse storage. The settings still work until the page closes.
    }
  };

  const run = async (
    job: "labels" | "test",
    build: () => Promise<Uint8Array>,
    filename: string,
  ) => {
    // The buttons stay enabled, because a disabled button loses keyboard focus
    if (busy) return;
    setBusy(job);
    try {
      download(await build(), filename);
      toast.success("PDF downloaded. Print it at 100% scale");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create the PDF");
    } finally {
      setBusy(null);
    }
  };

  const downloadLabels = () =>
    run("labels", async () => {
      const { buildLabelPdf } = await import("@/lib/label-pdf");
      return buildLabelPdf({ sheet, offset, spools, fields, baseUrl, skip, copies });
    }, `respool-labels-${settings.sheetId}.pdf`);

  const downloadTestPage = () =>
    run("test", async () => {
      const { buildTestPdf } = await import("@/lib/label-pdf");
      return buildTestPdf({ sheet, offset });
    }, `respool-test-page-${settings.sheetId}.pdf`);

  return (
    <div className="@container rounded-xl border border-border bg-card p-6">
      <p className="mb-4 text-2xs font-bold uppercase tracking-widest text-(--text-faint)">
        Print on Label Sheets
      </p>
      <div className="grid gap-6 @lg:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="label-sheet">Sheet</Label>
            <StyledSelect
              id="label-sheet"
              value={settings.sheetId}
              onChange={(value) => {
                if (value === settings.sheetId) return;
                update({ sheetId: value as LabelSheetId });
                setSkip(0);
              }}
              options={Object.entries(LABEL_SHEETS).map(([value, s]) => ({
                value,
                label: `${s.name} (Avery ${s.avery})`,
              }))}
            />
            <p className="text-xs text-(--text-muted)">{sheet.use}</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="label-copies">Labels per spool</Label>
              <StyledSelect
                id="label-copies"
                value={String(copies)}
                onChange={(value) => setCopies(Number(value))}
                options={["1", "2", "3", "4"].map((n) => ({ value: n, label: n }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="label-right">Move right (mm)</Label>
              <Input
                id="label-right"
                type="number"
                step={0.5}
                min={-MAX_OFFSET_MM}
                max={MAX_OFFSET_MM}
                value={settings.right}
                onChange={(e) => update({ right: e.target.value })}
                onBlur={() => update({ right: limitMm(settings.right) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="label-down">Move down (mm)</Label>
              <Input
                id="label-down"
                type="number"
                step={0.5}
                min={-MAX_OFFSET_MM}
                max={MAX_OFFSET_MM}
                value={settings.down}
                onChange={(e) => update({ down: e.target.value })}
                onBlur={() => update({ down: limitMm(settings.down) })}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={downloadLabels}
              disabled={count === 0}
              aria-busy={busy === "labels"}
              className="gap-2"
            >
              {busy === "labels" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              Download PDF
            </Button>
            <Button
              onClick={downloadTestPage}
              aria-busy={busy === "test"}
              variant="outline"
              className="gap-2"
            >
              {busy === "test" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Ruler className="h-4 w-4" />
              )}
              Test Page
            </Button>
          </div>

          <p className="text-xs text-(--text-muted)">
            Print on US Letter at 100% scale, not &quot;fit to page&quot;. The first
            time, print the test page on plain paper and hold it against a label sheet.
            If the outlines are off, use Move right and Move down. A minus sign moves
            left or up.
          </p>
          <p className="text-xs text-(--text-muted)">
            Fields that don&apos;t fit on a small label are left out. Characters the PDF
            font doesn&apos;t have, such as Chinese, print as &quot;?&quot;.
          </p>
        </div>

        <div className="max-w-72 space-y-2">
          <div
            className="relative w-full rounded bg-white ring-1 ring-border"
            style={{ aspectRatio: `${PAGE.width} / ${PAGE.height}` }}
          >
            {Array.from({ length: perSheet }, (_, i) => {
              const spot = labelSpot(sheet, i);
              const spool = i >= skip ? spools[Math.floor((i - skip) / copies)] : undefined;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSkip(i)}
                  aria-label={`Start at label ${i + 1}`}
                  aria-pressed={i === skip}
                  className={`absolute flex items-center justify-center rounded-xs border text-2xs font-semibold text-emerald-900 transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-emerald-900 ${
                    spool || i === skip
                      ? "border-jade bg-jade/20"
                      : "border-gray-400 hover:border-jade"
                  }`}
                  style={{
                    left: `${(spot.x / PAGE.width) * 100}%`,
                    top: `${(spot.y / PAGE.height) * 100}%`,
                    width: `${(sheet.width / PAGE.width) * 100}%`,
                    height: `${(sheet.height / PAGE.height) * 100}%`,
                  }}
                >
                  {spool && `#${spool.spoolNumber}`}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-(--text-muted)">
            {count === 0
              ? "Select at least one spool."
              : `${count} ${count === 1 ? "label" : "labels"} on ${pages} ${pages === 1 ? "sheet" : "sheets"}.`}{" "}
            On a used sheet, click the first label that&apos;s left.
          </p>
        </div>
      </div>
    </div>
  );
}
