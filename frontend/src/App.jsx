/**
 * App.jsx - Root component. Wires useSimulation + useToasts.
 */
import React, { useEffect } from "react";
import { useToasts } from "./hooks/useToasts";
import { useSimulation } from "./hooks/useSimulation";
import ConfigPanel from "./components/ConfigPanel";
import HeatmapGrid from "./components/HeatmapGrid";
import PlaybackControls from "./components/PlaybackControls";
import AnalyticsPanel from "./components/AnalyticsPanel";
import SimulationHistory from "./components/SimulationHistory";
import ColorLegend from "./components/ColorLegend";
import ToastContainer from "./components/ToastContainer";
import "./App.css";

export default function App() {
    const { toasts, addToast, removeToast } = useToasts();
    const sim = useSimulation({ addToast });
    const heatmapLabel = sim.comparisonData
        ? (sim.comparisonView === "improved" ? "Improved Scenario" : "Baseline Scenario")
        : "Simulation View";

    useEffect(() => {
        if (sim.error) {
            addToast({ type: "error", message: sim.error });
            sim.setError(null);
        }
    }, [sim.error]);

    return (
        <div className="app-root">
            <header className="app-header">
                <div className="header-brand">
                    <span className="header-icon">🌊</span>
                    <div>
                        <h1 className="header-title">UrbanFlood</h1>
                        <span className="header-sub">Simulation & Visualization Platform</span>
                    </div>
                </div>
                <div className="header-right">
                    {sim.simulationData && (
                        <div className="header-city-badge">
                            🏙️ {sim.simulationData.city}
                            {sim.simulationData.parameters?.used_real_weather && (
                                <span style={{ marginLeft: "6px", fontSize: "10px", color: "#60a5fa" }}>📡 Live</span>
                            )}
                            {sim.simulationData.parameters?.terrain_source === "real_dem" && (
                                <span style={{ marginLeft: "6px", fontSize: "10px", color: "#34d399" }}>Real DEM</span>
                            )}
                        </div>
                    )}
                    <div className={`backend-indicator ${sim.backendAvailable ? "online" : "offline"}`}>
                        <span className="indicator-dot" />
                        {sim.backendAvailable ? "Backend Online" : "Backend Offline"}
                    </div>
                </div>
            </header>

            <main className="app-main">
                <ConfigPanel
                    onRunSimulation={sim.runSimulation}
                    isLoading={sim.isLoading}
                    backendAvailable={sim.backendAvailable}
                />

                <section className="center-column">
                    <div className="heatmap-wrapper">
                        {sim.comparisonData && (
                            <div className="scenario-switcher">
                                <div className="scenario-switch-label">{heatmapLabel}</div>
                                <div className="scenario-switch-buttons">
                                    <button
                                        className={`scenario-switch-btn ${sim.comparisonView === "baseline" ? "active" : ""}`}
                                        onClick={() => sim.setComparisonView("baseline")}
                                    >
                                        Baseline
                                    </button>
                                    <button
                                        className={`scenario-switch-btn ${sim.comparisonView === "improved" ? "active" : ""}`}
                                        onClick={() => sim.setComparisonView("improved")}
                                    >
                                        Improved
                                    </button>
                                </div>
                            </div>
                        )}
                        <HeatmapGrid
                            grid={sim.currentGrid}
                            gridSize={sim.simulationData?.parameters?.grid_size || 20}
                            isLoading={sim.isLoading}
                        />
                        <ColorLegend />
                        {!sim.simulationData && !sim.isLoading && (
                            <div className="heatmap-idle-overlay">
                                <div className="idle-icon">🌊</div>
                                <p>Configure parameters and click <strong>Run Simulation</strong></p>
                            </div>
                        )}
                    </div>

                    <PlaybackControls
                        isPlaying={sim.isPlaying}
                        play={sim.play}
                        pause={sim.pause}
                        currentStep={sim.currentStep}
                        totalSteps={sim.totalSteps}
                        seekTo={sim.seekTo}
                        stepForward={sim.stepForward}
                        stepBackward={sim.stepBackward}
                        playbackSpeed={sim.playbackSpeed}
                        setPlaybackSpeed={sim.setPlaybackSpeed}
                    />
                </section>

                <AnalyticsPanel
                    simulationData={sim.simulationData}
                    currentStep={sim.currentStep}
                    liveWeather={sim.liveWeather}
                    comparisonData={sim.comparisonData}
                />
            </main>

            <div className="history-section">
                <SimulationHistory
                    history={sim.history}
                    onReplay={sim.replaySimulation}
                    onDelete={sim.deleteSimulation}
                    onDeleteAll={sim.deleteAll}
                />
            </div>

            <ToastContainer toasts={toasts} onRemove={removeToast} />
        </div>
    );
}
