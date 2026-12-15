import { lazy, Suspense } from "react";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { Loader } from "./components/common/Loader";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { usePersistentRoute } from "./hooks/usePersistentRoute";
import { usePredictionJob } from "./hooks/usePredictionJob";
import { NotFoundPage } from "./pages/NotFound/NotFoundPage";
import { AppStoreProvider, useAppStore } from "./store/AppStore";

const OverviewPage = lazy(() =>
  import("./pages/Overview/OverviewPage").then((m) => ({ default: m.OverviewPage }))
);
const StockAnalysisPage = lazy(() =>
  import("./pages/StockAnalysis/StockAnalysisPage").then((m) => ({
    default: m.StockAnalysisPage,
  }))
);
const PricePredictionPage = lazy(() =>
  import("./pages/PricePrediction/PricePredictionPage").then((m) => ({
    default: m.PricePredictionPage,
  }))
);
const NewsSentimentPage = lazy(() =>
  import("./pages/NewsSentiment/NewsSentimentPage").then((m) => ({
    default: m.NewsSentimentPage,
  }))
);
const ModelComparisonPage = lazy(() =>
  import("./pages/ModelComparison/ModelComparisonPage").then((m) => ({
    default: m.ModelComparisonPage,
  }))
);
const PredictionVisualizationPage = lazy(() =>
  import("./pages/PredictionVisualization/PredictionVisualizationPage").then((m) => ({
    default: m.PredictionVisualizationPage,
  }))
);

function DashboardShell() {
  const {
    ticker,
    startDate,
    endDate,
    selectedModels,
    horizon,
    metric,
    activeJobId,
    setActiveJobId,
  } = useAppStore();

  const [activeSection, setActiveSection] = usePersistentRoute();
  const { job, loading, error, trigger } = usePredictionJob(activeJobId, setActiveJobId);

  const handleRunForecast = () => {
    trigger({
      ticker,
      startDate,
      endDate,
      horizon,
      models: selectedModels,
      metric,
    });
    if (activeSection === "overview" || activeSection === "analysis") {
      setActiveSection("prediction");
    }
  };

  const matchedJob = job && job.ticker === ticker ? job : null;
  const isRunning = loading || matchedJob?.status === "queued" || matchedJob?.status === "running";

  return (
    <DashboardLayout
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      onRunForecast={handleRunForecast}
      running={isRunning}
    >
      <Suspense fallback={<Loader message="Loading workspace..." />}>
        {activeSection === "overview" && (
          <OverviewPage onNavigate={setActiveSection} job={matchedJob} />
        )}
        {activeSection === "analysis" && <StockAnalysisPage />}
        {activeSection === "prediction" && (
          <PricePredictionPage
            job={matchedJob}
            loading={loading}
            error={error}
            onRunForecast={handleRunForecast}
          />
        )}
        {activeSection === "sentiment" && <NewsSentimentPage />}
        {activeSection === "comparison" && <ModelComparisonPage />}
        {activeSection === "visualization" && (
          <PredictionVisualizationPage job={matchedJob} loading={loading} error={error} />
        )}
        {activeSection === "not-found" && <NotFoundPage onNavigate={setActiveSection} />}
      </Suspense>
    </DashboardLayout>
  );
}

/**
 * Root SMART application component.
 */
export function App() {
  return (
    <AppStoreProvider>
      <ErrorBoundary>
        <DashboardShell />
      </ErrorBoundary>
    </AppStoreProvider>
  );
}

export default App;
