import { Award } from "lucide-react";
import { useOptionalAppStore } from "../../store/AppStore";
import { formatNumber } from "../../utils/format";
import { getModelColor, getModelLabel } from "../../utils/modelColors";

/**
 * Accessible comparison table for MAE, RMSE, MAPE, baseline, and best model highlight.
 */
export function MetricsTable({ rows, bestModel }) {
  const store = useOptionalAppStore();
  const isDark = store?.isDark ?? false;
  if (!rows?.length) return null;

  return (
    <>
      {/* Mobile stacked cards (<640px) */}
      <div className="space-y-3 sm:hidden">
        {rows.map((row) => {
          const color = getModelColor(row.model, isDark);
          const isBest = Boolean(row.isBest ?? (bestModel && row.model === bestModel));
          const isBaseline = Boolean(
            row.isBaseline ?? (row.model === "naive_baseline" || row.model === "naive")
          );
          const windowLabel =
            row.testStart && row.testEnd ? `${row.testStart} → ${row.testEnd}` : "—";

          return (
            <div
              key={row.model}
              className={`smart-card-surface rounded-xl p-3.5 ${
                isBest ? "border-emerald-500/40 bg-emerald-500/5" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm font-semibold text-[var(--smart-text-primary)]">
                    {getModelLabel(row.model)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isBest && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      <Award className="h-3 w-3" />
                      Best
                    </span>
                  )}
                  {isBaseline && (
                    <span className="rounded-full border border-[var(--smart-border-subtle)] bg-[var(--smart-bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--smart-text-secondary)]">
                      Baseline
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--smart-text-muted)]">MAE</p>
                  <p className="tabular-nums font-semibold text-[var(--smart-text-primary)]">
                    {formatNumber(row.mae, 4)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--smart-text-muted)]">RMSE</p>
                  <p className="tabular-nums font-semibold text-[var(--smart-text-primary)]">
                    {formatNumber(row.rmse, 4)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--smart-text-muted)]">MAPE</p>
                  <p className="tabular-nums font-semibold text-[var(--smart-text-primary)]">
                    {row.mape !== null && row.mape !== undefined
                      ? `${formatNumber(row.mape, 2)}%`
                      : "—"}
                  </p>
                </div>
              </div>
              <p className="mt-2 border-t border-[var(--smart-border-subtle)] pt-2 font-mono text-[11px] text-[var(--smart-text-muted)]">
                {windowLabel} · {row.nSamples ?? "—"} samples
              </p>
            </div>
          );
        })}
      </div>

      {/* Desktop & tablet table (>=640px) */}
      <div className="smart-card-surface hidden overflow-x-auto rounded-xl sm:block">
      <table className="min-w-full divide-y divide-[var(--smart-border-subtle)] text-sm">
        <thead className="sticky top-0 z-10 bg-[var(--smart-bg-elevated)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--smart-text-muted)]">
          <tr>
            <th scope="col" className="px-4 py-3">
              Model
            </th>
            <th scope="col" className="px-4 py-3">
              MAE
            </th>
            <th scope="col" className="px-4 py-3">
              RMSE
            </th>
            <th scope="col" className="px-4 py-3">
              MAPE (%)
            </th>
            <th scope="col" className="px-4 py-3">
              Test Window
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Samples
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--smart-border-subtle)]">
          {rows.map((row) => {
            const color = getModelColor(row.model, isDark);
            const isBest = Boolean(row.isBest ?? (bestModel && row.model === bestModel));
            const isBaseline = Boolean(
              row.isBaseline ?? (row.model === "naive_baseline" || row.model === "naive")
            );
            const windowLabel =
              row.testStart && row.testEnd ? `${row.testStart} → ${row.testEnd}` : "—";

            return (
              <tr
                key={row.model}
                className={
                  isBest
                    ? "bg-emerald-50/70 font-medium dark:bg-emerald-950/25"
                    : "transition-colors hover:bg-[var(--smart-bg-hover)]"
                }
              >
                <td className="px-4 py-3 text-[var(--smart-text-primary)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-semibold">{getModelLabel(row.model)}</span>
                    {isBest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                        <Award className="h-3 w-3" />
                        Best
                      </span>
                    )}
                    {isBaseline && (
                      <span className="rounded-full border border-[var(--smart-border-subtle)] bg-[var(--smart-bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--smart-text-secondary)]">
                        Baseline
                      </span>
                    )}
                  </div>
                </td>
                <td className="tabular-nums px-4 py-3 text-[var(--smart-text-primary)]">
                  {formatNumber(row.mae, 4)}
                </td>
                <td className="tabular-nums px-4 py-3 text-[var(--smart-text-primary)]">
                  {formatNumber(row.rmse, 4)}
                </td>
                <td className="tabular-nums px-4 py-3 text-[var(--smart-text-primary)]">
                  {row.mape !== null && row.mape !== undefined
                    ? `${formatNumber(row.mape, 2)}%`
                    : "—"}
                  {row.excludedMapeRows > 0 && (
                    <span className="ml-1.5 text-xs text-[var(--smart-text-muted)]">
                      ({row.excludedMapeRows} zero excl.)
                    </span>
                  )}
                </td>
                <td className="tabular-nums whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--smart-text-secondary)]">
                  {windowLabel}
                </td>
                <td className="tabular-nums px-4 py-3 text-right text-[var(--smart-text-secondary)]">
                  {row.nSamples ?? "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
}
