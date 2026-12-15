import { useAppStore } from "../../store/AppStore";
import { getModelColor, MODEL_META } from "../../utils/modelColors";

const MODEL_IDS = ["lstm", "gru", "arima", "arimax"];

/**
 * Multi-select model pills with consistent model color indicators.
 */
export function ModelSelector() {
  const { selectedModels, setSelectedModels, isDark } = useAppStore();

  const toggle = (id) => {
    if (selectedModels.includes(id)) {
      if (selectedModels.length === 1) return;
      setSelectedModels(selectedModels.filter((m) => m !== id));
    } else {
      setSelectedModels([...selectedModels, id]);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select models">
      {MODEL_IDS.map((id) => {
        const active = selectedModels.includes(id);
        const color = getModelColor(id, isDark);
        return (
          <button
            key={id}
            type="button"
            onClick={() => toggle(id)}
            aria-pressed={active}
            className={`focus-ring-smart inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              active
                ? "border-smart-border-luminous bg-smart-elevated text-smart-text-primary shadow-sm"
                : "border-smart-border-subtle bg-smart-surface text-smart-text-muted hover:bg-smart-hover hover:text-smart-text-secondary"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full transition-colors"
              style={{ backgroundColor: active ? color : "#64748b" }}
            />
            <span className="tabular-nums">{MODEL_META[id].label}</span>
          </button>
        );
      })}
    </div>
  );
}
